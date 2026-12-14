const SEAT_ROWS = ["A", "B", "C", "D", "E", "F"];
const SEAT_COLS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

// Row acoustics & viewing-angle base score (A is nearest screen, D/C/E are sweet spot)
const ROW_BASE_SCORE = {
  A: 1.0,
  B: 1.8,
  C: 2.8,
  D: 3.1,
  E: 2.7,
  F: 2.0,
};

const ZONE_LABELS = {
  A: "Front Row",
  B: "Front-Middle",
  C: "Middle Sweet Spot",
  D: "Center Prime View",
  E: "Executive Upper-Middle",
  F: "Back Recliner Zone",
};

/**
 * Parse a seat code like "D5" into { seatId, row, rowIndex, col }.
 */
const parseSeatId = (seatId) => {
  if (!seatId || typeof seatId !== "string") return null;
  const match = seatId.trim().toUpperCase().match(/^([A-F])(\d{1,2})$/);
  if (!match) return null;
  const row = match[1];
  const col = parseInt(match[2], 10);
  const rowIndex = SEAT_ROWS.indexOf(row);
  if (rowIndex === -1 || col < 1 || col > 10) return null;
  return { seatId: `${row}${col}`, row, rowIndex, col };
};

/**
 * Learn a user's historical seat preferences with recency decay.
 */
const extractUserSeatProfile = (userBookings = []) => {
  const rowWeights = {};
  let weightedColSum = 0;
  let totalColWeight = 0;
  let totalHistoricalSeats = 0;

  // Prefer active bookings, fall back to all bookings if needed
  const active = userBookings.filter((b) => b.status !== "CANCELLED");
  const sourceBookings = active.length > 0 ? active : userBookings;

  sourceBookings.forEach((booking, index) => {
    const seats = Array.isArray(booking.seats) ? booking.seats : [];
    if (seats.length === 0) return;

    // Recency decay weight matching the movie recommendation model
    const recencyWeight = 3.0 / (1.0 + 0.4 * index);

    seats.forEach((rawSeat) => {
      const parsed = parseSeatId(rawSeat);
      if (!parsed) return;
      totalHistoricalSeats += 1;
      rowWeights[parsed.row] = (rowWeights[parsed.row] || 0) + recencyWeight;
      weightedColSum += parsed.col * recencyWeight;
      totalColWeight += recencyWeight;
    });
  });

  const preferredRows = Object.entries(rowWeights)
    .sort((a, b) => b[1] - a[1])
    .map(([row]) => row);

  const avgCol = totalColWeight > 0 ? weightedColSum / totalColWeight : 5.5;
  const prefersCenter = avgCol >= 3.5 && avgCol <= 7.5;

  return {
    hasHistory: totalHistoricalSeats > 0,
    totalHistoricalSeats,
    rowWeights,
    preferredRows,
    avgCol: Number(avgCol.toFixed(2)),
    prefersCenter,
  };
};

const COMPANION_ROW_WEIGHTS = {
  family: { A: -1.2, B: 1.8, C: 2.3, D: 1.5, E: 0.4, F: -1.4 },
  friends: { A: -1.5, B: -0.6, C: 0.6, D: 1.4, E: 2.2, F: 2.0 },
  couple: { A: -1.0, B: 0.0, C: 1.0, D: 1.6, E: 1.9, F: 1.8 },
  solo: { A: -0.6, B: 0.4, C: 1.5, D: 1.8, E: 1.2, F: 0.5 },
  auto: { A: 0, B: 0, C: 0, D: 0, E: 0, F: 0 },
};

const COMPANION_LABELS = {
  family: "Family Comfort Plan",
  friends: "Friends Squad Plan",
  couple: "Couple Prime Plan",
  solo: "Solo Acoustic Sweet Spot",
  auto: "Smart AI Recommendation",
};

const normalizeCompanionType = (companionType) => {
  const val = String(companionType || "auto").trim().toLowerCase();
  return COMPANION_ROW_WEIGHTS[val] ? val : "auto";
};

/**
 * Score a contiguous or clustered group of candidate seats.
 */
const scoreSeatCluster = (parsedSeats, bookedSet, profile, companionType = "auto") => {
  const count = parsedSeats.length;
  const mode = normalizeCompanionType(companionType);
  const avgRowIdx =
    parsedSeats.reduce((sum, s) => sum + s.rowIndex, 0) / count;
  const avgCol = parsedSeats.reduce((sum, s) => sum + s.col, 0) / count;

  // 1. Auditorium layout sweet-spot score (Rows C/D/E + middle columns 5-6)
  const layoutRowScore =
    parsedSeats.reduce((sum, s) => sum + (ROW_BASE_SCORE[s.row] || 1.5), 0) /
    count;
  const centerDistance = Math.abs(avgCol - 5.5); // 0 is dead center
  const centerWeight = mode === "friends" ? 0.6 : mode === "family" ? 0.25 : 0.45;
  const layoutCenterScore = Math.max(0, 2.5 - centerDistance * centerWeight);

  // 2. Companion-type contextual score (Family, Friends, Couple, Solo)
  const companionMatrix = COMPANION_ROW_WEIGHTS[mode];
  let companionScore =
    parsedSeats.reduce((sum, s) => sum + (companionMatrix[s.row] || 0), 0) /
    count;

  if (mode === "family") {
    // Family benefits from convenient aisle-adjacent seats (cols 2..4 or 7..9) for kids/elders
    const cols = parsedSeats.map((s) => s.col);
    const minCol = Math.min(...cols);
    const maxCol = Math.max(...cols);
    if (minCol <= 3 || maxCol >= 8) {
      companionScore += 0.9;
    }
  } else if (mode === "friends") {
    // Friends prefer center-aligned group seating
    if (centerDistance <= 1.5) {
      companionScore += 0.8;
    }
  } else if (mode === "solo") {
    // Solo viewers minimize leaving awkward gaps; slight edge/next-to-booked efficiency
    const s = parsedSeats[0];
    if (
      s &&
      (s.col === 1 ||
        s.col === 10 ||
        bookedSet.has(`${s.row}${s.col - 1}`) ||
        bookedSet.has(`${s.row}${s.col + 1}`))
    ) {
      companionScore += 0.35;
    }
  }

  // 3. User historical preference score
  let historyScore = 0;
  let matchedPreferredRow = false;
  if (profile.hasHistory) {
    const maxRowWeight = Math.max(...Object.values(profile.rowWeights), 1);
    const rowAffinity =
      parsedSeats.reduce(
        (sum, s) => sum + (profile.rowWeights[s.row] || 0) / maxRowWeight,
        0
      ) / count;
    if (rowAffinity > 0.3) matchedPreferredRow = true;

    const userColDistance = Math.abs(avgCol - profile.avgCol);
    const colAffinity = Math.max(0, 1 - userColDistance / 5.5);

    historyScore = rowAffinity * 2.4 + colAffinity * 1.4;
  }

  // 4. Orphan single-seat penalty (avoid stranding a single isolated seat on a row)
  let orphanPenalty = 0;
  const rowsInCluster = new Set(parsedSeats.map((s) => s.row));
  rowsInCluster.forEach((row) => {
    const colsInRow = parsedSeats
      .filter((s) => s.row === row)
      .map((s) => s.col)
      .sort((a, b) => a - b);
    const minCol = colsInRow[0];
    const maxCol = colsInRow[colsInRow.length - 1];

    // Check left single orphan gap (col minCol - 1 available, col minCol - 2 unavailable/wall)
    if (minCol > 1 && !bookedSet.has(`${row}${minCol - 1}`)) {
      if (minCol - 1 === 1 || bookedSet.has(`${row}${minCol - 2}`)) {
        orphanPenalty += 0.25;
      }
    }
    // Check right single orphan gap
    if (maxCol < 10 && !bookedSet.has(`${row}${maxCol + 1}`)) {
      if (maxCol + 1 === 10 || bookedSet.has(`${row}${maxCol + 2}`)) {
        orphanPenalty += 0.25;
      }
    }
  });

  // 5. Contiguity bonus (same row + consecutive cols)
  const sameRow = rowsInCluster.size === 1;
  let isConsecutive = true;
  if (sameRow && count > 1) {
    const cols = parsedSeats.map((s) => s.col).sort((a, b) => a - b);
    for (let i = 1; i < cols.length; i++) {
      if (cols[i] !== cols[i - 1] + 1) {
        isConsecutive = false;
        break;
      }
    }
  } else if (!sameRow) {
    isConsecutive = false;
  }

  const contiguityMultiplier = mode === "family" ? 6.0 : mode === "friends" ? 5.5 : 4.0;
  const contiguityBonus = sameRow && isConsecutive ? contiguityMultiplier : sameRow ? 1.5 : 0;

  const totalScore =
    layoutRowScore +
    layoutCenterScore +
    companionScore +
    historyScore +
    contiguityBonus -
    orphanPenalty -
    avgRowIdx * 0.01; // stable tie-break

  return {
    totalScore: Number(totalScore.toFixed(3)),
    matchedPreferredRow,
    isContiguous: sameRow && isConsecutive,
    primaryRow: parsedSeats[0].row,
    zone: ZONE_LABELS[parsedSeats[0].row] || "Standard Section",
  };
};

/**
 * Recommend optimal seats for a showtime given booked seats, group size, companion type, and user history.
 */
const recommendSeats = ({
  bookedSeats = [],
  groupSize = 2,
  companionType = "auto",
  userBookings = [],
} = {}) => {
  const mode = normalizeCompanionType(companionType);
  const safeGroupSize = Math.min(Math.max(parseInt(groupSize, 10) || 2, 1), 8);
  const bookedSet = new Set(
    (Array.isArray(bookedSeats) ? bookedSeats : [])
      .map((s) => String(s).trim().toUpperCase())
      .filter(Boolean)
  );

  // Collect all available seats
  const availableSeats = [];
  SEAT_ROWS.forEach((row, rowIndex) => {
    SEAT_COLS.forEach((col) => {
      const seatId = `${row}${col}`;
      if (!bookedSet.has(seatId)) {
        availableSeats.push({ seatId, row, rowIndex, col });
      }
    });
  });

  const profile = extractUserSeatProfile(userBookings);

  if (availableSeats.length === 0) {
    return {
      recommendedSeats: [],
      alternateOptions: [],
      groupSize: safeGroupSize,
      isContiguous: false,
      zone: "Sold Out",
      reason: "All 60 seats for this showtime are currently booked.",
      preferenceSummary: profile,
      availableCount: 0,
    };
  }

  // Handle case where fewer seats remain than requested groupSize
  const effectiveSize = Math.min(safeGroupSize, availableSeats.length);

  // 1. Find all contiguous blocks of length `effectiveSize`
  const contiguousCandidates = [];
  SEAT_ROWS.forEach((row, rowIndex) => {
    for (let startCol = 1; startCol <= 10 - effectiveSize + 1; startCol++) {
      const block = [];
      let allFree = true;
      for (let offset = 0; offset < effectiveSize; offset++) {
        const col = startCol + offset;
        const seatId = `${row}${col}`;
        if (bookedSet.has(seatId)) {
          allFree = false;
          break;
        }
        block.push({ seatId, row, rowIndex, col });
      }
      if (allFree) {
        const meta = scoreSeatCluster(block, bookedSet, profile, mode);
        contiguousCandidates.push({
          seats: block.map((b) => b.seatId),
          ...meta,
        });
      }
    }
  });

  contiguousCandidates.sort((a, b) => b.totalScore - a.totalScore);

  let best = contiguousCandidates[0] || null;
  let alternates = [];

  if (best) {
    // Pick up to 2 distinct non-overlapping (or differently positioned) alternatives
    for (const candidate of contiguousCandidates.slice(1)) {
      if (alternates.length >= 2) break;
      const overlap = candidate.seats.filter((s) => best.seats.includes(s)).length;
      const altOverlap = alternates.some(
        (alt) => alt.seats.filter((s) => candidate.seats.includes(s)).length > 0
      );
      if (overlap === 0 && !altOverlap) {
        alternates.push(candidate);
      }
    }
    // If fewer than 2 non-overlapping found, allow slightly different shifts
    if (alternates.length === 0 && contiguousCandidates.length > 1) {
      alternates = contiguousCandidates.slice(1, 3);
    }
  } else {
    // 2. Fallback: Split seats across closest available seats near sweet spot / preference
    const scoredSingle = availableSeats
      .map((s) => ({
        seat: s,
        meta: scoreSeatCluster([s], bookedSet, profile, mode),
      }))
      .sort((a, b) => b.meta.totalScore - a.meta.totalScore);

    const chosen = scoredSingle.slice(0, effectiveSize).map((item) => item.seat);
    // Order neatly by row then col
    chosen.sort((a, b) => a.rowIndex - b.rowIndex || a.col - b.col);
    const clusterMeta = scoreSeatCluster(chosen, bookedSet, profile, mode);
    best = {
      seats: chosen.map((s) => s.seatId),
      ...clusterMeta,
    };
  }

  // Generate human-readable explanation tailored to companionType & history
  const planLabel = COMPANION_LABELS[mode];
  let reason = "";
  if (effectiveSize < safeGroupSize) {
    reason = `Only ${availableSeats.length} seat(s) left for this showtime — selected best available seats.`;
  } else if (!best.isContiguous) {
    reason = `${planLabel}: No ${effectiveSize} side-by-side seats remain; picked closest seats together in ${best.zone}.`;
  } else if (mode === "family") {
    reason = `Family Comfort Plan: Selected easy-access Row ${best.primaryRow} (${best.zone}) seats together near the aisle for comfort with kids & elders.`;
  } else if (mode === "friends") {
    reason = `Friends Squad Plan: Picked center-elevated Row ${best.primaryRow} (${best.zone}) side-by-side seats for the best group movie vibe.`;
  } else if (mode === "couple") {
    reason = `Couple Prime Plan: Picked cozy Row ${best.primaryRow} (${best.zone}) seats with great privacy & screen alignment.`;
  } else if (mode === "solo") {
    reason = `Solo Acoustic Sweet Spot: Reserved Row ${best.primaryRow} (${best.zone}) seat for optimal sound & unobstructed viewing.`;
  } else if (profile.hasHistory && best.matchedPreferredRow) {
    reason = `Matched your past preference for Row ${best.primaryRow} (${best.zone}) with ${
      profile.prefersCenter ? "center-aisle view" : "preferred seating alignment"
    }.`;
  } else if (profile.hasHistory) {
    reason = `Adapted to your viewing history (Rows ${profile.preferredRows
      .slice(0, 2)
      .join("/")}) in the ${best.zone} for optimal screen angle.`;
  } else {
    reason = `AI picked ${best.zone} (Row ${best.primaryRow}) for balanced Dolby acoustics and centered screen alignment.`;
  }

  return {
    recommendedSeats: best.seats,
    alternateOptions: alternates.map((alt) => ({
      seats: alt.seats,
      zone: alt.zone,
      primaryRow: alt.primaryRow,
      score: alt.totalScore,
    })),
    groupSize: effectiveSize,
    requestedGroupSize: safeGroupSize,
    companionType: mode,
    companionLabel: planLabel,
    isContiguous: best.isContiguous,
    zone: best.zone,
    reason,
    preferenceSummary: profile,
    availableCount: availableSeats.length,
  };
};

module.exports = {
  SEAT_ROWS,
  SEAT_COLS,
  parseSeatId,
  extractUserSeatProfile,
  recommendSeats,
};

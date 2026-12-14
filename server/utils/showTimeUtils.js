/**
 * Format a Date object into local YYYY-MM-DD
 */
const formatLocalDate = (dateObj = new Date()) => {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, "0");
  const d = String(dateObj.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

/**
 * Parse a YYYY-MM-DD date string and optional time string (e.g. "07:30 PM" or "19:30")
 * into a local Date instance.
 */
const parseShowDateTime = (dateStr, timeStr = "") => {
  if (!dateStr || typeof dateStr !== "string") return null;
  const dateMatch = dateStr.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!dateMatch) {
    const parsed = new Date(dateStr);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  const year = parseInt(dateMatch[1], 10);
  const month = parseInt(dateMatch[2], 10) - 1;
  const day = parseInt(dateMatch[3], 10);

  if (!timeStr || typeof timeStr !== "string" || !timeStr.trim()) {
    return new Date(year, month, day, 23, 59, 59, 999);
  }

  const cleanTime = timeStr.trim().toUpperCase();
  const ampmMatch = cleanTime.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/);
  if (ampmMatch) {
    let hours = parseInt(ampmMatch[1], 10);
    const minutes = parseInt(ampmMatch[2], 10);
    const meridiem = ampmMatch[3];
    if (meridiem === "PM" && hours !== 12) hours += 12;
    if (meridiem === "AM" && hours === 12) hours = 0;
    return new Date(year, month, day, hours, minutes, 0, 0);
  }

  const h24Match = cleanTime.match(/^(\d{1,2}):(\d{2})$/);
  if (h24Match) {
    const hours = parseInt(h24Match[1], 10);
    const minutes = parseInt(h24Match[2], 10);
    return new Date(year, month, day, hours, minutes, 0, 0);
  }

  return new Date(year, month, day, 23, 59, 59, 999);
};

/**
 * Check whether a show or booking date/time is strictly in the future.
 */
const isShowInFuture = (dateStr, timeStr = "", now = new Date()) => {
  const showDt = parseShowDateTime(dateStr, timeStr);
  if (!showDt) return true;
  return showDt.getTime() > now.getTime();
};

/**
 * Check whether a confirmed booking's date/showtime has already passed.
 */
const isShowCompleted = (dateStr, timeStr = "", now = new Date()) => {
  const showDt = parseShowDateTime(dateStr, timeStr);
  if (!showDt) return false;
  return showDt.getTime() <= now.getTime();
};

module.exports = {
  formatLocalDate,
  parseShowDateTime,
  isShowInFuture,
  isShowCompleted,
};

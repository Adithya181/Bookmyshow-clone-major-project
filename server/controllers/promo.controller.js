const PROMO_CATALOG = [
  {
    code: "BMS50",
    title: "Flat ₹50 Off Tickets",
    description: "Flat ₹50 off on movie tickets (min. ticket value ₹300)",
    type: "flat",
    value: 50,
    maxDiscount: 50,
    minAmount: 300,
    target: "tickets",
  },
  {
    code: "MOVIE20",
    title: "20% Off Movie Tickets",
    description: "Get 20% off on ticket subtotal up to ₹150",
    type: "percent",
    value: 20,
    maxDiscount: 150,
    minAmount: 200,
    target: "tickets",
  },
  {
    code: "SNACK30",
    title: "30% Off Cinema Snacks",
    description: "Save 30% on F&B pre-booking up to ₹100",
    type: "percent",
    value: 30,
    maxDiscount: 100,
    minAmount: 100,
    target: "food",
  },
  {
    code: "WEEKEND100",
    title: "₹100 Off Combo Order",
    description: "Flat ₹100 off on total order of ₹600 or more",
    type: "flat",
    value: 100,
    maxDiscount: 100,
    minAmount: 600,
    target: "total",
  },
];

/**
 * GET /api/promos
 * Return available promo codes for display in checkout
 */
const getPromos = (req, res) => {
  return res.status(200).json({
    success: true,
    promos: PROMO_CATALOG,
  });
};

/**
 * POST /api/promos/validate
 * Validate a promo code against ticketAmount & foodAmount
 */
const validatePromo = (req, res) => {
  const { code, ticketAmount = 0, foodAmount = 0 } = req.body || {};

  if (!code || typeof code !== "string" || !code.trim()) {
    return res.status(400).json({
      success: false,
      valid: false,
      message: "Please enter a promo code.",
    });
  }

  const normalized = code.trim().toUpperCase();
  const promo = PROMO_CATALOG.find((p) => p.code === normalized);

  if (!promo) {
    return res.status(404).json({
      success: false,
      valid: false,
      message: `Promo code "${normalized}" is invalid or expired.`,
    });
  }

  const tickets = Math.max(0, Number(ticketAmount) || 0);
  const food = Math.max(0, Number(foodAmount) || 0);
  const total = tickets + food;

  let applicableBase = total;
  if (promo.target === "tickets") applicableBase = tickets;
  if (promo.target === "food") applicableBase = food;

  if (promo.target === "food" && food <= 0) {
    return res.status(400).json({
      success: false,
      valid: false,
      message: "Add at least one snack or beverage item to apply SNACK30.",
    });
  }

  if (applicableBase < promo.minAmount) {
    return res.status(400).json({
      success: false,
      valid: false,
      message: `Minimum ${
        promo.target === "food"
          ? "food"
          : promo.target === "tickets"
          ? "ticket"
          : "order"
      } amount of ₹${promo.minAmount} required for ${promo.code}.`,
    });
  }

  let rawDiscount =
    promo.type === "percent"
      ? Math.round((applicableBase * promo.value) / 100)
      : promo.value;

  const discountAmount = Math.min(rawDiscount, promo.maxDiscount, total);
  const finalTotal = Math.max(0, total - discountAmount);

  return res.status(200).json({
    success: true,
    valid: true,
    promo: {
      code: promo.code,
      title: promo.title,
      description: promo.description,
      target: promo.target,
    },
    discountAmount,
    originalTotal: total,
    finalTotal,
    message: `Promo ${promo.code} applied! You saved ₹${discountAmount}.`,
  });
};

module.exports = {
  getPromos,
  validatePromo,
};

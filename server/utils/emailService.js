const nodemailer = require("nodemailer");

let cachedTransporter = null;
let cachedMode = "uninitialized";

/**
 * Create or reuse a Nodemailer transporter.
 * - Uses real SMTP when SMTP_HOST/SMTP_USER/SMTP_PASS are set in server/.env.
 * - Otherwise falls back to a safe JSON transport (never crashes local/offline demos).
 */
const getTransporter = async () => {
  if (cachedTransporter) {
    return { transporter: cachedTransporter, mode: cachedMode };
  }

  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;

  if (SMTP_HOST && SMTP_USER && SMTP_PASS) {
    cachedTransporter = nodemailer.createTransport({
      host: SMTP_HOST,
      port: Number(SMTP_PORT) || 587,
      secure: Number(SMTP_PORT) === 465,
      auth: {
        user: SMTP_USER,
        pass: SMTP_PASS,
      },
    });
    cachedMode = "smtp";
    return { transporter: cachedTransporter, mode: cachedMode };
  }

  // Try Ethereal test SMTP so user gets a real clickable preview URL in browser
  try {
    const testAccount = await Promise.race([
      nodemailer.createTestAccount(),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error("Ethereal timeout")), 8000)
      ),
    ]);
    cachedTransporter = nodemailer.createTransport({
      host: "smtp.ethereal.email",
      port: 587,
      secure: false,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass,
      },
    });
    cachedMode = "ethereal";
    return { transporter: cachedTransporter, mode: cachedMode };
  } catch (etherealErr) {
    // Do NOT permanently cache preview fallback so transient network issues recover automatically
    const previewTransporter = nodemailer.createTransport({
      jsonTransport: true,
    });
    return { transporter: previewTransporter, mode: "preview" };
  }
};

/**
 * Send mail with automatic cache reset & single retry if a cached Ethereal account expires
 */
const sendWithRetry = async (mailOptions) => {
  const { transporter, mode } = await getTransporter();
  try {
    const info = await transporter.sendMail(mailOptions);
    return { info, mode };
  } catch (err) {
    if (mode === "ethereal") {
      cachedTransporter = null;
      cachedMode = "uninitialized";
      const retry = await getTransporter();
      const info = await retry.transporter.sendMail(mailOptions);
      return { info, mode: retry.mode };
    }
    throw err;
  }
};

const formatBookingRef = (id) =>
  `#BMS-${String(id || "00000000").slice(-8).toUpperCase()}`;

/**
 * Send booking confirmation email via Nodemailer
 */
const sendBookingConfirmationEmail = async ({
  to,
  userName = "Movie Buff",
  booking,
  foodOrder = null,
}) => {
  if (!to || typeof to !== "string" || !to.includes("@")) {
    return {
      sent: false,
      skipped: true,
      reason: "No valid recipient email address for this user.",
    };
  }

  try {
    const ref = formatBookingRef(booking?._id);
    const seatsStr = Array.isArray(booking?.seats)
      ? booking.seats.join(", ")
      : "N/A";
    const fromAddr =
      process.env.SMTP_FROM || '"BookMyShow Clone" <tickets@bookmyshow-clone.local>';

    const foodHtml =
      foodOrder && Array.isArray(foodOrder.items) && foodOrder.items.length > 0
        ? `<p><strong>Pre-booked Snacks:</strong> ${foodOrder.items
            .map((i) => `${i.name} × ${i.quantity}`)
            .join(", ")} (₹${foodOrder.totalAmount})</p>`
        : "";

    const discountHtml =
      booking?.discountAmount > 0
        ? `<p style="color:#15803d;"><strong>Promo Applied (${booking.promoCode}):</strong> -₹${booking.discountAmount}</p>`
        : "";

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 10px; overflow: hidden;">
        <div style="background: #dc2626; color: #fff; padding: 16px 24px;">
          <h2 style="margin: 0;">Booking Confirmed! 🎟️</h2>
          <p style="margin: 4px 0 0; font-size: 13px;">Reference: ${ref}</p>
        </div>
        <div style="padding: 20px 24px; color: #1f2937; font-size: 14px; line-height: 1.6;">
          <p>Hi ${userName},</p>
          <p>Your movie tickets are confirmed. Show this email at the theatre entrance.</p>
          <div style="background: #f9fafb; padding: 14px; border-radius: 8px; border: 1px solid #e5e7eb;">
            <p style="margin: 0 0 6px;"><strong>Movie:</strong> ${booking?.movieTitle}</p>
            <p style="margin: 0 0 6px;"><strong>Theatre:</strong> ${booking?.theatre}</p>
            <p style="margin: 0 0 6px;"><strong>Date & Time:</strong> ${booking?.date} at ${booking?.time || booking?.showtime}</p>
            <p style="margin: 0 0 6px;"><strong>Seats:</strong> ${seatsStr}</p>
            ${foodHtml}
            ${discountHtml}
            <p style="margin: 8px 0 0; font-size: 16px;"><strong>Total Paid:</strong> ₹${booking?.totalAmount}</p>
          </div>
          <p style="margin-top: 16px; font-size: 12px; color: #6b7280;">Enjoy your show! — BookMyShow Clone</p>
        </div>
      </div>
    `;

    const { info, mode } = await sendWithRetry({
      from: fromAddr,
      to,
      subject: `🎟️ Ticket Confirmed: ${booking?.movieTitle} (${ref})`,
      text: `Hi ${userName}, your booking ${ref} for ${booking?.movieTitle} at ${booking?.theatre} on ${booking?.date} ${booking?.time || booking?.showtime} (Seats: ${seatsStr}) is confirmed. Total Paid: ₹${booking?.totalAmount}.`,
      html,
    });

    console.log(
      `[EmailService:${mode}] Booking confirmation sent to ${to} (${ref}) | messageId=${info.messageId}`
    );

    return {
      sent: true,
      mode,
      to,
      messageId: info.messageId,
      previewUrl: nodemailer.getTestMessageUrl(info) || null,
    };
  } catch (err) {
    console.warn("[EmailService] Confirmation email error:", err.message);
    return {
      sent: false,
      error: err.message,
    };
  }
};

/**
 * Send booking cancellation & refund receipt email via Nodemailer
 */
const sendBookingCancellationEmail = async ({
  to,
  userName = "Movie Buff",
  booking,
}) => {
  if (!to || typeof to !== "string" || !to.includes("@")) {
    return {
      sent: false,
      skipped: true,
      reason: "No valid recipient email address for this user.",
    };
  }

  try {
    const ref = formatBookingRef(booking?._id);
    const seatsStr = Array.isArray(booking?.seats)
      ? booking.seats.join(", ")
      : "N/A";
    const fromAddr =
      process.env.SMTP_FROM || '"BookMyShow Clone" <tickets@bookmyshow-clone.local>';

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 10px; overflow: hidden;">
        <div style="background: #374151; color: #fff; padding: 16px 24px;">
          <h2 style="margin: 0;">Booking Cancelled & Refund Initiated</h2>
          <p style="margin: 4px 0 0; font-size: 13px;">Reference: ${ref}</p>
        </div>
        <div style="padding: 20px 24px; color: #1f2937; font-size: 14px; line-height: 1.6;">
          <p>Hi ${userName},</p>
          <p>Your booking has been cancelled and the seats have been released.</p>
          <div style="background: #f9fafb; padding: 14px; border-radius: 8px; border: 1px solid #e5e7eb;">
            <p style="margin: 0 0 6px;"><strong>Movie:</strong> ${booking?.movieTitle}</p>
            <p style="margin: 0 0 6px;"><strong>Theatre:</strong> ${booking?.theatre}</p>
            <p style="margin: 0 0 6px;"><strong>Showtime:</strong> ${booking?.date} at ${booking?.time || booking?.showtime}</p>
            <p style="margin: 0 0 6px;"><strong>Released Seats:</strong> ${seatsStr}</p>
            <p style="margin: 8px 0 0; font-size: 16px; color: #15803d;"><strong>Refund Amount:</strong> ₹${booking?.totalAmount}</p>
          </div>
          <p style="margin-top: 16px; font-size: 12px; color: #6b7280;">Refunds are processed back to your original payment method within 3-5 business days.</p>
        </div>
      </div>
    `;

    const { info, mode } = await sendWithRetry({
      from: fromAddr,
      to,
      subject: `Cancellation Receipt: ${booking?.movieTitle} (${ref})`,
      text: `Hi ${userName}, your booking ${ref} for ${booking?.movieTitle} (Seats: ${seatsStr}) has been cancelled. Refund of ₹${booking?.totalAmount} has been initiated.`,
      html,
    });

    console.log(
      `[EmailService:${mode}] Cancellation receipt sent to ${to} (${ref}) | messageId=${info.messageId}`
    );

    return {
      sent: true,
      mode,
      to,
      messageId: info.messageId,
      previewUrl: nodemailer.getTestMessageUrl(info) || null,
    };
  } catch (err) {
    console.warn("[EmailService] Cancellation email error:", err.message);
    return {
      sent: false,
      error: err.message,
    };
  }
};

module.exports = {
  sendBookingConfirmationEmail,
  sendBookingCancellationEmail,
  warmUpEmailTransporter: () => getTransporter().catch(() => {}),
};

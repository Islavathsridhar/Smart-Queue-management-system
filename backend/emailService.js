const nodemailer = require("nodemailer");

// ─────────────────────────────────────────────────────────
//  CONFIGURE YOUR GMAIL CREDENTIALS HERE
//  You need a Gmail "App Password" (not your regular password).
//  Generate one at: https://myaccount.google.com/apppasswords
// ─────────────────────────────────────────────────────────
const SENDER_EMAIL = "your-email@gmail.com";       // ← Replace with your Gmail
const SENDER_PASSWORD = "your-app-password";        // ← Replace with your App Password

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: SENDER_EMAIL,
    pass: SENDER_PASSWORD,
  },
});

/**
 * Send an email when a new token is generated.
 */
async function sendTokenGeneratedEmail(toEmail, tokenNumber, position) {
  const mailOptions = {
    from: `"QueueFlow" <${SENDER_EMAIL}>`,
    to: toEmail,
    subject: `🎟️ Token #${tokenNumber} Generated — QueueFlow`,
    html: `
      <div style="font-family:'Segoe UI',Arial,sans-serif;max-width:520px;margin:auto;border:1px solid #e0e0e0;border-radius:12px;overflow:hidden">
        <div style="background:linear-gradient(135deg,#6366f1,#8b5cf6);padding:28px;text-align:center">
          <h1 style="color:#fff;margin:0;font-size:28px">🎟️ Token Generated</h1>
        </div>
        <div style="padding:28px;text-align:center">
          <p style="color:#555;font-size:15px;margin:0 0 20px">Your token has been created successfully!</p>
          <div style="background:#f4f3ff;border-radius:10px;padding:20px;margin-bottom:20px">
            <p style="color:#888;font-size:13px;margin:0 0 4px">TOKEN NUMBER</p>
            <p style="color:#6366f1;font-size:42px;font-weight:700;margin:0">#${tokenNumber}</p>
          </div>
          <div style="background:#fafafa;border-radius:10px;padding:16px;margin-bottom:20px">
            <p style="color:#888;font-size:13px;margin:0 0 4px">YOUR POSITION</p>
            <p style="color:#333;font-size:22px;font-weight:600;margin:0">${position} in queue</p>
            <p style="color:#888;font-size:13px;margin:6px 0 0">Estimated wait: ~${(position - 1) * 5} mins</p>
          </div>
          <p style="color:#999;font-size:12px;margin:20px 0 0">We'll notify you when your turn is approaching.</p>
        </div>
      </div>
    `,
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`✉️  Token-generated email sent to ${toEmail}`);
  } catch (err) {
    console.error(`❌ Failed to send token email to ${toEmail}:`, err.message);
  }
}

/**
 * Send an email when the user's turn is approaching (≤2 positions away).
 */
async function sendTurnApproachingEmail(toEmail, tokenNumber, positionsAway) {
  const urgency = positionsAway === 1 ? "You're NEXT!" : `Only ${positionsAway} people ahead`;

  const mailOptions = {
    from: `"QueueFlow" <${SENDER_EMAIL}>`,
    to: toEmail,
    subject: `⚡ Your Turn is Near — Token #${tokenNumber}`,
    html: `
      <div style="font-family:'Segoe UI',Arial,sans-serif;max-width:520px;margin:auto;border:1px solid #e0e0e0;border-radius:12px;overflow:hidden">
        <div style="background:linear-gradient(135deg,#f59e0b,#ef4444);padding:28px;text-align:center">
          <h1 style="color:#fff;margin:0;font-size:28px">⚡ Your Turn is Near!</h1>
        </div>
        <div style="padding:28px;text-align:center">
          <p style="color:#555;font-size:16px;margin:0 0 20px;font-weight:600">${urgency}</p>
          <div style="background:#fff7ed;border-radius:10px;padding:20px;margin-bottom:20px;border:2px solid #f59e0b">
            <p style="color:#888;font-size:13px;margin:0 0 4px">YOUR TOKEN</p>
            <p style="color:#ef4444;font-size:42px;font-weight:700;margin:0">#${tokenNumber}</p>
          </div>
          <p style="color:#333;font-size:15px;margin:0 0 6px">🏃 Please head to the counter now!</p>
          <p style="color:#999;font-size:12px;margin:12px 0 0">Make sure you're ready when your number is called.</p>
        </div>
      </div>
    `,
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`⚡ Turn-approaching email sent to ${toEmail}`);
  } catch (err) {
    console.error(`❌ Failed to send turn-approaching email to ${toEmail}:`, err.message);
  }
}

module.exports = { sendTokenGeneratedEmail, sendTurnApproachingEmail };

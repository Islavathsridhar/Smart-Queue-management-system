const nodemailer = require("nodemailer");

// Gmail credentials (App Password)
const SENDER_EMAIL = "sridharislavath8@gmail.com";
const SENDER_PASSWORD = "ceyb redp npwc tagf";

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: SENDER_EMAIL,
    pass: SENDER_PASSWORD,
  },
});

/**
 * Send email when a new token is generated
 */
async function sendTokenGeneratedEmail(toEmail, tokenNumber, serviceType, position) {
  const mailOptions = {
    from: `"QueueFlow" <${SENDER_EMAIL}>`,
    to: toEmail,
    subject: `🎟️ Token #${tokenNumber} Generated — QueueFlow`,
    html: `
      <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 480px; margin: 0 auto; background: linear-gradient(135deg, #0f0c29, #302b63); border-radius: 16px; overflow: hidden;">
        <div style="padding: 40px 32px; text-align: center;">
          <h1 style="color: #f0eef6; font-size: 24px; margin-bottom: 8px;">Token Generated! 🎟️</h1>
          <p style="color: rgba(240,238,246,0.6); font-size: 14px; margin-bottom: 32px;">
            Your token has been successfully generated on QueueFlow.
          </p>
          <div style="background: rgba(124,92,252,0.15); border: 1px solid rgba(124,92,252,0.3); border-radius: 12px; padding: 24px; margin-bottom: 20px;">
            <span style="font-size: 14px; color: rgba(240,238,246,0.5); text-transform: uppercase; letter-spacing: 2px;">Your Token</span><br>
            <span style="font-size: 48px; font-weight: 700; color: #9b82fc;">#${tokenNumber}</span>
          </div>
          <div style="display: flex; justify-content: center; gap: 16px; margin-bottom: 24px;">
            <div style="background: rgba(255,255,255,0.06); border-radius: 10px; padding: 14px 20px; flex: 1;">
              <span style="font-size: 12px; color: rgba(240,238,246,0.4); text-transform: uppercase;">Service</span><br>
              <span style="font-size: 16px; font-weight: 600; color: #f0eef6;">${serviceType}</span>
            </div>
            <div style="background: rgba(255,255,255,0.06); border-radius: 10px; padding: 14px 20px; flex: 1;">
              <span style="font-size: 12px; color: rgba(240,238,246,0.4); text-transform: uppercase;">Position</span><br>
              <span style="font-size: 16px; font-weight: 600; color: #f0eef6;">#${position}</span>
            </div>
          </div>
          <p style="color: rgba(240,238,246,0.5); font-size: 13px;">
            ⏳ Estimated wait: ~${(position - 1) * 5} minutes<br>
            We'll notify you when your turn is approaching!
          </p>
        </div>
        <div style="background: rgba(255,255,255,0.05); padding: 16px 32px; text-align: center;">
          <p style="color: rgba(240,238,246,0.3); font-size: 11px; margin: 0;">© QueueFlow — Smart Queue Management</p>
        </div>
      </div>
    `,
  };

  return transporter.sendMail(mailOptions);
}

/**
 * Send email when user's turn is approaching (1-2 positions away)
 */
async function sendTurnApproachingEmail(toEmail, tokenNumber, positionsAway) {
  const mailOptions = {
    from: `"QueueFlow" <${SENDER_EMAIL}>`,
    to: toEmail,
    subject: `⚡ Your Turn is Almost Here — Token #${tokenNumber}`,
    html: `
      <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 480px; margin: 0 auto; background: linear-gradient(135deg, #0f0c29, #302b63); border-radius: 16px; overflow: hidden;">
        <div style="padding: 40px 32px; text-align: center;">
          <h1 style="color: #43e97b; font-size: 24px; margin-bottom: 8px;">⚡ Almost Your Turn!</h1>
          <p style="color: rgba(240,238,246,0.6); font-size: 14px; margin-bottom: 32px;">
            Get ready — you are <strong style="color: #43e97b;">${positionsAway}</strong> position${positionsAway > 1 ? 's' : ''} away from being served!
          </p>
          <div style="background: rgba(67,233,123,0.1); border: 1px solid rgba(67,233,123,0.3); border-radius: 12px; padding: 24px; margin-bottom: 24px;">
            <span style="font-size: 14px; color: rgba(240,238,246,0.5); text-transform: uppercase; letter-spacing: 2px;">Your Token</span><br>
            <span style="font-size: 48px; font-weight: 700; color: #43e97b;">#${tokenNumber}</span>
          </div>
          <div style="background: rgba(255,193,7,0.1); border: 1px solid rgba(255,193,7,0.3); border-radius: 10px; padding: 16px; margin-bottom: 16px;">
            <span style="color: #ffc107; font-size: 15px; font-weight: 600;">
              🏃 Please head to the counter now!
            </span>
          </div>
          <p style="color: rgba(240,238,246,0.4); font-size: 12px;">
            Make sure you're nearby so you don't miss your turn.
          </p>
        </div>
        <div style="background: rgba(255,255,255,0.05); padding: 16px 32px; text-align: center;">
          <p style="color: rgba(240,238,246,0.3); font-size: 11px; margin: 0;">© QueueFlow — Smart Queue Management</p>
        </div>
      </div>
    `,
  };

  return transporter.sendMail(mailOptions);
}

module.exports = { sendTokenGeneratedEmail, sendTurnApproachingEmail };

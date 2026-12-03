import nodemailer from 'nodemailer';

let cachedTransporter = null;

function createTransporter() {
  if (cachedTransporter) return cachedTransporter;

  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const host = process.env.SMTP_HOST;
  const service = process.env.SMTP_SERVICE;

  if (service && user && pass) {
    cachedTransporter = nodemailer.createTransport({
      service,
      auth: { user, pass },
    });
    return cachedTransporter;
  }

  if (host && user && pass) {
    const port = Number(process.env.SMTP_PORT || 587);
    cachedTransporter = nodemailer.createTransport({
      host,
      port,
      secure: process.env.SMTP_SECURE === 'true' || port === 465,
      auth: { user, pass },
    });
    return cachedTransporter;
  }

  // Fallback dev/test transport using Nodemailer's jsonTransport when SMTP creds are not set
  cachedTransporter = nodemailer.createTransport({ jsonTransport: true });
  return cachedTransporter;
}

export function isSmtpConfigured() {
  return Boolean(
    process.env.SMTP_USER &&
      process.env.SMTP_PASS &&
      (process.env.SMTP_HOST || process.env.SMTP_SERVICE)
  );
}

/**
 * Sends a 6-digit OTP verification or password-reset email via Nodemailer.
 */
export async function sendOtpEmail({ to, name, otp, purpose = 'register' }) {
  const transporter = createTransporter();
  const from = process.env.SMTP_FROM || process.env.SMTP_USER || 'no-reply@malabarcounter.in';
  const isReset = purpose === 'reset';

  const subject = isReset
    ? 'Malabar Counter — Password Reset Code'
    : 'Malabar Counter — Verify Your Email Address';

  const greetingName = name ? ` ${name}` : '';
  const text = [
    `Hello${greetingName},`,
    '',
    isReset
      ? `Use this 6-digit OTP to reset your Malabar Counter password: ${otp}`
      : `Use this 6-digit OTP to verify your Malabar Counter account: ${otp}`,
    '',
    'This code expires in 10 minutes. If you did not request this, you can safely ignore this email.',
    '',
    '— Malabar Counter Kitchen Pass',
  ].join('\n');

  const html = `
    <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto; border: 1px solid #5C4E4E; background: #D1D0D0; color: #000000; padding: 24px;">
      <h2 style="margin: 0 0 12px; text-transform: uppercase; letter-spacing: 0.04em;">Malabar Counter</h2>
      <p style="margin: 0 0 16px;">Hello${greetingName},</p>
      <p style="margin: 0 0 16px;">
        ${
          isReset
            ? 'Use the verification code below to reset your account password:'
            : 'Use the verification code below to verify your email and activate your diner account:'
        }
      </p>
      <div style="background: #000000; color: #D1D0D0; font-family: monospace; font-size: 28px; font-weight: 700; letter-spacing: 8px; text-align: center; padding: 14px 16px; margin-bottom: 16px;">
        ${otp}
      </div>
      <p style="margin: 0; font-size: 12px; color: #5C4E4E;">
        This code expires in 10 minutes. Pay at the counter on pickup.
      </p>
    </div>
  `;

  const info = await transporter.sendMail({
    from,
    to,
    subject,
    text,
    html,
  });

  if (!isSmtpConfigured() && process.env.NODE_ENV !== 'test') {
    console.info(`[Nodemailer Dev Preview] OTP for ${to} (${purpose}): ${otp}`);
  }

  return {
    messageId: info.messageId,
    deliveryMode: isSmtpConfigured() ? 'smtp' : 'dev-preview',
  };
}


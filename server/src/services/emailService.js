const nodemailer = require('nodemailer');
const env = require('../config/env');

const isSmtpConfigured = Boolean(
  env.smtp.host &&
    env.smtp.user &&
    env.smtp.pass &&
    !env.smtp.user.startsWith('your_')
);

let transporter = null;

if (isSmtpConfigured) {
  transporter = nodemailer.createTransport({
    host: env.smtp.host,
    port: env.smtp.port,
    secure: env.smtp.port === 465,
    auth: {
      user: env.smtp.user,
      pass: env.smtp.pass,
    },
  });
}

const sendEmail = async ({ to, subject, html, text }) => {
  if (!to) return { delivered: false, reason: 'Missing recipient' };

  if (env.nodeEnv === 'test') {
    return { delivered: true, mode: 'test-stub', to, subject };
  }

  if (!transporter) {
    console.info(`[EmailDevFallback] To: ${to} | Subject: ${subject}`);
    return { delivered: true, mode: 'console-fallback', to, subject };
  }

  const info = await transporter.sendMail({
    from: env.smtp.from,
    to,
    subject,
    html,
    text,
  });

  return { delivered: true, mode: 'smtp', messageId: info.messageId };
};

module.exports = { sendEmail, isSmtpConfigured };

// services/emailService.js
const nodemailer = require('nodemailer');
const path = require('path');
require('dotenv').config();

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.GMAIL_USER,
    pass: process.env.GMAIL_PASS
  }
});

function getResetEmailTemplate({ username, resetLink, expiryMinutes }) {
  return `
    <div style="font-family: Arial, sans-serif; max-width: 480px; margin: auto; border: 1px solid #eee; padding: 24px;">
      <h2 style="color: #1976d2;">Reset Password Request</h2>
      <p>Hi${username ? ' ' + username : ''},</p>
      <p>We received a request to reset your password. Click the button below to reset your password. This link will expire in <b>${expiryMinutes} minutes</b>.</p>
      <a href="${resetLink}" style="display: inline-block; background: #1976d2; color: #fff; padding: 12px 24px; border-radius: 4px; text-decoration: none; font-size: 16px;">Reset Password</a>
      <p style="margin-top: 24px; color: #888; font-size: 13px;">If you did not request this, please ignore this email.<br>For your security, this link can only be used once.</p>
      <hr style="margin: 24px 0;">
      <p style="font-size: 12px; color: #aaa;">If you have any questions, contact support.<br>&copy; ${new Date().getFullYear()} Your Company</p>
    </div>
  `;
}

async function sendResetPasswordEmail({ to, username, resetLink, expiryMinutes = 60 }) {
  const mailOptions = {
    from: `No Reply <${process.env.GMAIL_USER}>`,
    to,
    subject: 'Reset Password Request',
    html: getResetEmailTemplate({ username, resetLink, expiryMinutes })
  };
  return transporter.sendMail(mailOptions);
}

module.exports = {
  sendResetPasswordEmail
};

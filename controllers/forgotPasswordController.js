// controllers/forgotPasswordController.js
const User = require('../models/User');
const ResetToken = require('../models/ResetToken');
const { sendResetPasswordEmail } = require('../services/emailService');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const BASE_URL = process.env.BASE_URL || 'http://localhost:5000';

exports.requestReset = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ message: 'Email is required.' });
    const user = await User.findByEmail(email);
    if (!user) return res.status(200).json({ message: 'If the email is registered, a reset link has been sent.' });

    // Generate token
    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 60 minutes

    // Remove old tokens
    await ResetToken.deleteByEmail(email);
    await ResetToken.create({ email, token, expiresAt });

    // Send email
    const resetLink = `${BASE_URL}/reset-password?token=${token}&email=${encodeURIComponent(email)}`;
    await sendResetPasswordEmail({ to: email, username: user.name, resetLink });
    return res.status(200).json({ message: 'If the email is registered, a reset link has been sent.' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Internal server error.' });
  }
};

exports.resetPassword = async (req, res) => {
  try {
    const { email, token, password } = req.body;
    if (!email || !token || !password) return res.status(400).json({ message: 'All fields are required.' });
    const record = await ResetToken.validateToken(email, token);
    if (!record) return res.status(400).json({ message: 'Invalid or expired token.' });
    const user = await User.findByEmail(email);
    if (!user) return res.status(400).json({ message: 'User not found.' });
    const hashed = await bcrypt.hash(password, 10);
    await require('../config/database').query('UPDATE users SET password = ? WHERE email = ?', [hashed, email]);
    await ResetToken.markUsed(record.id);
    return res.status(200).json({ message: 'Password has been reset successfully.' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Internal server error.' });
  }
};

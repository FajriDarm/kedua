// models/ResetToken.js
const pool = require('../config/database');
const crypto = require('crypto');

class ResetToken {
  // Simpan token baru
  static async create({ email, token, expiresAt }) {
    const tokenHash = ResetToken.hashToken(token);
    await pool.query(
      'INSERT INTO reset_tokens (email, token_hash, expires_at, is_used, created_at) VALUES (?, ?, ?, 0, NOW())',
      [email, tokenHash, expiresAt]
    );
  }

  // Hapus semua token lama user
  static async deleteByEmail(email) {
    await pool.query('DELETE FROM reset_tokens WHERE email = ?', [email]);
  }

  // Validasi token
  static async validateToken(email, token) {
    const tokenHash = ResetToken.hashToken(token);
    const [rows] = await pool.query(
      'SELECT * FROM reset_tokens WHERE email = ? AND token_hash = ? AND is_used = 0 AND expires_at > NOW() LIMIT 1',
      [email, tokenHash]
    );
    return rows.length > 0 ? rows[0] : null;
  }

  // Tandai token sudah dipakai
  static async markUsed(id) {
    await pool.query('UPDATE reset_tokens SET is_used = 1 WHERE id = ?', [id]);
  }

  static hashToken(token) {
    return crypto.createHash('sha256').update(token).digest('hex');
  }
}

module.exports = ResetToken;
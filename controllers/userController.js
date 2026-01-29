const User = require("../models/User");

class UserController {
  // Get user profile page
  static async getProfilePage(req, res) {
    try {
      const userId = req.user.id;
      const user = await User.getProfileById(userId);
      
      if (!user) {
        return res.status(404).render('error', {
          message: 'User tidak ditemukan'
        });
      }

      res.render('profile', {
        title: 'Profile Saya - Affillink',
        user: user,
        name: user.name,
        success: req.query.success,
        error: req.query.error
      });
    } catch (error) {
      console.error('Get profile page error:', error);
      res.status(500).render('error', {
        message: 'Terjadi kesalahan saat memuat profile'
      });
    }
  }

  // Get settings page
  static async getSettingsPage(req, res) {
    try {
      const userId = req.user.id;
      const user = await User.getProfileById(userId);
      
      if (!user) {
        return res.status(404).render('error', {
          message: 'User tidak ditemukan'
        });
      }

      res.render('settings', {
        title: 'Pengaturan - Affillink',
        user: user,
        name: user.name,
        success: req.query.success,
        error: req.query.error
      });
    } catch (error) {
      console.error('Get settings page error:', error);
      res.status(500).render('error', {
        message: 'Terjadi kesalahan saat memuat pengaturan'
      });
    }
  }

  // Update profile
  static async updateProfile(req, res) {
    try {
      const userId = req.user.id;
      const { name, email, phone, bank_name, bank_account, bank_account_name } = req.body;

      // Validasi input
      if (!name || !email) {
        return res.status(400).json({
          success: false,
          message: 'Nama dan email harus diisi'
        });
      }

      // Validasi format email
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        return res.status(400).json({
          success: false,
          message: 'Format email tidak valid'
        });
      }

      // Cek apakah email sudah digunakan user lain
      const emailExists = await User.emailExistsForOther(email, userId);
      if (emailExists) {
        return res.status(400).json({
          success: false,
          message: 'Email sudah digunakan oleh user lain'
        });
      }

      // Update profile
      const result = await User.updateProfile(userId, {
        name,
        email,
        phone: phone || null,
        bank_name: bank_name || null,
        bank_account: bank_account || null,
        bank_account_name: bank_account_name || null
      });

      // Determine if this request expects HTML (form submission) or JSON (API)
      const wantsHtml = req.accepts && req.accepts('html') && !req.is('application/json');

      if (wantsHtml) {
        return res.redirect('/profile?success=Profile berhasil diperbarui');
      }

      return res.status(200).json({
        success: true,
        message: 'Profile berhasil diperbarui'
      });
    } catch (error) {
      console.error('Update profile error:', error);
      const wantsHtml = req.accepts && req.accepts('html') && !req.is('application/json');
      
      if (wantsHtml) {
        return res.redirect('/profile?error=' + encodeURIComponent(error.message));
      }
      
      return res.status(500).json({
        success: false,
        message: 'Terjadi kesalahan saat mengupdate profile',
        error: error.message
      });
    }
  }

  // Change password
  static async changePassword(req, res) {
    try {
      const userId = req.user.id;
      const { current_password, new_password, confirm_password } = req.body;

      // Validasi input
      if (!current_password || !new_password || !confirm_password) {
        return res.status(400).json({
          success: false,
          message: 'Semua field harus diisi'
        });
      }

      // Validasi password minimal 8 karakter
      if (new_password.length < 8) {
        return res.status(400).json({
          success: false,
          message: 'Password baru minimal 8 karakter'
        });
      }

      // Validasi password dan confirm password sama
      if (new_password !== confirm_password) {
        return res.status(400).json({
          success: false,
          message: 'Password baru dan konfirmasi password tidak sama'
        });
      }

      // Validasi password tidak sama dengan password lama
      if (current_password === new_password) {
        return res.status(400).json({
          success: false,
          message: 'Password baru tidak boleh sama dengan password lama'
        });
      }

      // Change password
      const result = await User.changePassword(userId, current_password, new_password);

      if (!result.success) {
        return res.status(400).json({
          success: false,
          message: result.message
        });
      }

      // Determine if this request expects HTML (form submission) or JSON (API)
      const wantsHtml = req.accepts && req.accepts('html') && !req.is('application/json');

      if (wantsHtml) {
        return res.redirect('/settings?success=Password berhasil diubah');
      }

      return res.status(200).json({
        success: true,
        message: 'Password berhasil diubah'
      });
    } catch (error) {
      console.error('Change password error:', error);
      const wantsHtml = req.accepts && req.accepts('html') && !req.is('application/json');
      
      if (wantsHtml) {
        return res.redirect('/settings?error=' + encodeURIComponent(error.message));
      }
      
      return res.status(500).json({
        success: false,
        message: 'Terjadi kesalahan saat mengubah password',
        error: error.message
      });
    }
  }

  // Get profile data (API)
  static async getProfileData(req, res) {
    try {
      const userId = req.user.id;
      const user = await User.getProfileById(userId);
      
      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User tidak ditemukan'
        });
      }

      return res.status(200).json({
        success: true,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          bank_name: user.bank_name,
          bank_account: user.bank_account,
          bank_account_name: user.bank_account_name,
          role: user.role,
          status: user.status,
          commission_rate: user.commission_rate,
          total_commission: user.total_commission,
          total_withdrawn: user.total_withdrawn,
          created_at: user.created_at
        }
      });
    } catch (error) {
      console.error('Get profile data error:', error);
      return res.status(500).json({
        success: false,
        message: 'Terjadi kesalahan di server',
        error: error.message
      });
    }
  }
}

module.exports = UserController;

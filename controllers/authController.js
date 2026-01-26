const User = require("../models/User");
const jwt = require("jsonwebtoken");

class AuthController {
  // Register user baru
  static async register(req, res) {
    try {
      const { name, email, password, confirmPassword } = req.body;

      // Validasi input
      if (!name || !email || !password || !confirmPassword) {
        return res.status(400).json({
          success: false,
          message: "Semua field harus diisi",
        });
      }

      // Validasi password minimal 8 karakter
      if (password.length < 8) {
        return res.status(400).json({
          success: false,
          message: "Password minimal 8 karakter",
        });
      }

      // Validasi password & confirm password sama
      if (password !== confirmPassword) {
        return res.status(400).json({
          success: false,
          message: "Password dan confirm password tidak sama",
        });
      }

      // Validasi format email
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        return res.status(400).json({
          success: false,
          message: "Format email tidak valid",
        });
      }

      // Check if email sudah terdaftar
      const emailExists = await User.emailExists(email);
      if (emailExists) {
        return res.status(400).json({
          success: false,
          message: "Email sudah terdaftar",
        });
      }

      // Create user
      const result = await User.create({
        name,
        email,
        password,
      });

      // Determine if this request expects HTML (form submission) or JSON (API)
      const wantsHtml =
        req.accepts && req.accepts("html") && !req.is("application/json");

      if (wantsHtml) {
        // Redirect to login page with a query param to show success message
        return res.redirect("/login?registered=1");
      }

      return res.status(201).json({
        success: true,
        message: "Register berhasil! Silakan login",
        userId: result.userId,
      });
    } catch (error) {
      console.error("Register error:", error);
      const wantsHtml =
        req.accepts && req.accepts("html") && !req.is("application/json");
      if (wantsHtml) {
        return res.redirect(
          "/register?error=" + encodeURIComponent(error.message),
        );
      }
      return res.status(500).json({
        success: false,
        message: "Terjadi kesalahan di server",
        error: error.message,
      });
    }
  }

  // Login user
  static async login(req, res) {
    try {
      const { email, password } = req.body;

      // Validasi input
      if (!email || !password) {
        return res.status(400).json({
          success: false,
          message: "Email dan password harus diisi",
        });
      }

      // Find user by email
      const user = await User.findByEmail(email);
      if (!user) {
        return res.status(401).json({
          success: false,
          message: "Email atau password salah",
        });
      }

      // Verify password
      const passwordMatch = await User.verifyPassword(password, user.password);
      if (!passwordMatch) {
        return res.status(401).json({
          success: false,
          message: "Email atau password salah",
        });
      }

      // Check user status
      if (user.status !== "active") {
        return res.status(403).json({
          success: false,
          message: "Akun Anda tidak aktif",
        });
      }

      // Generate JWT token (expired 1 hari)
      const token = jwt.sign(
        {
          id: user.id,
          email: user.email,
          role: user.role,
        },
        process.env.JWT_SECRET || "your_secret_key_change_this",
        { expiresIn: "24h" },
      );

      // Determine if this is a form login (HTML) or API (JSON)
      const wantsHtml =
        req.accepts && req.accepts("html") && !req.is("application/json");

      if (wantsHtml) {
        // Set httpOnly cookie and redirect to home/dashboard
        res.cookie("token", token, {
          httpOnly: true,
          maxAge: 24 * 60 * 60 * 1000,
        });
        // Redirect user to role-specific dashboard
        const role = user.role || "";
        if (
          role === "super_admin" ||
          role === "super-admin" ||
          role === "admin"
        ) {
          return res.redirect("/dashboard_admin");
        } else if (role === "sales") {
          return res.redirect("/dashboard_sales");
        } else if (role === "finance") {
          return res.redirect("/dashboard_finance");
        } else if (role === "affiliate") {
          return res.redirect("/dashboard_affiliate");
        } else {
          return res.redirect("/dashboard");
        }
      }

      // Return success response for API clients
      // Also set auth cookie so server-side protected pages (dashboard routes) can read it
      const cookieOptions = {
        httpOnly: true,
        maxAge: 24 * 60 * 60 * 1000, // 1 day
        sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
        secure: process.env.NODE_ENV === 'production',
      };
      res.cookie('token', token, cookieOptions);

      return res.status(200).json({
        success: true,
        message: "Login berhasil",
        token: token,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          roleId: user.role_id,
        },
      });
    } catch (error) {
      console.error("Login error:", error);
      const wantsHtml =
        req.accepts && req.accepts("html") && !req.is("application/json");
      if (wantsHtml) {
        return res.redirect(
          "/login?error=" + encodeURIComponent(error.message),
        );
      }
      return res.status(500).json({
        success: false,
        message: "Terjadi kesalahan di server",
        error: error.message,
      });
    }
  }

  // Get profile user (menggunakan JWT)
  static async getProfile(req, res) {
    try {
      const userId = req.user.id;

      const user = await User.findById(userId);
      if (!user) {
        return res.status(404).json({
          success: false,
          message: "User tidak ditemukan",
        });
      }

      return res.status(200).json({
        success: true,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          status: user.status,
        },
      });
    } catch (error) {
      console.error("Get profile error:", error);
      return res.status(500).json({
        success: false,
        message: "Terjadi kesalahan di server",
        error: error.message,
      });
    }
  }
}

module.exports = AuthController;

const express = require("express");
const cors = require("cors");
const path = require("path");
require("dotenv").config();

const authRoutes = require("./routes/auth");
const forgotPasswordRoutes = require("./routes/forgotPassword");
const salesRoutes = require("./routes/sales");
const financeRoutes = require("./routes/finance");
const eventRoutes = require("./routes/events");

const app = express();

// Port
const PORT = process.env.PORT || 3000;

// Logout route: hapus cookie token dan redirect ke login
app.post("/logout", (req, res) => {
  res.clearCookie("token");
  return res.redirect("/login");
});

// Middleware
app.use(cors({ origin: true, credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Expose current path to all views so sidebar can mark active links
app.use((req, res, next) => {
  res.locals.currentPath = req.path;
  next();
});

// Serve static files
app.use(express.static(path.join(__dirname, "public")));

// Konfigurasi view engine EJS
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
// Route untuk views pakai EJS
const AuthController = require("./controllers/authController");
const jwt = require("jsonwebtoken");
const cookieParser = require("cookie-parser");
app.use(cookieParser());

app.get("/login", (req, res) => {
  // Jika user sudah login (ada token di cookie), redirect sesuai role ke dashboard masing-masing
  const token = req.cookies && req.cookies.token;
  if (token) {
    try {
      const decoded = jwt.verify(
        token,
        process.env.JWT_SECRET || "your_secret_key_change_this",
      );
      const role = decoded.role || "";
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
    } catch (err) {
      // Token invalid/expired — lanjutkan render halaman login
    }
  }

  // Pass query params to show registration success or errors
  res.render("login", {
    error: req.query.error,
    registered: req.query.registered,
  });
});

app.get("/register", (req, res) => {
  res.render("register", { error: req.query.error });
});

// Forgot password page
app.get("/forgot-password", (req, res) => {
  res.render("forgot-password", {
    message: req.query.message,
    error: req.query.error,
  });
});

// Halaman reset password (GET)
app.get("/reset-password", (req, res) => {
  res.render("reset-password", {
    email: req.query.email || "",
    token: req.query.token || "",
    error: req.query.error,
    success: req.query.success,
  });
});

// Form submission routes (HTML forms)
// Middleware untuk cek token dari cookie dan redirect ke dashboard sesuai role (cookie parser configured above).

function requireAuth(req, res, next) {
  const token = req.cookies.token;
  if (!token) return res.redirect("/login");
  try {
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || "your_secret_key_change_this",
    );
    req.user = decoded;
    next();
  } catch (err) {
    return res.redirect("/login");
  }
}

// Route login tetap
app.post("/login", AuthController.login);

// Dashboard redirect logic
app.get("/dashboard", requireAuth, (req, res) => {
  const role = req.user.role;
  if (role === "super_admin") {
    return res.redirect("/dashboard_admin");
  } else if (role === "sales") {
    return res.redirect("/dashboard_sales");
  } else if (role === "finance") {
    return res.redirect("/dashboard_finance");
  } else if (role === "affiliate") {
    return res.redirect("/dashboard_affiliate");
  } else {
    return res.redirect("/dashboard_default");
  }
});

// Dashboard views
const DashboardController = require("./controllers/dashboardController");
const AdminController = require("./controllers/adminController");
const KomisiController = require("./controllers/komisiController");
const ApprovalController = require("./controllers/approvalController");
const { ReportController, LogController } = require("./controllers/reportController");
const { SalesPageController } = require("./controllers/salesController");
const affiliateRoutes = require("./routes/affiliate");

app.get("/dashboard_admin", requireAuth, DashboardController.superAdminDashboard);
app.get("/dashboard_sales", requireAuth, DashboardController.salesDashboard);
app.get("/dashboard_finance", requireAuth, DashboardController.financeDashboard);

// Sales pages
app.get("/sales/review", requireAuth, SalesPageController.reviewPage);
app.get("/sales/chat-customer", requireAuth, SalesPageController.chatCustomerPage);
app.get("/sales/komisi", requireAuth, SalesPageController.komisiPage);
app.get("/sales/affiliate", requireAuth, SalesPageController.affiliatePage);
app.get("/sales/riwayat", requireAuth, SalesPageController.riwayatPage);
app.get("/sales/notifikasi", requireAuth, SalesPageController.notifikasiPage);
// Affiliate dashboard uses controller to fetch dynamic data
app.get(
  "/dashboard_affiliate",
  requireAuth,
  DashboardController.affiliateDashboard,
);
app.get("/dashboard_default", requireAuth, (req, res) => {
  res.render("dashboard/dashboard_default");
});
app.post("/register", AuthController.register);

const { authorizeRole } = require("./middleware/authMiddleware");

// Affiliate routes (protected + role-check)
app.use("/affiliate", requireAuth, authorizeRole("affiliate"), affiliateRoutes);

// Development-only preview routes (bypass auth) for quick testing
if (process.env.NODE_ENV !== "production") {
  app.get("/preview/dashboard_admin", (req, res) => {
    return res.render("dashboard/dashboard_superadmin");
  });
  app.get("/preview/dashboard_sales", (req, res) => {
    return res.render("dashboard/dashboard_sales");
  });
  app.get("/preview/dashboard_finance", (req, res) => {
    return res.render("dashboard/dashboard_finance");
  });
  app.get("/preview/dashboard_affiliate", (req, res) => {
    return res.render("dashboard/dashboard_affiliate");
  });
}

// Handle form submit forgot password (HTML)
app.post("/forgot-password", async (req, res) => {
  try {
    const { email } = req.body;
    if (!email)
      return res.render("forgot-password", { error: "Email wajib diisi." });
    // Panggil controller dan tangani response
    const fakeRes = {
      status: (code) => ({ json: (obj) => obj }),
      json: (obj) => obj,
    };
    const result = await forgotPasswordController.requestReset(
      { body: { email } },
      fakeRes,
    );
    if (result && result.message) {
      return res.render("forgot-password", { message: result.message });
    } else {
      return res.render("forgot-password", {
        error: "Terjadi kesalahan, coba lagi.",
      });
    }
  } catch (err) {
    return res.render("forgot-password", {
      error: "Terjadi kesalahan, coba lagi.",
    });
  }
});

// Handle form submit reset password (HTML)
app.post("/reset-password", async (req, res) => {
  const { email, token, password, confirm } = req.body;
  // Pastikan email dan token selalu dikirim ke view
  const viewData = { email: email || "", token: token || "" };
  if (!email || !token || !password || !confirm) {
    return res.render("reset-password", {
      ...viewData,
      error: "Semua field wajib diisi.",
    });
  }
  if (password !== confirm) {
    return res.render("reset-password", {
      ...viewData,
      error: "Password dan konfirmasi tidak sama.",
    });
  }
  // Panggil controller
  const fakeRes = {
    status: (code) => ({ json: (obj) => obj }),
    json: (obj) => obj,
  };
  const result = await forgotPasswordController.resetPassword(
    { body: { email, token, password } },
    fakeRes,
  );
  if (result && result.message && result.message.includes("success")) {
    // Redirect ke login dengan pesan sukses
    return res.redirect("/login?reset=success");
  } else {
    return res.render("reset-password", {
      ...viewData,
      error: result && result.message ? result.message : "Terjadi kesalahan.",
    });
  }
});

// Route utama
app.get("/", (req, res) => {
  res.render("index");
});

// API Routes
app.use("/api/auth", authRoutes);
app.use("/api/forgot", forgotPasswordRoutes);
app.use("/api/events", eventRoutes);

// User routes (profile & settings) - require authentication
app.get("/profile", requireAuth, (req, res) => {
  // Forward to user controller
  return UserController.getProfilePage(req, res);
});

app.get("/settings", requireAuth, (req, res) => {
  // Forward to user controller
  return UserController.getSettingsPage(req, res);
});

// Import UserController for direct route usage
const UserController = require("./controllers/userController");

// User API routes (form submissions)
app.put("/profile", requireAuth, UserController.updateProfile);
app.post("/settings/change-password", requireAuth, UserController.changePassword);

// User data API (with Bearer token auth for AJAX)
const { authMiddleware } = require("./middleware/authMiddleware");
app.get("/api/profile", authMiddleware, UserController.getProfileData);

// Sales routes - require authentication
app.use('/api/sales', requireAuth, salesRoutes);
app.use('/finance', requireAuth, financeRoutes);

// Admin routes - require authentication
const adminRoutes = require("./routes/admin");
app.use("/api/admin", requireAuth, adminRoutes);

// Admin page routes
app.get("/admin/events", requireAuth, (req, res) => {
  res.render('admin/admin_events', {
    currentRoute: 'events'
  });
});
app.get("/admin/users", requireAuth, AdminController.usersPage);
app.get("/admin/users/:id", requireAuth, AdminController.getUser);
app.get("/admin/users/role/:role", requireAuth, AdminController.getUsersByRole);
app.put("/api/admin/users/:id", requireAuth, AdminController.updateUser);
app.delete("/api/admin/users/:id", requireAuth, AdminController.deleteUser);
app.put(
  "/api/admin/users/:id/status",
  requireAuth,
  AdminController.updateUserStatus,
);
app.post(
  "/api/admin/users/:id/reset-password",
  requireAuth,
  AdminController.resetPassword,
);
app.post("/api/admin/users", requireAuth, AdminController.createUser);

// Komisi configuration routes
app.get("/admin/komisi", requireAuth, KomisiController.komisiPage);
app.get(
  "/api/admin/commission-stages",
  requireAuth,
  KomisiController.getCommissionStages,
);
app.get(
  "/api/admin/commission-stages/:id",
  requireAuth,
  KomisiController.getCommissionStage,
);
app.post(
  "/api/admin/commission-stages",
  requireAuth,
  KomisiController.createCommissionStage,
);
app.put(
  "/api/admin/commission-stages/:id",
  requireAuth,
  KomisiController.updateCommissionStage,
);
app.delete(
  "/api/admin/commission-stages/:id",
  requireAuth,
  KomisiController.deleteCommissionStage,
);
app.put(
  "/api/admin/commission-stages/:id/toggle",
  requireAuth,
  KomisiController.toggleStageStatus,
);
app.post(
  "/api/admin/commission-stages/:id/recalculate",
  requireAuth,
  KomisiController.recalculateCommissions,
);
app.get(
  "/api/admin/commission-stats",
  requireAuth,
  KomisiController.getCommissionStats,
);
app.get(
  "/api/admin/commission-rules",
  requireAuth,
  KomisiController.getCommissionRules,
);
app.put(
  "/api/admin/commission-rules",
  requireAuth,
  KomisiController.updateCommissionRules,
);

// Approval batch routes
app.get(
  "/admin/approval-batch",
  requireAuth,
  ApprovalController.approvalBatchPage,
);
app.post(
  "/api/admin/payout-batches",
  requireAuth,
  ApprovalController.createPayoutBatch,
);
app.post(
  "/api/admin/payout-batches/:id/approve",
  requireAuth,
  ApprovalController.approvePayoutBatch,
);
app.get(
  "/api/admin/payout-batches/:id",
  requireAuth,
  ApprovalController.getBatchDetails,
);
app.post(
  "/api/admin/payout-batches/:id/process",
  requireAuth,
  ApprovalController.processBatch,
);
app.post(
  "/api/admin/payout-batches/:id/cancel",
  requireAuth,
  ApprovalController.cancelBatch,
);

// Laporan & Monitoring routes
app.get("/admin/laporan", requireAuth, ReportController.laporanPage);
app.get("/api/admin/reports", requireAuth, ReportController.getReportData);

// Log Aktivitas routes
app.get("/admin/log", requireAuth, LogController.logPage);
app.get("/api/admin/logs", requireAuth, LogController.getLogs);
app.post("/api/admin/logs", requireAuth, LogController.createLog);

// API health check
app.get("/api/health", (req, res) => {
  res.json({
    status: "OK",
    timestamp: new Date().toISOString(),
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    error: "Route tidak ditemukan",
    path: req.path,
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    error: "Terjadi kesalahan pada server",
    message: err.message,
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`
╔════════════════════════════════════════╗
║   🚀 Affillink Backend Server          ║
║   ✅ Server berjalan di port ${PORT}       ║
║   📍 http://localhost:${PORT}             ║
║                                        ║
║   📚 Routes:                           ║
║   • Login:    http://localhost:${PORT}/login    ║
║   • Register: http://localhost:${PORT}/register ║
║   • API:      http://localhost:${PORT}/api      ║
╚════════════════════════════════════════╝
  `);
});

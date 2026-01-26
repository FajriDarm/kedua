const express = require("express");
const cors = require("cors");
const path = require("path");
require("dotenv").config();

// Set EJS as view engine
const app = express();
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
const PORT = process.env.PORT || 5000;

// Import routes
const authRoutes = require("./routes/auth");

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files
app.use(express.static(path.join(__dirname, "public")));

// Route untuk views pakai EJS
const AuthController = require("./controllers/authController");

app.get("/login", (req, res) => {
  // Pass query params to show registration success or errors
  res.render("login", {
    error: req.query.error,
    registered: req.query.registered,
  });
});

app.get("/register", (req, res) => {
  res.render("register", { error: req.query.error });
});

// Form submission routes (HTML forms)
// Middleware untuk cek token dari cookie dan redirect ke dashboard sesuai role
const jwt = require("jsonwebtoken");
const cookieParser = require("cookie-parser");
app.use(cookieParser());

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
app.get("/dashboard_admin", requireAuth, (req, res) => {
  res.render("dashboard/dashboard_superadmin");
});
app.get("/dashboard_sales", requireAuth, (req, res) => {
  res.render("dashboard/dashboard_sales");
});
app.get("/dashboard_finance", requireAuth, (req, res) => {
  res.render("dashboard/dashboard_finance");
});
app.get("/dashboard_affiliate", requireAuth, (req, res) => {
  res.render("dashboard/dashboard_affiliate");
});
app.get("/dashboard_default", requireAuth, (req, res) => {
  res.render("dashboard/dashboard_default");
});
app.post("/register", AuthController.register);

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

// Route utama
app.get("/", (req, res) => {
  res.render("index");
});

// API Routes
app.use("/api/auth", authRoutes);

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

const forgotPasswordController = require('./controllers/forgotPasswordController');

// ...existing code...


const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

// Set EJS as view engine
const app = express();
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
const PORT = process.env.PORT || 5000;

// Import routes
const authRoutes = require('./routes/auth');
const forgotPasswordRoutes = require('./routes/forgotPassword');

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files
app.use(express.static(path.join(__dirname, 'public')));

// Route untuk views pakai EJS
const AuthController = require('./controllers/authController');

app.get('/login', (req, res) => {
  // Pass query params to show registration success or errors
  res.render('login', { error: req.query.error, registered: req.query.registered });
});


app.get('/register', (req, res) => {
  res.render('register', { error: req.query.error });
});

// Forgot password page
app.get('/forgot-password', (req, res) => {
  res.render('forgot-password', { message: req.query.message, error: req.query.error });
});

// Halaman reset password (GET)
app.get('/reset-password', (req, res) => {
  res.render('reset-password', {
    email: req.query.email || '',
    token: req.query.token || '',
    error: req.query.error,
    success: req.query.success
  });
});

// Form submission routes (HTML forms)
app.post('/login', AuthController.login);
app.post('/register', AuthController.register);

// Handle form submit forgot password (HTML)
app.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.render('forgot-password', { error: 'Email wajib diisi.' });
    // Panggil controller dan tangani response
    const fakeRes = {
      status: (code) => ({ json: (obj) => obj }),
      json: (obj) => obj
    };
    const result = await forgotPasswordController.requestReset({ body: { email } }, fakeRes);
    if (result && result.message) {
      return res.render('forgot-password', { message: result.message });
    } else {
      return res.render('forgot-password', { error: 'Terjadi kesalahan, coba lagi.' });
    }
  } catch (err) {
    return res.render('forgot-password', { error: 'Terjadi kesalahan, coba lagi.' });
  }
});

// Handle form submit reset password (HTML)
app.post('/reset-password', async (req, res) => {
  const { email, token, password, confirm } = req.body;
  // Pastikan email dan token selalu dikirim ke view
  const viewData = { email: email || '', token: token || '' };
  if (!email || !token || !password || !confirm) {
    return res.render('reset-password', { ...viewData, error: 'Semua field wajib diisi.' });
  }
  if (password !== confirm) {
    return res.render('reset-password', { ...viewData, error: 'Password dan konfirmasi tidak sama.' });
  }
  // Panggil controller
  const fakeRes = {
    status: (code) => ({ json: (obj) => obj }),
    json: (obj) => obj
  };
  const result = await forgotPasswordController.resetPassword({ body: { email, token, password } }, fakeRes);
  if (result && result.message && result.message.includes('success')) {
    // Redirect ke login dengan pesan sukses
    return res.redirect('/login?reset=success');
  } else {
    return res.render('reset-password', { ...viewData, error: result && result.message ? result.message : 'Terjadi kesalahan.' });
  }
});

// Route utama
app.get('/', (req, res) => {
  res.render('index');
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/forgot', forgotPasswordRoutes);

// API health check
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'OK',
    timestamp: new Date().toISOString()
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ 
    error: 'Route tidak ditemukan',
    path: req.path 
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ 
    error: 'Terjadi kesalahan pada server',
    message: err.message 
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

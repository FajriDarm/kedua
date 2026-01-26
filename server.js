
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

// Form submission routes (HTML forms)
app.post('/login', AuthController.login);
app.post('/register', AuthController.register);

// Route utama
app.get('/', (req, res) => {
  res.render('index');
});

// API Routes
app.use('/api/auth', authRoutes);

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

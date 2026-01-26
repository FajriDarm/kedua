/**
 * Token Management Utility
 * Untuk menyimpan, mengambil, dan menghapus JWT token
 */

class TokenManager {
  constructor(storageKey = 'token') {
    this.storageKey = storageKey;
    this.userKey = 'user';
  }

  /**
   * Save token to localStorage
   */
  setToken(token) {
    try {
      localStorage.setItem(this.storageKey, token);
      return true;
    } catch (error) {
      console.error('Error saving token:', error);
      return false;
    }
  }

  /**
   * Get token from localStorage
   */
  getToken() {
    try {
      return localStorage.getItem(this.storageKey);
    } catch (error) {
      console.error('Error getting token:', error);
      return null;
    }
  }

  /**
   * Save user data to localStorage
   */
  setUser(user) {
    try {
      localStorage.setItem(this.userKey, JSON.stringify(user));
      return true;
    } catch (error) {
      console.error('Error saving user:', error);
      return false;
    }
  }

  /**
   * Get user data from localStorage
   */
  getUser() {
    try {
      const user = localStorage.getItem(this.userKey);
      return user ? JSON.parse(user) : null;
    } catch (error) {
      console.error('Error getting user:', error);
      return null;
    }
  }

  /**
   * Check if token exists
   */
  hasToken() {
    return !!this.getToken();
  }

  /**
   * Remove token and user data (Logout)
   */
  clear() {
    try {
      localStorage.removeItem(this.storageKey);
      localStorage.removeItem(this.userKey);
      return true;
    } catch (error) {
      console.error('Error clearing storage:', error);
      return false;
    }
  }

  /**
   * Get Authorization header
   */
  getAuthHeader() {
    const token = this.getToken();
    return token ? `Bearer ${token}` : null;
  }

  /**
   * Check if token is expired (simple check - based on JWT structure)
   */
  isTokenExpired() {
    const token = this.getToken();
    if (!token) return true;

    try {
      // Decode JWT payload (tidak perlu verify signature untuk client-side check)
      const payload = token.split('.')[1];
      const decoded = JSON.parse(atob(payload));
      const expiry = decoded.exp * 1000; // Convert to milliseconds
      return Date.now() >= expiry;
    } catch (error) {
      console.error('Error checking token expiry:', error);
      return true;
    }
  }

  /**
   * Get token expiry date
   */
  getTokenExpiry() {
    const token = this.getToken();
    if (!token) return null;

    try {
      const payload = token.split('.')[1];
      const decoded = JSON.parse(atob(payload));
      return new Date(decoded.exp * 1000);
    } catch (error) {
      console.error('Error getting token expiry:', error);
      return null;
    }
  }
}

// Create global instance
const tokenManager = new TokenManager();

/**
 * API Helper untuk membuat authenticated requests
 */
class APIClient {
  constructor(baseURL = '') {
    this.baseURL = baseURL;
    this.tokenManager = tokenManager;
  }

  /**
   * Create fetch request dengan token
   */
  async request(endpoint, options = {}) {
    const url = `${this.baseURL}${endpoint}`;
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers
    };

    // Add token jika ada
    const token = this.tokenManager.getToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    try {
      const response = await fetch(url, {
        ...options,
        headers
      });

      const data = await response.json();

      // Check if token expired (401)
      if (response.status === 401 && token) {
        // Token expired atau invalid
        this.tokenManager.clear();
        window.location.href = '/login';
        return null;
      }

      return {
        status: response.status,
        ok: response.ok,
        data
      };
    } catch (error) {
      console.error('API Error:', error);
      throw error;
    }
  }

  /**
   * GET request
   */
  get(endpoint, options = {}) {
    return this.request(endpoint, {
      ...options,
      method: 'GET'
    });
  }

  /**
   * POST request
   */
  post(endpoint, body, options = {}) {
    return this.request(endpoint, {
      ...options,
      method: 'POST',
      body: JSON.stringify(body)
    });
  }

  /**
   * PUT request
   */
  put(endpoint, body, options = {}) {
    return this.request(endpoint, {
      ...options,
      method: 'PUT',
      body: JSON.stringify(body)
    });
  }

  /**
   * DELETE request
   */
  delete(endpoint, options = {}) {
    return this.request(endpoint, {
      ...options,
      method: 'DELETE'
    });
  }
}

// Create API client instance
const api = new APIClient('/api');

/**
 * Helper functions untuk common operations
 */

// Check jika user sudah login
function isLoggedIn() {
  return tokenManager.hasToken() && !tokenManager.isTokenExpired();
}

// Redirect ke login jika belum login
function requireLogin() {
  if (!isLoggedIn()) {
    window.location.href = '/login';
  }
}

// Get current user data
function getCurrentUser() {
  return tokenManager.getUser();
}

// Logout
function logout() {
  tokenManager.clear();
  window.location.href = '/login';
}

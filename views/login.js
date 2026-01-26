// Affillink Login Page (JS)
// This file renders the login page using Tailwind CSS and vanilla JS

export function renderLoginPage(container) {
  container.innerHTML = `
    <div class="gradient-bg min-h-screen flex items-center justify-center p-4">
      <div class="w-full max-w-md">
        <div class="bg-white rounded-2xl p-8 shadow-lg">
          <div class="flex justify-center mb-8">
            <div class="text-center">
              <div class="w-16 h-16 mx-auto bg-gradient-to-br from-blue-600 to-green-500 rounded-lg flex items-center justify-center mb-3">
                <svg class="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path>
                </svg>
              </div>
              <h1 class="text-2xl font-bold text-gray-800">affillink</h1>
            </div>
          </div>
          <div class="text-center mb-8">
            <h2 class="text-2xl font-bold text-gray-800 mb-2">Welcome Back!</h2>
            <p class="text-gray-600">Please log in to your account</p>
          </div>
          <div id="alertContainer"></div>
          <form id="loginForm" class="space-y-5">
            <div>
              <label for="email" class="block text-sm font-medium text-gray-700 mb-2">
                <span class="flex items-center">
                  <svg class="w-4 h-4 mr-2 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 12H8m8 0a4 4 0 11-8 0 4 4 0 018 0z"></path>
                  </svg>
                  Email Address
                </span>
              </label>
              <input type="email" id="email" name="email" class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-green-500 focus:border-green-500 transition placeholder-gray-400" placeholder="your@email.com" required>
              <div id="emailError" class="text-red-500 text-sm mt-1"></div>
            </div>
            <div>
              <label for="password" class="block text-sm font-medium text-gray-700 mb-2">
                <span class="flex items-center">
                  <svg class="w-4 h-4 mr-2 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 11c0-1.657 1.343-3 3-3s3 1.343 3 3-1.343 3-3 3-3-1.343-3-3z"></path>
                  </svg>
                  Password
                </span>
              </label>
              <div class="relative">
                <input type="password" id="password" name="password" class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-green-500 focus:border-green-500 transition placeholder-gray-400" placeholder="Enter your password" required>
                <button type="button" class="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" onclick="togglePasswordVisibility()">
                  <svg id="eyeIcon" class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path>
                  </svg>
                </button>
              </div>
              <div id="passwordError" class="text-red-500 text-sm mt-1"></div>
            </div>
            <div class="flex items-center justify-between">
              <label class="flex items-center cursor-pointer">
                <input type="checkbox" class="w-4 h-4 accent-green-500 rounded">
                <span class="ml-2 text-sm text-gray-600">Remember me</span>
              </label>
              <a href="#" class="text-sm font-medium text-green-600 hover:text-green-700">Forgot password?</a>
            </div>
            <button type="submit" id="loginBtn" class="w-full bg-green-500 text-white font-semibold py-3 rounded-lg hover:bg-green-600 flex items-center justify-center">
              <span id="btnText">Log In</span>
              <span id="btnLoader" class="hidden">
                <svg class="animate-spin h-5 w-5 ml-2" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                  <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"></path>
                </svg>
              </span>
            </button>
          </form>
          <div class="mt-6 text-center">
            <p class="text-gray-600">Don't have an account? <a href="/register" class="font-semibold text-green-600 hover:text-green-700">Sign Up</a></p>
          </div>
          <div class="mt-8 pt-6 border-t border-gray-200 text-center text-sm text-gray-500">© 2024 Affillink. All rights reserved.</div>
        </div>
      </div>
    </div>
  `;
}

// You can add event listeners and logic here for login functionality
// Example: document.getElementById('loginForm').addEventListener(...)

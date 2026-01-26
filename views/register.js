// Affillink Register Page (JS)
// This file renders the register page using Tailwind CSS and vanilla JS

export function renderRegisterPage(container) {
  container.innerHTML = `
    <div class="gradient-bg min-h-screen flex items-center justify-center p-4 py-8">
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
            <h2 class="text-2xl font-bold text-gray-800 mb-2">Create Your Account</h2>
            <p class="text-gray-600">Sign up to Affillink to start your journey</p>
          </div>
          <div id="alertContainer"></div>
          <form id="registerForm" class="space-y-4">
            <div>
              <label for="fullName" class="block text-sm font-medium text-gray-700 mb-2">Full Name</label>
              <input type="text" id="fullName" name="fullName" class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-green-500 focus:border-green-500 transition placeholder-gray-400" placeholder="Your Name" required>
              <div id="fullNameError" class="text-red-500 text-sm mt-1"></div>
            </div>
            <div>
              <label for="email" class="block text-sm font-medium text-gray-700 mb-2">Email Address</label>
              <input type="email" id="email" name="email" class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-green-500 focus:border-green-500 transition placeholder-gray-400" placeholder="your@email.com" required>
              <div id="emailError" class="text-red-500 text-sm mt-1"></div>
            </div>
            <div>
              <label for="password" class="block text-sm font-medium text-gray-700 mb-2">Password</label>
              <div class="relative">
                <input type="password" id="password" name="password" class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-green-500 focus:border-green-500 transition placeholder-gray-400" placeholder="Enter your password" required>
                <button type="button" class="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" onclick="togglePasswordVisibility('password')">
                  <svg id="eyeIcon1" class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path>
                  </svg>
                </button>
              </div>
              <div id="passwordError" class="text-red-500 text-sm mt-1"></div>
            </div>
            <div>
              <label for="confirmPassword" class="block text-sm font-medium text-gray-700 mb-2">Confirm Password</label>
              <div class="relative">
                <input type="password" id="confirmPassword" name="confirmPassword" class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-green-500 focus:border-green-500 transition placeholder-gray-400" placeholder="Confirm your password" required>
                <button type="button" class="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" onclick="togglePasswordVisibility('confirmPassword')">
                  <svg id="eyeIcon2" class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path>
                  </svg>
                </button>
              </div>
              <div id="confirmPasswordError" class="text-red-500 text-sm mt-1"></div>
            </div>
            <button type="submit" id="registerBtn" class="w-full bg-green-500 text-white font-semibold py-3 rounded-lg hover:bg-green-600 flex items-center justify-center mt-6">
              <span id="btnText">Sign Up</span>
              <span id="btnLoader" class="hidden">
                <svg class="animate-spin h-5 w-5 ml-2" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                  <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"></path>
                </svg>
              </span>
            </button>
          </form>
          <div class="mt-6 text-center">
            <p class="text-gray-600">Already have an account? <a href="/login" class="font-semibold text-green-600 hover:text-green-700">Log In</a></p>
          </div>
          <div class="mt-8 pt-6 border-t border-gray-200 text-center text-sm text-gray-500">© 2024 Affillink. All rights reserved.</div>
        </div>
      </div>
    </div>
  `;
}

// You can add event listeners and logic here for register functionality
// Example: document.getElementById('registerForm').addEventListener(...)

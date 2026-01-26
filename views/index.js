// Affillink Landing Page (JS)
// This file renders the landing page using Tailwind CSS and vanilla JS

export function renderLandingPage(container) {
  container.innerHTML = `
    <main class="sidebar-layout lg:ml-64 transition-all duration-300">
      <section class="gradient-bg text-white py-20 px-4" data-aos="fade-up">
        <div class="max-w-5xl mx-auto flex flex-col md:flex-row items-center justify-between gap-10">
          <div class="flex-1">
            <img src="/images/logoAffilllink2.png" alt="Affillink Logo" class="mb-6 w-48 h-auto">
            <h1 class="text-4xl md:text-5xl font-bold mb-4">Grow Your Revenue<br>with Affiliate Marketing</h1>
            <p class="text-lg mb-6">Join our powerful affiliate platform to boost your income by partnering with top brands and earning commissions easily.</p>
            <div class="flex gap-4 mb-6">
              <a href="/register" class="bg-green-500 hover:bg-green-600 text-white font-semibold px-6 py-3 rounded-lg shadow-lg transition">Get Started</a>
              <a href="#features" class="bg-white bg-opacity-20 hover:bg-opacity-30 text-white font-semibold px-6 py-3 rounded-lg shadow-lg transition">Learn More</a>
            </div>
            <div class="flex items-center gap-3">
              <img src="https://www.svgrepo.com/show/303251/paypal-logo.svg" alt="PayPal" class="w-8 h-8">
              <img src="https://www.svgrepo.com/show/303251/stripe.svg" alt="Stripe" class="w-8 h-8">
              <span class="text-sm">...and many more</span>
            </div>
          </div>
          <div class="flex-1 hidden md:block" data-aos="zoom-in">
            <img src="/images/dashboard-landing.png" alt="Dashboard Preview" class="rounded-2xl shadow-2xl w-full">
          </div>
        </div>
      </section>
      <section id="features" class="py-16 px-4" data-aos="fade-up">
        <div class="max-w-5xl mx-auto text-center">
          <h2 class="text-3xl font-bold mb-6">Everything You Need to Succeed in Affiliate Marketing</h2>
          <div class="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div class="bg-white rounded-xl shadow-lg p-6" data-aos="fade-up" data-aos-delay="100">
              <h3 class="font-semibold text-lg mb-2">Real-Time Tracking</h3>
              <p class="text-gray-600">Monitor clicks, conversions and earnings in real time with our intuitive dashboard.</p>
            </div>
            <div class="bg-white rounded-xl shadow-lg p-6" data-aos="fade-up" data-aos-delay="200">
              <h3 class="font-semibold text-lg mb-2">Marketing Tools</h3>
              <p class="text-gray-600">Access a suite of promotional tools, including banners, links, and landing pages.</p>
            </div>
            <div class="bg-white rounded-xl shadow-lg p-6" data-aos="fade-up" data-aos-delay="300">
              <h3 class="font-semibold text-lg mb-2">Easy Payouts</h3>
              <p class="text-gray-600">Get paid fast with multiple payout options including PayPal, Stripe, and bank transfer.</p>
            </div>
            <div class="bg-white rounded-xl shadow-lg p-6" data-aos="fade-up" data-aos-delay="400">
              <h3 class="font-semibold text-lg mb-2">Dedicated Support</h3>
              <p class="text-gray-600">Our team is here to assist you 24/7 with any questions or issues.</p>
            </div>
          </div>
        </div>
      </section>
      <section class="py-16 px-4" data-aos="fade-up">
        <div class="max-w-5xl mx-auto text-center">
          <h2 class="text-3xl font-bold mb-6">Optimize Your Affiliate Performance</h2>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div class="bg-white rounded-xl shadow-lg p-6" data-aos="fade-right">
              <h3 class="font-semibold text-lg mb-2">Performance Overview</h3>
              <img src="/images/performance-graph.png" alt="Performance Graph" class="w-full rounded-lg mb-2">
              <p class="text-gray-600">Maximize your earnings with powerful analytics and easy-to-use tools.</p>
            </div>
            <div class="bg-white rounded-xl shadow-lg p-6" data-aos="fade-left">
              <h3 class="font-semibold text-lg mb-2">Detailed Analytics</h3>
              <img src="/images/analytics-table.png" alt="Analytics Table" class="w-full rounded-lg mb-2">
              <p class="text-gray-600">Monitor your referrals, campaigns, and commissions in one place.</p>
            </div>
          </div>
        </div>
      </section>
      <section class="py-16 px-4" data-aos="fade-up">
        <div class="max-w-5xl mx-auto text-center">
          <h2 class="text-3xl font-bold mb-6">See What Our Affiliates Are Saying</h2>
          <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div class="bg-white rounded-xl shadow-lg p-6" data-aos="fade-up" data-aos-delay="100">
              <div class="flex items-center gap-3 mb-2">
                <img src="/images/user1.png" alt="John Doe" class="w-12 h-12 rounded-full">
                <span class="font-semibold">John Doe</span>
              </div>
              <p class="text-gray-600 text-sm mb-2">Affillink has been a game changer for me. The platform is easy to use &amp; my earnings have doubled!</p>
              <div class="flex gap-1">
                <span class="text-yellow-400">★</span><span class="text-yellow-400">★</span><span class="text-yellow-400">★</span><span class="text-yellow-400">★</span><span class="text-yellow-400">★</span>
              </div>
            </div>
            <div class="bg-white rounded-xl shadow-lg p-6" data-aos="fade-up" data-aos-delay="200">
              <div class="flex items-center gap-3 mb-2">
                <img src="/images/user2.png" alt="Jane Smith" class="w-12 h-12 rounded-full">
                <span class="font-semibold">Jane Smith</span>
              </div>
              <p class="text-gray-600 text-sm mb-2">I love the analytics and the support. Affillink makes affiliate marketing so much easier.</p>
              <div class="flex gap-1">
                <span class="text-yellow-400">★</span><span class="text-yellow-400">★</span><span class="text-yellow-400">★</span><span class="text-yellow-400">★</span><span class="text-yellow-400">★</span>
              </div>
            </div>
            <div class="bg-white rounded-xl shadow-lg p-6" data-aos="fade-up" data-aos-delay="300">
              <div class="flex items-center gap-3 mb-2">
                <img src="/images/user3.png" alt="Mark Wilson" class="w-12 h-12 rounded-full">
                <span class="font-semibold">Mark Wilson</span>
              </div>
              <p class="text-gray-600 text-sm mb-2">Great support and fantastic tools. Affillink is the best affiliate platform I've used.</p>
              <div class="flex gap-1">
                <span class="text-yellow-400">★</span><span class="text-yellow-400">★</span><span class="text-yellow-400">★</span><span class="text-yellow-400">★</span><span class="text-yellow-400">★</span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  `;
}

// You can add event listeners and logic here for landing page functionality

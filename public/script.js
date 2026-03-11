let token = localStorage.getItem('api_token') || null;
let selectedTier = localStorage.getItem('api_tier') || 'Unknown';
let successCounter = 0;

const AUTH_URL = '/api/auth';
const SUB_URL = '/api/subscriptions';
const API_URL = '/api/stocks';

// Initialize UI
updateUI();

function updateUI() {
  if (token) {
    document.getElementById('auth-panel').classList.add('hidden');
    document.getElementById('identity-panel').classList.remove('hidden');
    document.getElementById('token-display').innerText = token.substring(0, 20) + '...';

    const badge = document.getElementById('tier-badge');
    badge.innerText = selectedTier.toUpperCase();
    badge.className = `status-badge ${selectedTier}`;

    const upgradeSection = document.getElementById('upgrade-section');
    if (selectedTier === 'premium') {
      upgradeSection.classList.add('hidden');
    } else {
      upgradeSection.classList.remove('hidden');
    }
  } else {
    document.getElementById('auth-panel').classList.remove('hidden');
    document.getElementById('identity-panel').classList.add('hidden');
  }
}

function log(message, type = 'info') {
  const logs = document.getElementById('logs');
  const time = new Date().toLocaleTimeString();
  logs.innerHTML += `<div class="log-entry ${type}">[${time}] ${message}</div>`;
  logs.scrollTop = logs.scrollHeight;
}

function clearLogs() {
  document.getElementById('logs').innerHTML = '';
  successCounter = 0;
  document.getElementById('success-count').innerText = '0';
}

async function register() {
  const email = document.getElementById('email').value;
  const password = document.getElementById('password').value;
  log(`Attempting registration for ${email}...`, 'info');

  try {
    const res = await fetch(`${AUTH_URL}/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();

    if (res.ok) {
      log('Registration Successful! You can now login.', 'success');
    } else {
      log(`Registration Failed: ${data.error || data.message}`, 'error');
    }
  } catch (err) {
    log(`Network Error: ${err.message}`, 'error');
  }
}

async function login() {
  const email = document.getElementById('email').value;
  const password = document.getElementById('password').value;
  log(`Attempting login for ${email}...`, 'info');

  try {
    const res = await fetch(`${AUTH_URL}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();

    if (res.ok) {
      token = data.token;
      selectedTier = data.tier;
      localStorage.setItem('api_token', token);
      localStorage.setItem('api_tier', selectedTier);
      log(`Login Successful. Tier: ${selectedTier.toUpperCase()}`, 'success');
      updateUI();
    } else {
      log(`Login Failed: ${data.error || data.message}`, 'error');
    }
  } catch (err) {
    log(`Network Error: ${err.message}`, 'error');
  }
}

function logout() {
  token = null;
  selectedTier = 'Unknown';
  localStorage.removeItem('api_token');
  localStorage.removeItem('api_tier');
  log('Logged out.', 'info');
  updateUI();
}

async function subscribePremium() {
  if (!token) return log('Please login first.', 'error');
  log('Initiating Premium Checkout Flow...', 'info');

  try {
    const res = await fetch(`${SUB_URL}/checkout`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ tier: 'premium' })
    });
    const data = await res.json();

    if (res.ok) {
      log('Mock Checkout Complete. Subscription active!', 'success');
      log('Re-authenticating to generate new JWT with premium claims...', 'info');
      await login(); // Auto-login to get the new token
    } else {
      log(`Checkout Failed: ${data.error || data.message}`, 'error');
    }
  } catch (err) {
    log(`Network Error: ${err.message}`, 'error');
  }
}

async function fetchStock() {
  if (!token) return log('Blocked: Missing Authorization Header', 'error');

  const symbol = document.getElementById('symbol').value;
  const btn = document.getElementById('fetch-btn');

  try {
    const startTime = Date.now();
    const res = await fetch(`${API_URL}/${symbol}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });

    const ping = Date.now() - startTime;
    const data = await res.json();

    if (res.status === 429) {
      // RATE LIMITED!
      log(`HTTP 429 TOO MANY REQUESTS: ${data.error} - ${data.message} (${ping}ms)`, 'error');
      document.getElementById('api-panel').classList.add('rate-limited');
      setTimeout(() => document.getElementById('api-panel').classList.remove('rate-limited'), 1000);
    } else if (res.ok) {
      // SUCCESS!
      successCounter++;
      document.getElementById('success-count').innerText = successCounter;
      log(`HTTP 200 OK: ${data.symbol} price is $${data.price} (${ping}ms) LimitTier:${data.userTier}`, 'success');
    } else {
      log(`HTTP ${res.status}: ${data.error || 'Unknown Error'}`, 'error');
    }
  } catch (err) {
    log(`Network Error: ${err.message}`, 'error');
  }
}

async function stressTest() {
  if (!token) return log('Blocked: Missing Authorization Header', 'error');
  log('🔥 INITIATING STRESS TEST: Firing 10 rapid API requests...', 'warning');

  const promises = [];
  for (let i = 0; i < 10; i++) {
    // Add jitter
    promises.push(new Promise(resolve => setTimeout(() => resolve(fetchStock()), i * 20)));
  }

  await Promise.allSettled(promises);
  log('Stress Test Complete.', 'info');
}
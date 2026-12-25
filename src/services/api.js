import axios from 'axios';

const GATEWAY_URL = import.meta.env.VITE_GATEWAY_URL || 'https://sky-flow-backend-734p.vercel.app/api/v1';

const apiClient = axios.create({
  baseURL: GATEWAY_URL,
  timeout: 25000,
});

// Registered by App.jsx to clear expired sessions and redirect to login
let unauthorizedHandler = null;
export const registerUnauthorizedHandler = (fn) => {
  unauthorizedHandler = fn;
};

// Lightweight in-memory + sessionStorage cache for fast repeat views
const memoryCache = new Map();
const inflightRequests = new Map();

const CACHE_TTL = {
  flights: 2 * 60 * 1000, // 2 minutes
  seatMap: 30 * 1000,     // 30 seconds
};

function readCache(key, ttl) {
  const now = Date.now();
  const mem = memoryCache.get(key);
  if (mem && now - mem.ts < ttl) {
    return mem.data;
  }
  try {
    const raw = sessionStorage.getItem(`sf_cache:${key}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && now - parsed.ts < ttl) {
        memoryCache.set(key, parsed);
        return parsed.data;
      }
      sessionStorage.removeItem(`sf_cache:${key}`);
    }
  } catch {
    // Ignore storage quota/access errors
  }
  return null;
}

function writeCache(key, data) {
  const entry = { ts: Date.now(), data };
  memoryCache.set(key, entry);
  try {
    sessionStorage.setItem(`sf_cache:${key}`, JSON.stringify(entry));
  } catch {
    // Ignore storage quota/access errors
  }
}

export function invalidateFlightCache() {
  for (const key of Array.from(memoryCache.keys())) {
    if (key.startsWith('flights:') || key.startsWith('seats:')) {
      memoryCache.delete(key);
    }
  }
  try {
    for (let i = sessionStorage.length - 1; i >= 0; i--) {
      const k = sessionStorage.key(i);
      if (k && (k.startsWith('sf_cache:flights:') || k.startsWith('sf_cache:seats:'))) {
        sessionStorage.removeItem(k);
      }
    }
  } catch {
    // Ignore storage errors
  }
}

// Attach JWT header automatically
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers['x-access-token'] = token;
  }
  return config;
});

// Auto-handle expired/invalid JWT across all endpoints
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const msg = error.response?.data?.message || '';
    const exp = error.response?.data?.error?.explanation;
    const expText = Array.isArray(exp) ? exp.join(' ') : String(exp || '');
    const url = error.config?.url || '';
    const isAuthAttempt = url.includes('/users/signin') || url.includes('/users/signup') || url.includes('/users/forgot-password') || url.includes('/users/reset-password');

    const isTokenInvalid =
      !isAuthAttempt &&
      localStorage.getItem('token') &&
      (status === 401 ||
        /jwt token expired|invalid jwt token|missing jwt token/i.test(`${msg} ${expText}`));

    if (isTokenInvalid && typeof unauthorizedHandler === 'function') {
      unauthorizedHandler('Your session has expired. Please sign in again.');
    }
    return Promise.reject(error);
  }
);

async function cachedGet(cacheKey, url, config, ttl, { force = false } = {}) {
  if (!force) {
    const hit = readCache(cacheKey, ttl);
    if (hit) return hit;
  }
  if (inflightRequests.has(cacheKey)) {
    return inflightRequests.get(cacheKey);
  }
  const promise = apiClient
    .get(url, config)
    .then((res) => {
      if (res.data?.success) {
        writeCache(cacheKey, res.data);
      }
      return res.data;
    })
    .finally(() => {
      inflightRequests.delete(cacheKey);
    });
  inflightRequests.set(cacheKey, promise);
  return promise;
}

export function extractErrorMessage(err, fallback = 'Something went wrong. Please try again.') {
  const exp = err?.response?.data?.error?.explanation ?? err?.error?.explanation;
  if (Array.isArray(exp) && exp.length > 0) return exp[0];
  if (typeof exp === 'string' && exp.trim()) return exp;
  return err?.response?.data?.message || err?.message || fallback;
}

export const authApi = {
  signup: async (email, password) => {
    const response = await apiClient.post('/users/signup', { email, password });
    return response.data;
  },
  signin: async (email, password) => {
    const response = await apiClient.post('/users/signin', { email, password });
    return response.data;
  },
  getProfile: async () => {
    const response = await apiClient.get('/users/profile');
    return response.data;
  },
  updateProfile: async (profileData) => {
    const response = await apiClient.patch('/users/profile', profileData);
    return response.data;
  },
  forgotPassword: async (email) => {
    const response = await apiClient.post('/users/forgot-password', { email });
    return response.data;
  },
  resetPassword: async (token, password) => {
    const response = await apiClient.post('/users/reset-password', { token, password });
    return response.data;
  },
};

export const airlineApi = {
  getFlights: async (params, options) => {
    const sortedKey = JSON.stringify(params || {}, Object.keys(params || {}).sort());
    return cachedGet(`flights:${sortedKey}`, '/flights', { params }, CACHE_TTL.flights, options);
  },
  getFlight: async (id) => {
    const response = await apiClient.get(`/flights/${id}`);
    return response.data;
  },
  updateFlightStatus: async (id, status) => {
    const response = await apiClient.patch(`/flights/${id}/status`, { status });
    invalidateFlightCache();
    return response.data;
  },
};

export const bookingApi = {
  getSeatMap: async (flightId, options) => {
    return cachedGet(`seats:${flightId}`, `/bookings/flights/${flightId}/seats`, {}, CACHE_TTL.seatMap, options);
  },
  createBooking: async (bookingData) => {
    const response = await apiClient.post('/bookings', bookingData);
    invalidateFlightCache();
    return response.data;
  },
  cancelBooking: async (bookingId) => {
    const response = await apiClient.post(`/bookings/${bookingId}/cancel`);
    invalidateFlightCache();
    return response.data;
  },
  getMyBookings: async () => {
    const response = await apiClient.get('/bookings/my-bookings');
    return response.data;
  },
  makePayment: async (paymentData, idempotencyKey) => {
    const response = await apiClient.post('/bookings/payments', paymentData, {
      headers: { 'x-idempotency-key': idempotencyKey },
    });
    invalidateFlightCache();
    return response.data;
  },
  createRoundTripBooking: async (bookingData) => {
    const response = await apiClient.post('/bookings/roundtrip', bookingData);
    invalidateFlightCache();
    return response.data;
  },
  makeRoundTripPayment: async (paymentData, idempotencyKey) => {
    const response = await apiClient.post('/bookings/payments/roundtrip', paymentData, {
      headers: { 'x-idempotency-key': idempotencyKey },
    });
    invalidateFlightCache();
    return response.data;
  },
  createRazorpayOrder: async (amount) => {
    const response = await apiClient.post('/bookings/razorpay/create-order', { amount });
    return response.data;
  },
};

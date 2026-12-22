import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux'
import { QueryClientProvider } from '@tanstack/react-query'
import store from './store'
import { queryClient } from './queryClient'
import './index.css'
import App from './App.jsx'

// Ensure every browser session has an isolated unique guest ID
const getOrCreateGuestId = () => {
  try {
    let id = localStorage.getItem('nexus_guest_id');
    if (!id || id === 'guest_default' || id === 'undefined' || id === 'null') {
      id = 'gst_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 10);
      localStorage.setItem('nexus_guest_id', id);
    }
    return id;
  } catch (e) {
    return null;
  }
};

// Global Fetch Interceptor: API Base URL Routing + User/Guest Session Isolation
const rawApiBase = import.meta.env.VITE_API_BASE_URL;
const cleanBase = (rawApiBase && typeof rawApiBase === 'string') ? rawApiBase.trim().replace(/\/+$/, '') : '';
const nativeFetch = window.fetch;

window.fetch = function (resource, options) {
  const guestId = getOrCreateGuestId();
  let finalResource = resource;
  let finalOptions = options ? { ...options } : {};

  // Attach session identifiers to all API requests
  const isApiRequest = (typeof resource === 'string' && (resource.startsWith('/api') || resource.includes('/api/'))) ||
    (resource instanceof Request && resource.url.includes('/api'));

  if (isApiRequest) {
    const token = (function() {
      try { return localStorage.getItem('nexus_token'); } catch (e) { return null; }
    })();

    const headers = new Headers(finalOptions.headers || {});
    if (guestId && !headers.has('x-guest-id')) {
      headers.set('x-guest-id', guestId);
    }
    if (token && !headers.has('Authorization') && !headers.has('authorization')) {
      headers.set('Authorization', `Bearer ${token}`);
    }
    finalOptions.headers = headers;
  }

  // Prepend base URL in production if starting with /api or /uploads
  if (cleanBase) {
    if (typeof resource === 'string') {
      if (resource.startsWith('/api') || resource.startsWith('/uploads')) {
        finalResource = `${cleanBase}${resource}`;
      }
    } else if (resource instanceof Request) {
      try {
        const parsed = new URL(resource.url, window.location.origin);
        if (parsed.pathname.startsWith('/api') || parsed.pathname.startsWith('/uploads')) {
          finalResource = new Request(`${cleanBase}${parsed.pathname}${parsed.search}`, resource);
        }
      } catch (err) {}
    }
  }

  return nativeFetch(finalResource, finalOptions);
};

createRoot(document.getElementById('root')).render(
  <QueryClientProvider client={queryClient}>
    <Provider store={store}>
      <App />
    </Provider>
  </QueryClientProvider>
)

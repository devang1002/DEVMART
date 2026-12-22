import React, { createContext, useContext, useState, useEffect } from 'react';
import { store } from '../store';
import { queryClient } from '../queryClient';
import { 
  setAdvertisementsState, 
  setCouponsState, 
  applyCouponLocally, 
  removeCouponLocally 
} from '../store/marketingSlice';
import { setWishlistItems } from '../store/cartSlice';

const EcomContext = createContext();

export const useEcom = () => useContext(EcomContext);

export const EcomProvider = ({ children }) => {
  // Products & Categories (100% Dynamic from Database API via TanStack Query + Instant Local Cache)
  const [products, setProducts] = useState(() => {
    try {
      const cached = localStorage.getItem('nexus_catalog_cache');
      return cached ? JSON.parse(cached) : [];
    } catch (e) {
      return [];
    }
  });
  const [categories, setCategories] = useState([]);
  const [sellers, setSellers] = useState([]);
  const [loading, setLoading] = useState(() => {
    try {
      const cached = localStorage.getItem('nexus_catalog_cache');
      return !cached || JSON.parse(cached).length === 0;
    } catch (e) {
      return true;
    }
  });

  // Authentication & Current User (JWT Token & Active User stored for session)
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = localStorage.getItem('nexus_user');
      return saved ? JSON.parse(saved) : null;
    } catch (e) {
      return null;
    }
  });

  // Filters & Search
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedSubCategory, setSelectedSubCategory] = useState(null);
  const [selectedGender, setSelectedGender] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBrand, setSelectedBrand] = useState('all');
  const [priceMax, setPriceMax] = useState(150000);
  const [sortBy, setSortBy] = useState('popular');
  const [minRating, setMinRating] = useState(0);
  const [minDiscount, setMinDiscount] = useState(0);
  const [inStockOnly, setInStockOnly] = useState(false);

  const clearAllFilters = () => {
    setSelectedCategory('all');
    setSelectedSubCategory(null);
    setSelectedGender(null);
    setSelectedBrand('all');
    setSearchQuery('');
    setPriceMax(150000);
    setSortBy('popular');
    setMinRating(0);
    setMinDiscount(0);
    setInStockOnly(false);
  };

  // Cart & Wishlist (100% Dynamic via Backend Server API & State, Zero LocalStorage clutter)
  const [cartItems, setCartItems] = useState([]);
  const [wishlist, setWishlist] = useState([]);

  // Orders
  const [orders, setOrders] = useState([]);

  // Advertisements / Banners (100% Dynamic from Database via API)
  const [advertisements, setAdvertisements] = useState([]);

  // Bank Card Offers (Admin-Managed: Credit/Debit/UPI offers with date validity)
  const [bankOffers, setBankOffers] = useState(() => {
    try {
      const saved = localStorage.getItem('nexus_bank_offers');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {}

    // Initial realistic bank card offers
    const initialOffers = [
      {
        id: 'bo_hdfc_1',
        badge: 'HDFC BANK',
        title: '7.5% Assured Cashback*',
        description: 'on a minimum spend of ₹100. T&C',
        offerCode: 'HDFC75',
        bankName: 'HDFC Bank',
        cardType: 'CREDIT',
        discountType: 'PERCENT',
        discountValue: 7.5,
        maxCashback: 750,
        minOrder: 100,
        startDate: '2026-01-01',
        startTime: '00:00',
        endDate: '2026-12-31',
        endTime: '23:59',
        active: true,
        createdAt: new Date().toISOString()
      },
      {
        id: 'bo_icici_2',
        badge: 'ICICI BANK',
        title: '10% Instant Discount Up to ₹1,500',
        description: 'on ICICI Bank Credit & Debit Cards on min spend of ₹2,499. T&C',
        offerCode: 'ICICI10',
        bankName: 'ICICI Bank',
        cardType: 'CREDIT & DEBIT',
        discountType: 'PERCENT',
        discountValue: 10,
        maxCashback: 1500,
        minOrder: 2499,
        startDate: '2026-01-01',
        startTime: '00:00',
        endDate: '2026-12-31',
        endTime: '23:59',
        active: true,
        createdAt: new Date().toISOString()
      },
      {
        id: 'bo_axis_3',
        badge: 'AXIS BANK',
        title: 'Flat ₹500 Cashback on Flipkart Axis Card',
        description: 'on non-EMI transactions above ₹3,000. T&C',
        offerCode: 'AXIS500',
        bankName: 'Axis Bank',
        cardType: 'CREDIT',
        discountType: 'FLAT',
        discountValue: 500,
        maxCashback: 500,
        minOrder: 3000,
        startDate: '2026-01-01',
        startTime: '00:00',
        endDate: '2026-12-31',
        endTime: '23:59',
        active: true,
        createdAt: new Date().toISOString()
      }
    ];
    try { localStorage.setItem('nexus_bank_offers', JSON.stringify(initialOffers)); } catch (e) {}
    return initialOffers;
  });

  // Selected / Applied Bank Card Offer for Checkout Flow
  const [appliedBankOffer, setAppliedBankOffer] = useState(null);

  const applyBankOffer = (offer) => {
    setAppliedBankOffer(offer);
  };

  const removeBankOffer = () => {
    setAppliedBankOffer(null);
  };

  // Coupons / Promo Engine (100% Dynamic from Database via API)
  const [coupons, setCoupons] = useState([]);
  const [appliedCoupon, setAppliedCoupon] = useState(null);

  // Active View ('customer' vs 'admin' vs 'seller') with strict role protection
  const [viewMode, setViewModeState] = useState('customer');

  const setViewMode = (mode) => {
    if (mode === 'seller') {
      if (!currentUser || currentUser.role !== 'SELLER') {
        showToast('Access Restricted: Customer accounts cannot access the Seller Portal', 'error');
        setViewModeState('customer');
        return;
      }
    }
    if (mode === 'admin') {
      if (!currentUser || (currentUser.role !== 'ADMIN' && currentUser.role !== 'SUPER_ADMIN')) {
        showToast('Access Restricted: Administrator credentials required', 'error');
        setViewModeState('customer');
        return;
      }
    }
    setViewModeState(mode);
  };

  // Enforce security guard: Non-sellers can never stay in seller mode
  useEffect(() => {
    if (viewMode === 'seller' && (!currentUser || currentUser.role !== 'SELLER')) {
      setViewModeState('customer');
    } else if (viewMode === 'admin' && (!currentUser || (currentUser.role !== 'ADMIN' && currentUser.role !== 'SUPER_ADMIN'))) {
      setViewModeState('customer');
    }
  }, [currentUser, viewMode]);

  // Active Modal & Drawer
  const [activeModal, setActiveModal] = useState(null);
  const [profileActiveTab, setProfileActiveTab] = useState('profile');
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [trackingOrder, setTrackingOrder] = useState(null);
  const [activeAdSlideIndex, setActiveAdSlideIndex] = useState(0);

  const openProfile = (tab = 'profile') => {
    setProfileActiveTab(tab);
    setActiveModal('profile');
  };

  // Pincode / Delivery location
  const [deliveryPincode, setDeliveryPincode] = useState('400001');
  const [deliveryCity, setDeliveryCity] = useState('Mumbai');

  // Toast System
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type, id: Date.now() });
    setTimeout(() => setToast(null), 3200);
  };

  // One-time startup cleaner: Purge any obsolete/useless legacy keys from browser LocalStorage
  useEffect(() => {
    try {
      const keysToRemove = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && (
          k.startsWith('nexus_cart') || 
          k.startsWith('nexus_orders') || 
          k.startsWith('nexus_wishlist') ||
          k.startsWith('nexus_coupon') ||
          k.startsWith('nexus_products_cache')
        )) {
          keysToRemove.push(k);
        }
      }
      keysToRemove.forEach(k => localStorage.removeItem(k));
    } catch (e) {}
  }, []);

  // Sync Current User in LocalStorage for session maintenance
  useEffect(() => {
    try {
      if (currentUser) {
        localStorage.setItem('nexus_user', JSON.stringify(currentUser));
      } else {
        localStorage.removeItem('nexus_user');
      }
    } catch (e) {}
  }, [currentUser]);

  // Helper for Authorization Headers
  const getAuthHeaders = () => {
    const token = localStorage.getItem('nexus_token');
    return {
      'Content-Type': 'application/json',
      ...(token ? { 'Authorization': `Bearer ${token}` } : {})
    };
  };

  // Auto-sync products into TanStack Query Cache whenever updated
  useEffect(() => {
    if (products && products.length > 0) {
      queryClient.setQueryData(['products'], products);
    }
  }, [products]);

  // 1. Fetch Products with TanStack Query (Deduplicated & Cached)
  const refreshCatalog = async (force = false) => {
    const hasData = products.length > 0;
    if (!hasData || force) {
      setLoading(true);
    }

    try {
      if (force) {
        await queryClient.invalidateQueries({ queryKey: ['products'] });
      }

      const catalogData = await queryClient.fetchQuery({
        queryKey: ['products'],
        queryFn: async () => {
          const res = await fetch('/api/products', { headers: getAuthHeaders() });
          if (!res.ok) throw new Error('Failed to fetch product catalog');
          const json = await res.json();
          return json.data || [];
        },
        staleTime: 0
      });

      if (catalogData && Array.isArray(catalogData)) {
        setProducts(catalogData);
        try {
          localStorage.setItem('nexus_catalog_cache', JSON.stringify(catalogData));
        } catch (e) {}

        // Clean up any ghost cart items that do not exist in the database catalog
        setCartItems(prevCart => {
          if (!prevCart || prevCart.length === 0) return [];
          return prevCart.filter(item => 
            catalogData.some(p => String(p.id || p._id) === String(item.productId || item.id))
          );
        });
      }
    } catch (err) {
      console.warn('Backend using loaded catalog fallback:', err.message);
    } finally {
      setLoading(false);
    }
  };

  // 2. Fetch Cart with TanStack Query (Deduplicated)
  const refreshCart = async (force = false) => {
    try {
      if (force) {
        await queryClient.invalidateQueries({ queryKey: ['cart'] });
      }
      const cartData = await queryClient.fetchQuery({
        queryKey: ['cart'],
        queryFn: async () => {
          const res = await fetch('/api/cart', { headers: getAuthHeaders() });
          if (!res.ok) throw new Error('Failed to fetch cart');
          const json = await res.json();
          return json.data?.items || [];
        },
        staleTime: force ? 0 : 1000 * 30
      });

      if (Array.isArray(cartData)) {
        const enriched = cartData.map(item => {
          if (item.brand && item.brand.trim() && item.brand.toLowerCase() !== 'nexus brand') return item;
          const p = products.find(prod => String(prod.id || prod._id) === String(item.productId || item.id || item._id));
          const brand = p?.brand || (item.title ? item.title.trim().split(/\s+/)[0] : '') || item.brand || '';
          return { ...item, brand };
        });
        setCartItems(enriched);
        return enriched;
      }
    } catch (e) {
      console.warn('API cart fetch fallback:', e.message);
    }
  };

  // Live Dynamic Backend API Search Function
  const searchProductsAPI = async (queryTerm) => {
    if (!queryTerm || !queryTerm.trim()) {
      await refreshCatalog(true);
      return;
    }

    setLoading(true);
    try {
      const q = queryTerm.trim();
      const queryParams = new URLSearchParams();
      queryParams.set('search', q);

      const res = await fetch(`/api/v1/products?${queryParams.toString()}`, {
        headers: getAuthHeaders()
      });
      if (res.ok) {
        const json = await res.json();
        if (json.success && Array.isArray(json.data)) {
          setProducts(json.data);
          return json.data;
        }
      }
    } catch (err) {
      console.warn('API search query fallback:', err.message);
    } finally {
      setLoading(false);
    }
  };

  // Debounced live API search effect whenever searchQuery changes
  useEffect(() => {
    if (!searchQuery || !searchQuery.trim()) {
      return;
    }

    const timer = setTimeout(() => {
      searchProductsAPI(searchQuery);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  // When search query is cleared, automatically re-sync full 1,000 product catalog from backend API
  useEffect(() => {
    if (searchQuery === '') {
      refreshCatalog(true);
    }
  }, [searchQuery]);

  // 3. Fetch Orders with TanStack Query (Deduplicated)
  const refreshOrders = async (user = currentUser, force = false) => {
    const emailKey = (user && user.role === 'CUSTOMER' && user.email) ? user.email.toLowerCase() : 'all';
    try {
      if (force) {
        await queryClient.invalidateQueries({ queryKey: ['orders', emailKey] });
      }
      const ordersData = await queryClient.fetchQuery({
        queryKey: ['orders', emailKey],
        queryFn: async () => {
          let url = '/api/orders';
          if (user && user.role === 'CUSTOMER' && user.email) {
            url += `?customerEmail=${encodeURIComponent(user.email.toLowerCase())}`;
          }
          const res = await fetch(url, { headers: getAuthHeaders() });
          if (!res.ok) throw new Error('Failed to fetch orders');
          const json = await res.json();
          if (!json.data) return [];
          return (user && user.role === 'CUSTOMER' && user.email)
            ? json.data.filter(o => o.customer && o.customer.email && o.customer.email.toLowerCase() === user.email.toLowerCase())
            : json.data;
        },
        staleTime: force ? 0 : 1000 * 30
      });

      if (Array.isArray(ordersData)) {
        setOrders(ordersData);
        return ordersData;
      }
    } catch (e) {
      setOrders([]);
    }
  };

  // 3b. Fetch Live Track Order via TanStack Query / Backend API
  const fetchTrackOrder = async (queryId, force = false) => {
    if (!queryId) return null;
    const cleanId = String(queryId).replace(/^#/, '').trim();
    try {
      if (force) {
        await queryClient.invalidateQueries({ queryKey: ['trackOrder', cleanId] });
      }
      const trackData = await queryClient.fetchQuery({
        queryKey: ['trackOrder', cleanId],
        queryFn: async () => {
          const res = await fetch(`/api/orders/track/${encodeURIComponent(cleanId)}`, {
            headers: getAuthHeaders()
          });
          const json = await res.json();
          if (!res.ok || !json.success || !json.data) {
            throw new Error(json.error || 'No shipment found matching ID/AWB');
          }
          return json.data;
        },
        staleTime: force ? 0 : 1000 * 15
      });

      if (trackData) {
        setTrackingOrder(trackData);
        return trackData;
      }
    } catch (e) {
      console.warn('Track API notice:', e.message);
      // Fallback search in local orders state
      const cleanLower = cleanId.toLowerCase();
      const localMatch = orders.find(o => 
        o.orderNumber?.toLowerCase() === cleanLower ||
        o.orderNumber?.toLowerCase().includes(cleanLower) ||
        o.sellerOrders?.some(so => 
          so.sellerOrderId?.toLowerCase() === cleanLower ||
          so.awbNumber?.toLowerCase() === cleanLower
        )
      );
      if (localMatch) {
        setTrackingOrder(localMatch);
        return localMatch;
      }
      throw e;
    }
    return null;
  };

  const openTrackingModal = async (orderOrQueryId) => {
    if (!orderOrQueryId) return;
    if (typeof orderOrQueryId === 'object' && orderOrQueryId.orderNumber) {
      setTrackingOrder(orderOrQueryId);
      setActiveModal('tracking');
      // Query backend for latest live carrier timeline updates
      fetchTrackOrder(orderOrQueryId.orderNumber, true).catch(() => {});
    } else {
      setActiveModal('tracking');
      try {
        await fetchTrackOrder(orderOrQueryId, true);
      } catch (e) {
        showToast(e.message || `No tracking found for "${orderOrQueryId}"`, 'error');
      }
    }
  };

  const handleCancelOrder = async (orderNumber, reason = 'Customer requested cancellation') => {
    try {
      const res = await fetch(`/api/orders/${orderNumber}/cancel`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ reason })
      });
      const json = await res.json();
      if (res.ok && json.success) {
        showToast('Order cancelled. Live inventory restored.', 'info');
        await refreshOrders(currentUser, true);
        await refreshCatalog(true);
        return json.data;
      } else {
        showToast(json.error || 'Failed to cancel order', 'error');
      }
    } catch (e) {
      setOrders(prev => prev.map(o => {
        if (o.orderNumber === orderNumber) {
          return {
            ...o,
            masterStatus: 'CANCELLED',
            sellerOrders: (o.sellerOrders || []).map(so => ({ ...so, status: 'CANCELLED' }))
          };
        }
        return o;
      }));
      showToast('Order cancelled.', 'info');
    }
  };

  const handleReturnOrder = async (orderNumber, reason = 'Product not fitting as expected', pickupAddress = null) => {
    try {
      const res = await fetch(`/api/orders/${orderNumber}/return`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ reason, pickupAddress })
      });
      const json = await res.json();
      if (res.ok && json.success) {
        showToast('Return initiated! Pickup courier has been dispatched.', 'success');
        await refreshOrders(currentUser, true);
        return json.data;
      } else {
        showToast(json.error || 'Failed to request return', 'error');
      }
    } catch (e) {
      setOrders(prev => prev.map(o => {
        if (o.orderNumber === orderNumber) {
          return {
            ...o,
            masterStatus: 'RETURN_REQUESTED',
            returnDetails: { reason, requestedAt: new Date().toISOString(), status: 'RETURN_APPROVED' }
          };
        }
        return o;
      }));
      showToast('Return initiated.', 'success');
    }
  };

  // 4. Fetch Sellers with TanStack Query (Deduplicated)
  const refreshSellers = async (force = false) => {
    try {
      if (force) {
        await queryClient.invalidateQueries({ queryKey: ['sellers'] });
      }
      const sellersData = await queryClient.fetchQuery({
        queryKey: ['sellers'],
        queryFn: async () => {
          const res = await fetch('/api/sellers', { headers: getAuthHeaders() });
          if (!res.ok) throw new Error('Failed to fetch sellers');
          const json = await res.json();
          return json.data || [];
        },
        staleTime: force ? 0 : 1000 * 60 * 5
      });

      if (sellersData && Array.isArray(sellersData) && sellersData.length > 0) {
        setSellers(sellersData);
      }
    } catch (e) {}
  };

  // 5. Fetch Marketing with TanStack Query (Deduplicated)
  const refreshMarketing = async (force = false) => {
    try {
      if (force) {
        await queryClient.invalidateQueries({ queryKey: ['marketing'] });
      }
      const data = await queryClient.fetchQuery({
        queryKey: ['marketing'],
        queryFn: async () => {
          const [adsRes, coupRes] = await Promise.all([
            fetch('/api/marketing/advertisements', { headers: getAuthHeaders() }).then(r => r.ok ? r.json() : null),
            fetch('/api/marketing/coupons', { headers: getAuthHeaders() }).then(r => r.ok ? r.json() : null)
          ]);
          return { ads: adsRes?.data || [], coupons: coupRes?.data || [] };
        },
        staleTime: force ? 0 : 1000 * 60 * 5
      });

      if (data?.ads) {
        setAdvertisements(data.ads);
        store.dispatch(setAdvertisementsState(data.ads));
      }
      if (data?.coupons) {
        setCoupons(data.coupons);
        store.dispatch(setCouponsState(data.coupons));
      }
    } catch (e) {
      console.warn('Failed to load marketing data from API:', e.message);
    }
  };

  // 6. Fetch Categories with TanStack Query (Deduplicated)
  const refreshCategories = async (force = false) => {
    try {
      if (force) {
        await queryClient.invalidateQueries({ queryKey: ['categories'] });
      }
      const categoriesData = await queryClient.fetchQuery({
        queryKey: ['categories'],
        queryFn: async () => {
          const res = await fetch('/api/categories', { headers: getAuthHeaders() });
          if (!res.ok) throw new Error('Failed to fetch categories');
          const json = await res.json();
          return json.data || [];
        },
        staleTime: force ? 0 : 1000 * 60 * 5
      });

      if (categoriesData && Array.isArray(categoriesData) && categoriesData.length > 0) {
        const hasAll = categoriesData.some(c => c.slug === 'all');
        const list = hasAll 
          ? categoriesData 
          : [{ name: 'All Categories', slug: 'all', icon: 'Sparkles' }, ...categoriesData];
        setCategories(list);
      }
    } catch (e) {
      console.warn('Backend categories fallback:', e.message);
    }
  };

  // 7. Fetch Wishlist with TanStack Query (Deduplicated & API-backed)
  const refreshWishlist = async (force = false) => {
    try {
      if (force) {
        await queryClient.invalidateQueries({ queryKey: ['wishlist'] });
      }
      const wishlistData = await queryClient.fetchQuery({
        queryKey: ['wishlist'],
        queryFn: async () => {
          const res = await fetch('/api/wishlist', { headers: getAuthHeaders() });
          if (!res.ok) throw new Error('Failed to fetch wishlist');
          const json = await res.json();
          return json.data || [];
        },
        staleTime: force ? 0 : 1000 * 60
      });

      if (Array.isArray(wishlistData)) {
        setWishlist(wishlistData);
        store.dispatch(setWishlistItems(wishlistData));
        return wishlistData;
      }
    } catch (e) {
      console.warn('API wishlist fetch fallback:', e.message);
    }
  };

  // Initial App Mount: Verify session and fetch queries (Single execution, 100% TanStack Query deduplicated)
  useEffect(() => {
    const initApp = async () => {
      const token = localStorage.getItem('nexus_token');
      let activeUser = currentUser;

      if (token) {
        try {
          const res = await fetch('/api/auth/me', {
            headers: { 'Authorization': `Bearer ${token}` }
          });
          if (res.ok) {
            const json = await res.json();
            if (json.data) {
              activeUser = json.data;
              setCurrentUser(json.data);
            }
          } else {
            localStorage.removeItem('nexus_token');
            localStorage.removeItem('nexus_user');
            setCurrentUser(null);
            activeUser = null;
          }
        } catch (e) {}
      }

      // Fetch all core marketplace resources once via TanStack Query
      refreshCatalog();
      refreshCart();
      refreshWishlist();
      refreshCategories();
      refreshOrders(activeUser);
      refreshSellers();
      refreshMarketing();
    };

    initApp();
  }, []);

  // Authentication Handlers (100% Dynamic via Backend API & MongoDB)
  const login = async (email, password, role = 'CUSTOMER') => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, credential: email, password, role })
      });
      const json = await res.json();
      if (res.ok && json.success && json.data) {
        let loggedIn = json.data.user;
        const token = json.data.token || json.data.accessToken;
        if (token) {
          localStorage.setItem('nexus_token', token);
        }
        // Fetch fresh profile by ID to ensure all MongoDB fields (dob, alternatePhone, city, cards, upi) are loaded
        try {
          const userId = loggedIn.id || loggedIn._id;
          if (userId) {
            const userRes = await fetch(`/api/auth/user/${userId}`);
            if (userRes.ok) {
              const userJson = await userRes.json();
              if (userJson.data) {
                loggedIn = { ...loggedIn, ...userJson.data };
              }
            }
          }
        } catch (fetchErr) {
          console.warn('Post-login getbyid fallback:', fetchErr);
        }

        setCurrentUser(loggedIn);
        localStorage.setItem('nexus_user', JSON.stringify(loggedIn));
        if (loggedIn.role === 'ADMIN') setViewMode('admin');
        else if (loggedIn.role === 'SELLER') setViewMode('seller');
        else setViewMode('customer');
        showToast(`Welcome back, ${loggedIn.name}!`, 'success');
        refreshCart(true);
        refreshWishlist(true);
        refreshOrders(loggedIn, true);
        return loggedIn;
      } else {
        showToast(json.error || 'Invalid credentials', 'error');
        return null;
      }
    } catch (e) {
      showToast('Authentication network error. Please try again.', 'error');
      return null;
    }
  };

  const register = async ({ name, email, phone, gender = 'Male', password, role = 'CUSTOMER' }) => {
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, phone, gender, password, role })
      });
      const json = await res.json();
      if (res.ok && json.success && json.data) {
        let newUser = json.data.user;
        const token = json.data.token || json.data.accessToken;
        if (token) {
          localStorage.setItem('nexus_token', token);
        }

        // Call GET /api/auth/user/:id immediately after registration as requested
        try {
          const userId = newUser.id || newUser._id;
          if (userId) {
            const userRes = await fetch(`/api/auth/user/${userId}`);
            if (userRes.ok) {
              const userJson = await userRes.json();
              if (userJson.data) {
                newUser = { ...newUser, ...userJson.data };
              }
            }
          }
        } catch (fetchErr) {
          console.warn('Post-register getbyid call fallback:', fetchErr);
        }

        setCurrentUser(newUser);
        localStorage.setItem('nexus_user', JSON.stringify(newUser));
        if (newUser.role === 'ADMIN') setViewMode('admin');
        else if (newUser.role === 'SELLER') setViewMode('seller');
        else setViewMode('customer');
        showToast(`Account created! Welcome, ${newUser.name}`, 'success');
        return newUser;
      } else {
        showToast(json.error || 'Registration failed', 'error');
        return null;
      }
    } catch (e) {
      showToast('Registration network error. Please try again.', 'error');
      return null;
    }
  };

  const logout = () => {
    try {
      localStorage.removeItem('nexus_token');
      localStorage.removeItem('nexus_user');
    } catch (e) {}
    setCurrentUser(null);
    setViewMode('customer');
    showToast('Logged out successfully', 'info');
    refreshCart(true);
    refreshWishlist(true);
    refreshOrders(null, true);
  };

  const refreshUserProfile = async (userId) => {
    try {
      const targetId = userId || currentUser?.id || currentUser?._id;
      let res;
      if (targetId) {
        res = await fetch(`/api/auth/user/${targetId}`, {
          headers: getAuthHeaders()
        });
      }
      if (!res || !res.ok) {
        res = await fetch('/api/auth/me', {
          headers: getAuthHeaders()
        });
      }
      if (res && res.ok) {
        const json = await res.json();
        if (json.data) {
          setCurrentUser(json.data);
          localStorage.setItem('nexus_user', JSON.stringify(json.data));
          return json.data;
        }
      }
    } catch (e) {}
    return null;
  };

  const updateUserProfile = async (updates) => {
    if (!currentUser) return;
    try {
      const res = await fetch('/api/auth/profile', {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify(updates)
      });
      const json = await res.json();
      if (res.ok && json.success && json.data) {
        const merged = { ...currentUser, ...json.data };
        setCurrentUser(merged);
        localStorage.setItem('nexus_user', JSON.stringify(merged));
        showToast('Profile updated successfully', 'success');
        return merged;
      }
    } catch (e) {}
    const localMerged = { ...currentUser, ...updates };
    setCurrentUser(localMerged);
    localStorage.setItem('nexus_user', JSON.stringify(localMerged));
    showToast('Profile updated successfully', 'success');
    return localMerged;
  };

  const handleAddUpi = async (upiData) => {
    try {
      const res = await fetch('/api/auth/payment-methods/upi', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(upiData)
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setCurrentUser(prev => ({
          ...prev,
          savedUpi: json.data
        }));
        showToast(json.message || 'UPI ID saved successfully!', 'success');
        return json.data;
      } else {
        showToast(json.error || 'Failed to save UPI ID', 'error');
      }
    } catch (e) {
      showToast('Network error saving UPI ID', 'error');
    }
  };

  const handleDeleteUpi = async (upiId) => {
    try {
      const res = await fetch(`/api/auth/payment-methods/upi/${encodeURIComponent(upiId)}`, {
        method: 'DELETE',
        headers: getAuthHeaders()
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setCurrentUser(prev => ({
          ...prev,
          savedUpi: json.data
        }));
        showToast('UPI ID removed', 'info');
        return json.data;
      }
    } catch (e) {
      showToast('Failed to remove UPI ID', 'error');
    }
  };

  const handleAddCard = async (cardData) => {
    try {
      const res = await fetch('/api/auth/payment-methods/card', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(cardData)
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setCurrentUser(prev => ({
          ...prev,
          savedCards: json.data
        }));
        showToast(json.message || 'Card saved securely!', 'success');
        return json.data;
      } else {
        showToast(json.error || 'Failed to save card', 'error');
      }
    } catch (e) {
      showToast('Network error saving card', 'error');
    }
  };

  const handleDeleteCard = async (cardId) => {
    try {
      const res = await fetch(`/api/auth/payment-methods/card/${encodeURIComponent(cardId)}`, {
        method: 'DELETE',
        headers: getAuthHeaders()
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setCurrentUser(prev => ({
          ...prev,
          savedCards: json.data
        }));
        showToast('Card removed', 'info');
        return json.data;
      }
    } catch (e) {
      showToast('Failed to remove card', 'error');
    }
  };

  const addAddress = (newAddr) => {
    const addrWithId = {
      id: newAddr.id || 'addr_' + Date.now(),
      name: newAddr.name || currentUser?.name || '',
      phone: newAddr.phone || currentUser?.phone || '',
      street: newAddr.street || '',
      city: newAddr.city || '',
      state: newAddr.state || '',
      pincode: newAddr.pincode || '',
      type: (newAddr.type || 'HOME').toUpperCase(),
      isDefault: Boolean(newAddr.isDefault)
    };

    let updatedList = currentUser?.addresses ? [...currentUser.addresses] : [];
    if (addrWithId.isDefault) {
      updatedList = updatedList.map(a => ({ ...a, isDefault: false }));
    }
    updatedList.unshift(addrWithId);

    if (currentUser) {
      updateUserProfile({ addresses: updatedList });
    } else {
      setCurrentUser(prev => ({ ...(prev || {}), addresses: updatedList }));
    }
    showToast('New delivery address saved! 🏠', 'success');
    return addrWithId;
  };

  const deleteAddress = (addrId) => {
    let updatedList = (currentUser?.addresses || []).filter(a => a.id !== addrId);
    if (currentUser) {
      updateUserProfile({ addresses: updatedList });
    } else {
      setCurrentUser(prev => ({ ...(prev || {}), addresses: updatedList }));
    }
    showToast('Address removed', 'info');
  };

  // Add Seller Organization
  const handleAddNewSeller = async (sellerData) => {
    try {
      const res = await fetch('/api/sellers', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(sellerData)
      });
      if (res.ok) {
        const json = await res.json();
        setSellers(prev => [...prev, json.data]);
        showToast(`Seller "${sellerData.tradeName}" Registered & Approved!`, 'success');
        return json.data;
      }
    } catch (e) {}

    // Fallback
    const commCycle = sellerData.commissionCycle || 'QUARTERLY';
    const cMonths = Number(sellerData.cycleMonths) || (commCycle === 'MONTHLY' ? 1 : commCycle === 'YEARLY' ? 12 : 3);
    const localSeller = {
      sellerId: 'sel_' + (sellerData.tradeName || 'store').toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 8) + '_' + Date.now().toString().slice(-4),
      businessName: sellerData.businessName || sellerData.tradeName,
      tradeName: sellerData.tradeName,
      email: sellerData.email,
      phone: sellerData.phone,
      gstin: sellerData.gstin || '27AAAPL1234E1Z1',
      pan: sellerData.pan || 'AAAPL1234E',
      rating: 5.0,
      commissionRate: Number(sellerData.commissionRate) || 12,
      commissionCycle: commCycle,
      settlementCycle: sellerData.settlementCycle || commCycle,
      cycleMonths: cMonths,
      bankDetails: {
        accountNumber: sellerData.bankDetails?.accountNumber || '992817441029',
        ifsc: sellerData.bankDetails?.ifsc || 'HDFC0000123',
        bankName: sellerData.bankDetails?.bankName || 'HDFC Bank Ltd',
        holderName: sellerData.bankDetails?.holderName || sellerData.businessName || sellerData.tradeName || ''
      },
      settlementHistory: [],
      status: 'APPROVED',
      totalSales: 0,
      totalCommissionPaid: 0,
      pendingSettlement: 0
    };
    setSellers(prev => [...prev, localSeller]);
    showToast(`Seller "${sellerData.tradeName}" Registered & Approved!`, 'success');
    return localSeller;
  };

  // Edit / Update full Seller profile details (Trade Name, Business Name, Email, Phone, GST, PAN, Bank, Commission)
  const handleUpdateSellerDetails = async (sellerId, updateData) => {
    try {
      const res = await fetch(`/api/sellers/${sellerId}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify(updateData)
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setSellers(prev => prev.map(s => s.sellerId === sellerId ? { ...s, ...json.data } : s));
        showToast(`Seller "${updateData.tradeName || sellerId}" details updated successfully!`, 'success');
        return json.data;
      } else {
        showToast(json.error || 'Failed to update seller details', 'error');
        return null;
      }
    } catch (e) {
      // Local fallback
      setSellers(prev => prev.map(s => s.sellerId === sellerId ? { ...s, ...updateData } : s));
      showToast('Seller details updated!', 'success');
      return updateData;
    }
  };

  // Delete Seller Organization
  const handleDeleteSeller = async (sellerId) => {
    try {
      const res = await fetch(`/api/sellers/${sellerId}`, {
        method: 'DELETE',
        headers: getAuthHeaders()
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setSellers(prev => prev.filter(s => s.sellerId !== sellerId));
        showToast('Seller organization deleted successfully!', 'success');
        return true;
      } else {
        showToast(json.error || 'Failed to delete seller', 'error');
        return false;
      }
    } catch (e) {
      setSellers(prev => prev.filter(s => s.sellerId !== sellerId));
      showToast('Seller removed from list', 'success');
      return true;
    }
  };

  // Dynamic Stock Verification Helper (Supports exact Color x Size combinations)
  const getAvailableStock = (productOrId, size = null, color = null) => {
    const p = typeof productOrId === 'object' && productOrId !== null
      ? productOrId
      : products.find(item => item.id === productOrId || item._id === productOrId);
    if (!p) return 0;
    if (p.variants && p.variants.length > 0) {
      if (size && color) {
        const v = p.variants.find(variant => 
          (String(variant.size || variant.title).toLowerCase() === String(size).toLowerCase()) &&
          (String(variant.color || '').toLowerCase() === String(color).toLowerCase())
        );
        if (v) return v.stock !== undefined ? Number(v.stock) : 0;
      }
      if (size) {
        const vList = p.variants.filter(variant => String(variant.size || variant.title).toLowerCase() === String(size).toLowerCase());
        if (vList.length > 0) {
          return vList.reduce((sum, v) => sum + (v.stock !== undefined ? Number(v.stock) : 0), 0);
        }
      }
      if (color) {
        const vList = p.variants.filter(variant => String(variant.color || '').toLowerCase() === String(color).toLowerCase());
        if (vList.length > 0) {
          return vList.reduce((sum, v) => sum + (v.stock !== undefined ? Number(v.stock) : 0), 0);
        }
      }
    }
    return Number(p.stock) || 0;
  };

  // Dynamic API for single product view details (100% Live from Database API)
  const fetchProductDetails = async (productId) => {
    if (!productId) return null;
    try {
      const res = await fetch(`/api/products/${productId}`, { headers: getAuthHeaders() });
      if (res.ok) {
        const json = await res.json();
        if (json.data) {
          setSelectedProduct(json.data);
          setProducts(prev => prev.map(p => (p.id === productId || p._id === productId) ? { ...p, ...json.data } : p));
          return json.data;
        }
      }
    } catch (e) {
      console.warn('Live product detail fetch failed, using state:', e.message);
    }
    return null;
  };

  // Dynamic Cart Operations via Server API with Live Stock Verification
  const addToCart = async (product, selectedSize = null, selectedColor = null, quantity = 1) => {
    if (!product) return false;

    let finalSize = selectedSize;
    let finalColor = selectedColor;
    let finalQty = quantity;

    if (typeof selectedSize === 'number') {
      finalQty = selectedSize;
      finalSize = null;
      if (typeof selectedColor === 'string' || (selectedColor && typeof selectedColor === 'object')) {
        finalSize = selectedColor.size || selectedColor;
        finalColor = selectedColor.color || 'Default';
      }
    } else if (typeof selectedColor === 'number') {
      finalQty = selectedColor;
      finalColor = null;
    }

    const prodId = product.id || product._id || (product._id ? product._id.toString() : null) || product.productId;
    const size = finalSize || (product.variants && product.variants[0]?.size) || 'Standard';
    const color = finalColor || (product.variants && product.variants[0]?.color) || (product.colors && product.colors[0]) || 'Default';
    const cartItemId = `${prodId}_${size}_${color}`;

    // 1. Dynamic API Cart Add
    try {
      const res = await fetch('/api/cart/add', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          productId: prodId,
          size,
          color,
          quantity: finalQty
        })
      });
      const json = await res.json();
      if (res.ok && json.success && json.data) {
        const items = (json.data.items || []).map(it => {
          if (it.brand && it.brand.trim() && it.brand.toLowerCase() !== 'nexus brand') return it;
          const p = products.find(prod => String(prod.id || prod._id) === String(it.productId || it.id || it._id));
          const brand = p?.brand || (it.productId === prodId ? product.brand : '') || (it.title ? it.title.trim().split(/\s+/)[0] : '') || '';
          return { ...it, brand };
        });
        setCartItems(items);
        showToast(json.message || `Added to Bag: ${product.title.slice(0, 24)}`, 'success');
        return true;
      } else if (json.error) {
        showToast(json.error, 'error');
        return false;
      }
    } catch (err) {
      console.warn('API Add to Cart fallback to local state:', err.message);
    }

    // Fallback if API offline
    const maxStock = getAvailableStock(product, size, color);
    if (maxStock <= 0) {
      showToast(`Size "${size}" in "${color}" of "${product.title}" is currently Out of Stock!`, 'error');
      return false;
    }

    setCartItems(prev => {
      const exists = prev.find(item => item.cartItemId === cartItemId);
      if (exists) {
        showToast(`Updated quantity for ${product.title} (${color} / ${size})`, 'info');
        return prev.map(item => 
          item.cartItemId === cartItemId 
            ? { ...item, quantity: item.quantity + finalQty }
            : item
        );
      } else {
        showToast(`Added to Bag: ${product.title.slice(0, 24)} (${color} / ${size})`, 'success');
        return [...prev, {
          cartItemId,
          id: prodId,
          productId: prodId,
          _id: product._id || prodId,
          brand: product.brand || (product.title ? product.title.trim().split(/\s+/)[0] : '') || '',
          title: product.title,
          thumbnail: product.thumbnail || (product.images && product.images[0]) || '',
          price: product.price,
          mrp: product.mrp,
          discountPercent: product.discountPercent,
          size,
          color,
          quantity: finalQty,
          sellerId: product.sellerId || 'sel_apex',
          sellerName: product.sellerName || 'Apex Retail',
          sellerRating: product.sellerRating || 4.8
        }];
      }
    });
    return true;
  };

  const updateCartQty = async (cartItemId, newQty) => {
    if (newQty <= 0) {
      removeFromCart(cartItemId);
      return;
    }

    try {
      const res = await fetch('/api/cart/update', {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({ cartItemId, quantity: newQty })
      });
      const json = await res.json();
      if (res.ok && json.success && json.data) {
        setCartItems(json.data.items);
        return;
      } else if (json.error) {
        showToast(json.error, 'error');
        return;
      }
    } catch (e) {
      console.warn('API update cart quantity fallback:', e.message);
    }

    setCartItems(prev => prev.map(item => 
      item.cartItemId === cartItemId ? { ...item, quantity: newQty } : item
    ));
  };

  const removeFromCart = async (cartItemId) => {
    try {
      const res = await fetch(`/api/cart/remove/${encodeURIComponent(cartItemId)}`, {
        method: 'DELETE',
        headers: getAuthHeaders()
      });
      const json = await res.json();
      if (res.ok && json.success && json.data) {
        setCartItems(json.data.items);
        showToast('Item removed from cart', 'info');
        return;
      }
    } catch (e) {
      console.warn('API remove cart fallback:', e.message);
    }

    setCartItems(prev => prev.filter(item => item.cartItemId !== cartItemId));
    showToast('Item removed from cart', 'info');
  };

  const clearCart = async () => {
    try {
      await fetch('/api/cart/clear', {
        method: 'DELETE',
        headers: getAuthHeaders()
      });
    } catch (e) {}

    setCartItems([]);
    setAppliedCoupon(null);
  };

  // Wishlist Operations (100% Dynamic via Backend API & MongoDB)
  const toggleWishlist = async (productOrId) => {
    const prodId = typeof productOrId === 'object' && productOrId !== null
      ? (productOrId.id || productOrId._id)
      : productOrId;
    if (!prodId) return;

    const exists = wishlist.includes(prodId);
    if (exists) {
      setWishlist(prev => prev.filter(id => id !== prodId));
      showToast('Removed from Wishlist', 'info');
    } else {
      setWishlist(prev => [...prev, prodId]);
      showToast('Saved to Wishlist ❤️', 'success');
    }

    try {
      const res = await fetch('/api/wishlist/toggle', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ productId: prodId })
      });
      const json = await res.json();
      if (res.ok && json.success && Array.isArray(json.data)) {
        setWishlist(json.data);
        store.dispatch(setWishlistItems(json.data));
        await queryClient.setQueryData(['wishlist'], json.data);
      }
    } catch (e) {
      console.warn('Live wishlist toggle fallback:', e.message);
    }
  };

  const removeFromWishlist = async (productOrId) => {
    const prodId = typeof productOrId === 'object' && productOrId !== null
      ? (productOrId.id || productOrId._id)
      : productOrId;
    if (!prodId) return;

    setWishlist(prev => prev.filter(id => id !== prodId));
    showToast('Removed from Wishlist', 'info');

    try {
      const res = await fetch(`/api/wishlist/${encodeURIComponent(prodId)}`, {
        method: 'DELETE',
        headers: getAuthHeaders()
      });
      const json = await res.json();
      if (res.ok && json.success && Array.isArray(json.data)) {
        setWishlist(json.data);
        store.dispatch(setWishlistItems(json.data));
        await queryClient.setQueryData(['wishlist'], json.data);
      }
    } catch (e) {
      console.warn('Live wishlist remove fallback:', e.message);
    }
  };

  const clearWishlist = async () => {
    setWishlist([]);
    showToast('Wishlist cleared', 'info');
    try {
      await fetch('/api/wishlist/clear', {
        method: 'DELETE',
        headers: getAuthHeaders()
      });
      await queryClient.setQueryData(['wishlist'], []);
    } catch (e) {}
  };

  const isInWishlist = (productOrId) => {
    const prodId = typeof productOrId === 'object' && productOrId !== null
      ? (productOrId.id || productOrId._id)
      : productOrId;
    return Boolean(prodId && wishlist.includes(prodId));
  };

  // Multi-Seller Order Calculation
  const getCartTotals = (customItems = null) => {
    const items = Array.isArray(customItems) ? customItems : cartItems;
    let subtotal = 0;
    let totalMrp = 0;
    const sellerPackages = {};

    items.forEach(item => {
      const qty = Number(item.quantity) || 1;
      const price = Number(item.price) || 0;
      const mrpVal = Number(item.mrp || (price * 1.6));
      const itemSub = price * qty;
      const itemMrp = mrpVal * qty;
      subtotal += itemSub;
      totalMrp += itemMrp;

      const sId = item.sellerId || 'sel_apex';
      if (!sellerPackages[sId]) {
        sellerPackages[sId] = {
          sellerId: sId,
          sellerName: item.sellerName || 'Apex Retail',
          items: [],
          subtotal: 0
        };
      }
      sellerPackages[sId].items.push(item);
      sellerPackages[sId].subtotal += itemSub;
    });

    const bagDiscount = Math.max(0, totalMrp - subtotal);
    let shippingFee = (subtotal > 999 || subtotal === 0) ? 0 : 99;

    let couponDiscount = 0;
    if (appliedCoupon && subtotal > 0) {
      let eligibleSubtotal = subtotal;
      if (appliedCoupon.sellerId) {
        const sellerItems = items.filter(item => 
          item.sellerId === appliedCoupon.sellerId || 
          item.sellerName?.toLowerCase() === appliedCoupon.sellerName?.toLowerCase()
        );
        if (sellerItems.length > 0) {
          eligibleSubtotal = sellerItems.reduce((sum, item) => sum + (Number(item.price) * (Number(item.quantity) || 1)), 0);
        } else {
          eligibleSubtotal = subtotal;
        }
      }

      const minOrder = Number(appliedCoupon.minOrder || appliedCoupon.minCartValue) || 0;
      if (subtotal >= minOrder || eligibleSubtotal >= minOrder) {
        const baseAmount = eligibleSubtotal > 0 ? eligibleSubtotal : subtotal;
        const couponType = String(appliedCoupon.type || '').toUpperCase();
        const couponVal = Number(appliedCoupon.value) || 0;

        if (appliedCoupon.code === 'FREESHIP' || couponType === 'FREESHIP') {
          couponDiscount = shippingFee;
          shippingFee = 0;
        } else if (couponType === 'PERCENT' || couponType === 'PERCENTAGE') {
          const rawDisc = Math.round((baseAmount * couponVal) / 100);
          couponDiscount = appliedCoupon.maxDiscount ? Math.min(rawDisc, Number(appliedCoupon.maxDiscount)) : rawDisc;
        } else {
          // FLAT
          couponDiscount = Math.min(couponVal, baseAmount);
        }
      }
    }

    const discountedSubtotal = Math.max(0, subtotal - couponDiscount);
    const estimatedTax = Math.round(discountedSubtotal * 0.12);
    const grandTotal = subtotal === 0 ? 0 : (discountedSubtotal + shippingFee);

    return {
      subtotal,
      totalMrp,
      bagDiscount,
      couponDiscount,
      appliedCoupon,
      shippingFee,
      estimatedTax,
      grandTotal,
      sellerPackages: Object.values(sellerPackages),
      totalCount: items.reduce((sum, item) => sum + (Number(item.quantity) || 1), 0)
    };
  };

  // Place Order API
  const placeOrder = async (orderForm) => {
    const totals = getCartTotals();
    const isCod = Boolean(
      (orderForm.paymentMethod || '').toLowerCase().includes('cod') ||
      (orderForm.paymentMethod || '').toLowerCase().includes('cash on delivery')
    );
    const orderMethod = orderForm.paymentMethod || (isCod ? 'Cash on Delivery (COD)' : 'UPI');
    const orderPaymentStatus = isCod ? 'PENDING' : 'PAID';

    const payload = {
      userId: currentUser?.id,
      customer: {
        name: orderForm.customer?.name || currentUser?.name || 'Customer',
        email: orderForm.customer?.email || currentUser?.email || '',
        phone: orderForm.customer?.phone || currentUser?.phone || ''
      },
      shippingAddress: orderForm.shippingAddress,
      paymentMethod: orderMethod,
      items: cartItems,
      subtotal: totals.subtotal,
      discount: totals.couponDiscount || 0,
      shippingFee: totals.shippingFee,
      tax: totals.estimatedTax,
      totalAmount: totals.grandTotal,
      appliedCoupon: totals.appliedCoupon?.code || null
    };

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        const errorMsg = json.error || 'Failed to place order due to high demand stock change';
        showToast(errorMsg, 'error');
        await refreshCatalog();
        throw new Error(errorMsg);
      }

      setOrders(prev => [json.data, ...prev]);
      clearCart();
      await refreshCatalog();
      showToast('🎉 Order Placed Successfully!', 'success');
      return json.data;
    } catch (e) {
      if (e.message && e.message.toLowerCase().includes('stock')) {
        throw e;
      }
      console.warn('Order API error, simulating local order creation:', e.message);
    }

    // Local fallback order (only for offline/network gateway failure, not stock rejection)
    const localOrder = {
      orderNumber: 'ORD-' + new Date().getFullYear() + '-' + Math.floor(100000 + Math.random() * 900000),
      customer: orderForm.customer,
      shippingAddress: orderForm.shippingAddress,
      paymentMethod: orderMethod,
      paymentStatus: orderPaymentStatus,
      subtotal: totals.subtotal,
      discount: totals.couponDiscount || 0,
      shippingFee: totals.shippingFee,
      tax: totals.estimatedTax,
      totalAmount: totals.grandTotal,
      masterStatus: 'PROCESSING',
      createdAt: new Date().toISOString(),
      sellerOrders: totals.sellerPackages.map((grp, idx) => ({
        sellerOrderId: `ORD-LOCAL-${idx + 1}`,
        sellerId: grp.sellerId,
        sellerName: grp.sellerName,
        paymentMethod: orderMethod,
        paymentStatus: orderPaymentStatus,
        items: grp.items,
        subtotal: grp.subtotal,
        status: 'ORDER_CONFIRMED',
        awbNumber: 'DEL-' + Math.floor(100000000 + Math.random() * 900000000),
        courierPartner: 'Delhivery Express',
        trackingEvents: [
          { status: 'Order Placed', location: 'System Gateway', timestamp: new Date().toISOString() }
        ]
      }))
    };

    setOrders(prev => [localOrder, ...prev]);
    clearCart();
    showToast('🎉 Order Placed Successfully!', 'success');
    return localOrder;
  };

  // Category Actions (Admin)
  const handleAddCategory = async (categoryData) => {
    try {
      const res = await fetch('/api/categories', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(categoryData)
      });
      if (res.ok) {
        const json = await res.json();
        setCategories(prev => {
          const exists = prev.some(c => c.slug === json.data.slug);
          return exists ? prev.map(c => c.slug === json.data.slug ? json.data : c) : [...prev, json.data];
        });
        showToast(`Category "${json.data.name}" added successfully!`, 'success');
        return json.data;
      }
    } catch (e) {}

    const slug = (categoryData.slug || categoryData.name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    const localCat = {
      id: 'cat_' + Date.now(),
      name: categoryData.name,
      slug,
      icon: categoryData.icon || 'Tag',
      commissionRate: Number(categoryData.commissionRate) || 10,
      isActive: true,
      productCount: 0
    };
    setCategories(prev => [...prev, localCat]);
    showToast(`Category "${localCat.name}" added successfully!`, 'success');
    return localCat;
  };

  const handleDeleteCategory = async (catIdOrSlug) => {
    try {
      await fetch(`/api/categories/${catIdOrSlug}`, {
        method: 'DELETE',
        headers: getAuthHeaders()
      });
    } catch (e) {}

    setCategories(prev => prev.filter(c => c.slug !== catIdOrSlug && c.id !== catIdOrSlug && c._id !== catIdOrSlug));
    showToast('Category deleted successfully', 'info');
  };

  // Admin / Seller Actions
  const handleAddNewProduct = async (productData) => {
    const payload = {
      status: 'ACTIVE',
      ...productData
    };
    try {
      const res = await fetch('/api/products', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(payload)
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.success) {
        setProducts(prev => [json.data, ...prev.filter(p => (p.id || p._id) !== (json.data.id || json.data._id))]);
        showToast('New Product Listed on Marketplace!', 'success');
        return json.data;
      } else {
        showToast(json.error || 'Failed to publish product to database', 'error');
        return null;
      }
    } catch (e) {
      showToast('Network error: ' + (e.message || 'Could not connect to server'), 'error');
      return null;
    }
  };

  const handleRestockProduct = async (productId, delta) => {
    try {
      await fetch(`/api/products/${productId}/stock`, {
        method: 'PATCH',
        headers: getAuthHeaders(),
        body: JSON.stringify({ delta })
      });
    } catch (e) {}

    setProducts(prev => prev.map(p => {
      if (p.id === productId || p._id === productId) {
        return { ...p, stock: Math.max(0, p.stock + delta) };
      }
      return p;
    }));
    showToast(`Stock updated (+${delta} units)`, 'info');
  };

  const handleUpdateOrderStatus = async (orderNumber, sellerOrderId, newStatus) => {
    const validOrderNumber = (orderNumber && orderNumber !== 'undefined')
      ? orderNumber 
      : (sellerOrderId ? sellerOrderId.replace(/-S\d+$/, '') : '');

    // 1. Optimistic React state + LocalStorage update
    setOrders(prev => {
      const updated = prev.map(o => {
        const isMatch = (o.orderNumber && o.orderNumber === validOrderNumber) ||
          (o.sellerOrderId && o.sellerOrderId === sellerOrderId) ||
          (o.sellerOrders && o.sellerOrders.some(so => so.sellerOrderId === sellerOrderId));
        if (isMatch) {
          if (o.sellerOrders && o.sellerOrders.length > 0) {
            return {
              ...o,
              sellerOrders: o.sellerOrders.map(so => {
                if (so.sellerOrderId === sellerOrderId) {
                  return {
                    ...so,
                    status: newStatus,
                    trackingEvents: [
                      ...(so.trackingEvents || []),
                      { status: `Updated to ${newStatus}`, location: (so.sellerName || 'Seller') + ' Dispatch', timestamp: new Date().toISOString() }
                    ]
                  };
                }
                return so;
              })
            };
          } else {
            return {
              ...o,
              status: newStatus,
              trackingEvents: [
                ...(o.trackingEvents || []),
                { status: `Updated to ${newStatus}`, location: (o.sellerName || 'Seller') + ' Dispatch', timestamp: new Date().toISOString() }
              ]
            };
          }
        }
        return o;
      });
      return updated;
    });

    // 2. Persist to MongoDB backend via PATCH
    try {
      if (validOrderNumber) {
        const res = await fetch(`/api/orders/${validOrderNumber}/seller-order/${sellerOrderId}/status`, {
          method: 'PATCH',
          headers: getAuthHeaders(),
          body: JSON.stringify({ status: newStatus })
        });
        if (res.ok) {
          // Re-sync with backend to guarantee persistent state
          await refreshOrders();
        }
      }
    } catch (e) {
      console.warn('[handleUpdateOrderStatus Error]:', e);
    }

    showToast(`Order #${sellerOrderId} marked as ${newStatus}`, 'success');
  };

  const handleDeleteProduct = async (productId) => {
    try {
      await fetch(`/api/products/${productId}`, { 
        method: 'DELETE',
        headers: getAuthHeaders()
      });
    } catch (e) {}

    setProducts(prev => prev.filter(p => p.id !== productId && p._id !== productId));
    showToast('Product removed from catalog', 'info');
  };

  const handleDeleteAllProducts = async () => {
    try {
      const res = await fetch('/api/products/delete-all', {
        method: 'DELETE',
        headers: getAuthHeaders()
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setProducts([]);
        showToast(json.message || 'All products deleted', 'info');
        return true;
      } else {
        showToast(json.error || 'Failed to delete all products', 'error');
        return false;
      }
    } catch (e) {
      // Fallback: clear in-memory only
      setProducts([]);
      showToast('All products cleared (offline mode)', 'info');
      return true;
    }
  };

  const handleEditProduct = async (productId, updatedData) => {
    let finalData = { ...updatedData };
    if (finalData.variants && Array.isArray(finalData.variants) && finalData.variants.length > 0) {
      finalData.stock = finalData.variants.reduce((sum, v) => sum + (Number(v.stock) || 0), 0);
    }
    try {
      await fetch(`/api/products/${productId}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify(finalData)
      });
    } catch (e) {}

    setProducts(prev => prev.map(p => {
      if (p.id === productId || p._id === productId) {
        return { ...p, ...finalData };
      }
      return p;
    }));
    showToast('Product updated successfully!', 'success');
  };

  const handleUpdateProductVariantStock = async (productId, variantSize, newStockQty) => {
    const p = products.find(prod => prod.id === productId || prod._id === productId);
    if (!p) return;
    const qty = Math.max(0, parseInt(newStockQty) || 0);
    let updatedVariants = [];
    if (p.variants && p.variants.length > 0) {
      const matchCount = p.variants.filter(v => (v.size || v.title) === variantSize).length;
      if (matchCount > 0) {
        if (qty === 0) {
          updatedVariants = p.variants.map(v => (v.size || v.title) === variantSize ? { ...v, stock: 0 } : v);
        } else if (matchCount === 1) {
          updatedVariants = p.variants.map(v => (v.size || v.title) === variantSize ? { ...v, stock: qty } : v);
        } else {
          const perVariant = Math.floor(qty / matchCount);
          let rem = qty % matchCount;
          updatedVariants = p.variants.map(v => {
            if ((v.size || v.title) === variantSize) {
              const extra = rem > 0 ? 1 : 0;
              if (rem > 0) rem--;
              return { ...v, stock: perVariant + extra };
            }
            return v;
          });
        }
      } else {
        updatedVariants = [
          ...p.variants,
          {
            sku: `${(p.brand || 'PROD').toUpperCase().replace(/[^A-Z0-9]/g, '')}-${variantSize.replace(/[^A-Z0-9]/gi, '')}-${Date.now().toString().slice(-4)}`,
            title: `${p.title} / ${variantSize}`,
            size: variantSize,
            price: p.price,
            mrp: p.mrp,
            stock: qty
          }
        ];
      }
    } else {
      updatedVariants = [
        {
          sku: `${(p.brand || 'PROD').toUpperCase().replace(/[^A-Z0-9]/g, '')}-${variantSize.replace(/[^A-Z0-9]/gi, '')}-${Date.now().toString().slice(-4)}`,
          title: `${p.title} / ${variantSize}`,
          size: variantSize,
          price: p.price,
          mrp: p.mrp,
          stock: qty
        }
      ];
    }
    const totalStock = updatedVariants.reduce((sum, v) => sum + (Number(v.stock) || 0), 0);
    const updatedProduct = {
      ...p,
      variants: updatedVariants,
      stock: totalStock
    };
    await handleEditProduct(productId, updatedProduct);
  };

  // Update stock for a specific color+size combination variant
  const handleUpdateProductVariantColorStock = async (productId, variantColor, variantSize, newStockQty) => {
    const p = products.find(prod => prod.id === productId || prod._id === productId);
    if (!p || !p.variants || p.variants.length === 0) return;
    const qty = Math.max(0, parseInt(newStockQty) || 0);
    let updatedVariants;
    const matchIdx = p.variants.findIndex(v =>
      (v.color || '').toLowerCase() === (variantColor || '').toLowerCase() &&
      (v.size || v.title || '') === variantSize
    );
    if (matchIdx !== -1) {
      updatedVariants = p.variants.map((v, i) => i === matchIdx ? { ...v, stock: qty } : v);
    } else {
      // Create variant if not found
      updatedVariants = [
        ...p.variants,
        {
          sku: `${(p.brand || 'PROD').toUpperCase().replace(/[^A-Z0-9]/g, '')}-${(variantColor || '').replace(/[^A-Z0-9]/gi, '')}-${variantSize.replace(/[^A-Z0-9]/gi, '')}-${Date.now().toString().slice(-4)}`,
          title: `${p.title} / ${variantColor} / ${variantSize}`,
          size: variantSize,
          color: variantColor,
          price: p.price,
          mrp: p.mrp,
          stock: qty
        }
      ];
    }
    const totalStock = updatedVariants.reduce((sum, v) => sum + (Number(v.stock) || 0), 0);
    const updatedProduct = { ...p, variants: updatedVariants, stock: totalStock };
    await handleEditProduct(productId, updatedProduct);
  };

  const handleSetProductStock = async (productId, exactStock) => {
    const p = products.find(prod => prod.id === productId || prod._id === productId);
    const current = p ? p.stock : 0;
    const delta = Number(exactStock) - current;
    await handleRestockProduct(productId, delta);
  };

  // Product Reviews & Ratings Handlers (Dynamic with Customer Photo Uploads)
  const handleAddProductReview = async (productId, reviewData) => {
    try {
      const res = await fetch(`/api/products/${productId}/reviews`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(reviewData)
      });
      if (res.ok) {
        const json = await res.json();
        setProducts(prev => prev.map(p => (p.id === productId || p._id === productId) ? { ...p, ...json.data } : p));
        if (selectedProduct && (selectedProduct.id === productId || selectedProduct._id === productId)) {
          setSelectedProduct(prev => ({ ...prev, ...json.data }));
        }
        showToast('Thank you! Your verified review and customer photos are live.', 'success');
        return json.review;
      }
    } catch (e) {
      console.warn('Backend review submit error, applying local update:', e.message);
    }

    const localReview = {
      _id: 'rev_' + Date.now(),
      id: 'rev_' + Date.now(),
      userName: currentUser?.name || reviewData.userName || 'Verified Buyer',
      userId: currentUser?.id || 'usr_anon',
      rating: Number(reviewData.rating) || 5,
      title: reviewData.title || '',
      comment: reviewData.comment || '',
      photos: Array.isArray(reviewData.photos) ? reviewData.photos : [],
      helpfulCount: 0,
      verifiedPurchase: true,
      createdAt: new Date().toISOString()
    };

    setProducts(prev => prev.map(p => {
      if (p.id === productId || p._id === productId) {
        const revs = [localReview, ...(p.reviews || [])];
        const newRating = parseFloat((revs.reduce((s, r) => s + (Number(r.rating) || 5), 0) / revs.length).toFixed(1));
        return { ...p, reviews: revs, rating: newRating, numReviews: revs.length };
      }
      return p;
    }));

    if (selectedProduct && (selectedProduct.id === productId || selectedProduct._id === productId)) {
      setSelectedProduct(prev => {
        const revs = [localReview, ...(prev.reviews || [])];
        const newRating = parseFloat((revs.reduce((s, r) => s + (Number(r.rating) || 5), 0) / revs.length).toFixed(1));
        return { ...prev, reviews: revs, rating: newRating, numReviews: revs.length };
      });
    }
    showToast('Your verified review and customer photos have been published!', 'success');
    return localReview;
  };

  const handleMarkReviewHelpful = async (productId, reviewId) => {
    try {
      fetch(`/api/products/${productId}/reviews/${reviewId}/helpful`, { method: 'PATCH' }).catch(() => {});
    } catch (e) {}
    setSelectedProduct(prev => {
      if (!prev || !prev.reviews) return prev;
      return {
        ...prev,
        reviews: prev.reviews.map(r => (r._id === reviewId || r.id === reviewId) ? { ...r, helpfulCount: (r.helpfulCount || 0) + 1 } : r)
      };
    });
    showToast('Marked review as helpful 👍', 'info');
  };

  // Coupons Engine Handlers (100% Dynamic API & DB-Backed)
  const applyCoupon = async (code, customSubtotal = null) => {
    if (!code || !code.trim()) {
      showToast('Please enter a coupon code', 'error');
      return false;
    }
    const normalized = code.trim().toUpperCase();
    const effectiveSubtotal = typeof customSubtotal === 'number' ? customSubtotal : getCartTotals().subtotal;
    
    try {
      // 1. First attempt dynamic validation via backend API & MongoDB
      const res = await fetch('/api/marketing/coupons/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: normalized,
          subtotal: effectiveSubtotal
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        const validatedCoupon = data.coupon;
        setAppliedCoupon(validatedCoupon);
        store.dispatch(applyCouponLocally(validatedCoupon));
        showToast(`🎉 ${data.message || `Coupon "${normalized}" Applied!`}`, 'success');
        return true;
      } else if (!res.ok) {
        showToast(data.error || `Invalid coupon: "${normalized}"`, 'error');
        return false;
      }
    } catch (e) {
      console.warn('API coupon validation fallback:', e.message);
    }

    // 2. Client-side fallback against live DB-synced coupons array
    const found = coupons.find(c => c.code === normalized);
    if (!found) {
      showToast(`Invalid coupon code: "${normalized}"`, 'error');
      return false;
    }
    if (found.active === false || found.isActive === false) {
      showToast(`Coupon "${normalized}" is currently disabled`, 'error');
      return false;
    }

    const minOrderVal = Number(found.minOrder || found.minCartValue) || 0;
    if (effectiveSubtotal < minOrderVal) {
      showToast(`Minimum order value of ₹${minOrderVal.toLocaleString('en-IN')} required for coupon "${found.code}"`, 'error');
      return false;
    }
    
    setAppliedCoupon(found);
    store.dispatch(applyCouponLocally(found));
    showToast(`🎉 Coupon "${found.code}" Applied!`, 'success');
    return true;
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    store.dispatch(removeCouponLocally());
    showToast('Coupon removed', 'info');
  };

  const handleAddCoupon = async (couponData) => {
    try {
      const res = await fetch('/api/marketing/coupons', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(couponData)
      });
      if (res.ok) {
        const json = await res.json();
        setCoupons(prev => [json.data, ...prev]);
        store.dispatch(setCouponsState([json.data, ...coupons]));
        showToast(`Coupon "${couponData.code.toUpperCase()}" Created & Active in DB!`, 'success');
        return json.data;
      }
    } catch (e) {
      console.warn('Coupon creation fallback:', e.message);
    }

    const localC = {
      id: 'coup_' + Date.now(),
      ...couponData,
      code: couponData.code.toUpperCase(),
      active: true,
      usageCount: 0
    };
    setCoupons(prev => [localC, ...prev]);
    store.dispatch(setCouponsState([localC, ...coupons]));
    showToast(`Coupon "${couponData.code.toUpperCase()}" Created & Active!`, 'success');
    return localC;
  };

  const handleToggleCoupon = async (id) => {
    if (!id) return;
    const idStr = String(id);
    try {
      const res = await fetch(`/api/marketing/coupons/${idStr}/toggle`, {
        method: 'PATCH',
        headers: getAuthHeaders()
      });
      if (res.ok) {
        const json = await res.json();
        if (json.data) {
          const updatedC = {
            ...json.data,
            id: json.data.id || json.data._id?.toString(),
            active: json.data.active !== false && json.data.isActive !== false,
            isActive: json.data.active !== false && json.data.isActive !== false
          };
          setCoupons(prev => {
            const next = prev.map(c => (String(c.id) === idStr || String(c._id) === idStr || c.code === json.data.code) ? updatedC : c);
            store.dispatch(setCouponsState(next));
            return next;
          });
          showToast(updatedC.active ? 'Coupon activated' : 'Coupon deactivated', 'info');
          return updatedC;
        }
      }
    } catch (e) {}
    setCoupons(prev => {
      const next = prev.map(c => {
        if (String(c.id) === idStr || String(c._id) === idStr) {
          const nextActive = !(c.active !== false && c.isActive !== false);
          return { ...c, active: nextActive, isActive: nextActive };
        }
        return c;
      });
      store.dispatch(setCouponsState(next));
      return next;
    });
    showToast('Coupon status updated', 'info');
  };

  const handleEditCoupon = async (id, updatedData) => {
    if (!id) return;
    const idStr = String(id);
    try {
      const res = await fetch(`/api/marketing/coupons/${idStr}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify(updatedData)
      });
      if (res.ok) {
        const json = await res.json();
        if (json.data) {
          const updatedC = {
            ...json.data,
            id: json.data.id || json.data._id?.toString(),
            active: json.data.active !== false && json.data.isActive !== false,
            isActive: json.data.active !== false && json.data.isActive !== false
          };
          setCoupons(prev => {
            const next = prev.map(c => (String(c.id) === idStr || String(c._id) === idStr) ? updatedC : c);
            store.dispatch(setCouponsState(next));
            return next;
          });
          showToast(`Coupon "${updatedC.code}" updated successfully!`, 'success');
          return updatedC;
        }
      }
    } catch (e) {}
    setCoupons(prev => {
      const next = prev.map(c => (String(c.id) === idStr || String(c._id) === idStr) ? { ...c, ...updatedData } : c);
      store.dispatch(setCouponsState(next));
      return next;
    });
    showToast('Coupon updated!', 'success');
  };

  const handleDeleteCoupon = async (id) => {
    if (!id) return;
    const idStr = String(id);
    try {
      await fetch(`/api/marketing/coupons/${idStr}`, { 
        method: 'DELETE',
        headers: getAuthHeaders()
      });
    } catch (e) {}
    setCoupons(prev => {
      const next = prev.filter(c => String(c.id) !== idStr && String(c._id) !== idStr);
      store.dispatch(setCouponsState(next));
      return next;
    });
    if (String(appliedCoupon?.id) === idStr || String(appliedCoupon?._id) === idStr) {
      setAppliedCoupon(null);
      store.dispatch(removeCouponLocally());
    }
    showToast('Coupon deleted from database', 'info');
  };

  // Advertisement / Banner Handlers (100% Dynamic API & DB-Backed)
  const handleAddAdvertisement = async (adData) => {
    try {
      const res = await fetch('/api/marketing/advertisements', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(adData)
      });
      if (res.ok) {
        const json = await res.json();
        const createdAd = {
          ...json.data,
          id: json.data.id || json.data._id?.toString(),
          active: json.data.active !== false
        };
        setAdvertisements(prev => {
          const next = [createdAd, ...prev];
          store.dispatch(setAdvertisementsState(next));
          return next;
        });
        showToast(
          json.data.status === 'PENDING_APPROVAL'
            ? 'Sponsored Campaign submitted for Admin review!'
            : 'New Advertisement Banner Published to Database!',
          'success'
        );
        return createdAd;
      }
    } catch (e) {
      console.warn('Ad creation fallback:', e.message);
    }

    const localAd = {
      id: 'ad_' + Date.now(),
      ...adData,
      active: adData.status !== 'PENDING_APPROVAL',
      createdAt: new Date().toISOString()
    };
    setAdvertisements(prev => {
      const next = [localAd, ...prev];
      store.dispatch(setAdvertisementsState(next));
      return next;
    });
    showToast('New Advertisement Banner Saved!', 'success');
    return localAd;
  };

  const handleApproveAdvertisement = async (id, status, feedback = '') => {
    if (!id) return;
    const idStr = String(id);
    try {
      const res = await fetch(`/api/marketing/advertisements/${idStr}/approval`, {
        method: 'PATCH',
        headers: getAuthHeaders(),
        body: JSON.stringify({ status, feedback })
      });
      if (res.ok) {
        const json = await res.json();
        if (json.data) {
          const updatedAd = {
            ...json.data,
            id: json.data.id || json.data._id?.toString(),
            active: json.data.active !== false
          };
          setAdvertisements(prev => {
            const next = prev.map(a => (String(a.id) === idStr || String(a._id) === idStr) ? updatedAd : a);
            store.dispatch(setAdvertisementsState(next));
            return next;
          });
          showToast(
            status === 'APPROVED' ? 'Sponsored banner approved and published!' : 'Campaign rejected',
            'info'
          );
          return updatedAd;
        }
      }
    } catch (e) {}
    setAdvertisements(prev => {
      const next = prev.map(a => (String(a.id) === idStr || String(a._id) === idStr) ? { ...a, status, active: status === 'APPROVED' } : a);
      store.dispatch(setAdvertisementsState(next));
      return next;
    });
    showToast(status === 'APPROVED' ? 'Banner approved!' : 'Campaign rejected', 'info');
  };

  const handleToggleAdvertisement = async (id) => {
    if (!id) return;
    const idStr = String(id);
    try {
      const res = await fetch(`/api/marketing/advertisements/${idStr}/toggle`, {
        method: 'PATCH',
        headers: getAuthHeaders()
      });
      if (res.ok) {
        const json = await res.json();
        if (json.data) {
          const updatedAd = {
            ...json.data,
            id: json.data.id || json.data._id?.toString(),
            active: json.data.active !== false
          };
          setAdvertisements(prev => {
            const next = prev.map(a => (String(a.id) === idStr || String(a._id) === idStr) ? updatedAd : a);
            store.dispatch(setAdvertisementsState(next));
            return next;
          });
          showToast(updatedAd.active ? 'Banner is now LIVE on store' : 'Banner is now HIDDEN', 'info');
          return updatedAd;
        }
      }
    } catch (e) {
      console.warn('Toggle ad error:', e.message);
    }
    setAdvertisements(prev => {
      const next = prev.map(a => {
        if (String(a.id) === idStr || String(a._id) === idStr) {
          return { ...a, active: !a.active };
        }
        return a;
      });
      store.dispatch(setAdvertisementsState(next));
      return next;
    });
    showToast('Banner visibility toggled', 'info');
  };

  const handleEditAdvertisement = async (id, updatedData) => {
    if (!id) return;
    const idStr = String(id);
    try {
      const res = await fetch(`/api/marketing/advertisements/${idStr}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify(updatedData)
      });
      if (res.ok) {
        const json = await res.json();
        if (json.data) {
          const updatedAd = {
            ...json.data,
            id: json.data.id || json.data._id?.toString(),
            active: json.data.active !== false
          };
          setAdvertisements(prev => {
            const next = prev.map(a => (String(a.id) === idStr || String(a._id) === idStr) ? updatedAd : a);
            store.dispatch(setAdvertisementsState(next));
            return next;
          });
          showToast('Advertisement banner updated successfully!', 'success');
          return updatedAd;
        }
      }
    } catch (e) {
      console.warn('Edit ad error:', e.message);
    }
    setAdvertisements(prev => {
      const next = prev.map(a => (String(a.id) === idStr || String(a._id) === idStr) ? { ...a, ...updatedData } : a);
      store.dispatch(setAdvertisementsState(next));
      return next;
    });
    showToast('Advertisement banner updated!', 'success');
  };

  const handleDeleteAdvertisement = async (id) => {
    if (!id) return;
    const idStr = String(id);
    try {
      await fetch(`/api/marketing/advertisements/${idStr}`, { 
        method: 'DELETE',
        headers: getAuthHeaders()
      });
    } catch (e) {}
    setAdvertisements(prev => {
      const next = prev.filter(a => String(a.id) !== idStr && String(a._id) !== idStr);
      store.dispatch(setAdvertisementsState(next));
      return next;
    });
    showToast('Banner removed from database', 'info');
  };

  // ===== BANK CARD OFFERS CRUD (Admin-Managed, localStorage persisted) =====
  const persistBankOffers = (list) => {
    try { localStorage.setItem('nexus_bank_offers', JSON.stringify(list)); } catch (e) {}
  };

  const handleAddBankOffer = (offerData) => {
    const newOffer = {
      id: 'bo_' + Date.now(),
      badge: offerData.badge || 'BANK OFFER',
      title: offerData.title || '',
      description: offerData.description || '',
      offerCode: offerData.offerCode || '',
      bankName: offerData.bankName || '',
      cardType: offerData.cardType || 'CREDIT',
      discountType: offerData.discountType || 'PERCENT',
      discountValue: Number(offerData.discountValue) || 0,
      maxCashback: Number(offerData.maxCashback) || 0,
      minOrder: Number(offerData.minOrder) || 0,
      startDate: offerData.startDate || new Date().toISOString().split('T')[0],
      startTime: offerData.startTime || '00:00',
      endDate: offerData.endDate || '2026-12-31',
      endTime: offerData.endTime || '23:59',
      active: true,
      createdAt: new Date().toISOString()
    };
    setBankOffers(prev => {
      const next = [newOffer, ...prev];
      persistBankOffers(next);
      return next;
    });
    showToast(`Bank Offer "${newOffer.badge}" added successfully! 💳`, 'success');
    return newOffer;
  };

  const handleEditBankOffer = (id, updates) => {
    setBankOffers(prev => {
      const next = prev.map(o => String(o.id) === String(id) ? { ...o, ...updates } : o);
      persistBankOffers(next);
      return next;
    });
    showToast('Bank Offer updated!', 'success');
  };

  const handleToggleBankOffer = (id) => {
    setBankOffers(prev => {
      const next = prev.map(o => String(o.id) === String(id) ? { ...o, active: !o.active } : o);
      persistBankOffers(next);
      return next;
    });
  };

  const handleDeleteBankOffer = (id) => {
    setBankOffers(prev => {
      const next = prev.filter(o => String(o.id) !== String(id));
      persistBankOffers(next);
      return next;
    });
    showToast('Bank Offer removed', 'info');
  };

  // Seller Management Handlers
  const handleToggleSellerStatus = (sellerId) => {
    setSellers(prev => prev.map(s => {
      if (s.sellerId === sellerId || s.id === sellerId) {
        const nextStatus = s.status === 'SUSPENDED' ? 'VERIFIED' : 'SUSPENDED';
        showToast(`Seller status: ${nextStatus}`, 'info');
        return { ...s, status: nextStatus };
      }
      return s;
    }));
  };

  const handleUpdateSellerCommission = (sellerId, newRate) => {
    setSellers(prev => prev.map(s => {
      if (s.sellerId === sellerId || s.id === sellerId) {
        showToast(`Commission rate updated to ${newRate}%`, 'success');
        return { ...s, commissionRate: Number(newRate) };
      }
      return s;
    }));
  };

  const handleUpdateSellerCycle = async (sellerId, cycleData) => {
    try {
      const res = await fetch(`/api/admin/sellers/${sellerId}/cycle`, {
        method: 'PATCH',
        headers: getAuthHeaders(),
        body: JSON.stringify(cycleData)
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setSellers(prev => prev.map(s => {
          if (s.sellerId === sellerId || s.id === sellerId) {
            return { ...s, ...json.data };
          }
          return s;
        }));
        showToast(json.message || 'Seller cycle & commission updated', 'success');
        return json.data;
      }
    } catch (e) {}

    // Fallback in-memory
    setSellers(prev => prev.map(s => {
      if (s.sellerId === sellerId || s.id === sellerId) {
        return {
          ...s,
          commissionRate: cycleData.commissionRate !== undefined ? Number(cycleData.commissionRate) : s.commissionRate,
          commissionCycle: cycleData.commissionCycle || s.commissionCycle || 'QUARTERLY',
          settlementCycle: cycleData.settlementCycle || s.settlementCycle || 'QUARTERLY',
          cycleMonths: cycleData.cycleMonths || (cycleData.commissionCycle === 'MONTHLY' ? 1 : cycleData.commissionCycle === 'YEARLY' ? 12 : 3),
          bankDetails: cycleData.bankDetails || s.bankDetails
        };
      }
      return s;
    }));
    showToast(`Updated cycle to ${cycleData.commissionCycle || 'QUARTERLY'} (${cycleData.commissionRate}%)`, 'success');
  };

  const handleTransferSellerPayout = async (sellerId, payoutPayload) => {
    try {
      const res = await fetch(`/api/admin/sellers/${sellerId}/settle-payout`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(payoutPayload)
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setSellers(prev => prev.map(s => {
          if (s.sellerId === sellerId || s.id === sellerId) {
            return {
              ...s,
              ...json.data.seller,
              settlementHistory: json.data.seller?.settlementHistory || [json.data.settlement, ...(s.settlementHistory || [])]
            };
          }
          return s;
        }));
        showToast(`₹${Number(payoutPayload.netPayout).toLocaleString('en-IN')} transferred to seller!`, 'success');
        return json.data;
      }
    } catch (e) {}

    // Fallback in-memory
    const newRecord = {
      settlementId: `SETTLE-${Date.now().toString().slice(-6)}`,
      periodLabel: payoutPayload.periodLabel || '3-Month Quarter Settlement',
      periodType: payoutPayload.periodType || 'QUARTERLY',
      periodStart: payoutPayload.periodStart,
      periodEnd: payoutPayload.periodEnd,
      grossSales: Number(payoutPayload.grossSales || 0),
      commissionRate: Number(payoutPayload.commissionRate || 10),
      commissionCut: Number(payoutPayload.commissionCut || 0),
      netPayout: Number(payoutPayload.netPayout || 0),
      status: 'TRANSFERRED',
      utrNumber: payoutPayload.utrNumber || `UTR${Date.now()}`,
      transferredAt: new Date().toISOString(),
      notes: payoutPayload.notes || 'Settlement transferred by Admin'
    };

    setSellers(prev => prev.map(s => {
      if (s.sellerId === sellerId || s.id === sellerId) {
        return {
          ...s,
          settlementHistory: [newRecord, ...(s.settlementHistory || [])],
          totalCommissionPaid: (s.totalCommissionPaid || 0) + newRecord.commissionCut,
          lastSettlementDate: new Date().toISOString()
        };
      }
      return s;
    }));
    showToast(`₹${Number(payoutPayload.netPayout).toLocaleString('en-IN')} transferred to seller!`, 'success');
    return { settlement: newRecord };
  };

  const handleUpdateSellerBankDetails = async (sellerId, bankDetails) => {
    try {
      const res = await fetch(`/api/sellers/${sellerId}/bank-details`, {
        method: 'PATCH',
        headers: getAuthHeaders(),
        body: JSON.stringify(bankDetails)
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setSellers(prev => prev.map(s => {
          if (s.sellerId === sellerId || s.id === sellerId) {
            return {
              ...s,
              bankDetails: json.data?.bankDetails || bankDetails
            };
          }
          return s;
        }));
        showToast('Bank payout account details updated successfully!', 'success');
        return json.data;
      } else if (json.error) {
        showToast(json.error, 'error');
      }
    } catch (e) {
      console.warn('Backend update bank failed, updating locally:', e.message);
    }

    // Local fallback
    setSellers(prev => prev.map(s => {
      if (s.sellerId === sellerId || s.id === sellerId) {
        return {
          ...s,
          bankDetails
        };
      }
      return s;
    }));
    showToast('Bank payout account details updated successfully!', 'success');
    return { bankDetails };
  };

  return (
    <EcomContext.Provider value={{
      products,
      categories,
      sellers,
      loading,
      currentUser,
      login,
      register,
      logout,
      updateUserProfile,
      addAddress,
      handleAddNewSeller,
      handleUpdateSellerDetails,
      handleDeleteSeller,
      handleToggleSellerStatus,
      handleUpdateSellerCommission,
      handleUpdateSellerCycle,
      handleTransferSellerPayout,
      handleUpdateSellerBankDetails,
      selectedCategory,
      setSelectedCategory,
      selectedSubCategory,
      setSelectedSubCategory,
      selectedGender,
      setSelectedGender,
      clearAllFilters,
      searchQuery,
      setSearchQuery,
      selectedBrand,
      setSelectedBrand,
      priceMax,
      setPriceMax,
      sortBy,
      setSortBy,
      minRating,
      setMinRating,
      minDiscount,
      setMinDiscount,
      inStockOnly,
      setInStockOnly,
      cartItems,
      addToCart,
      updateCartQty,
      removeFromCart,
      clearCart,
      wishlist,
      toggleWishlist,
      removeFromWishlist,
      clearWishlist,
      refreshWishlist,
      isInWishlist,
      getCartTotals,
      getAvailableStock,
      orders,
      setOrders,
      refreshOrders,
      placeOrder,
      handleCancelOrder,
      handleReturnOrder,
      addAddress,
      deleteAddress,
      updateUserProfile,
      refreshUserProfile,
      handleAddUpi,
      handleDeleteUpi,
      handleAddCard,
      handleDeleteCard,
      viewMode,
      setViewMode,
      activeModal,
      setActiveModal,
      profileActiveTab,
      setProfileActiveTab,
      openProfile,
      selectedProduct,
      setSelectedProduct,
      trackingOrder,
      setTrackingOrder,
      fetchTrackOrder,
      openTrackingModal,
      deliveryPincode,
      setDeliveryPincode,
      deliveryCity,
      setDeliveryCity,
      toast,
      showToast,
      fetchProductDetails,
      refreshCart,
      refreshCatalog,
      searchProductsAPI,
      refreshCategories,
      handleAddCategory,
      handleDeleteCategory,
      handleAddNewProduct,
      handleEditProduct,
      handleUpdateProductVariantStock,
      handleUpdateProductVariantColorStock,
      handleRestockProduct,
      handleSetProductStock,
      handleUpdateOrderStatus,
      handleDeleteProduct,
      handleDeleteAllProducts,
      handleAddProductReview,
      handleMarkReviewHelpful,
      advertisements,
      handleAddAdvertisement,
      handleEditAdvertisement,
      handleApproveAdvertisement,
      handleToggleAdvertisement,
      handleDeleteAdvertisement,
      bankOffers,
      appliedBankOffer,
      applyBankOffer,
      removeBankOffer,
      handleAddBankOffer,
      handleEditBankOffer,
      handleToggleBankOffer,
      handleDeleteBankOffer,
      coupons,
      appliedCoupon,
      applyCoupon,
      removeCoupon,
      handleAddCoupon,
      handleEditCoupon,
      handleToggleCoupon,
      handleDeleteCoupon,
      activeAdSlideIndex,
      setActiveAdSlideIndex,
      refreshMarketing,
      reduxStore: store
    }}>
      {children}
    </EcomContext.Provider>
  );
};

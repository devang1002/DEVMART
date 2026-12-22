import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { getAuthHeaders } from '../utils/authHeaders';

// Async Thunks for Advertisements (Dynamic Database-Backed)
export const fetchAdvertisements = createAsyncThunk(
  'marketing/fetchAdvertisements',
  async (_, { rejectWithValue }) => {
    try {
      const res = await fetch('/api/marketing/advertisements', { headers: getAuthHeaders() });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || 'Failed to fetch advertisements');
      return json.data;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const addAdvertisement = createAsyncThunk(
  'marketing/addAdvertisement',
  async (adData, { rejectWithValue }) => {
    try {
      const res = await fetch('/api/marketing/advertisements', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(adData)
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || 'Failed to add advertisement');
      return json.data;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const toggleAdvertisement = createAsyncThunk(
  'marketing/toggleAdvertisement',
  async (id, { rejectWithValue }) => {
    try {
      const res = await fetch(`/api/marketing/advertisements/${id}/toggle`, {
        method: 'PATCH',
        headers: getAuthHeaders()
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || 'Failed to toggle advertisement');
      return json.data;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const deleteAdvertisement = createAsyncThunk(
  'marketing/deleteAdvertisement',
  async (id, { rejectWithValue }) => {
    try {
      const res = await fetch(`/api/marketing/advertisements/${id}`, {
        method: 'DELETE',
        headers: getAuthHeaders()
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || 'Failed to delete advertisement');
      return id;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

// Async Thunks for Coupons (Dynamic Database-Backed)
export const fetchCoupons = createAsyncThunk(
  'marketing/fetchCoupons',
  async (sellerId = null, { rejectWithValue }) => {
    try {
      const url = sellerId ? `/api/marketing/coupons?sellerId=${sellerId}` : '/api/marketing/coupons';
      const res = await fetch(url, { headers: getAuthHeaders() });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || 'Failed to fetch coupons');
      return json.data;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const addCoupon = createAsyncThunk(
  'marketing/addCoupon',
  async (couponData, { rejectWithValue }) => {
    try {
      const res = await fetch('/api/marketing/coupons', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(couponData)
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || 'Failed to create coupon');
      return json.data;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const toggleCoupon = createAsyncThunk(
  'marketing/toggleCoupon',
  async (id, { rejectWithValue }) => {
    try {
      const res = await fetch(`/api/marketing/coupons/${id}/toggle`, {
        method: 'PATCH',
        headers: getAuthHeaders()
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || 'Failed to toggle coupon');
      return json.data;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const deleteCoupon = createAsyncThunk(
  'marketing/deleteCoupon',
  async (id, { rejectWithValue }) => {
    try {
      const res = await fetch(`/api/marketing/coupons/${id}`, {
        method: 'DELETE',
        headers: getAuthHeaders()
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || 'Failed to delete coupon');
      return id;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const validateCouponLive = createAsyncThunk(
  'marketing/validateCouponLive',
  async ({ code, subtotal, sellerId }, { rejectWithValue }) => {
    try {
      const res = await fetch('/api/marketing/coupons/validate', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ code, subtotal, sellerId })
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || 'Invalid coupon');
      return json;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

const marketingSlice = createSlice({
  name: 'marketing',
  initialState: {
    advertisements: [], // 100% Dynamic, zero hardcoding!
    coupons: [],        // 100% Dynamic, zero hardcoding!
    appliedCoupon: null,
    loading: false,
    error: null
  },
  reducers: {
    applyCouponLocally: (state, action) => {
      const codeOrObj = action.payload;
      if (typeof codeOrObj === 'object' && codeOrObj !== null) {
        state.appliedCoupon = codeOrObj;
      } else {
        const found = state.coupons.find(c => c.code === String(codeOrObj).toUpperCase());
        if (found) {
          state.appliedCoupon = found;
        }
      }
    },
    removeCouponLocally: (state) => {
      state.appliedCoupon = null;
    },
    setAdvertisementsState: (state, action) => {
      state.advertisements = action.payload;
    },
    setCouponsState: (state, action) => {
      state.coupons = action.payload;
    }
  },
  extraReducers: (builder) => {
    builder
      // Advertisements
      .addCase(fetchAdvertisements.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchAdvertisements.fulfilled, (state, action) => {
        state.loading = false;
        state.advertisements = action.payload;
      })
      .addCase(fetchAdvertisements.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(addAdvertisement.fulfilled, (state, action) => {
        state.advertisements.unshift(action.payload);
      })
      .addCase(toggleAdvertisement.fulfilled, (state, action) => {
        const idx = state.advertisements.findIndex(a => a.id === action.payload.id || a._id === action.payload._id);
        if (idx !== -1) state.advertisements[idx] = action.payload;
      })
      .addCase(deleteAdvertisement.fulfilled, (state, action) => {
        state.advertisements = state.advertisements.filter(a => a.id !== action.payload && a._id !== action.payload);
      })
      // Coupons
      .addCase(fetchCoupons.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchCoupons.fulfilled, (state, action) => {
        state.loading = false;
        state.coupons = action.payload;
      })
      .addCase(fetchCoupons.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(addCoupon.fulfilled, (state, action) => {
        state.coupons.unshift(action.payload);
      })
      .addCase(toggleCoupon.fulfilled, (state, action) => {
        const idx = state.coupons.findIndex(c => c.id === action.payload.id || c._id === action.payload._id);
        if (idx !== -1) state.coupons[idx] = action.payload;
      })
      .addCase(deleteCoupon.fulfilled, (state, action) => {
        state.coupons = state.coupons.filter(c => c.id !== action.payload && c._id !== action.payload);
      })
      .addCase(validateCouponLive.fulfilled, (state, action) => {
        if (action.payload.coupon) {
          state.appliedCoupon = action.payload.coupon;
        }
      });
  }
});

export const { 
  applyCouponLocally, 
  removeCouponLocally, 
  setAdvertisementsState, 
  setCouponsState 
} = marketingSlice.actions;

export default marketingSlice.reducer;

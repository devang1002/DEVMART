import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { getAuthHeaders } from '../utils/authHeaders';

export const fetchOrders = createAsyncThunk(
  'orders/fetchOrders',
  async (_, { rejectWithValue }) => {
    try {
      const res = await fetch('/api/orders', { headers: getAuthHeaders() });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || 'Failed to fetch orders');
      return json.data;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

const orderSlice = createSlice({
  name: 'orders',
  initialState: {
    items: [],
    trackingOrder: null,
    loading: false,
    error: null
  },
  reducers: {
    setOrdersList: (state, action) => {
      state.items = action.payload;
    },
    addOrderLocally: (state, action) => {
      state.items.unshift(action.payload);
    },
    setTrackingOrder: (state, action) => {
      state.trackingOrder = action.payload;
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchOrders.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchOrders.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchOrders.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  }
});

export const { setOrdersList, addOrderLocally, setTrackingOrder } = orderSlice.actions;

export default orderSlice.reducer;

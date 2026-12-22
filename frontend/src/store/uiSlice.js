import { createSlice } from '@reduxjs/toolkit';

const uiSlice = createSlice({
  name: 'ui',
  initialState: {
    activeModal: null, // 'pdp' | 'cart' | 'wishlist' | 'checkout' | 'orders' | 'track' | 'login' | 'register' | 'profile' | 'sellerPortal' | 'admin' | null
    viewMode: 'customer', // 'customer' | 'seller' | 'admin'
    toast: null
  },
  reducers: {
    setActiveModal: (state, action) => {
      state.activeModal = action.payload;
    },
    setViewMode: (state, action) => {
      state.viewMode = action.payload;
    },
    showToastNotification: (state, action) => {
      const { message, type = 'info' } = typeof action.payload === 'string'
        ? { message: action.payload, type: 'info' }
        : action.payload;
      state.toast = { message, type, id: Date.now() };
    },
    hideToastNotification: (state) => {
      state.toast = null;
    }
  }
});

export const {
  setActiveModal,
  setViewMode,
  showToastNotification,
  hideToastNotification
} = uiSlice.actions;

export default uiSlice.reducer;

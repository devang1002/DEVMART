import { configureStore } from '@reduxjs/toolkit';
import marketingReducer from './marketingSlice';
import productReducer from './productSlice';
import cartReducer from './cartSlice';
import authReducer from './authSlice';
import orderReducer from './orderSlice';
import uiReducer from './uiSlice';

export const store = configureStore({
  reducer: {
    marketing: marketingReducer,
    products: productReducer,
    cart: cartReducer,
    auth: authReducer,
    orders: orderReducer,
    ui: uiReducer
  },
  devTools: process.env.NODE_ENV !== 'production'
});

export default store;

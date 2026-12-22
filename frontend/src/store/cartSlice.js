import { createSlice } from '@reduxjs/toolkit';

const cartSlice = createSlice({
  name: 'cart',
  initialState: {
    items: [],
    wishlist: []
  },
  reducers: {
    setCartItems: (state, action) => {
      state.items = action.payload || [];
    },
    addItemToCart: (state, action) => {
      const { product, size, color, quantity = 1 } = action.payload;
      const cartItemId = `${product.id || product._id}_${size || 'Standard'}_${color || 'Default'}`;
      const existing = state.items.find(i => i.cartItemId === cartItemId);
      if (existing) {
        existing.quantity += quantity;
      } else {
        state.items.push({
          cartItemId,
          productId: product.id || product._id,
          id: product.id || product._id,
          title: product.title,
          brand: product.brand,
          price: product.price,
          mrp: product.mrp,
          discountPercent: product.discountPercent,
          thumbnail: product.thumbnail || (product.images && product.images[0]) || '',
          size: size || 'Standard',
          color: color || 'Default',
          sellerId: product.sellerId || 'sel_apex',
          sellerName: product.sellerName || 'Apex Retail',
          quantity
        });
      }
    },
    updateItemQty: (state, action) => {
      const { cartItemId, quantity } = action.payload;
      if (quantity <= 0) {
        state.items = state.items.filter(i => i.cartItemId !== cartItemId);
      } else {
        const item = state.items.find(i => i.cartItemId === cartItemId);
        if (item) item.quantity = quantity;
      }
    },
    removeItemFromCart: (state, action) => {
      state.items = state.items.filter(i => i.cartItemId !== action.payload);
    },
    clearCartItems: (state) => {
      state.items = [];
    },
    setWishlistItems: (state, action) => {
      state.wishlist = action.payload;
    },
    toggleWishlistItem: (state, action) => {
      const prod = action.payload;
      const id = prod.id || prod._id;
      const exists = state.wishlist.some(item => (item.id || item._id) === id);
      if (exists) {
        state.wishlist = state.wishlist.filter(item => (item.id || item._id) !== id);
      } else {
        state.wishlist.push(prod);
      }
    }
  }
});

export const {
  setCartItems,
  addItemToCart,
  updateItemQty,
  removeItemFromCart,
  clearCartItems,
  setWishlistItems,
  toggleWishlistItem
} = cartSlice.actions;

export default cartSlice.reducer;

import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { getAuthHeaders } from '../utils/authHeaders';

export const fetchProducts = createAsyncThunk(
  'products/fetchProducts',
  async (_, { rejectWithValue }) => {
    try {
      const res = await fetch('/api/products', { headers: getAuthHeaders() });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || 'Failed to fetch products');
      return json.data;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const fetchCategories = createAsyncThunk(
  'products/fetchCategories',
  async (_, { rejectWithValue }) => {
    try {
      const res = await fetch('/api/categories', { headers: getAuthHeaders() });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || 'Failed to fetch categories');
      return json.data;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const fetchSellers = createAsyncThunk(
  'products/fetchSellers',
  async (_, { rejectWithValue }) => {
    try {
      const res = await fetch('/api/sellers', { headers: getAuthHeaders() });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || 'Failed to fetch sellers');
      return json.data;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

const productSlice = createSlice({
  name: 'products',
  initialState: {
    items: [],
    categories: [],
    sellers: [],
    selectedProduct: null,
    selectedCategory: 'all',
    selectedSubCategory: 'all',
    selectedGender: 'all',
    selectedBrand: 'all',
    priceMax: 100000,
    searchQuery: '',
    sortBy: 'featured',
    loading: false,
    error: null
  },
  reducers: {
    setSelectedProduct: (state, action) => {
      state.selectedProduct = action.payload;
    },
    setSelectedCategory: (state, action) => {
      state.selectedCategory = action.payload;
      state.selectedSubCategory = 'all';
    },
    setSelectedSubCategory: (state, action) => {
      state.selectedSubCategory = action.payload;
    },
    setSelectedGender: (state, action) => {
      state.selectedGender = action.payload;
    },
    setSelectedBrand: (state, action) => {
      state.selectedBrand = action.payload;
    },
    setPriceMax: (state, action) => {
      state.priceMax = action.payload;
    },
    setSearchQuery: (state, action) => {
      state.searchQuery = action.payload;
    },
    setSortBy: (state, action) => {
      state.sortBy = action.payload;
    },
    clearAllFilters: (state) => {
      state.selectedCategory = 'all';
      state.selectedSubCategory = 'all';
      state.selectedGender = 'all';
      state.selectedBrand = 'all';
      state.priceMax = 100000;
      state.searchQuery = '';
      state.sortBy = 'featured';
    },
    updateProductStockDirect: (state, action) => {
      const { productId, size, newStock } = action.payload;
      const prod = state.items.find(p => p.id === productId || p._id === productId);
      if (prod) {
        if (size && prod.variants) {
          const v = prod.variants.find(variant => (variant.size || variant.title) === size);
          if (v) v.stock = Number(newStock);
          prod.stock = prod.variants.reduce((sum, item) => sum + (Number(item.stock) || 0), 0);
        } else {
          prod.stock = Number(newStock);
        }
      }
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchProducts.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchProducts.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchProducts.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchCategories.fulfilled, (state, action) => {
        state.categories = action.payload;
      })
      .addCase(fetchSellers.fulfilled, (state, action) => {
        state.sellers = action.payload;
      });
  }
});

export const {
  setSelectedProduct,
  setSelectedCategory,
  setSelectedSubCategory,
  setSelectedGender,
  setSelectedBrand,
  setPriceMax,
  setSearchQuery,
  setSortBy,
  clearAllFilters,
  updateProductStockDirect
} = productSlice.actions;

export default productSlice.reducer;

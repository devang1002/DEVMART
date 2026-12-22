import { createSlice } from '@reduxjs/toolkit';

const loadUserFromStorage = () => {
  try {
    const raw = localStorage.getItem('nexus_user');
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
};

const authSlice = createSlice({
  name: 'auth',
  initialState: {
    currentUser: loadUserFromStorage(),
    deliveryPincode: '380015',
    deliveryCity: 'Ahmedabad'
  },
  reducers: {
    setUser: (state, action) => {
      state.currentUser = action.payload;
      try {
        if (action.payload) {
          localStorage.setItem('nexus_user', JSON.stringify(action.payload));
        } else {
          localStorage.removeItem('nexus_user');
        }
      } catch (e) {}
    },
    logoutUser: (state) => {
      state.currentUser = null;
      try {
        localStorage.removeItem('nexus_user');
        localStorage.removeItem('nexus_token');
      } catch (e) {}
    },
    setDeliveryLocation: (state, action) => {
      const { pincode, city } = action.payload;
      if (pincode) state.deliveryPincode = pincode;
      if (city) state.deliveryCity = city;
    }
  }
});

export const { setUser, logoutUser, setDeliveryLocation } = authSlice.actions;

export default authSlice.reducer;

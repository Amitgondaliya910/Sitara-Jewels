import { createSlice } from "@reduxjs/toolkit";

const cartSlice = createSlice({
  name: "cart",
  initialState: { items: [] }, // shuruat mein cart khali

  reducers: {
    // prepare() se addToCart(product, quantity) kaam karta hai.
    // quantity default 1 hai, isliye addToCart(product) bhi chalega.
    addToCart: {
      reducer: (state, action) => {
        const { product, quantity } = action.payload;
        const existing = state.items.find((item) => item.id === product.id);

        if (existing) {
          existing.quantity += quantity;
        } else {
          state.items.push({ ...product, quantity });
        }
      },
      prepare: (product, quantity = 1) => ({
        payload: { product, quantity },
      }),
    },
 
    increaseQuantity: (state, action) => {
      const item = state.items.find((item) => item.id === action.payload);
      if (item) item.quantity += 1;
    },

    decreaseQuantity: (state, action) => {
      const item = state.items.find((item) => item.id === action.payload);
      if (item && item.quantity > 1) item.quantity -= 1;
    },

    removeFromCart: (state, action) => {
      state.items = state.items.filter((item) => item.id !== action.payload);
    },

    // Logout hone par cart ko empty karna zaroori hai,
    // warna next user ko pichle customer ke cart items dikh sakte hain.
    clearCart: (state) => {
      state.items = [];
    },
  },
});

export const {
  addToCart,
  increaseQuantity,
  decreaseQuantity,
  removeFromCart,
  clearCart,
} = cartSlice.actions;

export default cartSlice.reducer;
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
  },
});

export const { addToCart, increaseQuantity, decreaseQuantity, removeFromCart } =
  cartSlice.actions;

export default cartSlice.reducer;
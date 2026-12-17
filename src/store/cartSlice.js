import { createSlice } from "@reduxjs/toolkit";

const cartSlice = createSlice({
  name: "cart",
  initialState: { items: [] },  // starting me cart empty
  reducers: {   //data change karne ka rule
    addToCart: (state, action) => { //it is action(addToCart)
      state.items.push(action.payload);   //cart me item add
    },
  },
});

export const { addToCart } = cartSlice.actions;
export default cartSlice.reducer;
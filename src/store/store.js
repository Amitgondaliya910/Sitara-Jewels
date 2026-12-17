import { configureStore } from "@reduxjs/toolkit";  //store me pure app ka data rehta hai yaha se all component data le sakte hai
import cartReducer from "./cartSlice";

export const store = configureStore({
  reducer: {
    cart: cartReducer,  //cart is section jaha cart ka deta store hota hai
  },
});
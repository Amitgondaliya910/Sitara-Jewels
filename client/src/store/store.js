import { configureStore } from "@reduxjs/toolkit";  //store me pure app ka data rehta hai yaha se all component data le sakte hai
import cartReducer from "./cartSlice";
import adminProductsReducer from "./adminProductsSlice";
import adminUsersReducer from "./adminUsersSlice";
import adminOrdersReducer from "./adminOrdersSlice";

export const store = configureStore({
  reducer: {
    cart: cartReducer,  //cart is section jaha cart ka deta store hota hai
    adminProducts: adminProductsReducer,
    adminUsers: adminUsersReducer,
    adminOrders: adminOrdersReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        // Product image uploads pass a File object in thunk args (meta.arg)
        ignoredActions: [
          "adminProducts/createProduct/pending",
          "adminProducts/createProduct/fulfilled",
          "adminProducts/createProduct/rejected",
          "adminProducts/updateProduct/pending",
          "adminProducts/updateProduct/fulfilled",
          "adminProducts/updateProduct/rejected",
        ],
      },
    }),
});
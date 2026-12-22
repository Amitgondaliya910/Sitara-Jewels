import { Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { useDispatch, useSelector } from "react-redux";
import {
  increaseQuantity,
  decreaseQuantity,
  removeFromCart,
} from "../store/cartSlice";

function Cart() {
  const dispatch = useDispatch();
  const items = useSelector((state) => state.cart.items);

  // Saare items ka total price
  const total = items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  if (items.length === 0) {
    return (
      <main className="max-w-5xl mx-auto px-6 py-20 text-center">
        <h2 className="text-2xl font-bold text-white mb-4">
          Your cart is empty!
        </h2>
        <Link to="/Home" className="text-yellow-500 underline">
          Continue shopping
        </Link>
      </main>
    );
  }

  return (
    <main className="w-full max-w-5xl mx-auto px-4 sm:px-6 py-10">
      <Helmet>
        <title>Shopping Cart | Sitara Jewels</title>
      </Helmet>
      <h2 className="text-3xl font-bold text-yellow-400 text-center mb-8">
        Your Cart
      </h2>

      <div className="flex flex-col gap-4">
        {items.map((item) => (
          <div
            key={item.id}
            className="flex flex-col sm:flex-row sm:items-center gap-4 bg-gray-900 border border-yellow-500/30 rounded-2xl p-4"
          >
            <img
              src={item.img}
              alt={item.name}
              className="w-full sm:w-24 h-40 sm:h-24 object-cover rounded-lg"
            />

            <div className="flex-1">
              <h3 className="text-lg font-semibold text-white">{item.name}</h3>
              <p className="text-yellow-400 font-bold">₹{item.price}</p>
            </div>

            {/* Quantity controls */}
            <div className="flex items-center border border-yellow-500/40 rounded-lg overflow-hidden self-start sm:self-center">
              <button
                onClick={() => dispatch(decreaseQuantity(item.id))}
                className="px-3 py-1 text-white hover:bg-gray-700 cursor-pointer transition"
              >
                −
              </button>
              <span className="w-10 text-center font-semibold text-white">
                {item.quantity}
              </span>
              <button
                onClick={() => dispatch(increaseQuantity(item.id))}
                className="px-3 py-1 text-white hover:bg-gray-700 cursor-pointer transition"
              >
                +
              </button>
            </div>

            {/* Item ka subtotal */}
            <p className="font-bold text-white sm:w-28 sm:text-right">
              ₹{item.price * item.quantity}
            </p>

            {/* Remove */}
            <button
              onClick={() => dispatch(removeFromCart(item.id))}
              className="border border-red-500/60 text-red-400 hover:bg-red-500 hover:text-white font-medium px-4 py-2 rounded-lg cursor-pointer transition"
            >
              Remove
            </button>
          </div>
        ))}
      </div>

      {/* Total */}
      <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-4 bg-gray-900 border border-yellow-500/30 rounded-2xl p-6">
        <p className="text-xl font-semibold text-white">
          Total: <span className="text-yellow-400 font-bold">₹{total}</span>
        </p>
        <button className="bg-yellow-500 hover:bg-yellow-400 text-black font-semibold px-6 py-3 rounded-lg cursor-pointer transition">
          Checkout
        </button>
      </div>
    </main>
  );
}

export default Cart;
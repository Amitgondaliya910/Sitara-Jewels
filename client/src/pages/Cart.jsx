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
            <main className="max-w-5xl mx-auto px-6 py-24 text-center">
                <Helmet>
                    <title>Shopping Cart | Sitara Jewels</title>
                </Helmet>
                <div className="bg-neutral-900 border border-amber-500/20 rounded-2xl p-10 max-w-md mx-auto">
                    <h2 className="text-2xl font-bold text-white mb-3">
                        Your cart is empty
                    </h2>
                    <p className="text-neutral-400 text-sm mb-6">
                        Explore our jewellery collection and add your favourite pieces.
                    </p>
                    <Link
                        to="/home"
                        className="no-underline inline-block bg-amber-500 hover:bg-amber-400 text-neutral-950 font-semibold px-6 py-2.5 rounded-xl transition-colors"
                    >
                        Continue Shopping
                    </Link>
                </div>
            </main>
        );
    }

    return (
        <main className="w-full max-w-5xl mx-auto px-4 sm:px-6 py-10">
            <Helmet>
                <title>Shopping Cart | Sitara Jewels</title>
            </Helmet>
            <h2 className="text-3xl font-bold text-amber-400 text-center mb-8">
                Your Cart
            </h2>

            <div className="flex flex-col gap-4">
                {items.map((item) => (
                    <div
                        key={item.id}
                        className="flex flex-col sm:flex-row sm:items-center gap-4 bg-neutral-900 border border-amber-500/25 rounded-2xl p-4"
                    >
                        <img
                            src={item.img}
                            alt={item.name}
                            className="w-full sm:w-24 h-40 sm:h-24 object-cover rounded-xl"
                        />

                        <div className="flex-1">
                            <h3 className="text-lg font-semibold text-white">{item.name}</h3>
                            <p className="text-amber-400 font-bold">₹{item.price}</p>
                        </div>

                        {/* Quantity controls */}
                        <div className="flex items-center border border-amber-500/35 rounded-lg overflow-hidden self-start sm:self-center bg-neutral-950">
                            <button
                                type="button"
                                onClick={() => dispatch(decreaseQuantity(item.id))}
                                className="px-3 py-1.5 text-white hover:bg-neutral-800 cursor-pointer transition"
                            >
                                −
                            </button>
                            <span className="w-10 text-center font-semibold text-white text-sm">
                                {item.quantity}
                            </span>
                            <button
                                type="button"
                                onClick={() => dispatch(increaseQuantity(item.id))}
                                className="px-3 py-1.5 text-white hover:bg-neutral-800 cursor-pointer transition"
                            >
                                +
                            </button>
                        </div>

                        {/* Item subtotal */}
                        <p className="font-bold text-white sm:w-28 sm:text-right">
                            ₹{item.price * item.quantity}
                        </p>

                        {/* Remove */}
                        <button
                            type="button"
                            onClick={() => dispatch(removeFromCart(item.id))}
                            className="border border-rose-500/50 text-rose-400 hover:bg-rose-500 hover:text-white font-medium px-4 py-2 rounded-xl cursor-pointer transition-colors"
                        >
                            Remove
                        </button>
                    </div>
                ))}
            </div>

            {/* Total */}
            <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-4 bg-neutral-900 border border-amber-500/25 rounded-2xl p-6">
                <p className="text-xl font-semibold text-white">
                    Total: <span className="text-amber-400 font-bold">₹{total}</span>
                </p>
                <button
                    type="button"
                    className="bg-amber-500 hover:bg-amber-400 text-neutral-950 font-semibold px-7 py-3 rounded-xl cursor-pointer transition-colors"
                >
                    Checkout
                </button>
            </div>
        </main>
    );
}

export default Cart;
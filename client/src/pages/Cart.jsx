import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { useDispatch, useSelector } from "react-redux";
import {
    FiCheckCircle,
    FiCreditCard,
    FiMapPin,
    FiShoppingBag,
} from "react-icons/fi";
import {
    clearCart,
    decreaseQuantity,
    increaseQuantity,
    removeFromCart,
} from "../store/cartSlice";
import { clearAuthSession, getToken, getUser } from "../utils/auth";
import { checkoutSchema } from "../validations/orderSchema";
import { extractYupErrors } from "../utils/validation";

const API_BASE = (
    import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

const inputClass =
    "w-full rounded-xl border border-neutral-700 bg-neutral-950 px-4 py-2.5 text-sm text-white placeholder-neutral-500 outline-none transition focus:border-amber-400 focus:ring-2 focus:ring-amber-400/40";

function Cart() {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const items = useSelector((state) => state.cart.items);
    const currentUser = getUser();

    const [showCheckout, setShowCheckout] = useState(false);
    const [shipping, setShipping] = useState({
        fullName: currentUser?.name || "",
        phone: "",
        address: "",
        city: "",
        pincode: "",
    });
    const [paymentMethod, setPaymentMethod] = useState("COD");
    const [submitting, setSubmitting] = useState(false);
    const [fieldErrors, setFieldErrors] = useState({});
    const [error, setError] = useState("");
    const [placedOrder, setPlacedOrder] = useState(null);

    // Total price of all cart items
    const total = items.reduce(
        (sum, item) => sum + Number(item.price) * item.quantity,
        0
    );

    const handleShippingChange = (event) => {
        const { name, value } = event.target;
        setShipping((prev) => ({ ...prev, [name]: value }));
        if (fieldErrors[name]) {
            setFieldErrors((prev) => ({ ...prev, [name]: "" }));
        }
    };

    const handlePlaceOrder = async (event) => {
        event.preventDefault();
        setError("");
        setFieldErrors({});

        // Step 1: Yup validation FIRST (no HTML validation)
        let validated;
        try {
            validated = await checkoutSchema.validate(
                { ...shipping, paymentMethod },
                { abortEarly: false }
            );
        } catch (validationErr) {
            setFieldErrors(extractYupErrors(validationErr));
            return;
        }

        const token = getToken();
        if (!token) {
            navigate("/login", {
                state: { from: "/cart", message: "Please login to place an order." },
            });
            return;
        }

        try {
            setSubmitting(true);

            const response = await fetch(`${API_BASE}/api/orders`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                    items: items.map((item) => ({
                        product: item.id || item._id,
                        quantity: item.quantity,
                    })),
                    shippingAddress: {
                        fullName: validated.fullName,
                        phone: validated.phone,
                        address: validated.address,
                        city: validated.city,
                        pincode: validated.pincode,
                    },
                    paymentMethod: validated.paymentMethod,
                }),
            });

            const data = await response.json();

            if (response.status === 401) {
                clearAuthSession();
                dispatch(clearCart());
                navigate("/login", {
                    replace: true,
                    state: { message: data.message || "Session expired. Please login again." },
                });
                return;
            }

            if (!response.ok) {
                if (data.fieldErrors && Object.keys(data.fieldErrors).length > 0) {
                    const shippingFields = new Set([
                        "fullName",
                        "phone",
                        "address",
                        "city",
                        "pincode",
                    ]);
                    const mapped = {};
                    let hasNonShippingError = false;
                    for (const [key, msg] of Object.entries(data.fieldErrors)) {
                        const field = key.replace(/^shippingAddress\./, "");
                        if (shippingFields.has(field)) {
                            mapped[field] = msg;
                        } else {
                            hasNonShippingError = true;
                        }
                    }
                    if (Object.keys(mapped).length > 0) {
                        setFieldErrors(mapped);
                    }
                    if (!hasNonShippingError) {
                        return;
                    }
                }
                throw new Error(data.message || "Could not place your order.");
            }

            setPlacedOrder(data.order);
            setShowCheckout(false);
            dispatch(clearCart());
        } catch (err) {
            setError(err.message || "Something went wrong. Please try again.");
        } finally {
            setSubmitting(false);
        }
    };

    // Show order confirmation BEFORE empty cart check
    if (placedOrder) {
        return (
            <main className="mx-auto max-w-xl px-4 py-16 sm:px-6">
                <Helmet>
                    <title>Order Confirmed | Sitara Jewels</title>
                </Helmet>
                <div className="rounded-2xl border border-emerald-500/30 bg-neutral-900 p-8 text-center shadow-2xl">
                    <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
                        <FiCheckCircle size={34} />
                    </div>
                    <h2 className="text-2xl font-bold text-white">
                        Order Placed Successfully!
                    </h2>
                    <p className="mt-2 text-sm text-neutral-400">
                        Thank you for shopping with Sitara Jewels. We have received your order.
                    </p>

                    <div className="mt-6 space-y-3 rounded-xl border border-neutral-800 bg-neutral-950/70 p-4 text-left text-sm">
                        <div className="flex justify-between gap-4">
                            <span className="text-neutral-400">Order ID</span>
                            <span className="font-mono font-semibold text-white">
                                #{String(placedOrder._id).slice(-8).toUpperCase()}
                            </span>
                        </div>
                        <div className="flex justify-between gap-4">
                            <span className="text-neutral-400">Total Amount</span>
                            <span className="font-bold text-amber-400">
                                ₹{Number(placedOrder.totalAmount).toLocaleString("en-IN")}
                            </span>
                        </div>
                        <div className="flex justify-between gap-4">
                            <span className="text-neutral-400">Payment Method</span>
                            <span className="font-medium text-white">
                                {placedOrder.paymentMethod === "COD"
                                    ? "Cash on Delivery"
                                    : "Online Payment"}
                            </span>
                        </div>
                        <div className="flex justify-between gap-4">
                            <span className="text-neutral-400">Status</span>
                            <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-xs font-semibold text-amber-300">
                                {placedOrder.status}
                            </span>
                        </div>
                    </div>

                    <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
                        <Link
                            to="/home"
                            className="no-underline rounded-xl bg-amber-500 px-6 py-2.5 text-sm font-semibold text-neutral-950 transition hover:bg-amber-400"
                        >
                            Continue Shopping
                        </Link>
                        <Link
                            to="/my-orders"
                            className="no-underline rounded-xl border border-amber-500/35 bg-neutral-800 px-6 py-2.5 text-sm font-medium text-amber-300 transition hover:bg-neutral-700"
                        >
                            Track My Orders
                        </Link>
                    </div>
                </div>
            </main>
        );
    }

    if (items.length === 0) {
        return (
            <main className="mx-auto max-w-5xl px-6 py-24 text-center">
                <Helmet>
                    <title>Shopping Cart | Sitara Jewels</title>
                </Helmet>
                <div className="mx-auto max-w-md rounded-2xl border border-amber-500/20 bg-neutral-900 p-10">
                    <FiShoppingBag className="mx-auto mb-3 text-amber-400" size={34} />
                    <h2 className="mb-3 text-2xl font-bold text-white">
                        Your cart is empty
                    </h2>
                    <p className="mb-6 text-sm text-neutral-400">
                        Explore our jewellery collection and add your favourite pieces.
                    </p>
                    <Link
                        to="/home"
                        className="no-underline inline-block rounded-xl bg-amber-500 px-6 py-2.5 font-semibold text-neutral-950 transition-colors hover:bg-amber-400"
                    >
                        Continue Shopping
                    </Link>
                </div>
            </main>
        );
    }

    return (
        <main className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6">
            <Helmet>
                <title>Shopping Cart | Sitara Jewels</title>
            </Helmet>
            <h2 className="mb-8 text-center text-3xl font-bold text-amber-400">
                Your Cart
            </h2>

            {/* Cart Items */}
            <div className="flex flex-col gap-4">
                {items.map((item) => (
                    <div
                        key={item.id}
                        className="flex flex-col gap-4 rounded-2xl border border-amber-500/25 bg-neutral-900 p-4 sm:flex-row sm:items-center"
                    >
                        <img
                            src={item.img}
                            alt={item.name}
                            className="h-40 w-full rounded-xl object-cover sm:h-24 sm:w-24"
                        />

                        <div className="flex-1">
                            <h3 className="text-lg font-semibold text-white">{item.name}</h3>
                            <p className="font-bold text-amber-400">
                                ₹{Number(item.price).toLocaleString("en-IN")}
                            </p>
                        </div>

                        {/* Quantity controls */}
                        <div className="flex items-center self-start overflow-hidden rounded-lg border border-amber-500/35 bg-neutral-950 sm:self-center">
                            <button
                                type="button"
                                onClick={() => dispatch(decreaseQuantity(item.id))}
                                className="cursor-pointer px-3 py-1.5 text-white transition hover:bg-neutral-800"
                            >
                                −
                            </button>
                            <span className="w-10 text-center text-sm font-semibold text-white">
                                {item.quantity}
                            </span>
                            <button
                                type="button"
                                onClick={() => dispatch(increaseQuantity(item.id))}
                                className="cursor-pointer px-3 py-1.5 text-white transition hover:bg-neutral-800"
                            >
                                +
                            </button>
                        </div>

                        {/* Item subtotal */}
                        <p className="font-bold text-white sm:w-28 sm:text-right">
                            ₹{(Number(item.price) * item.quantity).toLocaleString("en-IN")}
                        </p>

                        {/* Remove */}
                        <button
                            type="button"
                            onClick={() => dispatch(removeFromCart(item.id))}
                            className="cursor-pointer rounded-xl border border-rose-500/50 px-4 py-2 font-medium text-rose-400 transition-colors hover:bg-rose-500 hover:text-white"
                        >
                            Remove
                        </button>
                    </div>
                ))}
            </div>

            {/* Total & Checkout Toggle */}
            <div className="mt-8 flex flex-col items-center justify-between gap-4 rounded-2xl border border-amber-500/25 bg-neutral-900 p-6 sm:flex-row">
                <p className="text-xl font-semibold text-white">
                    Total:{" "}
                    <span className="font-bold text-amber-400">
                        ₹{total.toLocaleString("en-IN")}
                    </span>
                </p>

                {!showCheckout && (
                    <button
                        type="button"
                        onClick={() => {
                            setError("");
                            setShowCheckout(true);
                        }}
                        className="cursor-pointer rounded-xl bg-amber-500 px-7 py-3 font-semibold text-neutral-950 transition-colors hover:bg-amber-400"
                    >
                        Proceed to Checkout
                    </button>
                )}
            </div>

            {/* Checkout Form */}
            {showCheckout && (
                <form
                    onSubmit={handlePlaceOrder}
                    noValidate
                    className="mt-6 rounded-2xl border border-amber-500/30 bg-neutral-900 p-6 shadow-xl sm:p-7"
                >
                    <div className="mb-5 flex items-center gap-2.5 text-amber-400">
                        <FiMapPin size={20} />
                        <h3 className="text-xl font-bold text-white">
                            Shipping & Payment Details
                        </h3>
                    </div>

                    {error && (
                        <div className="mb-5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
                            {error}
                        </div>
                    )}

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <label className="flex flex-col gap-1.5">
                            <span className="text-sm text-neutral-300">Full Name *</span>
                            <input
                                type="text"
                                name="fullName"
                                value={shipping.fullName}
                                onChange={handleShippingChange}
                                placeholder="Enter full name"
                                className={`${inputClass} ${fieldErrors.fullName ? "border-rose-500 focus:border-rose-400 focus:ring-rose-400/40" : ""}`}
                            />
                            {fieldErrors.fullName && (
                                <span className="text-xs text-rose-400">{fieldErrors.fullName}</span>
                            )}
                        </label>

                        <label className="flex flex-col gap-1.5">
                            <span className="text-sm text-neutral-300">Phone Number *</span>
                            <input
                                type="text"
                                inputMode="numeric"
                                name="phone"
                                value={shipping.phone}
                                onChange={handleShippingChange}
                                placeholder="Enter 10-digit phone number"
                                className={`${inputClass} ${fieldErrors.phone ? "border-rose-500 focus:border-rose-400 focus:ring-rose-400/40" : ""}`}
                            />
                            {fieldErrors.phone && (
                                <span className="text-xs text-rose-400">{fieldErrors.phone}</span>
                            )}
                        </label>

                        <label className="flex flex-col gap-1.5 sm:col-span-2">
                            <span className="text-sm text-neutral-300">Delivery Address *</span>
                            <textarea
                                name="address"
                                rows="3"
                                value={shipping.address}
                                onChange={handleShippingChange}
                                placeholder="House no, street, area, landmark"
                                className={`${inputClass} resize-none ${fieldErrors.address ? "border-rose-500 focus:border-rose-400 focus:ring-rose-400/40" : ""}`}
                            />
                            {fieldErrors.address && (
                                <span className="text-xs text-rose-400">{fieldErrors.address}</span>
                            )}
                        </label>

                        <label className="flex flex-col gap-1.5">
                            <span className="text-sm text-neutral-300">City *</span>
                            <input
                                type="text"
                                name="city"
                                value={shipping.city}
                                onChange={handleShippingChange}
                                placeholder="Enter city"
                                className={`${inputClass} ${fieldErrors.city ? "border-rose-500 focus:border-rose-400 focus:ring-rose-400/40" : ""}`}
                            />
                            {fieldErrors.city && (
                                <span className="text-xs text-rose-400">{fieldErrors.city}</span>
                            )}
                        </label>

                        <label className="flex flex-col gap-1.5">
                            <span className="text-sm text-neutral-300">Pincode *</span>
                            <input
                                type="text"
                                inputMode="numeric"
                                name="pincode"
                                value={shipping.pincode}
                                onChange={handleShippingChange}
                                placeholder="Enter 6-digit pincode"
                                className={`${inputClass} ${fieldErrors.pincode ? "border-rose-500 focus:border-rose-400 focus:ring-rose-400/40" : ""}`}
                            />
                            {fieldErrors.pincode && (
                                <span className="text-xs text-rose-400">{fieldErrors.pincode}</span>
                            )}
                        </label>
                    </div>

                    {/* Payment Method */}
                    <div className="mt-6">
                        <div className="mb-3 flex items-center gap-2 text-sm font-medium text-neutral-300">
                            <FiCreditCard className="text-amber-400" size={16} />
                            <span>Payment Method</span>
                        </div>
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            {[
                                { value: "COD", label: "Cash on Delivery (COD)" },
                                { value: "Online", label: "Online Payment" },
                            ].map((option) => {
                                const selected = paymentMethod === option.value;
                                return (
                                    <button
                                        key={option.value}
                                        type="button"
                                        onClick={() => setPaymentMethod(option.value)}
                                        className={`cursor-pointer rounded-xl border px-4 py-3 text-left text-sm font-medium transition ${
                                            selected
                                                ? "border-amber-500 bg-amber-500/15 text-amber-300"
                                                : "border-neutral-700 bg-neutral-950 text-neutral-300 hover:border-amber-500/50"
                                        }`}
                                    >
                                        {option.label}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Actions */}
                    <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                        <button
                            type="button"
                            disabled={submitting}
                            onClick={() => setShowCheckout(false)}
                            className="cursor-pointer rounded-xl border border-neutral-700 bg-neutral-800 px-6 py-3 text-sm font-medium text-neutral-200 transition hover:bg-neutral-700 disabled:opacity-50"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={submitting}
                            className="cursor-pointer rounded-xl bg-amber-500 px-7 py-3 text-sm font-semibold text-neutral-950 transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {submitting
                                ? "Placing Order..."
                                : `Place Order (₹${total.toLocaleString("en-IN")})`}
                        </button>
                    </div>
                </form>
            )}
        </main>
    );
}

export default Cart;

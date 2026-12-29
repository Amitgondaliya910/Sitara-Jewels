import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { useDispatch } from "react-redux";
import {
    FiCalendar,
    FiCheckCircle,
    FiClock,
    FiCreditCard,
    FiMapPin,
    FiPackage,
    FiPhone,
    FiRefreshCw,
    FiShoppingBag,
    FiXCircle,
} from "react-icons/fi";
import OrderStatusCycle from "../components/OrderStatusCycle";
import { clearAuthSession, getToken } from "../utils/auth";
import { clearCart } from "../store/cartSlice";

const API_BASE = (
    import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

const FILTER_STATUSES = [
    "All",
    "Pending",
    "Confirmed",
    "Shipped",
    "Delivered",
    "Cancelled",
];

const STATUS_STYLES = {
    Pending: "border-amber-500/30 bg-amber-500/10 text-amber-300",
    Confirmed: "border-sky-500/30 bg-sky-500/10 text-sky-300",
    Shipped: "border-violet-500/30 bg-violet-500/10 text-violet-300",
    Delivered: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
    Cancelled: "border-rose-500/30 bg-rose-500/10 text-rose-300",
};

const formatDateTime = (value) => {
    if (!value) return "—";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "—";
    return date.toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
};

function OrderItemThumb({ src, alt }) {
    const [failed, setFailed] = useState(false);

    if (!src || failed) {
        return (
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border border-amber-500/20 bg-neutral-950 text-amber-400/70">
                <FiPackage size={22} />
            </div>
        );
    }

    return (
        <img
            src={src}
            alt={alt}
            onError={() => setFailed(true)}
            className="h-16 w-16 shrink-0 rounded-xl border border-neutral-700 object-cover"
        />
    );
}

function MyOrders() {
    const navigate = useNavigate();
    const dispatch = useDispatch();

    const [orders, setOrders] = useState([]);
    const [statusFilter, setStatusFilter] = useState("All");
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");

    const handleUnauthorized = useCallback(
        (msg) => {
            clearAuthSession();
            dispatch(clearCart());
            navigate("/login", {
                replace: true,
                state: msg ? { message: msg } : undefined,
            });
        },
        [dispatch, navigate]
    );

    const fetchOrders = useCallback(
        async ({ silent = false } = {}) => {
            const token = getToken();
            if (!token) {
                navigate("/login", {
                    replace: true,
                    state: {
                        from: "/my-orders",
                        message: "Please login to view your orders.",
                    },
                });
                return;
            }

            try {
                if (silent) {
                    setRefreshing(true);
                } else {
                    setLoading(true);
                    setError("");
                }

                const response = await fetch(`${API_BASE}/api/orders/my-orders`, {
                    headers: { Authorization: `Bearer ${token}` },
                });

                const data = await response.json();

                if (response.status === 401) {
                    handleUnauthorized(data.message);
                    return;
                }

                if (!response.ok) {
                    throw new Error(data.message || "Could not load your orders.");
                }

                setOrders(Array.isArray(data.orders) ? data.orders : []);
                if (silent) setError("");
            } catch (err) {
                if (!silent) {
                    setError(
                        err.message ||
                            "Server is not connected. Please try again later."
                    );
                }
            } finally {
                setLoading(false);
                setRefreshing(false);
            }
        },
        [handleUnauthorized, navigate]
    );

    useEffect(() => {
        let active = true;
        Promise.resolve().then(() => {
            if (active) fetchOrders();
        });

        const handleFocus = () => {
            if (active) fetchOrders({ silent: true });
        };

        window.addEventListener("focus", handleFocus);
        return () => {
            active = false;
            window.removeEventListener("focus", handleFocus);
        };
    }, [fetchOrders]);

    const counts = useMemo(() => {
        const result = {
            All: orders.length,
            Pending: 0,
            Confirmed: 0,
            Shipped: 0,
            Delivered: 0,
            Cancelled: 0,
        };
        for (const order of orders) {
            if (Object.prototype.hasOwnProperty.call(result, order.status)) {
                result[order.status] += 1;
            }
        }
        return result;
    }, [orders]);

    const inProgressCount = counts.Pending + counts.Confirmed + counts.Shipped;

    const filteredOrders = useMemo(() => {
        if (statusFilter === "All") return orders;
        return orders.filter((order) => order.status === statusFilter);
    }, [orders, statusFilter]);

    const statCards = [
        {
            label: "Total Orders",
            value: counts.All,
            icon: <FiShoppingBag size={20} />,
            accent: "border-amber-500/25 bg-amber-500/10 text-amber-400",
            valueClass: "text-white",
        },
        {
            label: "In Progress",
            value: inProgressCount,
            icon: <FiClock size={20} />,
            accent: "border-sky-500/25 bg-sky-500/10 text-sky-300",
            valueClass: "text-amber-300",
        },
        {
            label: "Delivered",
            value: counts.Delivered,
            icon: <FiCheckCircle size={20} />,
            accent: "border-emerald-500/25 bg-emerald-500/10 text-emerald-300",
            valueClass: "text-emerald-300",
        },
        {
            label: "Cancelled",
            value: counts.Cancelled,
            icon: <FiXCircle size={20} />,
            accent: "border-rose-500/25 bg-rose-500/10 text-rose-300",
            valueClass: "text-rose-300",
        },
    ];

    return (
        <main className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
            <Helmet>
                <title>My Orders | Sitara Jewels</title>
            </Helmet>

            {/* Page Header */}
            <div className="mb-8 flex flex-col items-center gap-4 text-center">
                <div>
                    <h1 className="text-3xl font-bold text-amber-400 md:text-4xl">
                        My Orders
                    </h1>
                    <p className="mt-2 text-sm text-neutral-400 sm:text-base">
                        Track your jewellery orders and follow their live status cycle
                    </p>
                </div>

                <button
                    type="button"
                    onClick={() => fetchOrders({ silent: orders.length > 0 })}
                    disabled={loading || refreshing}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-amber-500/30 bg-neutral-900 px-4 py-2 text-sm font-medium text-amber-300 transition hover:border-amber-400 hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                    <FiRefreshCw
                        size={15}
                        className={loading || refreshing ? "animate-spin" : ""}
                    />
                    <span>{refreshing ? "Refreshing..." : "Refresh Status"}</span>
                </button>
            </div>

            {/* Summary Stats Row */}
            <div className="mb-7 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                {statCards.map((card) => (
                    <div
                        key={card.label}
                        className="flex items-center gap-3 rounded-2xl border border-amber-500/20 bg-neutral-900 p-4 shadow-lg"
                    >
                        <div className={`shrink-0 rounded-xl border p-2.5 sm:p-3 ${card.accent}`}>
                            {card.icon}
                        </div>
                        <div className="min-w-0">
                            <p className="truncate text-xs font-medium uppercase tracking-wide text-neutral-400">
                                {card.label}
                            </p>
                            <p className={`mt-0.5 text-xl font-bold sm:text-2xl ${card.valueClass}`}>
                                {loading ? "…" : card.value}
                            </p>
                        </div>
                    </div>
                ))}
            </div>

            {/* Status Filter Pills */}
            {orders.length > 0 && (
                <div className="mb-8 flex flex-wrap justify-center gap-2.5 sm:gap-3">
                    {FILTER_STATUSES.map((status) => {
                        const active = statusFilter === status;
                        return (
                            <button
                                key={status}
                                type="button"
                                onClick={() => setStatusFilter(status)}
                                className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
                                    active
                                        ? "border-amber-500 bg-amber-500 font-semibold text-neutral-950"
                                        : "border-amber-500/30 bg-neutral-900 text-neutral-200 hover:border-amber-400 hover:text-amber-300"
                                }`}
                            >
                                <span>{status}</span>
                                <span
                                    className={`rounded-full px-1.5 py-0.5 text-[11px] font-bold leading-none ${
                                        active
                                            ? "bg-neutral-950/20 text-neutral-950"
                                            : "bg-neutral-800 text-amber-300"
                                    }`}
                                >
                                    {counts[status]}
                                </span>
                            </button>
                        );
                    })}
                </div>
            )}

            {/* Error State */}
            {error && (
                <div className="mb-6 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-6 text-center">
                    <p className="text-sm text-rose-300">{error}</p>
                    <button
                        type="button"
                        onClick={() => fetchOrders()}
                        className="mt-4 cursor-pointer rounded-xl bg-amber-500 px-5 py-2 text-sm font-semibold text-neutral-950 transition hover:bg-amber-400"
                    >
                        Try Again
                    </button>
                </div>
            )}

            {/* Loading State */}
            {loading ? (
                <div className="rounded-2xl border border-amber-500/20 bg-neutral-900 p-12 text-center shadow-lg">
                    <FiRefreshCw
                        size={28}
                        className="mx-auto mb-3 animate-spin text-amber-400"
                    />
                    <p className="text-neutral-300">Loading your orders...</p>
                </div>
            ) : !error && orders.length === 0 ? (
                /* No Orders Yet */
                <div className="mx-auto max-w-md rounded-2xl border border-amber-500/20 bg-neutral-900 p-10 text-center shadow-xl">
                    <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-amber-500/30 bg-amber-500/10 text-amber-400">
                        <FiShoppingBag size={30} />
                    </div>
                    <h2 className="text-2xl font-bold text-white">No orders yet</h2>
                    <p className="mt-2 mb-6 text-sm text-neutral-400">
                        When you place an order, you can track its complete status cycle
                        right here.
                    </p>
                    <Link
                        to="/home"
                        className="no-underline inline-block rounded-xl bg-amber-500 px-6 py-2.5 text-sm font-semibold text-neutral-950 transition-colors hover:bg-amber-400"
                    >
                        Explore Collection
                    </Link>
                </div>
            ) : !error && filteredOrders.length === 0 ? (
                /* Filtered Empty State */
                <div className="mx-auto max-w-md rounded-2xl border border-amber-500/20 bg-neutral-900 p-8 text-center">
                    <p className="text-neutral-300">
                        No orders found with status{" "}
                        <span className="font-semibold text-amber-300">
                            {statusFilter}
                        </span>
                        .
                    </p>
                    <button
                        type="button"
                        onClick={() => setStatusFilter("All")}
                        className="mt-4 cursor-pointer rounded-xl border border-amber-500/35 bg-neutral-800 px-5 py-2 text-sm font-medium text-amber-300 transition hover:bg-neutral-700"
                    >
                        Show All Orders
                    </button>
                </div>
            ) : (
                /* Order Cards List */
                <div className="space-y-6">
                    {filteredOrders.map((order) => {
                        const shortId = `#${String(order._id).slice(-8).toUpperCase()}`;
                        const badgeStyle =
                            STATUS_STYLES[order.status] ||
                            "border-neutral-700 bg-neutral-800 text-neutral-300";
                        const itemCount = Array.isArray(order.items)
                            ? order.items.reduce(
                                  (sum, item) => sum + Number(item.quantity || 1),
                                  0
                              )
                            : 0;

                        return (
                            <article
                                key={order._id}
                                className="overflow-hidden rounded-2xl border border-amber-500/20 bg-neutral-900 shadow-lg transition hover:border-amber-500/40"
                            >
                                {/* Top Header Bar */}
                                <div className="flex flex-col gap-4 border-b border-neutral-800 bg-neutral-950/50 p-5 sm:flex-row sm:items-center sm:justify-between">
                                    <div className="space-y-2">
                                        <div className="flex flex-wrap items-center gap-2.5">
                                            <span className="font-mono text-sm font-bold text-amber-300">
                                                Order {shortId}
                                            </span>
                                            <span
                                                className={`rounded-full border px-3 py-0.5 text-xs font-semibold ${badgeStyle}`}
                                            >
                                                {order.status}
                                            </span>
                                            <span className="text-xs text-neutral-500">
                                                • {itemCount}{" "}
                                                {itemCount === 1 ? "item" : "items"}
                                            </span>
                                        </div>

                                        <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-neutral-400 sm:text-sm">
                                            <span className="inline-flex items-center gap-1.5">
                                                <FiCalendar
                                                    className="text-amber-400"
                                                    size={14}
                                                />
                                                {formatDateTime(order.createdAt)}
                                            </span>
                                            <span className="inline-flex items-center gap-1.5">
                                                <FiCreditCard
                                                    className="text-amber-400"
                                                    size={14}
                                                />
                                                {order.paymentMethod === "COD"
                                                    ? "Cash on Delivery"
                                                    : "Online Payment"}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="sm:text-right">
                                        <p className="text-xs uppercase tracking-wide text-neutral-500">
                                            Order Total
                                        </p>
                                        <p className="text-xl font-bold text-amber-400 sm:text-2xl">
                                            ₹
                                            {Number(order.totalAmount || 0).toLocaleString(
                                                "en-IN"
                                            )}
                                        </p>
                                    </div>
                                </div>

                                <div className="space-y-5 p-5">
                                    {/* Status Cycle Tracker */}
                                    <OrderStatusCycle
                                        status={order.status}
                                        createdAt={order.createdAt}
                                        updatedAt={order.updatedAt}
                                        statusHistory={order.statusHistory}
                                    />

                                    {/* Ordered Items */}
                                    <div>
                                        <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-neutral-400">
                                            Ordered Items
                                        </h3>
                                        <div className="divide-y divide-neutral-800 rounded-xl border border-neutral-800 bg-neutral-950/40 px-4">
                                            {(order.items || []).map((item, idx) => {
                                                const productId =
                                                    typeof item.product === "string"
                                                        ? item.product
                                                        : item.product?._id;
                                                const lineTotal =
                                                    Number(item.price || 0) *
                                                    Number(item.quantity || 1);

                                                return (
                                                    <div
                                                        key={`${productId || item.name}-${idx}`}
                                                        className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center"
                                                    >
                                                        <div className="flex min-w-0 flex-1 items-center gap-3.5">
                                                            <OrderItemThumb
                                                                src={item.image}
                                                                alt={item.name}
                                                            />
                                                            <div className="min-w-0 flex-1">
                                                                {productId ? (
                                                                    <Link
                                                                        to={`/product-detail/${productId}`}
                                                                        className="no-underline block truncate text-sm font-semibold text-white transition hover:text-amber-300 sm:text-base"
                                                                    >
                                                                        {item.name}
                                                                    </Link>
                                                                ) : (
                                                                    <p className="truncate text-sm font-semibold text-white sm:text-base">
                                                                        {item.name}
                                                                    </p>
                                                                )}
                                                                <p className="mt-1 text-xs text-neutral-400">
                                                                    ₹
                                                                    {Number(
                                                                        item.price || 0
                                                                    ).toLocaleString(
                                                                        "en-IN"
                                                                    )}{" "}
                                                                    × {item.quantity}
                                                                </p>
                                                            </div>
                                                        </div>

                                                        <p className="text-sm font-semibold text-amber-400 sm:text-right sm:text-base">
                                                            ₹
                                                            {lineTotal.toLocaleString(
                                                                "en-IN"
                                                            )}
                                                        </p>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    {/* Shipping Strip */}
                                    <div className="flex flex-col gap-2 rounded-xl border border-neutral-800 bg-neutral-950/60 px-4 py-3 text-xs text-neutral-300 sm:flex-row sm:items-center sm:justify-between sm:text-sm">
                                        <div className="flex items-start gap-2.5">
                                            <FiMapPin
                                                size={16}
                                                className="mt-0.5 shrink-0 text-amber-400"
                                            />
                                            <p className="leading-relaxed">
                                                <span className="font-semibold text-white">
                                                    {order.shippingAddress?.fullName ||
                                                        "Recipient"}
                                                </span>
                                                {" — "}
                                                {order.shippingAddress?.address || "—"}
                                                {(order.shippingAddress?.city ||
                                                    order.shippingAddress?.pincode) && (
                                                    <>
                                                        ,{" "}
                                                        {[
                                                            order.shippingAddress?.city,
                                                            order.shippingAddress?.pincode,
                                                        ]
                                                            .filter(Boolean)
                                                            .join(" - ")}
                                                    </>
                                                )}
                                            </p>
                                        </div>

                                        {order.shippingAddress?.phone && (
                                            <div className="flex shrink-0 items-center gap-1.5 text-neutral-400">
                                                <FiPhone
                                                    size={14}
                                                    className="text-amber-400"
                                                />
                                                <span>{order.shippingAddress.phone}</span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </article>
                        );
                    })}
                </div>
            )}
        </main>
    );
}

export default MyOrders;

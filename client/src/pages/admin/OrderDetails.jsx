import { useCallback, useEffect, useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
    FiArrowLeft,
    FiCalendar,
    FiCheckCircle,
    FiCreditCard,
    FiMapPin,
    FiRefreshCw,
    FiShoppingBag,
    FiUser,
    FiX,
} from "react-icons/fi";
import { clearAuthSession, getToken } from "../../utils/auth";
import { clearCart } from "../../store/cartSlice";
import { resetAdminProducts } from "../../store/adminProductsSlice";
import { resetAdminUsers } from "../../store/adminUsersSlice";
import {
    resetAdminOrders,
    selectCachedOrderById,
    updateAdminOrderStatus,
} from "../../store/adminOrdersSlice";

const API_BASE = (
    import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/$/, "");
const API_URL = `${API_BASE}/api/orders`;

const ORDER_STATUSES = [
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
    return Number.isNaN(date.getTime())
        ? "—"
        : date.toLocaleString("en-IN", {
              day: "2-digit",
              month: "short",
              year: "numeric",
              hour: "2-digit",
              minute: "2-digit",
          });
};

function OrderDetails() {
    const { id } = useParams();
    const navigate = useNavigate();
    const dispatch = useDispatch();

    const cachedOrder = useSelector((state) => selectCachedOrderById(state, id));
    const [order, setOrder] = useState(() => cachedOrder);
    const [selectedStatus, setSelectedStatus] = useState(
        () => cachedOrder?.status || "Pending"
    );
    const [loading, setLoading] = useState(() => !cachedOrder);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const hasCachedRef = useRef(Boolean(cachedOrder));

    const handleUnauthorized = useCallback(
        (msg) => {
            clearAuthSession();
            dispatch(clearCart());
            dispatch(resetAdminProducts());
            dispatch(resetAdminUsers());
            dispatch(resetAdminOrders());
            navigate("/login", {
                replace: true,
                state: msg ? { message: msg } : undefined,
            });
        },
        [dispatch, navigate]
    );

    const fetchOrder = useCallback(async () => {
        try {
            if (!hasCachedRef.current) {
                setLoading(true);
            }
            setError("");

            const token = getToken();
            const response = await fetch(`${API_URL}/${id}`, {
                headers: token ? { Authorization: `Bearer ${token}` } : {},
            });

            const data = await response.json();

            if (response.status === 401) {
                handleUnauthorized(data.message);
                return;
            }
            if (!response.ok) {
                throw new Error(data.message || "Could not load order details.");
            }

            setOrder(data.order);
            hasCachedRef.current = Boolean(data.order);
            setSelectedStatus(data.order?.status || "Pending");
        } catch (err) {
            if (!hasCachedRef.current) {
                setError(err.message || "Something went wrong while loading this order.");
            }
        } finally {
            setLoading(false);
        }
    }, [handleUnauthorized, id]);

    useEffect(() => {
        let active = true;
        Promise.resolve().then(() => {
            if (active) fetchOrder();
        });
        return () => {
            active = false;
        };
    }, [fetchOrder]);

    const handleUpdateStatus = async () => {
        if (!order || selectedStatus === order.status) return;

        try {
            setSaving(true);
            setError("");
            setMessage("");

            const result = await dispatch(
                updateAdminOrderStatus({ id, status: selectedStatus })
            ).unwrap();

            if (result.order) {
                setOrder(result.order);
                setSelectedStatus(result.order.status);
            } else {
                setOrder((prev) =>
                    prev ? { ...prev, status: selectedStatus } : prev
                );
            }
            setMessage(result.message || "Order status updated successfully.");
        } catch (err) {
            if (err?.status === 401) {
                handleUnauthorized(err.message);
                return;
            }
            setError(err?.message || "Unable to update order status.");
        } finally {
            setSaving(false);
        }
    };

    const badgeStyle =
        STATUS_STYLES[order?.status] ||
        "border-neutral-700 bg-neutral-800 text-neutral-300";

    return (
        <div className="text-white">
            <Helmet>
                <title>
                    {order?._id
                        ? `Order #${String(order._id).slice(-8).toUpperCase()} | Sitara Jewels`
                        : "Order Details | Sitara Jewels"}
                </title>
            </Helmet>

            <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <Link
                        to="/admin/orders"
                        className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-amber-400 no-underline transition hover:text-amber-300"
                    >
                        <FiArrowLeft /> Back to Orders
                    </Link>
                    <h1 className="text-2xl font-bold md:text-3xl">Order Details</h1>
                    <p className="mt-2 text-sm text-neutral-400">
                        Review ordered items, shipping information, and update status.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={fetchOrder}
                    disabled={loading || saving}
                    className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-neutral-800 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-neutral-700 disabled:opacity-50"
                >
                    <FiRefreshCw className={loading ? "animate-spin" : ""} /> Refresh
                </button>
            </div>

            {message && (
                <div className="mb-5 flex items-center justify-between gap-3 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-300">
                    <div className="flex items-center gap-2.5">
                        <FiCheckCircle className="shrink-0" size={18} />
                        <span>{message}</span>
                    </div>
                    <button
                        type="button"
                        onClick={() => setMessage("")}
                        aria-label="Dismiss message"
                        className="cursor-pointer rounded p-1 hover:bg-emerald-500/20"
                    >
                        <FiX size={16} />
                    </button>
                </div>
            )}

            {loading ? (
                <div className="rounded-2xl border border-neutral-800 bg-neutral-900 p-10 text-center text-neutral-400">
                    Loading order details...
                </div>
            ) : error ? (
                <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-5 text-rose-300">
                    <p>{error}</p>
                    <button
                        type="button"
                        onClick={fetchOrder}
                        className="mt-4 cursor-pointer rounded-lg bg-neutral-800 px-4 py-2 text-sm text-white transition hover:bg-neutral-700"
                    >
                        Try Again
                    </button>
                </div>
            ) : !order ? (
                <div className="rounded-2xl border border-neutral-800 bg-neutral-900 p-10 text-center text-neutral-400">
                    Order not found.
                </div>
            ) : (
                <>
                    {/* Summary & Status Control */}
                    <div className="mb-6 flex flex-col gap-5 rounded-2xl border border-amber-500/20 bg-neutral-900 p-6 lg:flex-row lg:items-center lg:justify-between">
                        <div>
                            <div className="flex flex-wrap items-center gap-3">
                                <span className="font-mono text-sm font-bold text-amber-300">
                                    #{String(order._id).slice(-8).toUpperCase()}
                                </span>
                                <span
                                    className={`rounded-full border px-3 py-1 text-xs font-semibold ${badgeStyle}`}
                                >
                                    {order.status}
                                </span>
                            </div>
                            <p className="mt-2 break-all font-mono text-xs text-neutral-500">
                                Full ID: {order._id}
                            </p>
                            <div className="mt-3 flex flex-wrap gap-5 text-sm text-neutral-300">
                                <span className="inline-flex items-center gap-1.5">
                                    <FiCalendar className="text-amber-400" size={15} />
                                    {formatDateTime(order.createdAt)}
                                </span>
                                <span className="inline-flex items-center gap-1.5">
                                    <FiCreditCard className="text-amber-400" size={15} />
                                    {order.paymentMethod === "COD"
                                        ? "Cash on Delivery"
                                        : "Online Payment"}
                                </span>
                                <span className="font-bold text-amber-400">
                                    Total: ₹{Number(order.totalAmount || 0).toLocaleString("en-IN")}
                                </span>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5">
                            <select
                                value={selectedStatus}
                                onChange={(event) => setSelectedStatus(event.target.value)}
                                disabled={saving}
                                className="cursor-pointer rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2.5 text-sm text-white outline-none focus:border-amber-500 disabled:opacity-50"
                            >
                                {ORDER_STATUSES.map((status) => (
                                    <option key={status} value={status}>
                                        {status}
                                    </option>
                                ))}
                            </select>
                            <button
                                type="button"
                                onClick={handleUpdateStatus}
                                disabled={saving || selectedStatus === order.status}
                                className="cursor-pointer rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-semibold text-neutral-950 transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {saving ? "Updating..." : "Update Status"}
                            </button>
                        </div>
                    </div>

                    {/* Ordered Items */}
                    <div className="mb-6 rounded-2xl border border-neutral-800 bg-neutral-900 p-6">
                        <div className="mb-4 flex items-center gap-3 text-amber-400">
                            <FiShoppingBag size={20} />
                            <h2 className="font-semibold text-white">Ordered Items</h2>
                        </div>

                        <div className="divide-y divide-neutral-800">
                            {(order.items || []).map((item, index) => (
                                <div
                                    key={`${item.product || item.name}-${index}`}
                                    className="flex flex-col gap-4 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
                                >
                                    <img
                                        src={item.image}
                                        alt={item.name}
                                        onError={(event) => {
                                            event.currentTarget.style.display = "none";
                                        }}
                                        className="h-16 w-16 shrink-0 rounded-xl border border-neutral-700 object-cover"
                                    />
                                    <div className="min-w-0 flex-1">
                                        <p className="font-medium text-white">{item.name}</p>
                                        <p className="mt-1 text-xs text-neutral-400">
                                            ₹{Number(item.price).toLocaleString("en-IN")} ×{" "}
                                            {item.quantity}
                                        </p>
                                    </div>
                                    <p className="font-semibold text-amber-400">
                                        ₹
                                        {(
                                            Number(item.price) * Number(item.quantity)
                                        ).toLocaleString("en-IN")}
                                    </p>
                                </div>
                            ))}
                        </div>

                        <div className="mt-5 flex items-center justify-between border-t border-neutral-800 pt-4">
                            <span className="text-sm font-medium text-neutral-400">
                                Order Total
                            </span>
                            <span className="text-xl font-bold text-amber-400">
                                ₹{Number(order.totalAmount || 0).toLocaleString("en-IN")}
                            </span>
                        </div>
                    </div>

                    {/* Customer & Shipping Cards */}
                    <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                        <div className="rounded-2xl border border-neutral-800 bg-neutral-900 p-6">
                            <div className="mb-4 flex items-center gap-3 text-amber-400">
                                <FiUser size={20} />
                                <h3 className="font-semibold text-white">Customer Information</h3>
                            </div>
                            <dl className="space-y-4 text-sm">
                                <div>
                                    <dt className="text-xs uppercase tracking-wide text-neutral-500">
                                        Name
                                    </dt>
                                    <dd className="mt-1 text-neutral-200">
                                        {order.user?.name ||
                                            order.shippingAddress?.fullName ||
                                            "—"}
                                    </dd>
                                </div>
                                <div>
                                    <dt className="text-xs uppercase tracking-wide text-neutral-500">
                                        Email
                                    </dt>
                                    <dd className="mt-1 break-all text-neutral-200">
                                        {order.user?.email || "—"}
                                    </dd>
                                </div>
                            </dl>
                        </div>

                        <div className="rounded-2xl border border-neutral-800 bg-neutral-900 p-6">
                            <div className="mb-4 flex items-center gap-3 text-amber-400">
                                <FiMapPin size={20} />
                                <h3 className="font-semibold text-white">Shipping Address</h3>
                            </div>
                            <dl className="space-y-3 text-sm">
                                <div>
                                    <dt className="text-xs uppercase tracking-wide text-neutral-500">
                                        Recipient
                                    </dt>
                                    <dd className="mt-1 text-neutral-200">
                                        {order.shippingAddress?.fullName || "—"}
                                    </dd>
                                </div>
                                <div>
                                    <dt className="text-xs uppercase tracking-wide text-neutral-500">
                                        Phone
                                    </dt>
                                    <dd className="mt-1 text-neutral-200">
                                        {order.shippingAddress?.phone || "—"}
                                    </dd>
                                </div>
                                <div>
                                    <dt className="text-xs uppercase tracking-wide text-neutral-500">
                                        Address
                                    </dt>
                                    <dd className="mt-1 whitespace-pre-line text-neutral-200">
                                        {order.shippingAddress?.address || "—"}
                                        {"\n"}
                                        {[
                                            order.shippingAddress?.city,
                                            order.shippingAddress?.pincode,
                                        ]
                                            .filter(Boolean)
                                            .join(" - ")}
                                    </dd>
                                </div>
                            </dl>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}

export default OrderDetails;

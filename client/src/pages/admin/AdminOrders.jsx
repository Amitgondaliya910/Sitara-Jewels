import { useCallback, useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import {
    FiCheckCircle,
    FiClipboard,
    FiClock,
    FiEye,
    FiRefreshCw,
    FiSearch,
    FiTruck,
    FiX,
} from "react-icons/fi";
import { clearAuthSession, getToken } from "../../utils/auth";
import { clearCart } from "../../store/cartSlice";

const API_BASE = (
    import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/$/, "");
const API_URL = `${API_BASE}/api/orders`;
const PAGE_SIZE = 10;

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

const formatDate = (value) => {
    if (!value) return "—";
    const date = new Date(value);
    return Number.isNaN(date.getTime())
        ? "—"
        : date.toLocaleDateString("en-IN", {
              day: "2-digit",
              month: "short",
              year: "numeric",
          });
};

function AdminOrders() {
    const navigate = useNavigate();
    const dispatch = useDispatch();

    const [orders, setOrders] = useState([]);
    const [summary, setSummary] = useState({
        total: 0,
        pending: 0,
        shipped: 0,
        delivered: 0,
    });
    const [searchInput, setSearchInput] = useState("");
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("All");
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalOrders, setTotalOrders] = useState(0);
    const [loading, setLoading] = useState(true);
    const [updatingId, setUpdatingId] = useState(null);
    const [message, setMessage] = useState("");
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

    const fetchOrders = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const params = new URLSearchParams({
                page: String(page),
                limit: String(PAGE_SIZE),
            });
            if (search) params.set("search", search);
            if (statusFilter !== "All") params.set("status", statusFilter);

            const token = getToken();
            const response = await fetch(`${API_URL}?${params.toString()}`, {
                headers: token ? { Authorization: `Bearer ${token}` } : {},
            });

            const data = await response.json();

            if (response.status === 401) {
                handleUnauthorized(data.message);
                return;
            }
            if (!response.ok) {
                throw new Error(data.message || "Could not load orders.");
            }

            setOrders(Array.isArray(data.orders) ? data.orders : []);
            setTotalOrders(Number(data.totalOrders ?? 0));
            setTotalPages(Math.max(1, Number(data.totalPages) || 1));
            setSummary({
                total: Number(data.summary?.total ?? 0),
                pending: Number(data.summary?.pending ?? 0),
                shipped: Number(data.summary?.shipped ?? 0),
                delivered: Number(data.summary?.delivered ?? 0),
            });
        } catch (err) {
            setError(err.message || "Something went wrong while loading orders.");
        } finally {
            setLoading(false);
        }
    }, [handleUnauthorized, page, search, statusFilter]);

    useEffect(() => {
        let active = true;
        Promise.resolve().then(() => {
            if (active) fetchOrders();
        });
        return () => {
            active = false;
        };
    }, [fetchOrders]);

    const handleSearch = (event) => {
        event.preventDefault();
        setPage(1);
        setSearch(searchInput.trim());
    };

    const handleClear = () => {
        setSearchInput("");
        setSearch("");
        setStatusFilter("All");
        setPage(1);
    };

    const handleStatusChange = async (orderId, newStatus) => {
        try {
            setUpdatingId(orderId);
            setError("");
            setMessage("");

            const token = getToken();
            const response = await fetch(`${API_URL}/${orderId}/status`, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                    ...(token ? { Authorization: `Bearer ${token}` } : {}),
                },
                body: JSON.stringify({ status: newStatus }),
            });

            const data = await response.json();

            if (response.status === 401) {
                handleUnauthorized(data.message);
                return;
            }
            if (!response.ok) {
                throw new Error(data.message || "Could not update order status.");
            }

            setMessage(data.message || "Order status updated successfully.");
            await fetchOrders();
        } catch (err) {
            setError(err.message || "Unable to update order status.");
        } finally {
            setUpdatingId(null);
        }
    };

    const statCards = [
        {
            label: "Total Orders",
            value: summary.total,
            icon: <FiClipboard size={20} />,
            accent: "border-amber-500/20 bg-amber-500/10 text-amber-400",
            valueClass: "text-white",
        },
        {
            label: "Pending",
            value: summary.pending,
            icon: <FiClock size={20} />,
            accent: "border-amber-500/20 bg-amber-500/10 text-amber-300",
            valueClass: "text-amber-300",
        },
        {
            label: "Shipped",
            value: summary.shipped,
            icon: <FiTruck size={20} />,
            accent: "border-violet-500/20 bg-violet-500/10 text-violet-300",
            valueClass: "text-violet-300",
        },
        {
            label: "Delivered",
            value: summary.delivered,
            icon: <FiCheckCircle size={20} />,
            accent: "border-emerald-500/20 bg-emerald-500/10 text-emerald-300",
            valueClass: "text-emerald-300",
        },
    ];

    return (
        <div className="text-white">
            <Helmet>
                <title>Manage Orders | Sitara Jewels</title>
            </Helmet>

            <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold md:text-3xl">Manage Orders</h1>
                    <p className="mt-2 text-sm text-neutral-400">
                        View customer orders and update their delivery status.
                    </p>
                </div>
                <button
                    type="button"
                    onClick={fetchOrders}
                    disabled={loading}
                    className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-neutral-800 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-neutral-700 disabled:opacity-50"
                >
                    <FiRefreshCw className={loading ? "animate-spin" : ""} /> Refresh
                </button>
            </div>

            {/* Summary & Filters */}
            <div className="mb-6 rounded-2xl border border-neutral-800 bg-neutral-900 p-5 sm:p-6">
                <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    {statCards.map((card) => (
                        <div
                            key={card.label}
                            className="flex items-center gap-3 rounded-xl border border-neutral-800 bg-neutral-950/60 p-4"
                        >
                            <div className={`rounded-xl border p-3 ${card.accent}`}>
                                {card.icon}
                            </div>
                            <div>
                                <p className="text-xs font-medium uppercase tracking-wide text-neutral-400">
                                    {card.label}
                                </p>
                                <p className={`mt-0.5 text-2xl font-bold ${card.valueClass}`}>
                                    {loading ? "…" : card.value}
                                </p>
                            </div>
                        </div>
                    ))}
                </div>

                <form onSubmit={handleSearch} className="flex flex-col gap-3 sm:flex-row">
                    <div className="relative flex-1">
                        <FiSearch className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500" />
                        <input
                            type="search"
                            value={searchInput}
                            onChange={(event) => setSearchInput(event.target.value)}
                            placeholder="Search by customer name, email, phone, or order ID..."
                            className="w-full rounded-lg border border-neutral-700 bg-neutral-950 py-3 pl-10 pr-4 text-sm text-white outline-none placeholder:text-neutral-500 focus:border-amber-500"
                        />
                    </div>
                    <button
                        type="submit"
                        className="cursor-pointer rounded-lg bg-amber-500 px-5 py-3 text-sm font-semibold text-neutral-950 transition hover:bg-amber-400"
                    >
                        Search
                    </button>
                    <button
                        type="button"
                        onClick={handleClear}
                        className="cursor-pointer rounded-lg border border-neutral-700 bg-neutral-800 px-5 py-3 text-sm font-medium text-neutral-200 transition hover:bg-neutral-700"
                    >
                        Clear
                    </button>
                </form>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                    <span className="mr-1 text-xs font-medium uppercase tracking-wide text-neutral-500">
                        Status:
                    </span>
                    {["All", ...ORDER_STATUSES].map((status) => {
                        const active = statusFilter === status;
                        return (
                            <button
                                key={status}
                                type="button"
                                onClick={() => {
                                    setPage(1);
                                    setStatusFilter(status);
                                }}
                                className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                                    active
                                        ? "border-amber-500 bg-amber-500 text-neutral-950"
                                        : "border-neutral-700 bg-neutral-950 text-neutral-300 hover:border-amber-500/50 hover:text-amber-300"
                                }`}
                            >
                                {status}
                            </button>
                        );
                    })}
                </div>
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

            {error && (
                <div className="mb-5 flex items-center justify-between gap-3 rounded-lg border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-300">
                    <span>{error}</span>
                    <button
                        type="button"
                        onClick={() => setError("")}
                        aria-label="Dismiss error"
                        className="cursor-pointer rounded p-1 hover:bg-rose-500/20"
                    >
                        <FiX size={16} />
                    </button>
                </div>
            )}

            <div className="mb-4 flex items-center justify-between">
                <h2 className="text-xl font-semibold">Order List</h2>
                <span className="text-sm text-neutral-400">
                    Page {page} of {totalPages}
                </span>
            </div>

            <div className="overflow-x-auto rounded-xl border border-neutral-800 bg-neutral-900">
                <table className="w-full min-w-[860px] text-left">
                    <thead className="bg-neutral-800 text-xs uppercase tracking-wide text-neutral-300">
                        <tr>
                            <th className="px-5 py-4">Order ID</th>
                            <th className="px-5 py-4">Customer</th>
                            <th className="px-5 py-4">Items</th>
                            <th className="px-5 py-4">Total</th>
                            <th className="px-5 py-4">Date</th>
                            <th className="px-5 py-4">Status</th>
                            <th className="px-5 py-4">Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            <tr>
                                <td colSpan="7" className="px-5 py-10 text-center text-neutral-400">
                                    Loading orders...
                                </td>
                            </tr>
                        ) : orders.length === 0 ? (
                            <tr>
                                <td colSpan="7" className="px-5 py-10 text-center text-neutral-400">
                                    No orders found.
                                </td>
                            </tr>
                        ) : (
                            orders.map((order) => {
                                const shortId = `#${String(order._id).slice(-8).toUpperCase()}`;
                                const customerName =
                                    order.user?.name || order.shippingAddress?.fullName || "—";
                                const customerMeta =
                                    order.user?.email || order.shippingAddress?.phone || "—";
                                const itemCount = Array.isArray(order.items)
                                    ? order.items.reduce(
                                          (sum, item) => sum + Number(item.quantity || 1),
                                          0
                                      )
                                    : 0;
                                const badgeStyle =
                                    STATUS_STYLES[order.status] ||
                                    "border-neutral-700 bg-neutral-800 text-neutral-300";

                                return (
                                    <tr
                                        key={order._id}
                                        className="border-t border-neutral-800 transition hover:bg-neutral-800/40"
                                    >
                                        <td className="px-5 py-4 font-mono text-xs font-semibold text-amber-300">
                                            {shortId}
                                        </td>
                                        <td className="px-5 py-4">
                                            <p className="font-medium text-white">{customerName}</p>
                                            <p className="mt-0.5 text-xs text-neutral-400">
                                                {customerMeta}
                                            </p>
                                        </td>
                                        <td className="px-5 py-4 text-sm text-neutral-300">
                                            {itemCount} {itemCount === 1 ? "item" : "items"}
                                        </td>
                                        <td className="px-5 py-4 text-sm font-semibold text-amber-400">
                                            ₹{Number(order.totalAmount || 0).toLocaleString("en-IN")}
                                        </td>
                                        <td className="px-5 py-4 text-sm text-neutral-400">
                                            {formatDate(order.createdAt)}
                                        </td>
                                        <td className="px-5 py-4">
                                            <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center">
                                                <span
                                                    className={`inline-block w-fit rounded-full border px-2.5 py-0.5 text-xs font-medium ${badgeStyle}`}
                                                >
                                                    {order.status}
                                                </span>
                                                <select
                                                    aria-label={`Change status for order ${shortId}`}
                                                    value={order.status}
                                                    disabled={updatingId === order._id}
                                                    onChange={(event) =>
                                                        handleStatusChange(
                                                            order._id,
                                                            event.target.value
                                                        )
                                                    }
                                                    className="cursor-pointer rounded-lg border border-neutral-700 bg-neutral-950 px-2 py-1 text-xs text-white outline-none focus:border-amber-500 disabled:opacity-50"
                                                >
                                                    {ORDER_STATUSES.map((status) => (
                                                        <option key={status} value={status}>
                                                            {status}
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>
                                        </td>
                                        <td className="px-5 py-4">
                                            <Link
                                                to={`/admin/orders/${order._id}`}
                                                className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/25 bg-sky-500/10 px-3 py-2 text-xs font-medium text-sky-300 no-underline transition hover:bg-sky-500 hover:text-white"
                                            >
                                                <FiEye size={15} /> View
                                            </Link>
                                        </td>
                                    </tr>
                                );
                            })
                        )}
                    </tbody>
                </table>
            </div>

            <div className="mt-5 flex flex-col items-center justify-between gap-3 sm:flex-row">
                <p className="text-sm text-neutral-400">
                    Showing {orders.length} of {totalOrders} orders
                </p>
                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        disabled={page <= 1 || loading}
                        onClick={() => setPage((current) => Math.max(1, current - 1))}
                        className="cursor-pointer rounded-lg border border-neutral-700 bg-neutral-900 px-4 py-2 text-sm text-neutral-200 transition hover:border-amber-500/50 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                        Previous
                    </button>
                    <span className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-2 text-sm font-semibold text-amber-300">
                        {page}
                    </span>
                    <button
                        type="button"
                        disabled={page >= totalPages || loading}
                        onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
                        className="cursor-pointer rounded-lg border border-neutral-700 bg-neutral-900 px-4 py-2 text-sm text-neutral-200 transition hover:border-amber-500/50 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                        Next
                    </button>
                </div>
            </div>
        </div>
    );
}

export default AdminOrders;

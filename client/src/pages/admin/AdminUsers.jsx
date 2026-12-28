import { useCallback, useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import {
    FiAlertTriangle,
    FiCheckCircle,
    FiEye,
    FiRefreshCw,
    FiSearch,
    FiTrash2,
    FiUserCheck,
    FiUsers,
    FiUserX,
    FiX,
} from "react-icons/fi";
import { clearAuthSession, getToken } from "../../utils/auth";
import { clearCart } from "../../store/cartSlice";

const API_BASE = (import.meta.env.VITE_API_URL || "http://localhost:5000").replace(/\/$/, "");
const API_URL = `${API_BASE}/api/admin/users`;
const PAGE_SIZE = 10;

const STATUS_OPTIONS = [
    { value: "all", label: "All" },
    { value: "active", label: "Active" },
    { value: "inactive", label: "Inactive" },
];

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

async function readResponse(response) {
    const contentType = response.headers.get("content-type") || "";
    if (!contentType.includes("application/json")) {
        const text = await response.text();
        const err = new Error(
            response.status === 404
                ? "Backend route not found (404). Please restart your backend server in the server folder (Ctrl + C, then npm run dev)."
                : `Server returned a non-JSON response (${response.status}). Check the API URL and backend route. ${text.slice(0, 100)}`
        );
        err.status = response.status;
        throw err;
    }
    const data = await response.json();
    if (!response.ok) {
        const err = new Error(data.message || "Request failed.");
        err.status = response.status;
        throw err;
    }
    return data;
}

const getModalConfig = (mode) => {
    if (mode === "deactivate") {
        return {
            title: "Deactivate Customer?",
            description:
                "This customer will be immediately signed out and blocked from logging in until you reactivate their account.",
            confirmLabel: "Deactivate",
            loadingLabel: "Deactivating...",
            iconBg: "border-amber-500/30 bg-amber-500/10 text-amber-400",
            confirmBtn: "bg-amber-500 text-neutral-950 hover:bg-amber-400",
            Icon: FiUserX,
        };
    }
    if (mode === "reactivate") {
        return {
            title: "Reactivate Customer?",
            description:
                "This customer will regain access to log in and use their Sitara Jewels account right away.",
            confirmLabel: "Reactivate",
            loadingLabel: "Reactivating...",
            iconBg: "border-emerald-500/30 bg-emerald-500/10 text-emerald-400",
            confirmBtn: "bg-emerald-500 text-white hover:bg-emerald-400",
            Icon: FiUserCheck,
        };
    }
    return {
        title: "Delete Customer Permanently?",
        description:
            "This action cannot be undone. The customer account will be permanently removed from Sitara Jewels.",
        confirmLabel: "Delete Permanently",
        loadingLabel: "Deleting...",
        iconBg: "border-rose-500/30 bg-rose-500/10 text-rose-400",
        confirmBtn: "bg-rose-500 text-white hover:bg-rose-400",
        Icon: FiAlertTriangle,
    };
};

function AdminUser() {
    const location = useLocation();
    const navigate = useNavigate();
    const dispatch = useDispatch();

    const [users, setUsers] = useState([]);
    const [searchInput, setSearchInput] = useState("");
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [filteredTotal, setFilteredTotal] = useState(0);
    const [summary, setSummary] = useState({ total: 0, active: 0, inactive: 0 });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [message, setMessage] = useState(() => location.state?.message || "");
    const [confirmModal, setConfirmModal] = useState(null);
    const [submittingAction, setSubmittingAction] = useState(false);
    const [actionUserId, setActionUserId] = useState(null);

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

    useEffect(() => {
        if (location.state?.message) {
            navigate(location.pathname, { replace: true, state: {} });
        }
    }, [location.pathname, location.state, navigate]);

    const fetchUsers = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const params = new URLSearchParams({
                page: String(page),
                limit: String(PAGE_SIZE),
            });
            if (search) params.set("search", search);
            if (statusFilter !== "all") params.set("status", statusFilter);

            const token = getToken();
            const response = await fetch(`${API_URL}?${params.toString()}`, {
                headers: token ? { Authorization: `Bearer ${token}` } : {},
            });
            const data = await readResponse(response);

            const fetchedUsers = Array.isArray(data.users) ? data.users : [];
            const serverTotal = Number(data.totalUsers ?? data.total ?? 0);
            const hasServerStatusCounts =
                data.activeCustomers !== undefined || data.inactiveCustomers !== undefined;
            const fallbackActive = fetchedUsers.filter((u) => u.isActive !== false).length;
            const fallbackInactive = fetchedUsers.filter((u) => u.isActive === false).length;

            setUsers(fetchedUsers);
            setTotalPages(Math.max(1, Number(data.totalPages) || 1));
            setFilteredTotal(serverTotal);
            setSummary({
                total: Number(data.totalCustomers ?? serverTotal),
                active: hasServerStatusCounts ? Number(data.activeCustomers ?? 0) : fallbackActive,
                inactive: hasServerStatusCounts
                    ? Number(data.inactiveCustomers ?? 0)
                    : fallbackInactive,
            });

            const returnedPage = Number(data.currentPage ?? data.page);
            if (returnedPage && returnedPage !== page) {
                setPage(returnedPage);
            }
        } catch (err) {
            if (err.status === 401) {
                handleUnauthorized(err.message);
                return;
            }
            setError(err.message || "Something went wrong while loading customers.");
        } finally {
            setLoading(false);
        }
    }, [handleUnauthorized, page, search, statusFilter]);

    useEffect(() => {
        let active = true;
        Promise.resolve().then(() => {
            if (active) fetchUsers();
        });
        return () => {
            active = false;
        };
    }, [fetchUsers]);

    useEffect(() => {
        if (!confirmModal) return undefined;
        const handleKeyDown = (event) => {
            if (event.key === "Escape" && !submittingAction) {
                setConfirmModal(null);
            }
        };
        document.addEventListener("keydown", handleKeyDown);
        return () => document.removeEventListener("keydown", handleKeyDown);
    }, [confirmModal, submittingAction]);

    const handleSearch = (event) => {
        event.preventDefault();
        setPage(1);
        setSearch(searchInput.trim());
    };

    const handleClearSearch = () => {
        setSearchInput("");
        setSearch("");
        setStatusFilter("all");
        setPage(1);
    };

    const handleStatusFilterChange = (nextStatus) => {
        if (nextStatus === statusFilter) return;
        setPage(1);
        setStatusFilter(nextStatus);
    };

    const openActionModal = (mode, user) => {
        setError("");
        setMessage("");
        setConfirmModal({ mode, user });
    };

    const closeActionModal = () => {
        if (submittingAction) return;
        setConfirmModal(null);
    };

    const handleConfirmAction = async () => {
        if (!confirmModal || submittingAction) return;

        const { mode, user: targetUser } = confirmModal;
        const token = getToken();

        try {
            setSubmittingAction(true);
            setActionUserId(targetUser._id);
            setError("");
            setMessage("");

            let response;
            if (mode === "delete") {
                response = await fetch(`${API_URL}/${targetUser._id}`, {
                    method: "DELETE",
                    headers: token ? { Authorization: `Bearer ${token}` } : {},
                });
            } else {
                response = await fetch(`${API_URL}/${targetUser._id}/status`, {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json",
                        ...(token ? { Authorization: `Bearer ${token}` } : {}),
                    },
                    body: JSON.stringify({ isActive: mode === "reactivate" }),
                });
            }

            const data = await readResponse(response);
            setMessage(
                data.message ||
                    (mode === "delete"
                        ? "Customer deleted successfully."
                        : mode === "reactivate"
                          ? "Customer reactivated successfully."
                          : "Customer deactivated successfully.")
            );
            setConfirmModal(null);
            await fetchUsers();
        } catch (err) {
            if (err.status === 401) {
                setConfirmModal(null);
                handleUnauthorized(err.message);
                return;
            }
            setConfirmModal(null);
            setError(err.message || "Could not complete this action.");
        } finally {
            setSubmittingAction(false);
            setActionUserId(null);
        }
    };

    const modalConfig = confirmModal ? getModalConfig(confirmModal.mode) : null;
    const ModalIcon = modalConfig?.Icon;

    return (
        <div className="text-white">
            <Helmet>
                <title>Manage Users | Sitara Jewels</title>
            </Helmet>

            <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold md:text-3xl">Manage Users</h1>
                    <p className="mt-2 text-sm text-neutral-400">
                        View registered customers, manage account status, or remove accounts.
                    </p>
                </div>
                <button
                    type="button"
                    onClick={fetchUsers}
                    disabled={loading || submittingAction}
                    className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-neutral-800 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-neutral-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                    <FiRefreshCw className={loading ? "animate-spin" : ""} /> Refresh
                </button>
            </div>

            <div className="mb-6 rounded-2xl border border-neutral-800 bg-neutral-900 p-5 sm:p-6">
                <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="flex items-center gap-3 rounded-xl border border-neutral-800 bg-neutral-950/60 p-4">
                        <div className="rounded-xl border border-amber-500/20 bg-amber-500/10 p-3 text-amber-400">
                            <FiUsers size={20} />
                        </div>
                        <div>
                            <p className="text-xs font-medium uppercase tracking-wide text-neutral-400">
                                Registered Customers
                            </p>
                            <p className="mt-0.5 text-2xl font-bold text-white">
                                {loading ? "…" : summary.total}
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-3 rounded-xl border border-neutral-800 bg-neutral-950/60 p-4">
                        <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3 text-emerald-400">
                            <FiUserCheck size={20} />
                        </div>
                        <div>
                            <p className="text-xs font-medium uppercase tracking-wide text-neutral-400">
                                Active
                            </p>
                            <p className="mt-0.5 text-2xl font-bold text-emerald-300">
                                {loading ? "…" : summary.active}
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-3 rounded-xl border border-neutral-800 bg-neutral-950/60 p-4">
                        <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 p-3 text-rose-400">
                            <FiUserX size={20} />
                        </div>
                        <div>
                            <p className="text-xs font-medium uppercase tracking-wide text-neutral-400">
                                Inactive
                            </p>
                            <p className="mt-0.5 text-2xl font-bold text-rose-300">
                                {loading ? "…" : summary.inactive}
                            </p>
                        </div>
                    </div>
                </div>

                <form onSubmit={handleSearch} className="flex flex-col gap-3 sm:flex-row">
                    <div className="relative flex-1">
                        <FiSearch className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500" />
                        <input
                            type="search"
                            value={searchInput}
                            onChange={(event) => setSearchInput(event.target.value)}
                            placeholder="Search by customer name or email..."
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
                        onClick={handleClearSearch}
                        className="cursor-pointer rounded-lg border border-neutral-700 bg-neutral-800 px-5 py-3 text-sm font-medium text-neutral-200 transition hover:bg-neutral-700"
                    >
                        Clear
                    </button>
                </form>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                    <span className="mr-1 text-xs font-medium uppercase tracking-wide text-neutral-500">
                        Status:
                    </span>
                    {STATUS_OPTIONS.map((option) => {
                        const isSelected = statusFilter === option.value;
                        return (
                            <button
                                key={option.value}
                                type="button"
                                onClick={() => handleStatusFilterChange(option.value)}
                                className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                                    isSelected
                                        ? "border-amber-500 bg-amber-500 text-neutral-950"
                                        : "border-neutral-700 bg-neutral-950 text-neutral-300 hover:border-amber-500/50 hover:text-amber-300"
                                }`}
                            >
                                {option.label}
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
                        className="cursor-pointer rounded p-1 text-emerald-300/80 transition hover:bg-emerald-500/20 hover:text-emerald-200"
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
                        className="cursor-pointer rounded p-1 text-rose-300/80 transition hover:bg-rose-500/20 hover:text-rose-200"
                    >
                        <FiX size={16} />
                    </button>
                </div>
            )}

            <div className="mb-4 flex items-center justify-between">
                <h2 className="text-xl font-semibold">Customer List</h2>
                <span className="text-sm text-neutral-400">
                    Page {page} of {totalPages}
                </span>
            </div>

            <div className="overflow-x-auto rounded-xl border border-neutral-800 bg-neutral-900">
                <table className="w-full min-w-[820px] text-left">
                    <thead className="bg-neutral-800 text-xs uppercase tracking-wide text-neutral-300">
                        <tr>
                            <th className="px-5 py-4">Customer</th>
                            <th className="px-5 py-4">Email</th>
                            <th className="px-5 py-4">Joined Date</th>
                            <th className="px-5 py-4">Status</th>
                            <th className="px-5 py-4">Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            <tr>
                                <td colSpan="5" className="px-5 py-10 text-center text-neutral-400">
                                    Loading customers...
                                </td>
                            </tr>
                        ) : users.length === 0 ? (
                            <tr>
                                <td colSpan="5" className="px-5 py-10 text-center text-neutral-400">
                                    No customers found.
                                </td>
                            </tr>
                        ) : (
                            users.map((user) => {
                                const isActive = user.isActive !== false;
                                const isRowBusy = submittingAction && actionUserId === user._id;
                                const isAdminAccount = user.role === "admin";

                                return (
                                    <tr
                                        key={user._id}
                                        className="border-t border-neutral-800 transition hover:bg-neutral-800/40"
                                    >
                                        <td className="px-5 py-4">
                                            <span className="font-medium text-white">
                                                {user.name || "—"}
                                            </span>
                                        </td>
                                        <td className="px-5 py-4 text-sm text-neutral-300">
                                            {user.email || "—"}
                                        </td>
                                        <td className="px-5 py-4 text-sm text-neutral-400">
                                            {formatDate(user.createdAt)}
                                        </td>
                                        <td className="px-5 py-4">
                                            <span
                                                className={`rounded-full border px-3 py-1 text-xs font-medium ${
                                                    isActive
                                                        ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                                                        : "border-rose-500/30 bg-rose-500/10 text-rose-300"
                                                }`}
                                            >
                                                {isActive ? "Active" : "Inactive"}
                                            </span>
                                        </td>
                                        <td className="px-5 py-4">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <Link
                                                    to={`/admin/users/${user._id}`}
                                                    className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/25 bg-sky-500/10 px-3 py-2 text-xs font-medium text-sky-300 no-underline transition hover:bg-sky-500 hover:text-white"
                                                >
                                                    <FiEye size={15} /> View
                                                </Link>

                                                {!isAdminAccount &&
                                                    (isActive ? (
                                                        <button
                                                            type="button"
                                                            disabled={isRowBusy || submittingAction}
                                                            onClick={() =>
                                                                openActionModal("deactivate", user)
                                                            }
                                                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs font-medium text-amber-300 transition hover:bg-amber-500 hover:text-neutral-950 disabled:cursor-not-allowed disabled:opacity-50"
                                                        >
                                                            <FiUserX size={15} /> Deactivate
                                                        </button>
                                                    ) : (
                                                        <button
                                                            type="button"
                                                            disabled={isRowBusy || submittingAction}
                                                            onClick={() =>
                                                                openActionModal("reactivate", user)
                                                            }
                                                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs font-medium text-emerald-300 transition hover:bg-emerald-500 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
                                                        >
                                                            <FiUserCheck size={15} /> Reactivate
                                                        </button>
                                                    ))}

                                                {!isAdminAccount && (
                                                    <button
                                                        type="button"
                                                        disabled={isRowBusy || submittingAction}
                                                        onClick={() =>
                                                            openActionModal("delete", user)
                                                        }
                                                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-300 transition hover:bg-rose-500 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
                                                    >
                                                        <FiTrash2 size={15} /> Delete
                                                    </button>
                                                )}
                                            </div>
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
                    Showing {users.length} of {filteredTotal} customers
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

            {confirmModal && modalConfig && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="customer-action-modal-title"
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
                    onClick={closeActionModal}
                >
                    <div
                        className="w-full max-w-md rounded-2xl border border-neutral-800 bg-neutral-900 p-6 shadow-2xl"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className="flex items-start justify-between gap-4">
                            <div
                                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${modalConfig.iconBg}`}
                            >
                                {ModalIcon && <ModalIcon size={22} />}
                            </div>
                            <button
                                type="button"
                                onClick={closeActionModal}
                                disabled={submittingAction}
                                aria-label="Close confirmation dialog"
                                className="cursor-pointer rounded-lg p-1.5 text-neutral-400 transition hover:bg-neutral-800 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                <FiX size={18} />
                            </button>
                        </div>

                        <h3
                            id="customer-action-modal-title"
                            className="mt-4 text-lg font-bold text-white"
                        >
                            {modalConfig.title}
                        </h3>
                        <p className="mt-2 text-sm leading-relaxed text-neutral-400">
                            {modalConfig.description}
                        </p>

                        <div className="mt-4 rounded-xl border border-neutral-800 bg-neutral-950/70 px-4 py-3">
                            <p className="text-sm font-semibold text-white">
                                {confirmModal.user.name || "Unnamed Customer"}
                            </p>
                            <p className="mt-0.5 break-all text-xs text-neutral-400">
                                {confirmModal.user.email || "—"}
                            </p>
                        </div>

                        <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
                            <button
                                type="button"
                                onClick={closeActionModal}
                                disabled={submittingAction}
                                className="cursor-pointer rounded-lg border border-neutral-700 bg-neutral-800 px-4 py-2.5 text-sm font-medium text-neutral-200 transition hover:bg-neutral-700 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                onClick={handleConfirmAction}
                                disabled={submittingAction}
                                className={`cursor-pointer rounded-lg px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${modalConfig.confirmBtn}`}
                            >
                                {submittingAction
                                    ? modalConfig.loadingLabel
                                    : modalConfig.confirmLabel}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default AdminUser;
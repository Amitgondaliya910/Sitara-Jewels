import { useCallback, useEffect, useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
    FiAlertTriangle,
    FiArrowLeft,
    FiCalendar,
    FiCheckCircle,
    FiMail,
    FiRefreshCw,
    FiTrash2,
    FiUser,
    FiUserCheck,
    FiUserX,
    FiX,
} from "react-icons/fi";
import { clearAuthSession, getToken } from "../../utils/auth";
import { clearCart } from "../../store/cartSlice";
import { resetAdminProducts } from "../../store/adminProductsSlice";
import { resetAdminOrders } from "../../store/adminOrdersSlice";
import {
    deleteAdminUser,
    resetAdminUsers,
    selectCachedUserById,
    updateAdminUserStatus,
} from "../../store/adminUsersSlice";

const API_BASE = (import.meta.env.VITE_API_URL || "http://localhost:5000").replace(/\/$/, "");
const API_URL = `${API_BASE}/api/admin/users`;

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
        const err = new Error(data.message || "Could not load customer details.");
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

function UserDetails() {
    const { id } = useParams();
    const navigate = useNavigate();
    const dispatch = useDispatch();

    const cachedUser = useSelector((state) => selectCachedUserById(state, id));
    const [user, setUser] = useState(() => cachedUser);
    const [loading, setLoading] = useState(() => !cachedUser);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");
    const [confirmModal, setConfirmModal] = useState(null);
    const [submittingAction, setSubmittingAction] = useState(false);
    const hasCachedRef = useRef(Boolean(cachedUser));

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

    const fetchUser = useCallback(async () => {
        try {
            if (!hasCachedRef.current) {
                setLoading(true);
            }
            setError("");

            const token = getToken();
            const response = await fetch(`${API_URL}/${id}`, {
                headers: token ? { Authorization: `Bearer ${token}` } : {},
            });
            const data = await readResponse(response);
            setUser(data.user);
            hasCachedRef.current = Boolean(data.user);
        } catch (err) {
            if (err.status === 401) {
                handleUnauthorized(err.message);
                return;
            }
            if (!hasCachedRef.current) {
                setError(err.message || "Something went wrong while loading this customer.");
            }
        } finally {
            setLoading(false);
        }
    }, [handleUnauthorized, id]);

    useEffect(() => {
        let active = true;
        Promise.resolve().then(() => {
            if (active) fetchUser();
        });
        return () => {
            active = false;
        };
    }, [fetchUser]);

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

    const openActionModal = (mode) => {
        setError("");
        setMessage("");
        setConfirmModal(mode);
    };

    const closeActionModal = () => {
        if (submittingAction) return;
        setConfirmModal(null);
    };

    const handleConfirmAction = async () => {
        if (!confirmModal || !user || submittingAction) return;

        const mode = confirmModal;

        try {
            setSubmittingAction(true);
            setError("");
            setMessage("");

            if (mode === "delete") {
                const data = await dispatch(deleteAdminUser(id)).unwrap();
                setConfirmModal(null);
                navigate("/admin/users", {
                    replace: true,
                    state: { message: data.message || "Customer deleted successfully." },
                });
                return;
            }

            const data = await dispatch(
                updateAdminUserStatus({ id, isActive: mode === "reactivate" })
            ).unwrap();

            if (data.user) {
                setUser(data.user);
            } else {
                setUser((prev) =>
                    prev ? { ...prev, isActive: mode === "reactivate" } : prev
                );
            }
            setMessage(
                data.message ||
                    (mode === "reactivate"
                        ? "Customer reactivated successfully."
                        : "Customer deactivated successfully.")
            );
            setConfirmModal(null);
        } catch (err) {
            if (err?.status === 401) {
                setConfirmModal(null);
                handleUnauthorized(err.message);
                return;
            }
            setConfirmModal(null);
            setError(err?.message || "Could not complete this action.");
        } finally {
            setSubmittingAction(false);
        }
    };

    const isActive = user?.isActive !== false;
    const isCustomerAccount = Boolean(user && user.role !== "admin");
    const modalConfig = confirmModal ? getModalConfig(confirmModal) : null;
    const ModalIcon = modalConfig?.Icon;

    return (
        <div className="text-white">
            <Helmet>
                <title>
                    {user?.name ? `${user.name} | User Details` : "User Details"} | Sitara Jewels
                </title>
            </Helmet>

            <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                <div>
                    <Link
                        to="/admin/users"
                        className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-amber-400 no-underline transition hover:text-amber-300"
                    >
                        <FiArrowLeft /> Back to Users
                    </Link>
                    <h1 className="text-2xl font-bold md:text-3xl">Customer Details</h1>
                    <p className="mt-2 text-sm text-neutral-400">
                        View the selected customer&apos;s account information.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                    {isCustomerAccount &&
                        (isActive ? (
                            <button
                                type="button"
                                onClick={() => openActionModal("deactivate")}
                                disabled={loading || submittingAction}
                                className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-sm font-medium text-amber-300 transition hover:bg-amber-500 hover:text-neutral-950 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                <FiUserX size={16} /> Deactivate
                            </button>
                        ) : (
                            <button
                                type="button"
                                onClick={() => openActionModal("reactivate")}
                                disabled={loading || submittingAction}
                                className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-sm font-medium text-emerald-300 transition hover:bg-emerald-500 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                <FiUserCheck size={16} /> Reactivate
                            </button>
                        ))}

                    {isCustomerAccount && (
                        <button
                            type="button"
                            onClick={() => openActionModal("delete")}
                            disabled={loading || submittingAction}
                            className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-sm font-medium text-rose-300 transition hover:bg-rose-500 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            <FiTrash2 size={16} /> Delete
                        </button>
                    )}

                    <button
                        type="button"
                        onClick={fetchUser}
                        disabled={loading || submittingAction}
                        className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-neutral-800 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-neutral-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        <FiRefreshCw className={loading ? "animate-spin" : ""} /> Refresh
                    </button>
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

            {loading ? (
                <div className="rounded-2xl border border-neutral-800 bg-neutral-900 p-10 text-center text-neutral-400">
                    Loading customer details...
                </div>
            ) : error ? (
                <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-5 text-rose-300">
                    <p>{error}</p>
                    <button
                        type="button"
                        onClick={fetchUser}
                        className="mt-4 cursor-pointer rounded-lg bg-neutral-800 px-4 py-2 text-sm text-white transition hover:bg-neutral-700"
                    >
                        Try Again
                    </button>
                </div>
            ) : !user ? (
                <div className="rounded-2xl border border-neutral-800 bg-neutral-900 p-10 text-center text-neutral-400">
                    Customer not found.
                </div>
            ) : (
                <>
                    <div className="mb-6 flex flex-col gap-5 rounded-2xl border border-amber-500/20 bg-neutral-900 p-6 sm:flex-row sm:items-center">
                        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-amber-500/25 bg-amber-500/10 text-amber-400">
                            <FiUser size={30} />
                        </div>
                        <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
                                Customer account
                            </p>
                            <h2 className="mt-1 break-words text-2xl font-bold text-white">
                                {user.name || "Name not available"}
                            </h2>
                            <p className="mt-1 break-all text-sm text-neutral-400">
                                {user.email || "Email not available"}
                            </p>
                        </div>
                        <span
                            className={`self-start rounded-full border px-3 py-1.5 text-xs font-semibold sm:self-center ${
                                isActive
                                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                                    : "border-rose-500/30 bg-rose-500/10 text-rose-300"
                            }`}
                        >
                            {isActive ? "Active" : "Inactive"}
                        </span>
                    </div>

                    <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                        <div className="rounded-2xl border border-neutral-800 bg-neutral-900 p-6">
                            <div className="mb-4 flex items-center gap-3 text-amber-400">
                                <FiUser size={20} />
                                <h3 className="font-semibold text-white">Personal Information</h3>
                            </div>
                            <dl className="space-y-4">
                                <div>
                                    <dt className="text-xs uppercase tracking-wide text-neutral-500">
                                        Full Name
                                    </dt>
                                    <dd className="mt-1 break-words text-sm text-neutral-200">
                                        {user.name || "—"}
                                    </dd>
                                </div>
                                <div>
                                    <dt className="text-xs uppercase tracking-wide text-neutral-500">
                                        User ID
                                    </dt>
                                    <dd className="mt-1 break-all font-mono text-xs text-neutral-300">
                                        {user._id}
                                    </dd>
                                </div>
                                <div>
                                    <dt className="text-xs uppercase tracking-wide text-neutral-500">
                                        Role
                                    </dt>
                                    <dd className="mt-1 text-sm capitalize text-neutral-200">
                                        {user.role || "customer"}
                                    </dd>
                                </div>
                            </dl>
                        </div>

                        <div className="rounded-2xl border border-neutral-800 bg-neutral-900 p-6">
                            <div className="mb-4 flex items-center gap-3 text-amber-400">
                                <FiMail size={20} />
                                <h3 className="font-semibold text-white">Contact Information</h3>
                            </div>
                            <dl className="space-y-4">
                                <div>
                                    <dt className="text-xs uppercase tracking-wide text-neutral-500">
                                        Email Address
                                    </dt>
                                    <dd className="mt-1 break-all text-sm text-neutral-200">
                                        {user.email || "—"}
                                    </dd>
                                </div>
                            </dl>
                        </div>

                        <div className="rounded-2xl border border-neutral-800 bg-neutral-900 p-6 md:col-span-2">
                            <div className="mb-4 flex items-center gap-3 text-amber-400">
                                <FiCalendar size={20} />
                                <h3 className="font-semibold text-white">Account Timeline</h3>
                            </div>
                            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                                <div>
                                    <dt className="text-xs uppercase tracking-wide text-neutral-500">
                                        Created Date
                                    </dt>
                                    <dd className="mt-1 text-sm text-neutral-200">
                                        {formatDateTime(user.createdAt)}
                                    </dd>
                                </div>
                                <div>
                                    <dt className="text-xs uppercase tracking-wide text-neutral-500">
                                        Last Updated
                                    </dt>
                                    <dd className="mt-1 text-sm text-neutral-200">
                                        {formatDateTime(user.updatedAt)}
                                    </dd>
                                </div>
                            </div>
                        </div>
                    </div>
                </>
            )}

            {confirmModal && modalConfig && user && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="user-details-action-modal-title"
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
                            id="user-details-action-modal-title"
                            className="mt-4 text-lg font-bold text-white"
                        >
                            {modalConfig.title}
                        </h3>
                        <p className="mt-2 text-sm leading-relaxed text-neutral-400">
                            {modalConfig.description}
                        </p>

                        <div className="mt-4 rounded-xl border border-neutral-800 bg-neutral-950/70 px-4 py-3">
                            <p className="text-sm font-semibold text-white">
                                {user.name || "Unnamed Customer"}
                            </p>
                            <p className="mt-0.5 break-all text-xs text-neutral-400">
                                {user.email || "—"}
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

export default UserDetails;

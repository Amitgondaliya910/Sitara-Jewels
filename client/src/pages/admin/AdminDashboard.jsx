import { useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { useDispatch, useSelector } from "react-redux";
import {
    FiArrowRight,
    FiPackage,
    FiShield,
    FiTag,
    FiUsers,
} from "react-icons/fi";
import { clearAuthSession, getToken, getUser } from "../../utils/auth";
import { clearCart } from "../../store/cartSlice";
import {
    fetchAdminProducts,
    resetAdminProducts,
} from "../../store/adminProductsSlice";
import {
    fetchAdminCustomerStats,
    resetAdminUsers,
} from "../../store/adminUsersSlice";
import { resetAdminOrders } from "../../store/adminOrdersSlice";

function AdminDashboard() {
    const navigate = useNavigate();
    const dispatch = useDispatch();
    const user = getUser() || {};

    const {
        totalCatalogueProducts,
        categories,
        loading: productLoading,
    } = useSelector((state) => state.adminProducts);

    const { dashboardCustomerCount: customerCount } = useSelector(
        (state) => state.adminUsers
    );

    useEffect(() => {
        const token = getToken();
        if (!token) return undefined;

        let active = true;
        dispatch(fetchAdminCustomerStats()).then((action) => {
            if (
                active &&
                fetchAdminCustomerStats.rejected.match(action) &&
                action.payload?.status === 401
            ) {
                clearAuthSession();
                dispatch(clearCart());
                dispatch(resetAdminProducts());
                dispatch(resetAdminUsers());
                dispatch(resetAdminOrders());
                navigate("/login", { replace: true });
            }
        });

        return () => {
            active = false;
        };
    }, [dispatch, navigate]);

    useEffect(() => {
        // Pre-warm / reuse the global Manage Products cache (page 1, limit 10).
        dispatch(fetchAdminProducts({ page: 1, limit: 10 }));
    }, [dispatch]);

    const hasProductStats = totalCatalogueProducts !== null;
    const totalCategories = categories.length;

    const stats = [
        {
            title: "Total Products",
            value:
                !hasProductStats && productLoading
                    ? "..."
                    : hasProductStats
                      ? String(totalCatalogueProducts)
                      : "—",
            icon: <FiPackage size={24} />,
            accent: "text-amber-400 bg-amber-500/10 border-amber-500/20",
        },
        {
            title: "Categories",
            value:
                !hasProductStats && productLoading
                    ? "..."
                    : String(totalCategories),
            icon: <FiTag size={24} />,
            accent: "text-sky-400 bg-sky-500/10 border-sky-500/20",
        },
        {
            title: "Registered Customers",
            value: customerCount !== null ? String(customerCount) : "—",
            icon: <FiUsers size={24} />,
            accent: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
        },
        {
            title: "Access Level",
            value: "Admin",
            icon: <FiShield size={24} />,
            accent: "text-violet-400 bg-violet-500/10 border-violet-500/20",
        },
    ];

    return (
        <div>
            <Helmet>
                <title>Admin Dashboard | Sitara Jewels</title>
            </Helmet>

            {/* Heading */}
            <div className="mb-8">
                <h1 className="text-2xl md:text-3xl font-bold text-white">
                    Welcome back, <span className="text-amber-400">{user.name || "Admin"}</span>
                </h1>
                <p className="text-neutral-400 mt-1.5 text-sm md:text-base">
                    Here is a quick overview of your Sitara Jewels store access.
                </p>
            </div>

            {/* Statistics Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
                {stats.map((item) => (
                    <div
                        key={item.title}
                        className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5 hover:border-amber-500/40 transition-colors"
                    >
                        <div className="flex items-start justify-between gap-4">
                            <div>
                                <p className="text-neutral-400 text-sm font-medium">
                                    {item.title}
                                </p>
                                <h2 className="text-3xl font-bold text-white mt-2.5">
                                    {item.value}
                                </h2>
                            </div>

                            <div className={`p-3 rounded-xl border ${item.accent}`}>
                                {item.icon}
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Admin Overview Summary Card */}
            <div className="mt-8 bg-neutral-900 border border-amber-500/20 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
                <div>
                    <h2 className="text-lg font-semibold text-white">
                        Admin Overview
                    </h2>
                    <p className="text-neutral-400 text-sm mt-1.5 max-w-2xl leading-relaxed">
                        You are signed in with Administrator access. Public visitors and
                        registered Customers stay on the storefront, while your account
                        remains isolated inside this Admin Panel.
                    </p>
                </div>

                <Link
                    to="/admin/profile"
                    className="no-underline inline-flex items-center justify-center gap-2 shrink-0 bg-amber-500 hover:bg-amber-400 text-neutral-950 font-semibold text-sm px-5 py-2.5 rounded-xl transition-colors"
                >
                    <span>View My Profile</span>
                    <FiArrowRight size={16} />
                </Link>
            </div>
        </div>
    );
}

export default AdminDashboard;
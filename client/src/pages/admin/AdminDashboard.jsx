import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { useDispatch } from "react-redux";
import {
    FiArrowRight,
    FiPackage,
    FiShield,
    FiTag,
    FiUsers,
} from "react-icons/fi";
import { clearAuthSession, getToken, getUser } from "../../utils/auth";
import { clearCart } from "../../store/cartSlice";

function AdminDashboard() {
    const navigate = useNavigate();
    const dispatch = useDispatch();
    const user = getUser() || {};

    // Live customer count backend ke admin-only route (/api/auth/admin/stats) se aata hai
    const [customerCount, setCustomerCount] = useState(null);

    const [products, setProducts] = useState([]);
    const [productLoading, setProductLoading] = useState(true);

    
    useEffect(() => {
        const token = getToken();
        if (!token) return;

        let isMounted = true;

        fetch(`${import.meta.env.VITE_API_URL}/api/auth/admin/stats`, {
            headers: { Authorization: `Bearer ${token}` },
        })
            .then(async (res) => {
                // Token expire ya invalid ho to session aur cart clear karke login par bhejo
                if (res.status === 401) {
                    clearAuthSession();
                    dispatch(clearCart());
                    navigate("/login", { replace: true });
                    return;
                }

                if (!res.ok) return;

                const data = await res.json();
                if (isMounted) {
                    setCustomerCount(data.totalCustomers);
                }
            })
            .catch(() => {
                // Server offline ho to dashboard gracefully "—" dikhaye
            });

        return () => {
            isMounted = false;
        };
    }, [dispatch, navigate]);

        useEffect(() => {

            let isMounted = true;
            const fetchProducts = async () => {
            try {
                const response = await fetch(
                    `${import.meta.env.VITE_API_URL}/api/products`
                );

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(data.message || "Failed to fetch products");
                }

                if (isMounted) {
                    setProducts(data.products);
                }

            } catch (error) {
                console.error("Products fetching error:", error);

            } finally {
                if (isMounted) {
                    setProductLoading(false);
                }
            }
        };

        fetchProducts();

        return () => {
            isMounted = false;
        };

    }, []);

        const totalCategories = new Set(        //Set() duplicate categories ko remove karta hai.
            products.map((product) => product.category).filter(Boolean)
        ).size;

        const stats = [
        {
            title: "Total Products",
            value: productLoading ? "..." : String(products.length),
            icon: <FiPackage size={24} />,
            accent: "text-amber-400 bg-amber-500/10 border-amber-500/20",
        },
        {
            title: "Categories",
            value: productLoading ? "..." : String(totalCategories),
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
import { useState, useRef, useEffect } from "react";
import { NavLink, Link, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { FiShoppingCart, FiUser, FiChevronDown, FiLogOut, FiPackage } from "react-icons/fi";
import {
    AUTH_CHANGE_EVENT,
    clearAuthSession,
    getToken,
    getUser,
    isAuthenticated,
} from "../utils/auth";
import { clearCart } from "../store/cartSlice";

const navLinkClass = ({ isActive }) =>
    `no-underline text-sm sm:text-base font-medium rounded-lg px-3 py-2 transition-colors ${
        isActive
            ? "bg-amber-500/20 text-amber-300"
            : "text-neutral-200 hover:bg-amber-500/15 hover:text-amber-300"
    }`;

const Navbar = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    // Total quantity across all cart items
    const cartCount = useSelector((state) =>
        state.cart.items.reduce((total, item) => total + item.quantity, 0)
    );

    const [dropdownOpen, setDropdownOpen] = useState(false);
    // Auth state ko centralized helper se read karte hain
    const [authState, setAuthState] = useState(() => ({
        loggedIn: isAuthenticated(),
        user: getUser(),
    }));
    const dropdownRef = useRef(null);

    // Same-tab aur multi-tab auth sync:
    // "auth-change" custom event same tab ke login/logout ko turant pakadta hai,
    // aur "storage" event doosre browser tabs ke changes ko sync karta hai.
    useEffect(() => {
        const syncAuth = () => {
            setAuthState({
                loggedIn: isAuthenticated(),
                user: getUser(),
            });
            setDropdownOpen(false);
        };

        window.addEventListener(AUTH_CHANGE_EVENT, syncAuth);
        window.addEventListener("storage", syncAuth);

        return () => {
            window.removeEventListener(AUTH_CHANGE_EVENT, syncAuth);
            window.removeEventListener("storage", syncAuth);
        };
    }, []);

    // Verify customer session is still active/existing on mount & window focus
    useEffect(() => {
        if (!authState.loggedIn || authState.user?.role === "admin") {
            return undefined;
        }

        let isMounted = true;
        const verifySession = async () => {
            const token = getToken();
            if (!token) return;

            try {
                const res = await fetch(`${import.meta.env.VITE_API_URL}/api/auth/profile`, {
                    headers: { Authorization: `Bearer ${token}` },
                });

                if (res.status === 401 && isMounted) {
                    const data = await res.json().catch(() => ({}));
                    clearAuthSession();
                    dispatch(clearCart());
                    navigate("/login", {
                        replace: true,
                        state: data?.message ? { message: data.message } : undefined,
                    });
                }
            } catch {
                // Ignore transient network errors so offline dev is not disrupted
            }
        };

        verifySession();
        window.addEventListener("focus", verifySession);

        return () => {
            isMounted = false;
            window.removeEventListener("focus", verifySession);
        };
    }, [authState.loggedIn, authState.user?.role, dispatch, navigate]);

    // Click-outside & Escape key se dropdown band karne ke liye
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setDropdownOpen(false);
            }
        };

        const handleKeyDown = (event) => {
            if (event.key === "Escape") {
                setDropdownOpen(false);
            }
        };

        document.addEventListener("mousedown", handleClickOutside);
        document.addEventListener("keydown", handleKeyDown);

        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
            document.removeEventListener("keydown", handleKeyDown);
        };
    }, []);

    const handleLogout = () => {
        setDropdownOpen(false);
        clearAuthSession();
        dispatch(clearCart());
        navigate("/login", { replace: true });
    };

    const customerName = authState.user?.name || "Customer";

    return (
        <nav className="w-full sticky top-0 z-50 bg-[#160b0e]/95 backdrop-blur-md border-b border-amber-500/25 shadow-lg">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex flex-col sm:flex-row items-center justify-between py-3 sm:py-0 sm:h-18 gap-3 sm:gap-0">
                    <NavLink
                        to="/home"
                        className="no-underline text-2xl sm:text-3xl font-bold tracking-wide text-amber-400"
                    >
                        Sitara <span className="text-white">Jewels</span>
                    </NavLink>

                    <div className="flex flex-wrap gap-2 sm:gap-4 justify-center items-center">
                        <NavLink to="/home" className={navLinkClass}>
                            Home
                        </NavLink>
                        <NavLink to="/about" className={navLinkClass}>
                            About
                        </NavLink>
                        <NavLink to="/contact-us" className={navLinkClass}>
                            Contact
                        </NavLink>

                        {!authState.loggedIn ? (
                            /* Public View: Guest users ko Register & Login buttons dikhte hain */
                            <>
                                <NavLink to="/register" className={navLinkClass}>
                                    Register
                                </NavLink>
                                <NavLink
                                    to="/login"
                                    className="no-underline text-sm sm:text-base font-semibold rounded-lg px-4 py-2 bg-amber-500 hover:bg-amber-400 text-neutral-950 transition-colors"
                                >
                                    Login
                                </NavLink>
                            </>
                        ) : (
                            /* Customer View: My Orders + Cart icon + Customer Profile Dropdown */
                            <>
                                <NavLink to="/my-orders" className={navLinkClass}>
                                    My Orders
                                </NavLink>

                                <Link
                                    to="/cart"
                                    aria-label="Go to cart"
                                    className="no-underline relative flex items-center gap-1.5 text-neutral-200 hover:text-amber-300 px-2.5 py-2 rounded-lg hover:bg-amber-500/15 transition-colors"
                                >
                                    <FiShoppingCart size={21} />
                                    <span className="bg-amber-500 text-neutral-950 text-xs font-bold rounded-full min-w-5 h-5 px-1.5 flex items-center justify-center">
                                        {cartCount}
                                    </span>
                                </Link>

                                <div className="relative" ref={dropdownRef}>
                                    <button
                                        type="button"
                                        onClick={() => setDropdownOpen((prev) => !prev)}
                                        aria-expanded={dropdownOpen}
                                        aria-haspopup="menu"
                                        className={`flex items-center gap-2 text-sm sm:text-base font-medium rounded-lg px-3 py-2 border transition-all duration-200 cursor-pointer ${
                                            dropdownOpen
                                                ? "bg-amber-500 text-neutral-950 border-amber-400"
                                                : "bg-neutral-900/70 text-white border-amber-500/35 hover:border-amber-400 hover:bg-neutral-800"
                                        }`}
                                    >
                                        <FiUser
                                            size={17}
                                            className={dropdownOpen ? "text-neutral-950" : "text-amber-400"}
                                        />
                                        <span className="max-w-28 truncate">{customerName}</span>
                                        <FiChevronDown
                                            size={16}
                                            className={`transition-transform duration-200 ${
                                                dropdownOpen ? "rotate-180" : ""
                                            }`}
                                        />
                                    </button>

                                    {dropdownOpen && (
                                        <div
                                            role="menu"
                                            className="absolute right-0 mt-2 w-48 bg-neutral-900 border border-amber-500/30 rounded-xl shadow-2xl overflow-hidden py-1.5 z-50"
                                        >
                                            <Link
                                                to="/profile"
                                                role="menuitem"
                                                onClick={() => setDropdownOpen(false)}
                                                className="no-underline flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-neutral-200 hover:bg-amber-500/15 hover:text-amber-300 transition-colors"
                                            >
                                                <FiUser size={16} className="text-amber-400" />
                                                <span>My Profile</span>
                                            </Link>
                                            
                                            <div className="my-1 border-t border-neutral-800" />
                                            <button
                                                type="button"
                                                role="menuitem"
                                                onClick={handleLogout}
                                                className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-rose-400 hover:bg-rose-500/15 hover:text-rose-300 transition-colors cursor-pointer text-left"
                                            >
                                                <FiLogOut size={16} />
                                                <span>Logout</span>
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </>
                        )}
                    </div>
                </div>
            </div>
        </nav>
    );
};

export default Navbar;


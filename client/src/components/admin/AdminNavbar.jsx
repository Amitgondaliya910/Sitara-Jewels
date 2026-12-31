import { useState, useRef, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { FiChevronDown, FiLogOut, FiMenu, FiUser } from "react-icons/fi";
import { clearAuthSession, getUser } from "../../utils/auth";
import { clearCart } from "../../store/cartSlice";
import { resetAdminProducts } from "../../store/adminProductsSlice";
import { resetAdminUsers } from "../../store/adminUsersSlice";
import { resetAdminOrders } from "../../store/adminOrdersSlice";

function AdminNavbar({ onToggleSidebar }) {
    const navigate = useNavigate();
    const dispatch = useDispatch();
    const [dropdownOpen, setDropdownOpen] = useState(false);
    // useRef se hum dropdown container ka DOM reference rakhte hain
    const dropdownRef = useRef(null);

    const user = getUser() || {};
    const adminName = user.name || "Admin";
    const adminInitial = adminName.charAt(0).toUpperCase();

    // Click-Outside & Escape Key Detection:
    // Jab user dropdown ke bahar click kare ya Escape dabaye, to dropdown apne aap band ho jaaye.
    // Cleanup function (return) event listeners hata deta hai taaki memory leak na ho.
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
        // Session aur Redux cart dono clear karke login page par redirect karte hain
        clearAuthSession();
        dispatch(clearCart());
        dispatch(resetAdminProducts());
        dispatch(resetAdminUsers());
        dispatch(resetAdminOrders());
        navigate("/login", { replace: true });
    };

    return (
        <header className="h-16 bg-neutral-900/95 backdrop-blur-md border-b border-amber-500/20 px-4 md:px-8 flex items-center justify-between sticky top-0 z-40">
            {/* Left side: Mobile menu button + Brand Name only */}
            <div className="flex items-center gap-3">
                <button
                    type="button"
                    onClick={onToggleSidebar}
                    aria-label="Toggle sidebar"
                    className="md:hidden p-2 rounded-lg text-neutral-300 hover:text-amber-400 hover:bg-neutral-800 transition cursor-pointer"
                >
                    <FiMenu size={22} />
                </button>

                <Link
                    to="/admin/dashboard"
                    className="no-underline text-2xl sm:text-3xl font-bold tracking-wide text-amber-400"
                >
                    Sitara <span className="text-white">Jewels</span>
                </Link>
            </div>

            {/* Right side: Admin Dropdown only (My Profile + Logout) */}
            <div className="relative" ref={dropdownRef}>
                <button
                    type="button"
                    onClick={() => setDropdownOpen((prev) => !prev)}
                    aria-expanded={dropdownOpen}
                    aria-haspopup="menu"
                    className={`flex items-center gap-2.5 rounded-xl px-2.5 py-1.5 border transition-all duration-200 cursor-pointer ${
                        dropdownOpen
                            ? "bg-neutral-800 border-amber-400/60"
                            : "bg-neutral-950/70 border-neutral-800 hover:border-amber-500/40 hover:bg-neutral-800"
                    }`}
                >
                    <div className="w-8 h-8 rounded-full bg-amber-500 text-neutral-950 font-bold text-sm flex items-center justify-center shrink-0">
                        {adminInitial}
                    </div>

                    <div className="hidden sm:flex flex-col items-start leading-tight pr-1">
                        <span className="text-sm font-medium text-white">
                            {adminName}
                        </span>
                        <span className="text-[11px] text-amber-400 font-medium">
                            Admin
                        </span>
                    </div>

                    <FiChevronDown
                        size={16}
                        className={`text-neutral-400 transition-transform duration-200 ${
                            dropdownOpen ? "rotate-180 text-amber-400" : ""
                        }`}
                    />
                </button>

                {dropdownOpen && (
                    <div
                        role="menu"
                        className="absolute right-0 mt-2 w-56 bg-neutral-900 border border-amber-500/30 rounded-xl shadow-2xl overflow-hidden z-50"
                    >
                        <div className="px-4 py-3 border-b border-neutral-800 bg-neutral-950/60">
                            <p className="text-sm font-semibold text-white truncate">
                                {adminName}
                            </p>
                            {user.email && (
                                <p className="text-xs text-neutral-400 truncate mt-0.5">
                                    {user.email}
                                </p>
                            )}
                        </div>

                        <div className="py-1.5">
                            <Link
                                to="/admin/profile"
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
                    </div>
                )}
            </div>
        </header>
    );
}

export default AdminNavbar;
import { NavLink } from "react-router-dom";
import { FiGrid, FiPackage, FiShoppingBag, FiUsers, FiX } from "react-icons/fi";

// Admin Sidebar menu — Dashboard aur Products (My Profile top-right dropdown se open hota hai)
const menuItems = [
    {
        name: "Dashboard",
        path: "/admin/dashboard",
        icon: <FiGrid size={19} />,
    },
    {
        name: "Manage Products",
        path: "/admin/products",
        icon: <FiPackage size={19} />,
    },
    {
        name: "Manage Users",
        path: "/admin/users",
        icon: <FiUsers size={19} />,
    },
    {
        name: "Manage Orders",
        path: "/admin/orders",
        icon: <FiShoppingBag size={19} />,
    },
];

function AdminSidebar({ isOpen, onClose }) {
    return (
        <>
            {/* Mobile backdrop overlay: sidebar ke bahar tap karne par drawer band ho jaata hai */}
            {isOpen && (
                <div
                    className="fixed inset-0 bg-black/60 backdrop-blur-xs z-40 md:hidden"
                    onClick={onClose}
                    aria-hidden="true"
                />
            )}

            <aside
                className={`fixed inset-y-0 left-0 z-50 w-64 bg-neutral-900 border-r border-amber-500/20 flex flex-col transform transition-transform duration-200 ease-in-out md:static md:translate-x-0 md:min-h-[calc(100vh-4rem)] ${
                    isOpen ? "translate-x-0" : "-translate-x-full"
                }`}
            >
                {/* Mobile drawer header */}
                <div className="flex items-center justify-between px-5 h-16 border-b border-neutral-800 md:hidden">
                    <span className="text-lg font-bold text-white">
                        Admin <span className="text-amber-400">Menu</span>
                    </span>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close sidebar"
                        className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition cursor-pointer"
                    >
                        <FiX size={20} />
                    </button>
                </div>

                {/* Navigation menu */}
                <nav className="flex-1 p-4 space-y-2">
                    <p className="text-[11px] uppercase tracking-widest text-neutral-500 font-semibold px-3 mb-3">
                        Main Menu
                    </p>

                    {menuItems.map((item) => (
                        <NavLink
                            key={item.path}
                            to={item.path}
                            onClick={onClose}
                            className={({ isActive }) =>
                                `no-underline flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm transition-all ${
                                    isActive
                                        ? "bg-amber-500 text-neutral-950 font-semibold shadow-md shadow-amber-500/15"
                                        : "text-neutral-300 hover:bg-neutral-800 hover:text-amber-300"
                                }`
                            }
                        >
                            {item.icon}
                            <span>{item.name}</span>
                        </NavLink>
                        
                    ))}
                </nav>

                <div className="p-4 border-t border-neutral-800 text-center">
                    <p className="text-xs text-neutral-500">
                        Sitara Jewels Admin Panel
                    </p>
                </div>
            </aside>
        </>
    );
}

export default AdminSidebar;
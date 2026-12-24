import { useState } from "react";
import { Outlet } from "react-router-dom";
import AdminSidebar from "../components/admin/AdminSidebar";
import AdminNavbar from "../components/admin/AdminNavbar";

// Admin Panel Layout:
// - Upar full-width AdminNavbar (left me brand Name, right me Admin Dropdown)
// - Neeche left me AdminSidebar aur right me main content area (<Outlet />)
function AdminLayout() {
    const [sidebarOpen, setSidebarOpen] = useState(false);

    return (
        <div className="min-h-screen bg-neutral-950 text-neutral-100 flex flex-col">
            <AdminNavbar onToggleSidebar={() => setSidebarOpen((prev) => !prev)} />

            <div className="flex flex-1 min-h-0">
                <AdminSidebar
                    isOpen={sidebarOpen}
                    onClose={() => setSidebarOpen(false)}
                />

                <main className="flex-1 min-w-0 p-5 md:p-8 overflow-y-auto">
                    <Outlet />
                </main>
            </div>
        </div>
    );
}

export default AdminLayout;
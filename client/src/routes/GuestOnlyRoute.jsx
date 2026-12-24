import { Navigate, Outlet } from "react-router-dom";
import { isAdmin, isCustomer } from "../utils/auth";

// Guest-Only Route Guard (Login & Register pages ke liye):
// - Jo user pehle se logged in hai, usse Login/Register page dobara nahi dikhna chahiye.
// - Admin -> /admin/dashboard
// - Customer -> /home
function GuestOnlyRoute() {
    if (isAdmin()) {
        return <Navigate to="/admin/dashboard" replace />;
    }

    if (isCustomer()) {
        return <Navigate to="/home" replace />;
    }

    return <Outlet />;
}

export default GuestOnlyRoute;

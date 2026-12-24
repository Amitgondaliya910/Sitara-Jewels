import { Navigate, Outlet } from "react-router-dom";
import { isAdmin, isAuthenticated } from "../utils/auth";

// Admin-Only Route Guard (Role-Based Access Control - RBAC):
// - Agar user logged in hi nahi hai -> /login par bhejo.
// - Agar user Customer hai (admin nahi) -> /home par redirect karo.
// - Sirf authenticated Admin ko hi nested /admin/* routes render (<Outlet />) karne ki permission hai.
function AdminRoute() {
    if (!isAuthenticated()) {
        return <Navigate to="/login" replace />;
    }

    if (!isAdmin()) {
        return <Navigate to="/home" replace />;
    }

    return <Outlet />;
}

export default AdminRoute;
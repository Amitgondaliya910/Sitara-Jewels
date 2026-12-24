import { Navigate, Outlet, useLocation } from "react-router-dom";
import { isAdmin, isAuthenticated } from "../utils/auth";

// Customer-Only Route Guard (/cart aur /profile ke liye):
// - Public user (not logged in) ko /login par bhejta hai aur "from" path save karta hai
//   taaki login ke baad user wapis usi page par aa sake.
// - Admin ko /admin/dashboard par redirect karta hai.
function CustomerRoute() {
    const location = useLocation();

    if (!isAuthenticated()) {
        return (
            <Navigate
                to="/login"
                replace
                state={{
                    from: location.pathname,
                    message: "Please login to continue.",
                }}
            />
        );
    }

    if (isAdmin()) {
        return <Navigate to="/admin/dashboard" replace />;
    }

    return <Outlet />;
}

export default CustomerRoute;

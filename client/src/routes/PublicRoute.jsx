import { Navigate, Outlet } from "react-router-dom";
import { isAdmin } from "../utils/auth";

// Public / Customer Storefront Guard:
// - Public (guest) aur Customer dono storefront pages (Home, About, Contact, Product Details) dekh sakte hain.
// - Agar Admin logged in hai, to usse strictly Admin Panel me redirect kar diya jaata hai
//   taaki Admin aur Customer experience alag-alag rahe.
function PublicRoute() {
    if (isAdmin()) {
        return <Navigate to="/admin/dashboard" replace />;
    }

    return <Outlet />;
}

export default PublicRoute;

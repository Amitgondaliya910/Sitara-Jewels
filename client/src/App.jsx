import { Routes, Route, Navigate } from "react-router-dom";
import MainLayout from "./layouts/MainLayout";
import AdminLayout from "./layouts/AdminLayout";

// Role-Based Route Guards (3-Part Access Control: Public, Customer, Admin)
import PublicRoute from "./routes/PublicRoute";
import GuestOnlyRoute from "./routes/GuestOnlyRoute";
import CustomerRoute from "./routes/CustomerRoute";
import AdminRoute from "./routes/AdminRoute";

// Storefront Pages (Public + Customer)
import Home from "./pages/Home";
import About from "./pages/About";
import Contact from "./pages/Contact";
import ProductDetails from "./pages/ProductDetails";
import Cart from "./pages/Cart";
import MyOrders from "./pages/MyOrders";
import Register from "./pages/Register";
import Login from "./pages/Login";
import Profile from "./pages/Profile";

// Admin Pages
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminProfile from "./pages/admin/AdminProfile";
import AdminProducts from "./pages/admin/AdminProducts";
import AdminProductForm from "./pages/admin/AdminProductForm";
import AdminProductDetails from "./pages/admin/AdminProductDetails";
import AdminUsers from "./pages/admin/AdminUsers";
import UserDetails from "./pages/admin/UserDetails";
import AdminOrders from "./pages/admin/AdminOrders";
import OrderDetails from "./pages/admin/OrderDetails";

import "./style.css";
import "./index.css";

function App() {
    return (
        <Routes>
            {/* 1) Public & 2) Customer Storefront (Admins are redirected to /admin/dashboard) */}
            <Route element={<PublicRoute />}>
                <Route element={<MainLayout />}>
                    {/* Public browsing routes (accessible to everyone except logged-in Admin) */}
                    <Route index element={<Home />} />
                    <Route path="home" element={<Home />} />
                    <Route path="about" element={<About />} />
                    <Route path="contact-us" element={<Contact />} />
                    <Route path="product-detail/:id" element={<ProductDetails />} />

                    {/* Guest-only routes (logged-in users cannot revisit Login/Register) */}
                    <Route element={<GuestOnlyRoute />}>
                        <Route path="register" element={<Register />} />
                        <Route path="login" element={<Login />} />
                    </Route>

                    {/* Customer-only routes (must be logged in as a Customer) */}
                    <Route element={<CustomerRoute />}>
                        <Route path="cart" element={<Cart />} />
                        <Route path="my-orders" element={<MyOrders />} />
                        <Route path="profile" element={<Profile />} />
                    </Route>
                </Route>
            </Route>

            {/* 3) Admin Panel (strictly protected by AdminRoute and wrapped inside AdminLayout) */}
            <Route path="/admin" element={<AdminRoute />}>
                {/* NOTE: AdminLayout Route must NOT be self-closing (<Route ... />),
                    otherwise child routes won't render inside <Outlet /> (Navbar & Sidebar won't show). */}
                <Route element={<AdminLayout />}>
                    <Route index element={<Navigate to="dashboard" replace />} />
                    <Route path="dashboard" element={<AdminDashboard />} />
                    <Route path="profile" element={<AdminProfile />} />
                    <Route path="products" element={<AdminProducts />} />
                    <Route path="products/add" element={<AdminProductForm />} />
                    <Route path="products/edit/:id" element={<AdminProductForm />} />
                    <Route path="product/:id" element={<AdminProductDetails />} />
                    <Route path="users" element={<AdminUsers />} />
                    <Route path="users/:id" element={<UserDetails />} />
                    <Route path="orders" element={<AdminOrders />} />
                    <Route path="orders/:id" element={<OrderDetails />} />
                </Route>
            </Route>

            {/* Unknown routes fall back to Home (which redirects Admins to /admin/dashboard) */}
            <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
    );
}

export default App;

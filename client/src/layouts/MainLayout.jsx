import { Outlet } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";

function MainLayout() {
    return (
        <div className="min-h-screen flex flex-col bg-neutral-950 text-neutral-100">
            <Navbar />
            {/* flex-1 se page content bachhi hui height le leta hai aur Footer bottom me pinned rehta hai */}
            <div className="flex-1">
                <Outlet />
            </div>
            <Footer />
        </div>
    );
}

export default MainLayout;
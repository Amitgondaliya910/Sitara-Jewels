import { Outlet } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";

function MainLayout() {
    return (
        <>
            <Navbar />
            <Outlet />      {/*Outlet Layout ke andar matching child page ko render (display) karta hai.*/  }
            <Footer />
        </>
    );
}

export default MainLayout;
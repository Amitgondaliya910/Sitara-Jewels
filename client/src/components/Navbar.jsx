import React from "react";
import { NavLink, Link } from "react-router-dom";
import { useSelector } from "react-redux";
import { FiShoppingCart } from "react-icons/fi";

const Navbar = () => {
    const cartCount = useSelector((state) => state.cart.items.length);  //useSelector:read(length) data from store and display Navbar
    return (
        <nav className="w-full sticky top-0 z-50 bg-red-900 shadow-md py-3 sm:py-4">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex flex-col  sm:flex-row items-center justify-between auto sm:h-16 gap-3 sm:gap-0">
                    <NavLink to="/home" className="no-underline! text-2xl sm:text-3xl lg:text-4xl font-bold text-white font-poppins">
                        Sitara Jewels
                    </NavLink>
                    <div className="flex flex-wrap gap-4 sm:gap-8 justify-center items-center">
                        <Link
                            to="/cart"
                            aria-label="Go to cart"
                            className="relative flex items-center gap-2 text-base sm:text-lg font-medium text-white">
                            <FiShoppingCart size={28} />
                            <span className="bg-yellow-500 text-black text-xs font-bold rounded-full px-2 py-0.5">
                                {cartCount}
                            </span>
                        </Link>
                        <NavLink to="/home" className="no-underline! text-lg sm:text-lg font-medium rounded-lg sm:px-4 sm:py-3 text-white hover:bg-gray-600 hover:text-gray-900 shadow-xl">Home</NavLink>
                        <NavLink to="/about" className="no-underline! text-lg sm:text-lg font-medium rounded-lg sm:px-4 sm:py-3 text-white hover:bg-gray-600 hover:text-gray-900 shadow-xl">About</NavLink>
                        <NavLink to="/contact-us" className="no-underline! text-lg sm:text-lg font-medium rounded-lg sm:px-4 sm:py-3 text-white hover:bg-gray-600 hover:text-gray-900 shadow-xl">Contact</NavLink>
                        <NavLink to="/register" className="no-underline! text-lg sm:text-lg font-medium rounded-lg sm:px-4 sm:py-3 text-white hover:bg-gray-600 hover:text-gray-900 shadow-xl">Register</NavLink>
                        <NavLink to="/login" className="no-underline! text-lg sm:text-lg font-medium rounded-lg sm:px-4 sm:py-3 text-white hover:bg-gray-600 hover:text-gray-900 shadow-xl">Login</NavLink>
                        <NavLink to="/profile" className="no-underline! text-lg sm:text-lg font-medium rounded-lg sm:px-4 sm:py-3 text-white hover:bg-gray-600 hover:text-gray-900 shadow-xl">Profile</NavLink>


                    </div>
                </div>
            </div>
        </nav>
    )
}

export default Navbar;


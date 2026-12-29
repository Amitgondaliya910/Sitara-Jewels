import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { useDispatch } from "react-redux";
import { FiCalendar, FiLogOut, FiMail, FiPackage, FiUser } from "react-icons/fi";
import { clearAuthSession, getToken } from "../utils/auth";
import { clearCart } from "../store/cartSlice";

function Profile() {
    const navigate = useNavigate();
    const dispatch = useDispatch();
    const [user, setUser] = useState(null);
    const [error, setError] = useState("");

    useEffect(() => {
        const token = getToken();

        if (!token) {
            navigate("/login", { replace: true });
            return;
        }

        let isMounted = true;

        fetch(`${import.meta.env.VITE_API_URL}/api/auth/profile`, {
            headers: { Authorization: `Bearer ${token}` },
        })
            .then(async (res) => {
                const data = await res.json();

                if (res.status === 401) {
                    clearAuthSession();
                    dispatch(clearCart());
                    navigate("/login", {
                        replace: true,
                        state: data?.message ? { message: data.message } : undefined,
                    });
                    return;
                }

                if (!res.ok) {
                    if (isMounted) setError(data.message || "Profile could not be loaded.");
                    return;
                }

                if (isMounted) setUser(data.user);
            })
            .catch(() => {
                if (isMounted) setError("Server is not connected. Check if backend is running.");
            });

        return () => {
            isMounted = false;
        };
    }, [dispatch, navigate]);

    const handleLogout = () => {
        clearAuthSession();
        dispatch(clearCart());
        navigate("/login", { replace: true });
    };

    const memberSince = user?.createdAt
        ? new Date(user.createdAt).toLocaleDateString("en-IN", {
              day: "numeric",
              month: "long",
              year: "numeric",
          })
        : null;

    return (
        <main className="w-full flex justify-center px-4 sm:px-6 py-10 md:py-16">
            <Helmet>
                <title>My Profile | Sitara Jewels</title>
            </Helmet>

            <div className="w-full max-w-md bg-neutral-900 border border-amber-500/25 rounded-2xl p-6 sm:p-8 shadow-2xl">
                {error && (
                    <p className="text-center text-sm text-rose-400 bg-rose-500/10 border border-rose-500/25 rounded-xl px-4 py-3">
                        {error}
                    </p>
                )}

                {!user && !error && (
                    <p className="text-center text-neutral-400 py-8">Loading profile...</p>
                )}

                {user && (
                    <>
                        <div className="flex flex-col items-center gap-3 pb-6 border-b border-neutral-800">
                            <div className="w-24 h-24 rounded-full bg-amber-500 text-neutral-950 text-4xl font-bold flex items-center justify-center">
                                {user.name.charAt(0).toUpperCase()}
                            </div>
                            <h2 className="text-2xl sm:text-3xl font-bold text-white">
                                {user.name}
                            </h2>
                            <span className="inline-flex items-center gap-1.5 bg-amber-500/15 text-amber-400 border border-amber-500/30 text-xs font-semibold px-3 py-1 rounded-full">
                                <FiUser size={13} />
                                Customer
                            </span>
                        </div>

                        <div className="mt-6 space-y-3">
                            <div className="flex items-center gap-3 bg-neutral-950/60 border border-neutral-800 rounded-xl px-4 py-3">
                                <FiMail className="text-amber-400 shrink-0" size={18} />
                                <div className="min-w-0">
                                    <p className="text-xs text-neutral-500">Email Address</p>
                                    <p className="text-sm font-medium text-white truncate">
                                        {user.email}
                                    </p>
                                </div>
                            </div>

                            {memberSince && (
                                <div className="flex items-center gap-3 bg-neutral-950/60 border border-neutral-800 rounded-xl px-4 py-3">
                                    <FiCalendar className="text-amber-400 shrink-0" size={18} />
                                    <div>
                                        <p className="text-xs text-neutral-500">Member Since</p>
                                        <p className="text-sm font-medium text-white">
                                            {memberSince}
                                        </p>
                                    </div>
                                </div>
                            )}
                        </div>
                    </>
                )}
                <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full mt-3 flex items-center justify-center gap-2 border border-rose-500/40 text-rose-400 hover:bg-rose-500 hover:text-white font-semibold py-2.5 rounded-xl cursor-pointer transition-colors"
                >
                    <FiLogOut size={17} />
                    <span>Logout</span>
                </button>
            </div>
        </main>
    );
}

export default Profile;
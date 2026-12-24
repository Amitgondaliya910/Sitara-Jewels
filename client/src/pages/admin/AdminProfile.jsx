import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { useDispatch } from "react-redux";
import { FiCalendar, FiLogOut, FiMail, FiShield } from "react-icons/fi";
import { clearAuthSession, getToken } from "../../utils/auth";
import { clearCart } from "../../store/cartSlice";

// Admin Profile page — AdminLayout ke andar render hota hai
// isliye Admin Sidebar aur Admin Navbar dono visible rehte hain.
function AdminProfile() {
    const navigate = useNavigate();
    const dispatch = useDispatch();
    const [profile, setProfile] = useState(null);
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
                    navigate("/login", { replace: true });
                    return;
                }

                if (!res.ok) {
                    if (isMounted) setError(data.message || "Could not load profile.");
                    return;
                }

                if (isMounted) setProfile(data.user);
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

    const memberSince = profile?.createdAt
        ? new Date(profile.createdAt).toLocaleDateString("en-IN", {
              day: "numeric",
              month: "long",
              year: "numeric",
          })
        : null;

    return (
        <div className="max-w-xl">
            <Helmet>
                <title>My Profile | Sitara Jewels Admin</title>
            </Helmet>

            <div className="mb-8">
                <h1 className="text-2xl md:text-3xl font-bold text-white">
                    My Profile
                </h1>
                <p className="text-neutral-400 mt-1.5 text-sm">
                    Your administrator account details.
                </p>
            </div>

            <div className="bg-neutral-900 border border-amber-500/25 rounded-2xl p-6 sm:p-8 shadow-xl">
                {error && (
                    <p className="text-center text-sm text-rose-400 bg-rose-500/10 border border-rose-500/25 rounded-xl px-4 py-3">
                        {error}
                    </p>
                )}

                {!profile && !error && (
                    <p className="text-center text-neutral-400 py-8">Loading profile...</p>
                )}

                {profile && (
                    <>
                        <div className="flex flex-col sm:flex-row items-center gap-5 pb-6 border-b border-neutral-800">
                            <div className="w-20 h-20 rounded-full bg-amber-500 text-neutral-950 text-3xl font-bold flex items-center justify-center shrink-0">
                                {profile.name.charAt(0).toUpperCase()}
                            </div>

                            <div className="text-center sm:text-left">
                                <h2 className="text-2xl font-bold text-white">
                                    {profile.name}
                                </h2>
                                <span className="inline-flex items-center gap-1.5 mt-2 bg-amber-500/15 text-amber-400 border border-amber-500/30 text-xs font-semibold px-3 py-1 rounded-full">
                                    <FiShield size={13} />
                                    Administrator
                                </span>
                            </div>
                        </div>

                        <div className="mt-6 space-y-4">
                            <div className="flex items-center gap-3 text-neutral-300 bg-neutral-950/60 border border-neutral-800 rounded-xl px-4 py-3">
                                <FiMail className="text-amber-400 shrink-0" size={18} />
                                <div className="min-w-0">
                                    <p className="text-xs text-neutral-500">Email Address</p>
                                    <p className="text-sm font-medium text-white truncate">
                                        {profile.email}
                                    </p>
                                </div>
                            </div>

                            {memberSince && (
                                <div className="flex items-center gap-3 text-neutral-300 bg-neutral-950/60 border border-neutral-800 rounded-xl px-4 py-3">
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

                        <button
                            type="button"
                            onClick={handleLogout}
                            className="w-full mt-7 flex items-center justify-center gap-2 border border-rose-500/40 text-rose-400 hover:bg-rose-500 hover:text-white font-semibold py-2.5 rounded-xl cursor-pointer transition-colors"
                        >
                            <FiLogOut size={17} />
                            <span>Logout</span>
                        </button>
                    </>
                )}
            </div>
        </div>
    );
}

export default AdminProfile;

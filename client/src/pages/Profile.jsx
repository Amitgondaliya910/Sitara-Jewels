import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Helmet } from "react-helmet-async";

function Profile() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("token");

    if (!token) {
      navigate("/login", { replace: true });
      return;
    }

    fetch("`${import.meta.env.VITE_API_URL}/api/auth/profile`", {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(async (res) => {
        const data = await res.json();

        if (res.status === 401) {
          localStorage.removeItem("token");
          navigate("/login", { replace: true });
          return;
        }

        if (!res.ok) {
          setError(data.message || "Profile is not load.");
          return;
        }

        setUser(data.user);
      })
      .catch(() => {
        setError("Server is not connect. check if backend is run.");
      });
  }, [navigate]);

  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/login", { replace: true });
  };

  return (
    <main className="w-full flex justify-center px-4 sm:px-6 py-8 md:py-12">
      <Helmet>
        <title>Profile | Sitara Jewels</title>
      </Helmet>

      <div className="w-full max-w-md bg-gray-900 border border-yellow-500/30 rounded-2xl p-6 sm:p-8 shadow-lg">
        {error && <p className="text-center text-sm text-red-400">{error}</p>}

        {!user && !error && (
          <p className="text-center text-gray-400">Loading...</p>
        )}

        {user && (
          <div className="flex flex-col items-center gap-4">
            <div className="w-24 h-24 rounded-full bg-yellow-500 text-black text-4xl font-bold flex items-center justify-center">
              {user.name.charAt(0).toUpperCase()}
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-white">{user.name}</h2>
            <p className="text-gray-300">{user.email}</p>
          </div>
        )}

        <button
          onClick={handleLogout}
          className="w-full mt-8 border border-yellow-500 text-white hover:bg-yellow-500 hover:text-black font-semibold py-3 rounded-lg cursor-pointer transition"
        >
          Logout
        </button>
      </div>
    </main>
  );
}

export default Profile;
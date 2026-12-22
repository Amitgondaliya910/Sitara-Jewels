import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Helmet } from "react-helmet-async";

const inputClass =
  "w-full bg-black text-white placeholder-gray-500 border border-gray-700 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-yellow-400";

function Register() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (form.password !== form.confirmPassword) {
      setError("Password aur Confirm Password are not match");
      return;
    }

    setError("");
    setLoading(true);

    try {
      const res = await fetch("`${import.meta.env.VITE_API_URL}/api/auth/register`", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          email: form.email,
          password: form.password,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.message || "Registration failed. Try again.");
        return;
      }

      navigate("/login");
    } catch (err) {
      setError("Can't Connect Server. If check backend is running.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="w-full flex justify-center px-4 sm:px-6 py-8 md:py-12">
      <Helmet>
        <title>Register | Sitara Jewels</title>
      </Helmet>

      <div className="w-full max-w-md bg-gray-900 border border-yellow-500/30 rounded-2xl p-6 sm:p-8 shadow-lg">
        <h2 className="text-3xl font-bold text-white text-center mb-6">
          Register
        </h2>

        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <label className="flex flex-col">
            <span className="text-sm font-medium text-gray-200 mb-1">Name</span>
            <input
              type="text"
              name="name"
              value={form.name}
              onChange={handleChange}
              required
              placeholder="Enter your name"
              className={inputClass}
            />
          </label>

          <label className="flex flex-col">
            <span className="text-sm font-medium text-gray-200 mb-1">Email</span>
            <input
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              required
              placeholder="Enter Email"
              className={inputClass}
            />
          </label>

          <label className="flex flex-col">
            <span className="text-sm font-medium text-gray-200 mb-1">Password</span>
            <input
              type="password"
              name="password"
              value={form.password}
              onChange={handleChange}
              required
              placeholder="Enter Password"
              className={inputClass}
            />
          </label>

          <label className="flex flex-col">
            <span className="text-sm font-medium text-gray-200 mb-1">Confirm Password</span>
            <input
              type="password"
              name="confirmPassword"
              value={form.confirmPassword}
              onChange={handleChange}
              required
              placeholder="Enter Confirm Password"
              className={inputClass}
            />
          </label>

          {error && <p className="text-sm text-red-400">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-yellow-500 hover:bg-yellow-400 disabled:opacity-60 disabled:cursor-not-allowed text-black font-semibold py-3 rounded-lg cursor-pointer transition"
          >
            {loading ? "Registering..." : "Register"}
          </button>
        </form>

        <p className="text-center text-sm text-gray-400 mt-6">
          Already have an account?{" "}
          <Link to="/login" className="text-yellow-400 hover:text-yellow-300 font-medium">
            Login
          </Link>
        </p>
      </div>
    </main>
  );
}

export default Register;
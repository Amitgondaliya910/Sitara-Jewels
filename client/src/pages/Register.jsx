import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { registerSchema } from "../validations/authSchema";
import { extractYupErrors } from "../utils/validation";

const inputClass =
    "w-full bg-neutral-950 text-white placeholder-neutral-500 border border-neutral-700 rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-amber-400 transition";

function Register() {
    const navigate = useNavigate();
    const location = useLocation();
    const fromPath = location.state?.from;

    const [form, setForm] = useState({
        name: "",
        email: "",
        password: "",
        confirmPassword: "",
    });
    const [fieldErrors, setFieldErrors] = useState({});
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setForm({ ...form, [name]: value });
        if (fieldErrors[name]) {
            setFieldErrors((prev) => ({ ...prev, [name]: "" }));
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setFieldErrors({});

        // Step 1: Yup validation FIRST
        let validated;
        try {
            validated = await registerSchema.validate(form, { abortEarly: false });
        } catch (validationErr) {
            setFieldErrors(extractYupErrors(validationErr));
            return;
        }

        setLoading(true);

        try {
            const res = await fetch(`${import.meta.env.VITE_API_URL}/api/auth/register`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    name: validated.name,
                    email: validated.email,
                    password: validated.password,
                    confirmPassword: validated.confirmPassword,
                }),
            });

            const data = await res.json();

            if (!res.ok) {
                if (data.fieldErrors && Object.keys(data.fieldErrors).length > 0) {
                    setFieldErrors(data.fieldErrors);
                    return;
                }
                setError(data.message || "Registration failed. Try again.");
                return;
            }

            // Registration ke baad previous page ("from") aur success message pass karte hain
            // taaki login karte hi Customer direct cart/shopping continue kar sake.
            navigate("/login", {
                state: {
                    from: fromPath,
                    message: "Registration successful! Please login to start shopping.",
                },
            });
        } catch {
            setError("Can't connect to server. Check if backend is running.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <main className="w-full flex justify-center px-4 sm:px-6 py-10 md:py-16">
            <Helmet>
                <title>Register | Sitara Jewels</title>
            </Helmet>

            <div className="w-full max-w-md bg-neutral-900 border border-amber-500/25 rounded-2xl p-6 sm:p-8 shadow-2xl">
                <h2 className="text-3xl font-bold text-white text-center">
                    Create Account
                </h2>
                <p className="text-center text-sm text-neutral-400 mt-1.5 mb-6">
                    Join Sitara Jewels to start shopping
                </p>

                <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
                    <label className="flex flex-col">
                        <span className="text-sm font-medium text-neutral-200 mb-1.5">Name</span>
                        <input
                            type="text"
                            name="name"
                            value={form.name}
                            onChange={handleChange}
                            placeholder="Enter your name"
                            className={`${inputClass} ${fieldErrors.name ? "border-rose-500 focus:border-rose-400 focus:ring-rose-400" : ""}`}
                        />
                        {fieldErrors.name && (
                            <span className="mt-1 text-xs text-rose-400">{fieldErrors.name}</span>
                        )}
                    </label>

                    <label className="flex flex-col">
                        <span className="text-sm font-medium text-neutral-200 mb-1.5">Email</span>
                        <input
                            type="text"
                            inputMode="email"
                            name="email"
                            value={form.email}
                            onChange={handleChange}
                            placeholder="Enter Email"
                            className={`${inputClass} ${fieldErrors.email ? "border-rose-500 focus:border-rose-400 focus:ring-rose-400" : ""}`}
                        />
                        {fieldErrors.email && (
                            <span className="mt-1 text-xs text-rose-400">{fieldErrors.email}</span>
                        )}
                    </label>

                    <label className="flex flex-col">
                        <span className="text-sm font-medium text-neutral-200 mb-1.5">Password</span>
                        <input
                            type="password"
                            name="password"
                            value={form.password}
                            onChange={handleChange}
                            placeholder="Enter Password"
                            className={`${inputClass} ${fieldErrors.password ? "border-rose-500 focus:border-rose-400 focus:ring-rose-400" : ""}`}
                        />
                        {fieldErrors.password && (
                            <span className="mt-1 text-xs text-rose-400">{fieldErrors.password}</span>
                        )}
                    </label>

                    <label className="flex flex-col">
                        <span className="text-sm font-medium text-neutral-200 mb-1.5">Confirm Password</span>
                        <input
                            type="password"
                            name="confirmPassword"
                            value={form.confirmPassword}
                            onChange={handleChange}
                            placeholder="Enter Confirm Password"
                            className={`${inputClass} ${fieldErrors.confirmPassword ? "border-rose-500 focus:border-rose-400 focus:ring-rose-400" : ""}`}
                        />
                        {fieldErrors.confirmPassword && (
                            <span className="mt-1 text-xs text-rose-400">{fieldErrors.confirmPassword}</span>
                        )}
                    </label>

                    {error && (
                        <p className="text-sm text-rose-400 bg-rose-500/10 border border-rose-500/25 rounded-xl px-4 py-2.5">
                            {error}
                        </p>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-amber-500 hover:bg-amber-400 disabled:opacity-60 disabled:cursor-not-allowed text-neutral-950 font-semibold py-3 rounded-xl cursor-pointer transition-colors"
                    >
                        {loading ? "Registering..." : "Register"}
                    </button>
                </form>

                <p className="text-center text-sm text-neutral-400 mt-6">
                    Already have an account?{" "}
                    <Link
                        to="/login"
                        state={{ from: fromPath }}
                        className="no-underline text-amber-400 hover:text-amber-300 font-medium"
                    >
                        Login
                    </Link>
                </p>
            </div>
        </main>
    );
}

export default Register;
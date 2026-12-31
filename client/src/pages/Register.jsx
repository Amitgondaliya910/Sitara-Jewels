import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import {
    FiArrowLeft,
    FiCheck,
    FiMail,
    FiRefreshCw,
} from "react-icons/fi";
import { otpSchema, registerSchema } from "../validations/authSchema";
import { extractYupErrors } from "../utils/validation";

const API_BASE = (
    import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

const inputClass =
    "w-full bg-neutral-950 text-white placeholder-neutral-500 border border-neutral-700 rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-amber-400 transition";

const EMPTY_OTP = ["", "", "", "", "", ""];

const formatTimer = (totalSeconds) => {
    const safe = Math.max(0, Number(totalSeconds) || 0);
    const mins = Math.floor(safe / 60);
    const secs = safe % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
};

function Register() {
    const navigate = useNavigate();
    const location = useLocation();
    const fromPath = location.state?.from;

    const [step, setStep] = useState("details"); // "details" | "otp"
    const [form, setForm] = useState({
        name: "",
        email: "",
        password: "",
        confirmPassword: "",
    });
    const [pendingEmail, setPendingEmail] = useState("");
    const [otpDigits, setOtpDigits] = useState(EMPTY_OTP);
    const [expirySeconds, setExpirySeconds] = useState(0);
    const [resendCooldown, setResendCooldown] = useState(0);
    const [devOtp, setDevOtp] = useState("");

    const [fieldErrors, setFieldErrors] = useState({});
    const [infoMessage, setInfoMessage] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const [resending, setResending] = useState(false);

    const otpInputRefs = useRef([]);

    // Countdown timers for OTP expiry and resend cooldown (step === "otp")
    useEffect(() => {
        if (step !== "otp") return undefined;

        const timer = setInterval(() => {
            setExpirySeconds((prev) => (prev > 0 ? prev - 1 : 0));
            setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
        }, 1000);

        return () => clearInterval(timer);
    }, [step]);

    // Auto-focus the first OTP input box when entering Step 2
    useEffect(() => {
        if (step === "otp") {
            const focusTimer = setTimeout(() => {
                otpInputRefs.current[0]?.focus();
            }, 50);
            return () => clearTimeout(focusTimer);
        }
        return undefined;
    }, [step]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setForm((prev) => ({ ...prev, [name]: value }));
        if (fieldErrors[name]) {
            setFieldErrors((prev) => ({ ...prev, [name]: "" }));
        }
    };

    const handleSendOtp = async (e) => {
        e.preventDefault();
        setError("");
        setInfoMessage("");
        setFieldErrors({});

        // Step 1: Yup validation FIRST
        let validated;
        try {
            validated = await registerSchema.validate(form, {
                abortEarly: false,
            });
        } catch (validationErr) {
            setFieldErrors(extractYupErrors(validationErr));
            return;
        }

        setLoading(true);

        try {
            const res = await fetch(`${API_BASE}/api/auth/register/send-otp`, {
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
                if (
                    data.fieldErrors &&
                    Object.keys(data.fieldErrors).length > 0
                ) {
                    setFieldErrors(data.fieldErrors);
                    return;
                }
                setError(data.message || "Could not send OTP. Try again.");
                return;
            }

            setPendingEmail(data.email || validated.email);
            setOtpDigits(EMPTY_OTP);
            setExpirySeconds(Number(data.expiresInSeconds) || 300);
            setResendCooldown(Number(data.resendCooldownSeconds) || 30);
            setDevOtp(data.devOtp || "");
            setInfoMessage(
                data.message ||
                    `A 6-digit OTP has been sent to ${validated.email}.`
            );
            setStep("otp");
        } catch {
            setError("Can't connect to server. Check if backend is running.");
        } finally {
            setLoading(false);
        }
    };

    const handleOtpBoxChange = (index, value) => {
        const cleaned = value.replace(/\D/g, "");
        if (!cleaned && value !== "") return;

        setError("");
        if (fieldErrors.otp) {
            setFieldErrors((prev) => ({ ...prev, otp: "" }));
        }

        setOtpDigits((prev) => {
            const next = [...prev];
            next[index] = cleaned.slice(-1);
            return next;
        });

        if (cleaned && index < 5) {
            otpInputRefs.current[index + 1]?.focus();
        }
    };

    const handleOtpKeyDown = (index, e) => {
        if (e.key === "Backspace") {
            if (otpDigits[index]) {
                setOtpDigits((prev) => {
                    const next = [...prev];
                    next[index] = "";
                    return next;
                });
            } else if (index > 0) {
                otpInputRefs.current[index - 1]?.focus();
                setOtpDigits((prev) => {
                    const next = [...prev];
                    next[index - 1] = "";
                    return next;
                });
            }
            e.preventDefault();
        } else if (e.key === "ArrowLeft" && index > 0) {
            otpInputRefs.current[index - 1]?.focus();
        } else if (e.key === "ArrowRight" && index < 5) {
            otpInputRefs.current[index + 1]?.focus();
        }
    };

    const handleOtpPaste = (e) => {
        e.preventDefault();
        const pasted = e.clipboardData
            .getData("text")
            .replace(/\D/g, "")
            .slice(0, 6);
        if (!pasted) return;

        setError("");
        if (fieldErrors.otp) {
            setFieldErrors((prev) => ({ ...prev, otp: "" }));
        }

        const next = [...EMPTY_OTP];
        for (let i = 0; i < pasted.length; i += 1) {
            next[i] = pasted[i];
        }
        setOtpDigits(next);

        const focusIndex = Math.min(pasted.length, 5);
        otpInputRefs.current[focusIndex]?.focus();
    };

    const handleVerifyOtp = async (e) => {
        e.preventDefault();
        setError("");
        setFieldErrors({});

        const otpValue = otpDigits.join("");
        let validated;
        try {
            validated = await otpSchema.validate(
                { otp: otpValue },
                { abortEarly: false }
            );
        } catch (validationErr) {
            setFieldErrors(extractYupErrors(validationErr));
            return;
        }

        setLoading(true);

        try {
            const res = await fetch(`${API_BASE}/api/auth/register/verify-otp`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    email: pendingEmail || form.email,
                    otp: validated.otp,
                }),
            });

            const data = await res.json();

            if (!res.ok) {
                if (
                    data.fieldErrors &&
                    Object.keys(data.fieldErrors).length > 0
                ) {
                    setFieldErrors(data.fieldErrors);
                }
                setError(data.message || "Invalid OTP. Please try again.");
                return;
            }

            // Registration ke baad previous page ("from") aur success message pass karte hain
            // taaki login karte hi Customer direct cart/shopping continue kar sake.
            navigate("/login", {
                state: {
                    from: fromPath,
                    message:
                        "Email verified & registration successful! Please login to start shopping.",
                },
            });
        } catch {
            setError("Can't connect to server. Check if backend is running.");
        } finally {
            setLoading(false);
        }
    };

    const handleResendOtp = async () => {
        if (resendCooldown > 0 || resending) return;

        setError("");
        setInfoMessage("");
        setFieldErrors({});
        setResending(true);

        try {
            const res = await fetch(`${API_BASE}/api/auth/register/resend-otp`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    email: pendingEmail || form.email,
                }),
            });

            const data = await res.json();

            if (!res.ok) {
                if (data.retryAfterSeconds) {
                    setResendCooldown(Number(data.retryAfterSeconds));
                }
                setError(data.message || "Could not resend OTP. Try again.");
                return;
            }

            setOtpDigits(EMPTY_OTP);
            setExpirySeconds(Number(data.expiresInSeconds) || 300);
            setResendCooldown(Number(data.resendCooldownSeconds) || 30);
            setDevOtp(data.devOtp || "");
            setInfoMessage(data.message || "A new OTP has been sent.");
            otpInputRefs.current[0]?.focus();
        } catch {
            setError("Can't connect to server. Check if backend is running.");
        } finally {
            setResending(false);
        }
    };

    const handleBackToDetails = () => {
        setStep("details");
        setOtpDigits(EMPTY_OTP);
        setFieldErrors({});
        setError("");
        setInfoMessage("");
        setDevOtp("");
    };

    return (
        <main className="w-full flex justify-center px-4 sm:px-6 py-10 md:py-16">
            <Helmet>
                <title>
                    {step === "otp" ? "Verify Email OTP" : "Register"} | Sitara
                    Jewels
                </title>
            </Helmet>

            <div className="w-full max-w-md bg-neutral-900 border border-amber-500/25 rounded-2xl p-6 sm:p-8 shadow-2xl">
                {/* Step indicator */}
                <div className="flex items-center justify-center gap-3 mb-6">
                    <div className="flex items-center gap-2">
                        <span
                            className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                                step === "otp"
                                    ? "bg-emerald-500 text-neutral-950"
                                    : "bg-amber-500 text-neutral-950"
                            }`}
                        >
                            {step === "otp" ? <FiCheck size={14} /> : "1"}
                        </span>
                        <span
                            className={`text-xs font-medium ${
                                step === "details"
                                    ? "text-amber-400"
                                    : "text-emerald-400"
                            }`}
                        >
                            Account Details
                        </span>
                    </div>

                    <div className="h-px w-8 bg-neutral-700" />

                    <div className="flex items-center gap-2">
                        <span
                            className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                                step === "otp"
                                    ? "bg-amber-500 text-neutral-950"
                                    : "bg-neutral-800 text-neutral-500 border border-neutral-700"
                            }`}
                        >
                            2
                        </span>
                        <span
                            className={`text-xs font-medium ${
                                step === "otp"
                                    ? "text-amber-400"
                                    : "text-neutral-500"
                            }`}
                        >
                            Verify OTP
                        </span>
                    </div>
                </div>

                {step === "details" ? (
                    <>
                        <h2 className="text-3xl font-bold text-white text-center">
                            Create Account
                        </h2>
                        <p className="text-center text-sm text-neutral-400 mt-1.5 mb-6">
                            Join Sitara Jewels to start shopping
                        </p>

                        <form
                            onSubmit={handleSendOtp}
                            noValidate
                            className="flex flex-col gap-5"
                        >
                            <label className="flex flex-col">
                                <span className="text-sm font-medium text-neutral-200 mb-1.5">
                                    Name
                                </span>
                                <input
                                    type="text"
                                    name="name"
                                    value={form.name}
                                    onChange={handleChange}
                                    placeholder="Enter your name"
                                    className={`${inputClass} ${
                                        fieldErrors.name
                                            ? "border-rose-500 focus:border-rose-400 focus:ring-rose-400"
                                            : ""
                                    }`}
                                />
                                {fieldErrors.name && (
                                    <span className="mt-1 text-xs text-rose-400">
                                        {fieldErrors.name}
                                    </span>
                                )}
                            </label>

                            <label className="flex flex-col">
                                <span className="text-sm font-medium text-neutral-200 mb-1.5">
                                    Email
                                </span>
                                <input
                                    type="text"
                                    inputMode="email"
                                    name="email"
                                    value={form.email}
                                    onChange={handleChange}
                                    placeholder="Enter Email"
                                    className={`${inputClass} ${
                                        fieldErrors.email
                                            ? "border-rose-500 focus:border-rose-400 focus:ring-rose-400"
                                            : ""
                                    }`}
                                />
                                {fieldErrors.email && (
                                    <span className="mt-1 text-xs text-rose-400">
                                        {fieldErrors.email}
                                    </span>
                                )}
                            </label>

                            <label className="flex flex-col">
                                <span className="text-sm font-medium text-neutral-200 mb-1.5">
                                    Password
                                </span>
                                <input
                                    type="password"
                                    name="password"
                                    value={form.password}
                                    onChange={handleChange}
                                    placeholder="Enter Password"
                                    className={`${inputClass} ${
                                        fieldErrors.password
                                            ? "border-rose-500 focus:border-rose-400 focus:ring-rose-400"
                                            : ""
                                    }`}
                                />
                                {fieldErrors.password && (
                                    <span className="mt-1 text-xs text-rose-400">
                                        {fieldErrors.password}
                                    </span>
                                )}
                            </label>

                            <label className="flex flex-col">
                                <span className="text-sm font-medium text-neutral-200 mb-1.5">
                                    Confirm Password
                                </span>
                                <input
                                    type="password"
                                    name="confirmPassword"
                                    value={form.confirmPassword}
                                    onChange={handleChange}
                                    placeholder="Enter Confirm Password"
                                    className={`${inputClass} ${
                                        fieldErrors.confirmPassword
                                            ? "border-rose-500 focus:border-rose-400 focus:ring-rose-400"
                                            : ""
                                    }`}
                                />
                                {fieldErrors.confirmPassword && (
                                    <span className="mt-1 text-xs text-rose-400">
                                        {fieldErrors.confirmPassword}
                                    </span>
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
                                {loading
                                    ? "Sending OTP..."
                                    : "Send Verification OTP"}
                            </button>
                        </form>
                    </>
                ) : (
                    <>
                        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-amber-500/30 bg-amber-500/10 text-amber-400">
                            <FiMail size={22} />
                        </div>
                        <h2 className="text-2xl font-bold text-white text-center">
                            Verify Your Email
                        </h2>
                        <p className="text-center text-sm text-neutral-400 mt-1.5 mb-5">
                            Enter the 6-digit OTP sent to{" "}
                            <span className="text-amber-400 font-medium break-all">
                                {pendingEmail || form.email}
                            </span>
                        </p>

                        {infoMessage && (
                            <p className="mb-4 text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/25 rounded-xl px-4 py-2.5 text-center">
                                {infoMessage}
                            </p>
                        )}

                        {devOtp && (
                            <div className="mb-4 rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-center">
                                <p className="text-[11px] uppercase tracking-wider text-amber-300/80 font-semibold">
                                    Dev Mode Preview (SMTP Not Configured)
                                </p>
                                <p className="mt-1 font-mono text-2xl font-bold tracking-[0.35em] text-amber-400">
                                    {devOtp}
                                </p>
                            </div>
                        )}

                        <form
                            onSubmit={handleVerifyOtp}
                            noValidate
                            className="flex flex-col gap-5"
                        >
                            <div>
                                <div
                                    className="flex items-center justify-between gap-2"
                                    onPaste={handleOtpPaste}
                                >
                                    {otpDigits.map((digit, index) => (
                                        <input
                                            key={index}
                                            ref={(el) => {
                                                otpInputRefs.current[index] = el;
                                            }}
                                            type="text"
                                            inputMode="numeric"
                                            autoComplete="one-time-code"
                                            maxLength={1}
                                            value={digit}
                                            onChange={(e) =>
                                                handleOtpBoxChange(
                                                    index,
                                                    e.target.value
                                                )
                                            }
                                            onKeyDown={(e) =>
                                                handleOtpKeyDown(index, e)
                                            }
                                            aria-label={`OTP digit ${index + 1}`}
                                            className={`h-12 w-full rounded-xl border bg-neutral-950 text-center font-mono text-xl font-bold text-white outline-none transition focus:border-amber-400 focus:ring-2 focus:ring-amber-400 ${
                                                fieldErrors.otp
                                                    ? "border-rose-500 focus:border-rose-400 focus:ring-rose-400"
                                                    : "border-neutral-700"
                                            }`}
                                        />
                                    ))}
                                </div>
                                {fieldErrors.otp && (
                                    <p className="mt-2 text-center text-xs text-rose-400">
                                        {fieldErrors.otp}
                                    </p>
                                )}
                            </div>

                            <div className="flex items-center justify-between text-xs text-neutral-400">
                                <span>
                                    {expirySeconds > 0 ? (
                                        <>
                                            Code expires in{" "}
                                            <span className="font-mono font-semibold text-amber-400">
                                                {formatTimer(expirySeconds)}
                                            </span>
                                        </>
                                    ) : (
                                        <span className="text-rose-400 font-medium">
                                            OTP expired. Please resend.
                                        </span>
                                    )}
                                </span>

                                <button
                                    type="button"
                                    onClick={handleResendOtp}
                                    disabled={resendCooldown > 0 || resending}
                                    className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-amber-400 transition hover:text-amber-300 disabled:cursor-not-allowed disabled:text-neutral-500"
                                >
                                    <FiRefreshCw
                                        size={12}
                                        className={resending ? "animate-spin" : ""}
                                    />
                                    {resending
                                        ? "Sending..."
                                        : resendCooldown > 0
                                          ? `Resend in ${resendCooldown}s`
                                          : "Resend OTP"}
                                </button>
                            </div>

                            {error && (
                                <p className="text-sm text-rose-400 bg-rose-500/10 border border-rose-500/25 rounded-xl px-4 py-2.5">
                                    {error}
                                </p>
                            )}

                            <button
                                type="submit"
                                disabled={loading || expirySeconds === 0}
                                className="w-full bg-amber-500 hover:bg-amber-400 disabled:opacity-60 disabled:cursor-not-allowed text-neutral-950 font-semibold py-3 rounded-xl cursor-pointer transition-colors"
                            >
                                {loading
                                    ? "Verifying..."
                                    : "Verify OTP & Create Account"}
                            </button>

                            <button
                                type="button"
                                onClick={handleBackToDetails}
                                disabled={loading}
                                className="inline-flex cursor-pointer items-center justify-center gap-1.5 text-sm font-medium text-neutral-400 transition hover:text-amber-400 disabled:opacity-50"
                            >
                                <FiArrowLeft size={15} />
                                Change Email / Edit Details
                            </button>
                        </form>
                    </>
                )}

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

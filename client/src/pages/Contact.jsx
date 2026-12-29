import { useState } from "react";
import { Helmet } from "react-helmet-async";
import { contactSchema } from "../validations/contactSchema";
import { extractYupErrors } from "../utils/validation";

const inputClass =
    "w-full bg-neutral-950 text-white placeholder-neutral-500 border border-neutral-700 rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-amber-400 transition";

const initialForm = {
    email: "",
    phone: "",
    message: "",
};

const Contact = () => {
    const [form, setForm] = useState(initialForm);
    const [fieldErrors, setFieldErrors] = useState({});
    const [successMessage, setSuccessMessage] = useState("");

    const handleChange = (e) => {
        const { name, value } = e.target;
        setForm((prev) => ({ ...prev, [name]: value }));
        if (fieldErrors[name]) {
            setFieldErrors((prev) => ({ ...prev, [name]: "" }));
        }
        if (successMessage) setSuccessMessage("");
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setFieldErrors({});
        setSuccessMessage("");

        // Yup validation FIRST (no HTML validation)
        try {
            await contactSchema.validate(form, { abortEarly: false });
        } catch (validationErr) {
            setFieldErrors(extractYupErrors(validationErr));
            return;
        }

        setSuccessMessage("Thank you for reaching out! We have received your message.");
        setForm(initialForm);
    };

    return (
        <main className="w-full flex justify-center px-4 sm:px-6 py-10 md:py-16">
            <Helmet>
                <title>Contact Us | Sitara Jewels</title>
            </Helmet>

            <div className="w-full max-w-xl bg-neutral-900 border border-amber-500/25 rounded-2xl p-6 sm:p-8 shadow-2xl">
                <h2 className="text-3xl font-bold text-amber-400 mb-2 text-center">
                    Contact Us
                </h2>
                <p className="text-center text-sm text-neutral-400 mb-6">
                    Have a question? We&apos;d love to hear from you.
                </p>

                <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
                    <label className="flex flex-col w-full">
                        <span className="text-sm font-medium text-neutral-200 mb-1.5">Email</span>
                        <input
                            type="text"
                            inputMode="email"
                            name="email"
                            value={form.email}
                            onChange={handleChange}
                            placeholder="Enter your Email"
                            className={`${inputClass} ${fieldErrors.email ? "border-rose-500 focus:border-rose-400 focus:ring-rose-400" : ""}`}
                        />
                        {fieldErrors.email && (
                            <p className="text-xs text-rose-400 mt-1">{fieldErrors.email}</p>
                        )}
                    </label>

                    <label className="flex flex-col w-full">
                        <span className="text-sm font-medium text-neutral-200 mb-1.5">Phone No</span>
                        <input
                            type="text"
                            inputMode="numeric"
                            name="phone"
                            value={form.phone}
                            onChange={handleChange}
                            placeholder="Enter your 10-digit Phone No"
                            className={`${inputClass} ${fieldErrors.phone ? "border-rose-500 focus:border-rose-400 focus:ring-rose-400" : ""}`}
                        />
                        {fieldErrors.phone && (
                            <p className="text-xs text-rose-400 mt-1">{fieldErrors.phone}</p>
                        )}
                    </label>

                    <label className="flex flex-col w-full">
                        <span className="text-sm font-medium text-neutral-200 mb-1.5">Message</span>
                        <textarea
                            rows="4"
                            name="message"
                            value={form.message}
                            onChange={handleChange}
                            placeholder="Enter your Message"
                            className={`${inputClass} resize-none ${fieldErrors.message ? "border-rose-500 focus:border-rose-400 focus:ring-rose-400" : ""}`}
                        />
                        {fieldErrors.message && (
                            <p className="text-xs text-rose-400 mt-1">{fieldErrors.message}</p>
                        )}
                    </label>

                    {successMessage && (
                        <p className="text-sm text-emerald-300 bg-emerald-500/10 border border-emerald-500/25 rounded-xl px-4 py-2.5 text-center">
                            {successMessage}
                        </p>
                    )}

                    <button
                        type="submit"
                        className="w-full mt-2 bg-amber-500 hover:bg-amber-400 text-neutral-950 font-semibold py-3 rounded-xl cursor-pointer transition-colors"
                    >
                        Submit
                    </button>
                </form>
            </div>
        </main>
    );
};

export default Contact;

import { Helmet } from "react-helmet-async";

const inputClass =
    "w-full bg-neutral-950 text-white placeholder-neutral-500 border border-neutral-700 rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-amber-400 transition";

const Contact = () => {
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

                <form className="flex flex-col gap-4">
                    <label className="flex flex-col w-full">
                        <span className="text-sm font-medium text-neutral-200 mb-1.5">Email</span>
                        {/* "peer" class se sibling validation message CSS ke zariye kaam karta hai */}
                        <input
                            type="email"
                            required
                            placeholder="Enter your Email"
                            className={`peer ${inputClass}`}
                        />
                        <p className="hidden peer-[:not(:placeholder-shown):invalid]:block text-xs text-rose-400 mt-1">
                            Please provide a valid email address.
                        </p>
                    </label>

                    <label className="flex flex-col w-full">
                        <span className="text-sm font-medium text-neutral-200 mb-1.5">Phone No</span>
                        <input
                            type="text"
                            required
                            placeholder="Enter your Phone No"
                            className={inputClass}
                        />
                    </label>

                    <label className="flex flex-col w-full">
                        <span className="text-sm font-medium text-neutral-200 mb-1.5">Message</span>
                        <textarea
                            rows="4"
                            required
                            placeholder="Enter your Message"
                            className={`${inputClass} resize-none`}
                        />
                    </label>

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
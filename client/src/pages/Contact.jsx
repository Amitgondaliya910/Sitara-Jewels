import { Helmet } from "react-helmet-async";

const Contact = () => {
  return (

    <main className="w-full flex justify-center px-6 py-12">
      <Helmet>
        <title>Contact Us | Sitara Jewels</title>
      </Helmet>
      <div className="w-full max-w-xl bg-gray-900 border border-yellow-500/30 rounded-2xl p-8 shadow-lg">

        <h2 className="text-3xl font-bold text-white mb-6 text-center">
          Contact Us
        </h2>

        <form className="flex flex-col gap-3">
            <label className="flex flex-col w-full">
            <span className="text-sm font-medium text-gray-200 mb-0">Email</span>
            <input
              type="email"
              required
              placeholder="Enter your Email"
              className="w-full bg-black text-white placeholder-gray-500 border border-gray-700 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-yellow-400"/>
            <p className="invisible peer-[:not(:placeholder-shown):invalid]:visible text-sm text-red-400 mt-1">
              Please provide a valid email address.
            </p>
          </label>

            <label className="flex flex-col w-full">
            <span className="text-sm font-medium text-gray-200 mb-1">Phone No</span>
            <input
              type="text"
              required
              placeholder="Enter your Phone No"
              className="w-full bg-black text-white placeholder-gray-500 border border-gray-700 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-yellow-400"/>
          </label>

          <label className="flex flex-col w-full">
            <span className="text-sm font-medium text-gray-200 mb-1">Message</span>
            <textarea
              rows="4"
              required
              placeholder="Enter your Message"
              className="w-full bg-black text-white placeholder-gray-500 border border-gray-700 rounded-lg px-4 py-2 resize-none focus:outline-none focus:ring-2 focus:ring-yellow-400"></textarea>
          </label>

          <button
            type="submit"
            className="w-full bg-yellow-500 hover:bg-yellow-400 text-black font-semibold py-3 rounded-lg cursor-pointer transition">
            Submit
          </button>

        </form>
      </div>
    </main>
  );
};

export default Contact;
import { Helmet } from "react-helmet-async";

function About() {
  return (
    <>
    <Helmet>
        <title>About Us | Sitara Jewels</title>
    </Helmet>
    <main className="flex flex-col items-center justify-center px-6 py-12">
      <div className="max-w-3xl w-full bg-gray-900 border border-yellow-500/30 rounded-2xl p-8 md:p-10 shadow-lg text-center space-y-6">
        <h1 className="text-3xl md:text-4xl font-bold text-black p-4 rounded-lg bg-yellow-100 shadow-md">
          About Sitara Jewels
        </h1>

        <p className="text-lg text-gray-200 leading-relaxed pt-4">
          At Sitara Jewels, we create elegant and timeless jewellery designed
          to make every special moment shine.
        </p>

        <p className="text-gray-300 leading-relaxed">
          Our collection includes necklaces, rings, earrings, and bracelets.
          Each piece is selected with quality, style, and elegance in mind.
        </p>

        <p className="text-gray-300 leading-relaxed">
          Discover jewellery that reflects your personality and celebrates
          your unique beauty.
        </p>

      </div>
    </main>
    </>
  );
}

export default About;
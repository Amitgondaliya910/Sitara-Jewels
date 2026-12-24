import { Helmet } from "react-helmet-async";

function About() {
    return (
        <>
            <Helmet>
                <title>About Us | Sitara Jewels</title>
            </Helmet>
            <main className="flex flex-col items-center justify-center px-4 sm:px-6 py-12 md:py-16">
                <div className="max-w-3xl w-full bg-neutral-900 border border-amber-500/25 rounded-2xl p-8 md:p-10 shadow-2xl text-center space-y-6">
                    <h1 className="text-3xl md:text-4xl font-bold text-amber-400 pb-4 border-b border-amber-500/20">
                        About Sitara Jewels
                    </h1>

                    <p className="text-lg text-neutral-100 leading-relaxed pt-2">
                        At Sitara Jewels, we create elegant and timeless jewellery designed
                        to make every special moment shine.
                    </p>

                    <p className="text-neutral-300 leading-relaxed">
                        Our collection includes necklaces, rings, earrings, and bracelets.
                        Each piece is selected with quality, style, and elegance in mind.
                    </p>

                    <p className="text-neutral-400 leading-relaxed">
                        Discover jewellery that reflects your personality and celebrates
                        your unique beauty.
                    </p>
                </div>
            </main>
        </>
    );
}

export default About;
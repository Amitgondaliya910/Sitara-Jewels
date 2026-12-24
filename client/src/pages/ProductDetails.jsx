import { useState, useEffect } from "react";
import { Helmet } from "react-helmet-async";
import { useParams, Link, useNavigate, useLocation } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";

import { addToCart, removeFromCart } from "../store/cartSlice";
import { isCustomer } from "../utils/auth";

function ProductDetails() {

    const { id } = useParams();

    const dispatch = useDispatch();
    const navigate = useNavigate();
    const location = useLocation();

    const [quantity, setQuantity] = useState(1);

    const [product, setProduct] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // FETCH SINGLE PRODUCT
    useEffect(() => {

        const fetchProduct = async () => {

            try {
                setLoading(true);
                setError("");

                const response = await fetch(
                    `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/products/${id}`
                );

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(
                        data.message || "Failed to fetch product"
                    );
                }

                // MongoDB fields ko existing ProductDetails format mein convert karna
                const formattedProduct = {
                    ...data.product,
                    id: data.product._id,
                    img: data.product.image
                };

                setProduct(formattedProduct);

            } catch (error) {
                setError(error.message);

            } finally {
                setLoading(false);
            }
        };

        fetchProduct();

    }, [id]);


    // CHECK CART
    const inCart = useSelector((state) =>
        state.cart.items.some((item) => item.id === product?.id)
    );


    // LOADING
    if (loading) {
        return (
            <main className="text-center py-20 text-white">
                Loading product details...
            </main>
        );
    }


    // ERROR
    if (error) {
        return (
            <main className="max-w-7xl mx-auto px-6 py-20 text-center">

                <h2 className="text-2xl font-bold text-red-400 mb-4">
                    {error}
                </h2>

                <Link to="/home" className="text-amber-400 underline">
                    Back to Home
                </Link>

            </main>
        );
    }


    // PRODUCT NOT FOUND
    if (!product) {
        return (
            <main className="max-w-7xl mx-auto px-6 py-20 text-center">

                <h2 className="text-2xl font-bold text-white mb-4">
                    Product not found
                </h2>

                <Link to="/home" className="text-amber-400 underline">
                    Back to Home
                </Link>

            </main>
        );
    }


    // ADD TO CART
    const handleAddToCart = () => {

        if (!isCustomer()) {
            navigate("/login", {
                state: {
                    from: location.pathname,
                    message: "Please login or register to add items to your cart."
                }
            });

            return;
        }

        dispatch(addToCart(product, quantity));

        setQuantity(1);
    };


    return (

        <main className="w-full max-w-5xl mx-auto px-4 sm:px-6 py-10">

            <Helmet>
                <title>{product.name} | Sitara Jewels</title>
                <meta name="description" content={product.description} />
            </Helmet>

            <button
                type="button"
                onClick={() => navigate(-1)}
                className="mb-6 text-amber-400 hover:text-amber-300 font-medium cursor-pointer transition-colors"
            >
                ← Back
            </button>


            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 bg-neutral-900 border border-amber-500/25 rounded-2xl p-5 sm:p-7 shadow-xl">

                <img
                    src={product.img}
                    alt={product.name}
                    className="w-full h-[320px] md:h-[420px] object-cover rounded-xl"
                />


                <div className="flex flex-col">

                    <span className="self-start bg-amber-500/15 text-amber-400 border border-amber-500/25 text-xs font-medium px-3 py-1 rounded-full">
                        {product.category}
                    </span>

                    <h1 className="mt-4 text-3xl font-bold text-white">
                        {product.name}
                    </h1>

                    <p className="mt-4 text-neutral-400 leading-relaxed">
                        {product.description}
                    </p>

                    <p className="mt-6 text-3xl font-bold text-amber-400">
                        ₹{product.price}
                    </p>


                    {/* QUANTITY */}

                    <div className="mt-8 flex items-center gap-4">

                        <span className="text-sm font-medium text-neutral-200">
                            Quantity:
                        </span>

                        <div className="flex items-center border border-amber-500/35 rounded-lg overflow-hidden bg-neutral-950">

                            <button
                                type="button"
                                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                                className="px-4 py-2 text-white hover:bg-neutral-800 cursor-pointer transition"
                            >
                                −
                            </button>

                            <span className="w-12 text-center font-semibold text-white">
                                {quantity}
                            </span>

                            <button
                                type="button"
                                onClick={() => setQuantity((q) => q + 1)}
                                className="px-4 py-2 text-white hover:bg-neutral-800 cursor-pointer transition"
                            >
                                +
                            </button>

                        </div>

                    </div>


                    {/* ADD TO CART */}

                    <button
                        type="button"
                        onClick={handleAddToCart}
                        className="mt-6 bg-amber-500 hover:bg-amber-400 text-neutral-950 font-semibold py-3 rounded-xl cursor-pointer transition-colors"
                    >
                        Add to Cart
                    </button>


                    {/* REMOVE FROM CART */}

                    {inCart && (

                        <button
                            type="button"
                            onClick={() => dispatch(removeFromCart(product.id))}
                            className="mt-3 border border-rose-500/50 text-rose-400 hover:bg-rose-500 hover:text-white font-medium py-3 rounded-xl cursor-pointer transition-colors"
                        >
                            Remove from Cart
                        </button>

                    )}

                </div>

            </div>

        </main>
    );
}

export default ProductDetails;
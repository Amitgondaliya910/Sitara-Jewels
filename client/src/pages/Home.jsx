import { Helmet } from "react-helmet-async";
import { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
    addToCart,
    increaseQuantity,
    decreaseQuantity,
    removeFromCart,
} from "../store/cartSlice";
import { useNavigate, Link, useLocation } from "react-router-dom";
import { isCustomer } from "../utils/auth";
import {
    getUniqueCategories,
    normalizeCategoryKey,
    normalizeCategoryLabel,
} from "../utils/category";

const API_BASE = (
    import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

// Ek product ka card. Har card ki local quantity alag hai.
function ProductCard({ product }) {
    const navigate = useNavigate();
    const location = useLocation();
    const dispatch = useDispatch();
    const [quantity, setQuantity] = useState(1);

    // Cart mein is product ki item (undefined = cart mein nahi hai)
    const cartItem = useSelector((state) =>
        state.cart.items.find((item) => item.id === product.id)
    );

    const handleAddToCart = () => {
        // Sirf logged-in Customer cart me item add kar sakta hai.
        // Public user ko /login par redirect karte hain aur current path save karte hain
        // taaki login karte hi wo wapis yahan aa kar cart me add kar sake.
        if (!isCustomer()) {
            navigate("/login", {
                state: {
                    from: location.pathname,
                    message: "Please login or register to add items to your cart.",
                },
            });
            return;
        }
        dispatch(addToCart(product, quantity));
        setQuantity(1);
    };

    return (
        <div className="flex flex-col h-full bg-neutral-900 border border-amber-500/20 rounded-2xl overflow-hidden shadow-lg hover:border-amber-500/50 hover:shadow-amber-500/10 transition-all">
            <Link to={`/product-detail/${product.id}`} className="overflow-hidden">
                <img
                    src={product.img}
                    alt={product.name}
                    className="w-full h-[280px] object-cover hover:scale-105 transition-transform duration-300"
                />
            </Link>

            <div className="flex flex-col flex-1 p-5">
                <span className="self-start bg-amber-500/15 text-amber-400 border border-amber-500/25 text-xs font-medium px-3 py-1 rounded-full">
                    {normalizeCategoryLabel(product.category)}
                </span>
                <h5 className="mt-3 text-lg font-semibold text-white">
                    {product.name}
                </h5>
                <p className="mt-2 text-xl font-bold text-amber-400">
                    ₹{product.price}
                </p>

                <div className="mt-auto pt-4 flex flex-col gap-3">
                    {!cartItem ? (
                        /* Cart mein nahi hai: quantity chuno aur add karo */
                        <>
                            <div className="flex items-center justify-between">
                                <span className="text-sm font-medium text-neutral-300">Qty:</span>
                                <div className="flex items-center border border-amber-500/35 rounded-lg overflow-hidden bg-neutral-950">
                                    <button
                                        type="button"
                                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                                        className="px-3 py-1 text-white hover:bg-neutral-800 cursor-pointer transition"
                                    >
                                        −
                                    </button>
                                    <span className="w-10 text-center font-semibold text-white text-sm">
                                        {quantity}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => setQuantity((q) => q + 1)}
                                        className="px-3 py-1 text-white hover:bg-neutral-800 cursor-pointer transition"
                                    >
                                        +
                                    </button>
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={handleAddToCart}
                                className="w-full bg-amber-500 hover:bg-amber-400 text-neutral-950 font-semibold py-2.5 rounded-xl cursor-pointer transition-colors"
                            >
                                Add to Cart
                            </button>
                        </>
                    ) : (
                        /* Cart mein hai: quantity badhao/ghatao aur remove karo */
                        <>
                            <p className="text-sm text-emerald-400 text-center font-medium">
                                In Cart: {cartItem.quantity}
                            </p>

                            <div className="flex items-center justify-center border border-amber-500/35 rounded-lg overflow-hidden bg-neutral-950">
                                <button
                                    type="button"
                                    onClick={() => dispatch(decreaseQuantity(product.id))}
                                    className="px-4 py-1.5 text-white hover:bg-neutral-800 cursor-pointer transition"
                                >
                                    −
                                </button>
                                <span className="w-12 text-center font-semibold text-white text-sm">
                                    {cartItem.quantity}
                                </span>
                                <button
                                    type="button"
                                    onClick={() => dispatch(increaseQuantity(product.id))}
                                    className="px-4 py-1.5 text-white hover:bg-neutral-800 cursor-pointer transition"
                                >
                                    +
                                </button>
                            </div>
                            <button
                                type="button"
                                onClick={() => dispatch(removeFromCart(product.id))}
                                className="w-full border border-rose-500/50 text-rose-400 hover:bg-rose-500 hover:text-white font-medium py-2 rounded-xl cursor-pointer transition-colors"
                            >
                                Remove from Cart
                            </button>
                        </>
                    )}

                    <button
                        type="button"
                        onClick={() => navigate(`/product-detail/${product.id}`)}
                        className="w-full bg-neutral-800 hover:bg-neutral-700 text-amber-300 border border-amber-500/30 font-medium py-2.5 rounded-xl cursor-pointer transition-colors"
                    >
                        View Details
                    </button>
                </div>
            </div>
        </div>
    );
}

function Home() {
    const [selectedCategory, setSelectedCategory] = useState("All");

    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

     useEffect(() => {

        const fetchProducts = async () => {

            try {
                const response = await fetch(
                    `${API_BASE}/api/products`
                );

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(data.message || "Failed to fetch products");
                }

                // MongoDB data ko existing ProductCard format mein convert karna
                const formattedProducts = data.products.map((product) => ({
                    ...product,
                    id: product._id,
                    img: product.image
                }));

                setProducts(formattedProducts);

            } catch (error) {
                setError(error.message);

            } finally {
                setLoading(false);
            }
        };

        fetchProducts();

    }, []);

    const uniqueCategories = getUniqueCategories(products, { excludeAll: true });

    const categories = ["All", ...uniqueCategories];
    const filteredProducts =
        selectedCategory === "All"
            ? products
            : products.filter(
                  (product) =>
                      normalizeCategoryKey(product.category) ===
                      normalizeCategoryKey(selectedCategory)
              );

    return (
        <>
            <Helmet>
                <title>Home | Sitara Jewels</title>
            </Helmet>
            <main className="w-full max-w-7xl mx-auto px-4 sm:px-6 py-10">
                <div className="text-center mb-8">
                    <h1 className="text-3xl md:text-4xl font-bold text-amber-400">
                        Jewellery Collection
                    </h1>
                    <p className="text-neutral-400 mt-2 text-sm sm:text-base">
                        Discover timeless pieces crafted for every occasion
                    </p>
                </div>

                <div className="flex flex-wrap justify-center gap-3 mb-10">
                    {categories.map((category) => (
                        <button
                            type="button"
                            key={category}
                            onClick={() => setSelectedCategory(category)}
                            className={`px-5 py-2 rounded-full border text-sm font-medium transition-colors cursor-pointer ${
                                selectedCategory === category
                                    ? "bg-amber-500 border-amber-500 text-neutral-950 font-semibold"
                                    : "bg-neutral-900 border-amber-500/30 text-neutral-200 hover:border-amber-400 hover:text-amber-300"
                            }`}
                        >
                            {category}
                        </button>
                    ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredProducts.map((product) => (
                        <ProductCard key={product.id} product={product} />
                    ))}
                </div>
            </main>
        </>
    );
}

export default Home;
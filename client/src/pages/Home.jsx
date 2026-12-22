import { Helmet } from "react-helmet-async";
import { useState } from "react";
import products from "./Products.jsx";
import { useDispatch, useSelector } from "react-redux";
import {
  addToCart,
  increaseQuantity,
  decreaseQuantity,
  removeFromCart,
} from "../store/cartSlice";
import { useNavigate, Link } from "react-router-dom";

// Ek product ka card. Har card ki quantity alag hai.
function ProductCard({ product }) {
  const navigate = useNavigate();
  const dispatch = useDispatch();   //updates cart data
  const [quantity, setQuantity] = useState(1);

  // Cart mein is product ki item (undefined = cart mein nahi hai)
  const cartItem = useSelector((state) => //reads cart data
    state.cart.items.find((item) => item.id === product.id)
  );

  return (
    <div className="flex flex-col h-full bg-gray-900 border border-yellow-500/30 rounded-2xl overflow-hidden shadow-lg hover:shadow-yellow-500/20 transition">
      <Link to={`/product-detail/${product.id}`}>
        <img
          src={product.img}
          alt={product.name}
          className="w-full h-[300px] object-cover"
        />
      </Link>

      <div className="flex flex-col flex-1 p-4">
        <span className="self-start bg-yellow-500/20 text-yellow-400 text-xs font-medium px-3 py-1 rounded-full">
          {product.category}
        </span>
        <h5 className="mt-3 text-lg font-semibold text-white">
          {product.name}
        </h5>
        <p className="mt-3 text-lg font-bold text-yellow-400">
          ₹{product.price}
        </p>

        {!cartItem ? (
          /* Cart mein nahi hai: quantity chuno aur add karo */
          <>
            <div className="mt-3 flex items-center justify-start gap-5">
              <div className="text-sm font-medium text-gray-200">Qty:</div>
              <div className="flex items-center border border-yellow-500/40 rounded-lg overflow-hidden">
                <button
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="px-3 py-1 text-white hover:bg-gray-700 cursor-pointer transition"
                >
                  −
                </button>
                <span className="w-10 text-center font-semibold text-white">
                  {quantity}
                </span>
                <button
                  onClick={() => setQuantity((q) => q + 1)}
                  className="px-3 py-1 text-white hover:bg-gray-700 cursor-pointer transition"
                >
                  +
                </button>
              </div>
            </div>

            <button
              onClick={() => {
                dispatch(addToCart(product, quantity));
                setQuantity(1);
              }}
              className="mt-3 bg-yellow-500 hover:bg-yellow-400 text-black font-semibold py-2 rounded-lg cursor-pointer transition"
            >
              Add to Cart
            </button>
          </>
        ) : (
          /* Cart mein hai: quantity badhao/ghatao aur remove karo */
          <>
            <p className="mt-3 text-sm text-green-400 text-center">
              Cart Piece is {cartItem.quantity}
            </p>

            <div className="mt-2 flex items-center justify-center border border-yellow-500/40 rounded-lg overflow-hidden">
              <button
                onClick={() => dispatch(decreaseQuantity(product.id))}
                className="px-3 py-1 text-white hover:bg-gray-700 cursor-pointer transition"
              >
                −
              </button>
              <span className="w-10 text-center font-semibold text-white">
                {cartItem.quantity}
              </span>
              <button
                onClick={() => dispatch(increaseQuantity(product.id))}
                className="px-3 py-1 text-white hover:bg-gray-700 cursor-pointer transition"
              >
                +
              </button>
            </div>
            <button
              onClick={() => dispatch(removeFromCart(product.id))}
              className="mt-3 border border-red-500/60 text-red-400 hover:bg-red-500 hover:text-white font-medium py-2 rounded-lg cursor-pointer transition">
              Remove from Cart
            </button>
          </>
        )}
        <button
          onClick={() => navigate(`/product-detail/${product.id}`)}
          className="mt-3 bg-red-600 hover:bg-red-500 text-white font-semibold py-2 rounded-lg cursor-pointer transition">
          View Details
        </button>
      </div>
    </div>
  );
}

function Home() {
  const [selectedCategory, setSelectedCategory] = useState("All");
  const categories = [
    "All",
    ...new Set(products.map((product) => product.category)),
  ];
  const filteredProducts =
    selectedCategory === "All"
      ? products
      : products.filter((product) => product.category === selectedCategory);

  return (
    <>
    <Helmet>
        <title>Home | Sitara Jewels</title>
      </Helmet>
    <main className="w-full max-w-7xl mx-auto px-6 py-10">
      <h2 className="text-3xl md:text-4xl font-bold text-yellow-400 text-center mb-6">
        Jewellery Collection
      </h2>
      <div className="flex flex-wrap justify-center gap-3 mb-8">
        {categories.map((category) => (
          <button
            key={category}
            onClick={() => setSelectedCategory(category)}
            className={`px-4 py-2 rounded-full border font-medium transition cursor-pointer ${selectedCategory === category
              ? "bg-yellow-500 border-yellow-500 text-black"
              : "bg-transparent border-yellow-500/40 text-gray-100 hover:bg-gray-700"
              }`}
          >
            {category}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
        {filteredProducts.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </main>
    </>
  );
  
}

export default Home;
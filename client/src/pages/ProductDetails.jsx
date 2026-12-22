import { useState } from "react";
import { Helmet } from "react-helmet-async";
import { useParams, Link, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import products from "./Products.jsx";
import { addToCart, removeFromCart } from "../store/cartSlice";

function ProductDetails() {
  const { id } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [quantity, setQuantity] = useState(1);

  const product = products.find((p) => String(p.id) === id);

  // true = ye product cart mein hai
  const inCart = useSelector((state) =>
    state.cart.items.some((item) => item.id === product?.id)
  );

  if (!product) {
    return (
      <main className="max-w-7xl mx-auto px-6 py-20 text-center">
        <h2 className="text-2xl font-bold text-white mb-4">Product not found</h2>
        <Link to="/Home" className="text-yellow-400 underline">
          Back to Home
        </Link>
      </main>
    );
  }

  const handleAddToCart = () => {
    dispatch(addToCart(product, quantity));
    setQuantity(1);
  };

  return (
    <main className="w-full max-w-5xl mx-auto px-4 sm:px-6 py-10">
      <Helmet>
        <title>{product.name} | Sitara Jewels</title>
        <meta
          name="description"
          content={product.description}
        />  
      </Helmet>
      <button
        onClick={() => navigate(-1)}
        className="mb-6 text-yellow-400 hover:text-yellow-300 cursor-pointer"
      >
        ← Back
      </button>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 bg-gray-900 border border-yellow-500/30 rounded-2xl p-4 sm:p-6 shadow-lg">
        <img
          src={product.img}
          alt={product.name}
          className="w-full h-[320px] md:h-[420px] object-cover rounded-xl"
        />

        <div className="flex flex-col">
          <span className="self-start bg-yellow-500/20 text-yellow-400 text-xs font-medium px-3 py-1 rounded-full">
            {product.category}
          </span>

          <h1 className="mt-4 text-3xl font-bold text-white">{product.name}</h1>

          <p className="mt-4 text-gray-400 leading-relaxed">
            {product.description}
          </p>

          <p className="mt-6 text-3xl font-bold text-yellow-400">
            ₹{product.price}
          </p>

          {/* Quantity */}
          <div className="mt-8 flex items-center gap-4">
            <span className="text-sm font-medium text-gray-200">Quantity:</span>
            <div className="flex items-center border border-yellow-500/40 rounded-lg overflow-hidden">
              <button
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="px-4 py-2 text-white hover:bg-gray-700 cursor-pointer transition">
                −
              </button>
              <span className="w-12 text-center font-semibold text-white">
                {quantity}
              </span>
              <button
                onClick={() => setQuantity((q) => q + 1)}
                className="px-4 py-2 text-white hover:bg-gray-700 cursor-pointer transition">
                +
              </button>
            </div>
          </div>

          {/* Add to Cart */}
          <button
            onClick={handleAddToCart}
            className="mt-4 bg-yellow-500 hover:bg-yellow-400 text-black font-semibold py-3 rounded-lg cursor-pointer transition">
            Add to Carts
          </button>

          {/* Remove: sirf tab dikhega jab item cart mein ho */}
          {inCart && (
            <button
              onClick={() => dispatch(removeFromCart(product.id))}
              className="mt-3 border border-red-500/60 text-red-400 hover:bg-red-500 hover:text-white font-medium py-3 rounded-lg cursor-pointer transition">
              Remove from Cart
            </button>
          )}
        </div>
      </div>
    </main>
  );
}

export default ProductDetails;
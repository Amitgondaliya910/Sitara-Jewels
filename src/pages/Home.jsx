import { useState } from "react";
import products from "./Products.jsx";
import { useDispatch } from "react-redux";
import { addToCart } from "../store/cartSlice";


function Home() {
  const dispatch = useDispatch();   //send data a actions(addToCart) to store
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
    <main className="w-full max-w-7xl mx-auto px-6 py-10">
      <h2 className="text-3xl md:text-4xl font-bold text-yellow-400 text-center mb-6">
        Jewellery Collection
      </h2>
      {/* Category buttons */}
      <div className="flex flex-wrap justify-center gap-3 mb-8">
        {categories.map((category) => (
          <button
            key={category}
            onClick={() => setSelectedCategory(category)}
            className={`px-4 py-2 rounded-full border font-medium transition cursor-pointer ${
              selectedCategory === category
                ? "bg-yellow-500 border-yellow-500 text-black"
                : "bg-transparent border-yellow-500/40 text-gray-100 hover:bg-gray-700"
            }`}
          >
            {category}
          </button>
        ))}
      </div>

      {/* Product grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
        {filteredProducts.map((product) => (
          <div
            key={product.id}
            className="flex flex-col h-full bg-gray-900 border border-yellow-500/30 rounded-2xl overflow-hidden shadow-lg hover:shadow-yellow-500/20 transition"
          >
            <img
              src={product.img}
              alt={product.name}
              className="w-full h-[280px] object-cover"
            />

            <div className="flex flex-col flex-1 p-4">
              <span className="self-start bg-yellow-500/20 text-yellow-400 text-xs font-medium px-3 py-1 rounded-full">
                {product.category}
              </span>

              <h5 className="mt-3 text-lg font-semibold text-white">
                {product.name}
              </h5>

              <p className="mt-1 text-sm text-gray-400 flex-1">
                {product.description}
              </p>

              <p className="mt-3 text-lg font-bold text-yellow-400">
                ₹{product.price}
              </p>
              <button onClick={() => dispatch(addToCart(product))}    //when button click then dispatch send store 
                className="mt-3 bg-yellow-500 hover:bg-yellow-400 text-black font-semibold py-2 rounded-lg cursor-pointer transition"
              >
                Add to Cart
              </button>

            </div>
          </div>
        ))}
      </div>
    </main>
  );
}

export default Home;
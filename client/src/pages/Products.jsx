import { useState, useEffect } from "react";

function Products() {

      const [products, setProducts] = useState([]);
      const [loading, setLoading] = useState(true);
      const [error, setError] = useState("");

      useEffect(() => {

          const fetchProducts = async () => {
            try {
                const response = await fetch("http://localhost:5000/api/products");

                const data = await response.json();

                if (!response.ok) {
                  throw new Error(
                      data.message || "Failed to fetch products"

                  );
                }

                setProducts(data.products);
            } catch(error) {
                setError(error.message);
            } finally {
                setLoading(false);
            }

          };

          fetchProducts();
      }, []);

      if (loading) return <p>Loading products...</p>;
      if (error) return <p>{error}</p>;

      return (
        <div className="container py-4">
            <h2>Our Products</h2>

            <div className="row">
                {products.map((product) => (    //Har product ka card display karna
                    <div
                        key={product._id}
                        className="col-md-4 mb-4"
                    >
                        <div className="card">
                            <img
                                src={product.image}
                                alt={product.name}
                                className="card-img-top"
                            />

                            <div className="card-body">
                                <h5>{product.name}</h5>
                                <p>{product.description}</p>
                                <p>₹{product.price}</p>
                                <p>{product.category}</p>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
        
    );
}

export default Products;
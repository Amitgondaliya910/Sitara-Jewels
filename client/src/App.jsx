import { Routes, Route, Navigate } from 'react-router-dom';
import MainLayout from './layouts/MainLayout';

import Home from './pages/Home';
import About from './pages/About';
import Contact from './pages/Contact';
import ProductDetails from './pages/ProductDetails';
import Cart from './pages/Cart';
import Register from './pages/Register';
import Login from './pages/Login'
import Profile from './pages/Profile'
import './style.css';
import './index.css';

function App() {
    return (
        <Routes>

            <Route element={<MainLayout />}>

                <Route index element={<Home />} />
                <Route path="home" element={<Home />} />
                <Route path="cart" element={<Cart />} />
                <Route path="about" element={<About />} />
                <Route path="contact-us" element={<Contact />} />
                <Route path="register" element={<Register />} />
                <Route path="login" element={<Login />} />
                <Route path="profile" element={<Profile />} />
                <Route path="product-detail/:id" element={<ProductDetails />} />

            </Route>  

            <Route path="*" element={<Navigate to="/" replace />} />

        </Routes>
    );
}

export default App;
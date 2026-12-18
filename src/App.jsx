import { BrowserRouter,Routes,Route,Navigate } from 'react-router-dom'
import Navbar from "./components/Navbar";
import Home from "./pages/Home";
import About from "./pages/About";
import Contact from "./pages/Contact";
import Footer from './components/Footer';
import './style.css'
import './index.css'
import ProductDetails from "./pages/ProductDetails";
import Cart from './pages/Cart'

function App(){
  return (
    <>  
      <div className=''>
        <Navbar />
        <Routes>
          <Route path="/" element={<Navigate to="/Home" />} />    { /*Redirect from root to /Home*/}
          <Route path="/Cart" element={<Cart />} />
          <Route path="/Home" element={<Home />}/>
          <Route path="/About" element={<About />}/>
          <Route path="/Contact" element={<Contact />}/>
          <Route path="/ProductDetail/:id" element={<ProductDetails />} />  {/*Dynamic Routing/*}
          {/* <Route path="/footer" element={<Footer />}/> */}
        </Routes>
      </div>
      
      <Footer />
  
    </>
  );  
}

export default App;


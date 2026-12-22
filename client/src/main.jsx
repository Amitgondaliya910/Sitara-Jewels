import { StrictMode } from 'react'
import { HelmetProvider } from "react-helmet-async";
import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux'
import App from './App.jsx'
import { BrowserRouter } from 'react-router-dom'
import { store } from './store/store.js'
import './style.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Provider store={store}>    {/*Redux ko kaam karne ke liye poori app ko Provider se wrap karna padta hai*/}
    <BrowserRouter>
    <HelmetProvider>
      <App />
    </HelmetProvider>  
    </BrowserRouter>
    </Provider>
  </StrictMode>,
)

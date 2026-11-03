/**
 * React 애플리케이션을 브라우저 DOM에 마운트한다.
 */

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import "./styles/common.css";
import "./styles/menu.css";
import "./styles/modal.css";

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

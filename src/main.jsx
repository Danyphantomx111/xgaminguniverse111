import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './styles/base.css'
import './styles/layout.css'
import './styles/pages.css'
import './styles/admin.css'
import './styles/responsive.css'
import './styles/portal.css'
import './styles/cinematic.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

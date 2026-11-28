import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import 'antd/dist/reset.css'
import './app/styles/index.css'
import './shared/styles/global.css'
import App from './app/App.tsx'
import { tokenManager } from './shared/utils/tokenManager'

// Restore the saved session before the first render, so a page refresh
// on a protected route doesn't bounce to /login.
tokenManager.initializeFromStorage()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

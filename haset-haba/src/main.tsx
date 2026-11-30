import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// SF on Apple devices; Heebo elsewhere (Android), self-hosted
import '@fontsource-variable/heebo/wght.css'
import '@fontsource/karantina/hebrew-400.css'
import '@fontsource/karantina/hebrew-700.css'
import '@fontsource/karantina/latin-400.css'
import '@fontsource/karantina/latin-700.css'
import './styles.css'
import App from './App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

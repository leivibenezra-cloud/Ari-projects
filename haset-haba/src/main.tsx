import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Capacitor } from '@capacitor/core'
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

// Website / iPhone home-screen app: work offline, and ask the browser not to clear the saved data.
if (import.meta.env.PROD && import.meta.env.VITE_DEMO !== '1' && !Capacitor.isNativePlatform()) {
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => {}) })
  }
  navigator.storage?.persist?.().catch(() => {})
}

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import 'katex/dist/katex.min.css'
import './index.css'
import App from './App.tsx'
import { validateRegistry } from '@/content/registry'

if (import.meta.env.DEV) {
  const result = validateRegistry()
  if (!result.ok) {
    console.error('[registry] validation FAILED:', result.errors)
  } else {
    console.info('[registry] validation OK')
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <App />
    </BrowserRouter>
  </StrictMode>,
)

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import { PlanProvider } from './providers/PlanProvider'
import { ThemeProvider } from './providers/ThemeProvider'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider>
      <PlanProvider>
        <App />
      </PlanProvider>
    </ThemeProvider>
  </StrictMode>,
)

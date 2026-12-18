import { createRoot } from 'react-dom/client'
import './theme.css'
import { App } from './App'
import { isBrowser } from './lib/nui'

if (isBrowser) document.body.classList.add('dev')
createRoot(document.getElementById('root')!).render(<App />)

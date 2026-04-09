import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './styles.css'

console.log('main.tsx loaded');
console.log('Root element:', document.getElementById('root'));

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
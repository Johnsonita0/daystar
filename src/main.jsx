import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import SeasonalSnow from './components/SeasonalSnow.jsx'
import './styles/global.css'
import { applyPwaProfile } from './pwa/appConfig.js'

applyPwaProfile(window.location.pathname)
createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <SeasonalSnow />
    <App />
  </React.StrictMode>,
)

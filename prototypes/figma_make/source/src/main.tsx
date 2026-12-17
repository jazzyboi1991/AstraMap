import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'
import './design.css'
import './observatory.css'

// Native app gestures should zoom the sky chart, not the entire WebView.
// Leave ordinary browser zoom and single-finger scrolling unchanged.
if ('ReactNativeWebView' in window) {
  const viewport = document.querySelector<HTMLMetaElement>('meta[name="viewport"]')
  viewport?.setAttribute('content', 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover')
  document.addEventListener('gesturestart', event => event.preventDefault(), { passive: false })
  document.addEventListener('gesturechange', event => event.preventDefault(), { passive: false })
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)

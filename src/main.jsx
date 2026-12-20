import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.jsx';
import { initScrollLock } from './utils/scrollLock';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);

// Offline app shell (production only)
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}

// Light haptic tap on every button (Android; iOS Safari ignores vibrate)
document.addEventListener(
  'click',
  (e) => {
    if (e.target.closest('button, [role="button"]') && navigator.vibrate) navigator.vibrate(8);
  },
  { passive: true }
);

// Disable native mobile long-press context menu on images, cards, and buttons
document.addEventListener('contextmenu', (e) => {
  if (!e.target.closest('input, textarea, [contenteditable="true"]')) {
    e.preventDefault();
  }
});

initScrollLock();

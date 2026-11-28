import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

// Scroll reveal animation - IntersectionObserver
const observerOptions = {
  threshold: 0.1,
  rootMargin: '0px 0px -50px 0px',
};

const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
    }
  });
}, observerOptions);

function initRevealObserver() {
  document.querySelectorAll('.reveal').forEach((el) => {
    revealObserver.observe(el);
  });
}

// Wait for DOM to be ready, then init observer
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initRevealObserver);
} else {
  initRevealObserver();
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

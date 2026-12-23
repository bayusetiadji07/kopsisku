import { createRoot } from 'react-dom/client';
import { Layar } from './components/Layar.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <Layar />
  </ErrorBoundary>
);

// Not in development, where it would sit between Vite and the page
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  addEventListener('load', () => void navigator.serviceWorker.register('/sw.js').catch(() => {}));
}

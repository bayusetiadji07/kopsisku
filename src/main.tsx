import { createRoot } from 'react-dom/client';
import { Layar } from './components/Layar.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <Layar />
  </ErrorBoundary>
);

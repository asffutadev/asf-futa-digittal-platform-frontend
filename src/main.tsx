import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { ensureServiceWorkerRegistration } from './utils/serviceWorker';
import { initTheme } from './utils/theme';

initTheme();

if (import.meta.env.MODE !== 'test') {
  void ensureServiceWorkerRegistration();
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

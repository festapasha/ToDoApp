import './styles.css';
import { initApp } from './modules/DOMController';

// Safe regardless of whether the script runs before or after DOMContentLoaded
// (webpack's html-webpack-plugin injects it as a deferred script, but this
// guards against future config changes).
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}
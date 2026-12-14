import React from 'react';
import ReactDOM from 'react-dom/client';
// JetBrains Mono 自托管（latin 子集，400/500/700），不依赖 Google Fonts
import '@fontsource/jetbrains-mono/latin-400.css';
import '@fontsource/jetbrains-mono/latin-500.css';
import '@fontsource/jetbrains-mono/latin-700.css';
import App from './App';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

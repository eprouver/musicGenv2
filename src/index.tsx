import React from 'react';
import ReactDOM from 'react-dom/client';
import { PieceProvider } from './context/PieceContext';
import App from './App.tsx';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <PieceProvider>
      <App />
    </PieceProvider>
  </React.StrictMode>,
);




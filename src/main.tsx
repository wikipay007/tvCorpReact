import React from 'react';
import ReactDOM from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import { init } from '@noriginmedia/norigin-spatial-navigation';
import App from './App';
import './styles/base.css';

init({ debug: false, visualDebug: false, shouldFocusDOMNode: true });

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <HashRouter>
      <App />
    </HashRouter>
  </React.StrictMode>,
);

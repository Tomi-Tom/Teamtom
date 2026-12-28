import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import '@tombp/arcade/arcade.css';
import '@fontsource-variable/overpass/wght.css';
import '@fontsource-variable/overpass-mono/wght.css';

import { App } from './App.js';
import './styles.css';
import './univers.css';
import './tablette.css';
import './bureau/bureau.css';

const racine = document.getElementById('root');
if (racine === null) throw new Error('Point de montage introuvable : #root');
createRoot(racine).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

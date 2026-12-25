import React from 'react';
import { createRoot } from 'react-dom/client';
import { FileRouter } from './shims/instinct-files';
import { App } from './App';
import './ui.css';
import './style.css';

createRoot(document.getElementById('root')!).render(<FileRouter><App /></FileRouter>);

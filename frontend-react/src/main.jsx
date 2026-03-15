import React from 'react';
import ReactDOM from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import { Chart, registerables } from 'chart.js';
import 'leaflet/dist/leaflet.css';
import App from './App';
import './index.css';
import './styles/globals.css';
import './styles/animations.css';
import './styles/gov-theme.css';
import './i18n';
import { applyGovChartTheme, aqiBackgroundPlugin } from './config/chartDefaults';

Chart.register(...registerables);
Chart.register(aqiBackgroundPlugin);
applyGovChartTheme();
const queryClient = new QueryClient();

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <QueryClientProvider client={queryClient}>
        <App />
      </QueryClientProvider>
    </BrowserRouter>
  </React.StrictMode>
);

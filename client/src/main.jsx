import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import 'leaflet/dist/leaflet.css';
import './styles.css';
import App from './App.jsx';
import { DemoUserProvider } from './context/DemoUserContext.jsx';
import { TimeOfDayProvider } from './context/TimeOfDayContext.jsx';
import { ProfileProvider } from './context/ProfileContext.jsx';
import { NotificationProvider } from './context/NotificationContext.jsx';
import { CompareProvider } from './context/CompareContext.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <DemoUserProvider>
        <TimeOfDayProvider>
          <ProfileProvider>
            <NotificationProvider>
              <CompareProvider>
                <App />
              </CompareProvider>
            </NotificationProvider>
          </ProfileProvider>
        </TimeOfDayProvider>
      </DemoUserProvider>
    </BrowserRouter>
  </StrictMode>
);

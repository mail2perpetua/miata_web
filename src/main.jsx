import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { ConfirmProvider, ToastProvider } from '@/components';
import { AuthProvider } from '@/features/auth/AuthContext';
import { LoginModalProvider } from '@/features/auth/LoginModalProvider';
import { AppRoutes } from '@/routes/AppRoutes';
import { ScrollToTop } from '@/routes/ScrollToTop';
import { contentProtectionEnabled, enableContentProtection } from '@/utils/contentProtection';
// Portal (dashboard) styles — scoped to <html class="lms">. The website's theme stylesheets are linked in index.html.
import '@/styles/tokens.css';
import '@/styles/base.css';
import '@/styles/layout.css';
import '@/styles/components.css';
import '@/styles/charts.css';
import '@/styles/pages.css';
import '@/styles/protection.css';

// Right-click, developer tools, copy, print and image/video save protection on every page (VITE_CONTENT_PROTECTION).
if (contentProtectionEnabled()) enableContentProtection();

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <ScrollToTop />
      <ToastProvider>
        <ConfirmProvider>
          <AuthProvider>
            <LoginModalProvider>
              <AppRoutes />
            </LoginModalProvider>
          </AuthProvider>
        </ConfirmProvider>
      </ToastProvider>
    </BrowserRouter>
  </StrictMode>,
);

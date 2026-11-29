import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { AppShell } from './components/layout/AppShell';
import { ProtectedRoute } from './components/routing/ProtectedRoute';
import { CreateSurprisePage } from './pages/CreateSurprisePage';
import { DashboardPage } from './pages/DashboardPage';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { SignupPage } from './pages/SignupPage';
import { SurpriseEditorPage } from './pages/SurpriseEditorPage';
import { SurprisePreviewPage } from './pages/SurprisePreviewPage';

export function AppRoutes() {
  return (
    <Routes>
      <Route
        path="/"
        element={
          <AppShell>
            <LandingPage />
          </AppShell>
        }
      />
      <Route
        path="/login"
        element={
          <AppShell>
            <LoginPage />
          </AppShell>
        }
      />
      <Route
        path="/signup"
        element={
          <AppShell>
            <SignupPage />
          </AppShell>
        }
      />

      <Route
        path="/dashboard"
        element={
          <AppShell>
            <ProtectedRoute>
              <DashboardPage />
            </ProtectedRoute>
          </AppShell>
        }
      />
      <Route
        path="/surprises/new"
        element={
          <AppShell>
            <ProtectedRoute>
              <CreateSurprisePage />
            </ProtectedRoute>
          </AppShell>
        }
      />
      <Route
        path="/surprises/:id/edit"
        element={
          <AppShell>
            <ProtectedRoute>
              <SurpriseEditorPage />
            </ProtectedRoute>
          </AppShell>
        }
      />

      <Route
        path="/surprises/:id/preview"
        element={
          <ProtectedRoute>
            <SurprisePreviewPage mode="owner-preview" />
          </ProtectedRoute>
        }
      />
      <Route path="/s/:slug" element={<SurprisePreviewPage mode="public" />} />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}

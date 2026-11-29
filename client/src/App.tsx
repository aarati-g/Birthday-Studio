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
    <AppShell>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />

        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <DashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/surprises/new"
          element={
            <ProtectedRoute>
              <CreateSurprisePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/surprises/:id/edit"
          element={
            <ProtectedRoute>
              <SurpriseEditorPage />
            </ProtectedRoute>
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
    </AppShell>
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

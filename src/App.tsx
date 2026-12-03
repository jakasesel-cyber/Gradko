import type { ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { GradkoProvider, useGradko } from './context/GradkoContext';
import { AppLayout } from './components/layout/AppLayout';
import { LoadingState } from './components/ui/LoadingState';
import { DailyEntryFormPage } from './pages/DailyEntryFormPage';
import { DailyReportPage } from './pages/DailyReportPage';
import { DashboardPage } from './pages/DashboardPage';
import { LoginPage } from './pages/LoginPage';
import { ProjectDetailsPage } from './pages/ProjectDetailsPage';
import { ProjectsPage } from './pages/ProjectsPage';
import { RegisterPage } from './pages/RegisterPage';
import { ResetPasswordPage } from './pages/ResetPasswordPage';

function WithAppShell({ children }: { children: ReactNode }) {
  const { session, isLoadingAuth } = useGradko();

  if (isLoadingAuth) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-gutter-md">
        <LoadingState message="Preverjanje prijave ..." />
      </div>
    );
  }

  if (!session) {
    return <Navigate to="/prijava" replace />;
  }

  return <AppLayout>{children}</AppLayout>;
}

export function App() {
  return (
    <GradkoProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Navigate to="/prijava" replace />} />
          <Route path="/prijava" element={<LoginPage />} />
          <Route path="/registracija" element={<RegisterPage />} />
          <Route path="/ponastavitev-gesla" element={<ResetPasswordPage />} />

          <Route
            path="/nadzorna-plosca"
            element={
              <WithAppShell>
                <DashboardPage />
              </WithAppShell>
            }
          />
          <Route
            path="/projekti"
            element={
              <WithAppShell>
                <ProjectsPage />
              </WithAppShell>
            }
          />
          <Route
            path="/projekti/:id"
            element={
              <WithAppShell>
                <ProjectDetailsPage />
              </WithAppShell>
            }
          />
          <Route
            path="/gradbeni-dnevnik/nov"
            element={
              <WithAppShell>
                <DailyEntryFormPage />
              </WithAppShell>
            }
          />
          <Route
            path="/gradbeni-dnevnik/:id/uredi"
            element={
              <WithAppShell>
                <DailyEntryFormPage />
              </WithAppShell>
            }
          />
          <Route
            path="/porocila"
            element={
              <WithAppShell>
                <DailyReportPage />
              </WithAppShell>
            }
          />
          <Route
            path="/porocila/:id"
            element={
              <WithAppShell>
                <DailyReportPage />
              </WithAppShell>
            }
          />
          <Route path="*" element={<Navigate to="/nadzorna-plosca" replace />} />
        </Routes>
      </BrowserRouter>
    </GradkoProvider>
  );
}

export default App;

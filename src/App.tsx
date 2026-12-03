import { lazy, Suspense } from 'react';
import type { ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { GradkoProvider, useGradko } from './context/GradkoContext';
import { AppLayout } from './components/layout/AppLayout';
import { LoadingState } from './components/ui/LoadingState';

const LoginPage = lazy(() =>
  import('./pages/LoginPage').then((m) => ({ default: m.LoginPage })),
);
const RegisterPage = lazy(() =>
  import('./pages/RegisterPage').then((m) => ({ default: m.RegisterPage })),
);
const ResetPasswordPage = lazy(() =>
  import('./pages/ResetPasswordPage').then((m) => ({ default: m.ResetPasswordPage })),
);
const DashboardPage = lazy(() =>
  import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage })),
);
const ProjectsPage = lazy(() =>
  import('./pages/ProjectsPage').then((m) => ({ default: m.ProjectsPage })),
);
const ProjectDetailsPage = lazy(() =>
  import('./pages/ProjectDetailsPage').then((m) => ({ default: m.ProjectDetailsPage })),
);
const DailyEntryFormPage = lazy(() =>
  import('./pages/DailyEntryFormPage').then((m) => ({ default: m.DailyEntryFormPage })),
);
const DailyReportPage = lazy(() =>
  import('./pages/DailyReportPage').then((m) => ({ default: m.DailyReportPage })),
);

function RouteLoadingFallback() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-gutter-md">
      <LoadingState message="Nalaganje strani ..." />
    </div>
  );
}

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
        <Suspense fallback={<RouteLoadingFallback />}>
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
        </Suspense>
      </BrowserRouter>
    </GradkoProvider>
  );
}

export default App;

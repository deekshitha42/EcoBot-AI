import { AppProvider, useApp } from './context/AppContext';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { AuthModal } from './components/AuthModal';
import { LandingView } from './components/LandingView';
import { ScannerView } from './components/ScannerView';
import { AssistantView } from './components/AssistantView';
import { CentresMapView } from './components/CentresMapView';
import { ReportView } from './components/ReportView';
import { DashboardView } from './components/DashboardView';
import { AdminDashboardView } from './components/AdminDashboardView';
import { ErrorBoundary } from './components/ErrorBoundary';

function AppShell() {
  const { view } = useApp();

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F8F5] text-[#132217]">
      <Header />
      <main className="flex-1">
        {view === 'home' && <LandingView />}
        {view === 'scanner' && <ScannerView />}
        {view === 'assistant' && <AssistantView />}
        {view === 'centres' && <CentresMapView />}
        {view === 'report' && <ReportView />}
        {view === 'dashboard' && <DashboardView />}
        {view === 'admin' && <AdminDashboardView />}
      </main>
      <Footer />
      <AuthModal />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <AppShell />
      </AppProvider>
    </ErrorBoundary>
  );
}

import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { TambolaProvider } from './context/TambolaContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { MobileBottomNav } from './components/MobileBottomNav';
import { Snowfall } from './components/Snowfall';
import { ToastContainer } from './components/ToastContainer';
import { ProtectedRoute } from './components/ProtectedRoute';
import { HomePage } from './pages/HomePage';
import { MyTicketPage } from './pages/MyTicketPage';
import { LiveGamePage } from './pages/LiveGamePage';
import { WinnersPage } from './pages/WinnersPage';
import { RulesPage } from './pages/RulesPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { HostControlRoomPage } from './pages/HostControlRoomPage';

export function App() {
  return (
    <TambolaProvider>
      <BrowserRouter>
        <div className="min-h-screen flex flex-col relative">
          <Snowfall />
          <Navbar />
          <main className="flex-1 relative z-20 pb-20 lg:pb-0">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/register" element={<Navigate to="/ticket" replace />} />
              <Route path="/ticket" element={<MyTicketPage />} />
              <Route path="/game" element={<LiveGamePage />} />
              <Route path="/winners" element={<WinnersPage />} />
              <Route path="/rules" element={<RulesPage />} />
              <Route path="/admin/login" element={<Navigate to="/admin" replace />} />
              <Route
                path="/admin"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <AdminDashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/host"
                element={
                  <ProtectedRoute allowedRoles={['host', 'admin']}>
                    <HostControlRoomPage />
                  </ProtectedRoute>
                }
              />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
          <Footer />
          <MobileBottomNav />
          <ToastContainer />
        </div>
      </BrowserRouter>
    </TambolaProvider>
  );
}

export default App;

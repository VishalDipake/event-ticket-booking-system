import { BrowserRouter, Route, Routes } from 'react-router-dom';
import AppLayout from './components/AppLayout';
import ProtectedRoute from './components/ProtectedRoute';
import PublicOnlyRoute from './components/PublicOnlyRoute';
import AdminDashboardPage from './pages/AdminDashboardPage';
import EventsPage from './pages/EventsPage';
import EventDetailsPage from './pages/EventDetailsPage';
import LoginPage from './pages/LoginPage';
import MyBookingsPage from './pages/MyBookingsPage';
import NotFoundPage from './pages/NotFoundPage';
import RegisterPage from './pages/RegisterPage';

function App() {
  return <BrowserRouter><Routes><Route element={<AppLayout />}><Route index element={<EventsPage />} /><Route path="events" element={<EventsPage />} /><Route path="events/:id" element={<EventDetailsPage />} /><Route element={<PublicOnlyRoute />}><Route path="login" element={<LoginPage />} /><Route path="register" element={<RegisterPage />} /></Route><Route element={<ProtectedRoute />}><Route path="bookings" element={<MyBookingsPage />} /></Route><Route element={<ProtectedRoute allowedRoles={['admin']} />}><Route path="admin" element={<AdminDashboardPage />} /></Route><Route path="*" element={<NotFoundPage />} /></Route></Routes></BrowserRouter>;
}

export default App;

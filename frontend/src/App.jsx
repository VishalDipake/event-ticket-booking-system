import { BrowserRouter, Route, Routes } from 'react-router-dom';
import AppLayout from './components/AppLayout';
import AdminDashboardPage from './pages/AdminDashboardPage';
import EventsPage from './pages/EventsPage';
import LoginPage from './pages/LoginPage';
import MyBookingsPage from './pages/MyBookingsPage';
import NotFoundPage from './pages/NotFoundPage';
import RegisterPage from './pages/RegisterPage';

function App() {
  return <BrowserRouter><Routes><Route element={<AppLayout />}><Route index element={<EventsPage />} /><Route path="login" element={<LoginPage />} /><Route path="register" element={<RegisterPage />} /><Route path="events" element={<EventsPage />} /><Route path="bookings" element={<MyBookingsPage />} /><Route path="admin" element={<AdminDashboardPage />} /><Route path="*" element={<NotFoundPage />} /></Route></Routes></BrowserRouter>;
}

export default App;

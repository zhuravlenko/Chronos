import { Navigate, Route, Routes } from 'react-router-dom';
import { GuestRoute, ProtectedRoute } from './components/auth/RouteGuards.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import ConfirmEmailPage from './pages/ConfirmEmailPage.jsx';
import ForgotPasswordPage from './pages/ForgotPasswordPage.jsx';
import ResetPasswordPage from './pages/ResetPasswordPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import HolidayCalendarPage from './pages/HolidayCalendar.jsx';
import HomePage from './pages/HomePage.jsx';
import CalendarPage from './pages/CalendarPage.jsx';
import CreateEventPage from './pages/CreateEventPage';
import InviteRespondPage from './pages/InviteRespondPage.jsx';
import UserProfilePage from './pages/UserProfilePage.jsx';

function App() {
  return (
    <Routes>

      <Route path="/" element={localStorage.getItem('token') ? <Navigate to="/profile" replace /> : <Navigate to="/home" replace />} />

      {/* Only for NOT signed in */}
      <Route element={<GuestRoute />}>
        <Route path="/home" element={<HomePage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password/:token" element={<ResetPasswordPage />} />
      </Route>

      <Route path="/confirm-email/:token" element={<ConfirmEmailPage />} />

      {/* Only for signed in */}
      <Route element={<ProtectedRoute />}>
        <Route path="/profile" element={<ProfilePage />} />

        <Route path="/profile/calendar/:id" element={<CalendarPage />} />

        <Route path="/profile/events" element={<ProfilePage />} />

        <Route path="/profile/events/:type" element={<ProfilePage />} />

        <Route path="/holiday-calendar" element={<HolidayCalendarPage />} />

        <Route path="/profile/calendar/:id/create-event" element={<CreateEventPage />} />

        <Route path="/calendar-invite/:token" element={<InviteRespondPage />} />

        <Route path="/event-invite/:token" element={<InviteRespondPage />} />

        <Route path="/users/:id" element={<UserProfilePage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;

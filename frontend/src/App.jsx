import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';

import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import { getUser, homePathFor, isLoggedIn } from './lib/session';

// Screens that already exist
import Login from './pages/Login';
import ChangePassword from './pages/ChangePassword';
import Home from './pages/Home';
import RoleDashboard from './pages/RoleDashboard';
import AlumniDirectory from './pages/AlumniDirectory';
import Events from './pages/Events';
import Messages from './pages/Messages';
import Profile from './pages/Profile';
import AdminDashboard from './pages/AdminDashboard';
import AdminRequests from './pages/AdminRequests';
import SuperAdminDashboard from './pages/SuperAdminDashboard';

import { Feed, CreatePost } from './pages/Community';
import { Search, Mentors, PersonProfile, Updates } from './pages/Discover';
import { Notifications, Settings, AdminHub, News, BulkMessage } from './pages/Account';

const RootRedirect = () => <Navigate to={isLoggedIn() ? '/home' : '/login'} replace />;
const FallbackRedirect = () => <Navigate to={isLoggedIn() ? homePathFor(getUser().role) : '/login'} replace />;

const ROLES = { admins: ['Department Admin'], main: ['Main Admin'] };

export default function App() {
  return (
    <Router>
      <Routes>
        {/* Outside the app shell */}
        <Route path="/login" element={<Login />} />
        <Route path="/change-password" element={<ChangePassword />} />
        <Route path="/" element={<RootRedirect />} />

        <Route element={<Layout />}>
          <Route path="/home" element={<Home />} />

          {/* Any logged-in user */}
          <Route element={<ProtectedRoute />}>
            <Route path="/dashboard" element={<RoleDashboard />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/messages" element={<Messages />} />
            <Route path="/events" element={<Events />} />
            <Route path="/directory" element={<AlumniDirectory />} />

            <Route path="/feed" element={<Feed />} />
            <Route path="/create" element={<CreatePost />} />
            <Route path="/post/:id" element={<Feed />} />
            <Route path="/search" element={<Search />} />
            <Route path="/mentors" element={<Mentors />} />
            <Route path="/people/:key" element={<PersonProfile />} />
            <Route path="/notifications" element={<Notifications />} />
            <Route path="/updates" element={<Updates />} />
            <Route path="/settings" element={<Settings />} />
          </Route>

          {/* Department Admin only */}
          <Route element={<ProtectedRoute allow={ROLES.admins} />}>
            <Route path="/admin" element={<AdminHub />} />
            <Route path="/admin/requests" element={<AdminRequests />} />
            <Route path="/admin/users" element={<AdminDashboard />} />
            <Route path="/admin/news" element={<News />} />
            <Route path="/admin/bulk-message" element={<BulkMessage />} />
          </Route>

          {/* Main Admin only */}
          <Route element={<ProtectedRoute allow={ROLES.main} />}>
            <Route path="/super-admin" element={<SuperAdminDashboard />} />
          </Route>
        </Route>

        {/* Old addresses keep working */}
        <Route path="/alumni-directory" element={<Navigate to="/directory" replace />} />
        <Route path="/requests" element={<Navigate to="/admin/requests" replace />} />
        <Route path="/admin-requests" element={<Navigate to="/admin/requests" replace />} />
        <Route path="/admin-dashboard" element={<Navigate to="/admin/users" replace />} />

        <Route path="*" element={<FallbackRedirect />} />
      </Routes>
    </Router>
  );
}

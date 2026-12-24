import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';

import Layout from './components/Layout';
import Login from './pages/Login';
import Home from './pages/Home';
import Dashboard from './pages/Dashboard';
import AdminDashboard from './pages/AdminDashboard';
import AdminRequests from './pages/AdminRequests';
import SuperAdminDashboard from './pages/SuperAdminDashboard';
import AlumniDirectory from './pages/AlumniDirectory';
import Events from './pages/Events';
import Messages from './pages/Messages';
import Profile from './pages/Profile';
import ChangePassword from './pages/ChangePassword';

function App() {
  return (
    <Router>
      <Routes>
        {/* Default route opens Home */}
        <Route path="/" element={<Navigate to="/home" replace />} />

        {/* Public Login (No Navbar) */}
        <Route path="/login" element={<Login />} />

        {/* All Portal Pages wrapped in Layout so the navbar persists across every route */}
        <Route element={<Layout />}>
          <Route path="/home" element={<Home />} />
          <Route path="/super-admin" element={<SuperAdminDashboard />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/admin-dashboard" element={<AdminDashboard />} />
          <Route path="/admin-requests" element={<AdminRequests />} />
          <Route path="/alumni-directory" element={<AlumniDirectory />} />
          <Route path="/events" element={<Events />} />
          <Route path="/messages" element={<Messages />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/change-password" element={<ChangePassword />} />
        </Route>

        {/* Fallback for unknown URLs */}
        <Route path="*" element={<Navigate to="/home" replace />} />
      </Routes>
    </Router>
  );
}

export default App;
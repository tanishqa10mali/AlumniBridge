import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';

import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';

import Login from './pages/Login';
import ChangePassword from './pages/ChangePassword';
import Home from './pages/Home';
import AlumniDirectory from './pages/AlumniDirectory';
import Events from './pages/Events';
import Messages from './pages/Messages';
import Profile from './pages/Profile';
import AdminDashboard from './pages/AdminDashboard';
import Requests from "./pages/AdminRequests";
import SuperAdminDashboard from './pages/SuperAdminDashboard'; // Make sure this file exists!

export default function App() {
  return (
    <Router>
      <Routes>
        {/* PUBLIC ROUTES: Outside of <Layout> so the Navbar is hidden */}
        <Route path="/login" element={<Login />} />
        <Route path="/change-password" element={<ChangePassword />} />
        <Route path="/" element={<Navigate to="/login" replace />} />

        {/* SECURE ROUTES: Inside <Layout> so they get the Navbar */}
        <Route element={<Layout />}>
          
          <Route path="/home" element={<Home />} />
          <Route path="/alumni-directory" element={<AlumniDirectory />} />
          <Route path="/events" element={<Events />} />
          <Route path="/messages" element={<Messages />} />
          <Route path="/profile" element={<Profile />} />

          {/* DEPARTMENT ADMIN ONLY */}
          <Route element={<ProtectedRoute allowedRole="Department Admin" />}>
            <Route path="/dashboard" element={<AdminDashboard />} />
            <Route path="/requests" element={<Requests />} />
          </Route>

          {/* SUPER ADMIN ONLY */}
          <Route element={<ProtectedRoute allowedRole="Main Admin" />}>
            <Route path="/super-admin" element={<SuperAdminDashboard />} />
          </Route>

        </Route>

        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </Router>
  );
}
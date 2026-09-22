import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';

export default function ProtectedRoute({ allowedRole }) {
  // Login.jsx stores the logged-in user as a JSON string under the 'user' key,
  // not as a separate 'userRole' key. Parse it and pull the role out.
  const userString = localStorage.getItem('user');
  let currentRole = null;

  if (userString) {
    try {
      const user = JSON.parse(userString);
      currentRole = user.role;
    } catch (e) {
      currentRole = null;
    }
  }

  // Not logged in at all -> send to login, not /profile (which is itself a secured route)
  if (!currentRole) {
    return <Navigate to="/login" replace />;
  }

  // Logged in, but wrong role for this route -> bounce to their own home
  if (currentRole !== allowedRole) {
    return <Navigate to="/home" replace />;
  }

  // Otherwise, render the child route
  return <Outlet />;
}
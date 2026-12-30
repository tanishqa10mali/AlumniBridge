// import React from 'react';
// import { Navigate, Outlet } from 'react-router-dom';

// export default function ProtectedRoute({ allowedRole }) {
//   // Login.jsx stores the logged-in user as a JSON string under the 'user' key,
//   // not as a separate 'userRole' key. Parse it and pull the role out.
//   const userString = localStorage.getItem('user');
//   let currentRole = null;

//   if (userString) {
//     try {
//       const user = JSON.parse(userString);
//       currentRole = user.role;
//     } catch (e) {
//       currentRole = null;
//     }
//   }

//   // Not logged in at all -> send to login, not /profile (which is itself a secured route)
//   if (!currentRole) {
//     return <Navigate to="/login" replace />;
//   }

//   // Logged in, but wrong role for this route -> bounce to their own home
//   if (currentRole !== allowedRole) {
//     return <Navigate to="/home" replace />;
//   }

//   // Otherwise, render the child route
//   return <Outlet />;
// }

import { Navigate, Outlet } from 'react-router-dom';
import { getUser, isLoggedIn } from '../lib/session';

// Use as a route wrapper:
//   <Route element={<ProtectedRoute />}> ...any logged-in user
//   <Route element={<ProtectedRoute allow={['Department Admin']} />}> ...only these roles
// (the old allowedRole="Main Admin" form still works)
export default function ProtectedRoute({ allow, allowedRole, children }) {
  if (!isLoggedIn()) return <Navigate to="/login" replace />;

  const roles = allow || (allowedRole ? [allowedRole] : null);
  const user = getUser();
  if (roles && !roles.includes(user.role)) return <Navigate to="/dashboard" replace />;

  return children ?? <Outlet />;
}

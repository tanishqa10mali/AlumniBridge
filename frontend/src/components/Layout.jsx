import React, { useState, useEffect } from 'react';
import { Link, Outlet, useNavigate, useLocation } from 'react-router-dom';

function getStoredUser() {
  try {
    const raw = localStorage.getItem('user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export default function Layout() {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState(() => getStoredUser());

  useEffect(() => {
    setUser(getStoredUser());
  }, [location.pathname]);

  useEffect(() => {
    const handleStorageChange = () => {
      setUser(getStoredUser());
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  const userRole = user?.role || null;

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex flex-col">
      {user && (
        <nav className="sticky top-0 z-50 flex items-center justify-between bg-[#202e68] px-4 text-white shadow-md overflow-x-auto">
          <div className="flex items-center">
            <Link to="/home" className="shrink-0 px-5 py-4 text-sm font-bold uppercase hover:bg-[#172252]">
              Home
            </Link>
            <Link to="/alumni-directory" className="shrink-0 px-5 py-4 text-sm font-bold uppercase hover:bg-[#172252]">
              Alumni Directory
            </Link>
            <Link to="/events" className="shrink-0 px-5 py-4 text-sm font-bold uppercase hover:bg-[#172252]">
              Events
            </Link>
            <Link to="/messages" className="shrink-0 px-5 py-4 text-sm font-bold uppercase hover:bg-[#172252]">
              Messages
            </Link>
            <Link to="/profile" className="shrink-0 px-5 py-4 text-sm font-bold uppercase hover:bg-[#172252]">
              Profile
            </Link>

            {userRole === 'Department Admin' && (
              <>
                <Link to="/admin-dashboard" className="shrink-0 px-5 py-4 text-sm font-bold uppercase text-yellow-300 hover:bg-[#172252]">
                  Admin Dashboard
                </Link>
                <Link to="/admin-requests" className="shrink-0 px-5 py-4 text-sm font-bold uppercase hover:bg-[#172252]">
                  Requests
                </Link>
              </>
            )}

            {userRole === 'Main Admin' && (
              <Link to="/super-admin" className="shrink-0 px-5 py-4 text-sm font-bold uppercase text-purple-300 hover:bg-[#172252]">
                Super Admin Dashboard
              </Link>
            )}
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="ml-4 shrink-0 rounded bg-red-600 px-4 py-2 text-xs font-bold uppercase text-white transition hover:bg-red-700"
          >
            Logout
          </button>
        </nav>
      )}

      <main className="flex-1">
        <Outlet />
      </main>
    </div>
  );
}
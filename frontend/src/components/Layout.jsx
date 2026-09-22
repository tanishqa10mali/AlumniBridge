import React from 'react';
import { Outlet } from 'react-router-dom';
import Navbar from './Navbar'; // Adjust path if your Navbar is elsewhere

function Layout() {
  return (
    <div className="app-layout">
      <Navbar />
      <div className="page-content" style={{ padding: '20px' }}>
        <Outlet /> {/* This renders whatever nested route is currently active */}
      </div>
    </div>
  );
}

export default Layout;
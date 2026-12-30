// import { Link, useNavigate } from 'react-router-dom';

// export default function Navbar() {
//   const navigate = useNavigate();
  
//   // Read the logged-in user's role from localStorage
//   const userString = localStorage.getItem('user');
//   const user = userString ? JSON.parse(userString) : null;
//   const userRole = user ? user.role : null;

//   const handleLogout = () => {
//     localStorage.removeItem('token');
//     localStorage.removeItem('user');
//     navigate('/login');
//   };

//   return (
//     <nav className="flex items-center justify-between bg-slate-900 px-6 py-4 text-white">
//       <div className="text-xl font-bold text-blue-500">AlumniBridge</div>
      
//       <div className="flex gap-6 items-center">
//         <Link to="/home" className="hover:text-blue-400">Home</Link>
//         <Link to="/alumni-directory" className="hover:text-blue-400">Alumni Directory</Link>
//         <Link to="/events" className="hover:text-blue-400">Events</Link>
//         <Link to="/messages" className="hover:text-blue-400">Messages</Link>
//         <Link to="/profile" className="hover:text-blue-400">Profile</Link>
        
//         {/* Show this link ONLY to Department Admins */}
//         {userRole === 'Department Admin' && (
//           <>
//             <Link to="/dashboard" className="text-yellow-500 font-semibold hover:text-yellow-400">Admin Dashboard</Link>
//             <Link to="/requests" className="hover:text-blue-400">Requests</Link>
//           </>
//         )}

//         {/* Show this link ONLY to Main Admins */}
//         {userRole === 'Main Admin' && (
//           <Link to="/super-admin" className="text-purple-400 font-semibold hover:text-purple-300">Super Admin Dashboard</Link>
//         )}

//         <button onClick={handleLogout} className="rounded bg-red-600/20 px-4 py-2 text-red-500 hover:bg-red-600 hover:text-white transition">
//           Logout
//         </button>
//       </div>
//     </nav>
//   );
// }
// Retired: navigation now lives in Layout.jsx (TopBar, BottomNav, Sidebar).
// This empty component stays only so older pages that still import it do not break.
export default function Navbar() {
  return null;
}

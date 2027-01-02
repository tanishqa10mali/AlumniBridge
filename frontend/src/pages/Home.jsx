import React from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import NewAlumni from '../components/NewAlumni';

export default function Home() {
  const [stats, setStats] = React.useState(null);
  const [popupAlerts, setPopupAlerts] = React.useState([]);
  const [activePopupIndex, setActivePopupIndex] = React.useState(0);
  const [showDigest, setShowDigest] = React.useState(false);

  const user = (() => {
    try {
      const raw = localStorage.getItem('user');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  })();

  React.useEffect(() => {
    let active = true;
    api
      .get('/stats')
      .then((response) => {
        if (active && response.data) setStats(response.data);
      })
      .catch((error) => console.error('Unable to load homepage statistics:', error));
    return () => {
      active = false;
    };
  }, []);

  React.useEffect(() => {
    const token = localStorage.getItem('token');
    if (!user || !token) return;

    let active = true;
    api
      .get('/events/home-notifications')
      .then((res) => {
        if (active && Array.isArray(res.data?.data)) {
          setPopupAlerts(res.data.data);
          setActivePopupIndex(0);
        }
      })
      .catch((err) => console.error('Failed to load event pop-up alerts:', err));
    return () => {
      active = false;
    };
  }, [user]);

  const currentPopup = popupAlerts[activePopupIndex] || null;

  const handleDismissPopup = async (eventId) => {
    try {
      await api.post(`/events/${eventId}/dismiss-alert`);
    } catch (err) {
      console.error('Error dismissing alert:', err);
    }
    setPopupAlerts((prev) => prev.filter((item) => item.event_id !== eventId));
    setActivePopupIndex(0);
  };

  const countItems = [
    { key: 'verifiedAlumni', label: 'Verified Alumni' },
    { key: 'students', label: 'Students' },
    { key: 'events', label: 'Events' },
    { key: 'departments', label: 'Departments' },
  ];

  return (
    <div className="min-h-screen bg-slate-100 text-slate-800 pb-6">
      {currentPopup && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[999] bg-slate-900/65 flex items-end sm:items-center justify-center p-3"
        >
          <div className="w-full max-w-md bg-white border-t-4 border-[#f4c400] rounded-2xl p-5 shadow-2xl">
            <div className="text-[11px] font-extrabold uppercase text-blue-800">
              Targeted Event Alert ({activePopupIndex + 1} of {popupAlerts.length})
            </div>
            <h3 className="mt-1 mb-2 text-lg font-extrabold text-[#17245f]">{currentPopup.title}</h3>
            <p className="m-0 mb-3 text-xs text-slate-600 leading-relaxed">
              {currentPopup.description || 'A new event or opportunity matches your profile.'}
            </p>
            <div className="text-xs text-slate-700 mb-4 space-y-0.5">
              <div>
                <strong>Date:</strong> {currentPopup.event_date} · <strong>Location:</strong> {currentPopup.location}
              </div>
              <div>
                <strong>By:</strong> {currentPopup.posted_by_name} ({currentPopup.posted_by_role})
              </div>
            </div>
            <div className="flex gap-2 justify-end">
              <button
                type="button"
                onClick={() => handleDismissPopup(currentPopup.event_id)}
                className="min-h-[42px] px-4 rounded-lg border border-slate-300 bg-slate-50 text-xs font-bold text-slate-700"
              >
                Dismiss
              </button>
              <Link
                to="/events"
                className="min-h-[42px] px-4 rounded-lg bg-[#202e68] text-white text-xs font-bold inline-flex items-center"
              >
                Open Events →
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Compact Mobile Hero */}
      <section className="relative bg-[#172554] text-white overflow-hidden">
        <img
          src="/alumni.jpg"
          alt="Rajarambapu Institute of Technology campus"
          className="absolute inset-0 w-full h-full object-cover opacity-35"
        />
        <div className="relative z-10 px-4 py-7 max-w-2xl mx-auto">
          <div className="inline-block bg-[#f5c400] text-[#17245f] px-2.5 py-1 rounded text-[10px] font-extrabold uppercase tracking-wider">
            RIT Alumni Network
          </div>
          <h1 className="mt-2.5 mb-1 text-3xl font-extrabold tracking-tight">AlumniBridge</h1>
          <p className="m-0 text-sm text-blue-100 leading-relaxed">
            Connect with RIT alumni, discover mentors, and catch weekly opportunities on mobile.
          </p>

          <div className="mt-4 flex flex-wrap gap-2">
            {!user ? (
              <Link
                to="/login"
                className="flex-1 min-h-[44px] px-4 rounded-lg bg-[#f5c400] text-[#17245f] text-xs font-extrabold inline-flex items-center justify-center"
              >
                Login / Register →
              </Link>
            ) : (
              <>
                <Link
                  to="/search"
                  className="flex-1 min-h-[44px] px-4 rounded-lg bg-[#f5c400] text-[#17245f] text-xs font-extrabold inline-flex items-center justify-center"
                >
                  Search →
                </Link>
                <Link
                  to="/mentors"
                  className="flex-1 min-h-[44px] px-4 rounded-lg bg-white/15 border border-white/40 text-white text-xs font-bold inline-flex items-center justify-center"
                >
                  ✨ Mentors
                </Link>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Stats Strip */}
      <section className="grid grid-cols-2 sm:grid-cols-4 bg-[#202e68] text-white divide-y sm:divide-y-0 sm:divide-x divide-white/10">
        {countItems.map((item) => {
          const value = stats?.[item.key];
          return (
            <div key={item.key} className="p-3.5 text-center">
              <p className="m-0 text-xl font-extrabold">{value !== undefined && value !== null ? value : '—'}</p>
              <p className="m-0 mt-0.5 text-[11px] text-blue-100">{item.label}</p>
            </div>
          );
        })}
      </section>

      <div className="max-w-2xl mx-auto px-3 pt-3 space-y-3">

         <NewAlumni />
        {/* Weekly Updates Agent Card Slot */}
        <section className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <div>
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-blue-700">
                Weekly Updates Agent
              </span>
              <h2 className="m-0 text-base font-bold text-[#17245f]">This Week’s Digest</h2>
            </div>
            <button
              type="button"
              onClick={() => setShowDigest((prev) => !prev)}
              className="min-h-[36px] px-3 rounded-lg bg-slate-100 text-xs font-bold text-[#202e68]"
            >
              {showDigest ? 'Hide' : 'Preview'}
            </button>
          </div>
          {showDigest && (
            <p className="mt-2 mb-0 text-xs text-slate-600 leading-relaxed">
              Digest summary slot ready — will pull personalized events, openings, and mentor tips once the backend Weekly Updates agent is connected.
            </p>
          )}
        </section>

        {/* Quick Feature Cards */}
        <section className="grid grid-cols-1 gap-3">
          <Link
            to={user ? '/search' : '/login'}
            className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between shadow-sm"
          >
            <div>
              <h3 className="m-0 text-sm font-bold text-[#17245f]">🔍 Alumni Search</h3>
              <p className="mt-0.5 mb-0 text-xs text-slate-500">Filter by department, batch, city, and company.</p>
            </div>
            <span className="text-sm font-bold text-[#202e68]">→</span>
          </Link>

          <Link
            to={user ? '/events' : '/login'}
            className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between shadow-sm"
          >
            <div>
              <h3 className="m-0 text-sm font-bold text-[#17245f]">📅 Events &amp; Post Assistant</h3>
              <p className="mt-0.5 mb-0 text-xs text-slate-500">Browse meetups or draft openings with AI review.</p>
            </div>
            <span className="text-sm font-bold text-[#202e68]">→</span>
          </Link>

          <Link
            to={user ? '/messages' : '/login'}
            className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between shadow-sm"
          >
            <div>
              <h3 className="m-0 text-sm font-bold text-[#17245f]">💬 Direct Networking</h3>
              <p className="mt-0.5 mb-0 text-xs text-slate-500">Message alumni and mentors directly.</p>
            </div>
            <span className="text-sm font-bold text-[#202e68]">→</span>
          </Link>
        </section>

        <footer className="text-center py-3 text-xs text-slate-500">
          AlumniBridge · Rajarambapu Institute of Technology
        </footer>
      </div>
    </div>
  );
}
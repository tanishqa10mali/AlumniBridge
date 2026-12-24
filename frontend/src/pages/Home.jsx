import React from 'react';
import { Link } from 'react-router-dom';
import api from '../api';

const pageStyles = `
  .ab-home-page {
    min-height: 100vh;
    background: #f7f8fa;
    color: #1e293b;
  }

  .ab-hero {
    position: relative;
    min-height: 390px;
    overflow: hidden;
    background: #172554;
  }

  .ab-hero-image {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: center;
  }

  .ab-hero-overlay {
    position: absolute;
    inset: 0;
    background: linear-gradient(
      90deg,
      rgba(7, 20, 61, 0.84),
      rgba(7, 20, 61, 0.42) 70%,
      rgba(7, 20, 61, 0.16)
    );
  }

  .ab-hero-content {
    position: relative;
    z-index: 1;
    display: flex;
    align-items: center;
    min-height: 390px;
    padding: 32px 24px;
  }

  .ab-hero-inner {
    max-width: 680px;
  }

  .ab-hero-title {
    margin: 0;
    color: #ffffff;
    font-size: clamp(34px, 5vw, 56px);
    font-weight: 800;
    line-height: 1.1;
  }

  .ab-hero-description {
    max-width: 580px;
    margin-top: 14px;
    color: #f1f5f9;
    font-size: clamp(14px, 1.4vw, 17px);
    line-height: 1.65;
  }

  .ab-hero-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    margin-top: 20px;
  }

  .ab-hero-button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-height: 42px;
    padding: 10px 18px;
    border-radius: 6px;
    font-size: 13px;
    font-weight: 700;
    text-decoration: none;
    transition: background-color 0.2s, color 0.2s;
  }

  .ab-hero-primary {
    color: #ffffff;
    background: #123b7a;
    border: 1px solid #123b7a;
  }

  .ab-hero-primary:hover {
    background: #0b2b5c;
  }

  .ab-hero-secondary {
    color: #ffffff;
    border: 1px solid #ffffff;
    background: rgba(255, 255, 255, 0.12);
  }

  .ab-hero-secondary:hover {
    color: #123b7a;
    background: #ffffff;
  }

  .ab-news {
    display: flex;
    height: 40px;
    overflow: hidden;
    background: #ffffff;
    border-bottom: 1px solid #e2e8f0;
  }

  .ab-news-label {
    display: flex;
    min-width: 78px;
    align-items: center;
    justify-content: center;
    padding: 0 12px;
    background: #12559b;
    color: #ffffff;
    font-size: 12px;
    font-weight: 700;
    text-transform: uppercase;
  }

  .ab-news-track {
    display: flex;
    min-width: max-content;
    align-items: center;
    gap: 32px;
    padding: 0 18px;
    color: #475569;
    font-size: 13px;
    animation: ab-marquee 28s linear infinite;
  }

  .ab-news-track:hover {
    animation-play-state: paused;
  }

  @keyframes ab-marquee {
    from { transform: translateX(0); }
    to { transform: translateX(-50%); }
  }

  .ab-stat-bar {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 12px;
    padding: 18px 20px;
    background: #202e68;
    color: #ffffff;
  }

  .ab-stat-item {
    text-align: center;
  }

  .ab-stat-number {
    margin: 0;
    font-size: 26px;
    font-weight: 800;
    line-height: 1.2;
  }

  .ab-stat-label {
    margin: 4px 0 0;
    color: #dbeafe;
    font-size: 12px;
  }

  .ab-section {
    padding: 36px 20px;
    background: #f7f8fa;
  }

  .ab-container {
    max-width: 1120px;
    margin: 0 auto;
  }

  .ab-section-heading {
    margin: 0;
    color: #17245f;
    font-size: clamp(24px, 2.8vw, 30px);
    font-weight: 800;
    text-align: center;
  }

  .ab-section-description {
    max-width: 600px;
    margin: 8px auto 0;
    color: #64748b;
    font-size: 13px;
    line-height: 1.65;
    text-align: center;
  }

  .ab-feature-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 18px;
    margin-top: 24px;
  }

  .ab-feature-card {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    padding: 20px;
    border: 1px solid #e2e8f0;
    border-radius: 8px;
    background: #ffffff;
    box-shadow: 0 2px 8px rgba(15, 23, 42, 0.04);
    transition: transform 0.2s, box-shadow 0.2s;
  }

  .ab-feature-card:hover {
    transform: translateY(-2px);
    box-shadow: 0 6px 16px rgba(15, 23, 42, 0.08);
  }

  .ab-feature-icon {
    display: flex;
    width: 40px;
    height: 40px;
    align-items: center;
    justify-content: center;
    border-radius: 50%;
    background: #eff6ff;
    font-size: 19px;
  }

  .ab-feature-title {
    margin: 12px 0 0;
    color: #17245f;
    font-size: 17px;
    font-weight: 700;
  }

  .ab-feature-description {
    flex: 1;
    margin: 8px 0 14px;
    color: #64748b;
    font-size: 13px;
    line-height: 1.65;
  }

  .ab-feature-link {
    color: #174a91;
    font-size: 13px;
    font-weight: 700;
    text-decoration: none;
  }

  .ab-feature-link:hover {
    text-decoration: underline;
  }

  .ab-quick-links {
    position: fixed;
    top: 50%;
    right: 0;
    z-index: 30;
    display: flex;
    flex-direction: column;
    gap: 6px;
    transform: translateY(-50%);
  }

  .ab-quick-link {
    display: flex;
    width: 50px;
    height: 46px;
    align-items: center;
    justify-content: center;
    border-radius: 24px 0 0 24px;
    color: #ffffff;
    font-size: 19px;
    text-decoration: none;
    box-shadow: 0 3px 10px rgba(0, 0, 0, 0.15);
    transition: width 0.2s;
  }

  .ab-quick-link:hover {
    width: 58px;
  }

  .ab-footer {
    min-height: 104px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 20px 16px;
    background: #202e68;
    color: #ffffff;
    text-align: center;
  }

  .ab-footer-title {
    margin: 0;
    color: #ffffff;
    font-size: 19px;
    font-weight: 800;
  }

  .ab-footer-credit {
    margin: 6px 0 0;
    color: #dbeafe;
    font-size: 13px;
  }

  @media (max-width: 900px) {
    .ab-feature-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }

  @media (max-width: 767px) {
    .ab-hero,
    .ab-hero-content {
      min-height: 330px;
    }

    .ab-hero-content {
      padding: 24px 16px;
    }

    .ab-hero-actions {
      gap: 8px;
      margin-top: 16px;
    }

    .ab-hero-button {
      flex: 1 1 auto;
      min-height: 40px;
      padding: 9px 14px;
      font-size: 12px;
    }

    .ab-stat-bar {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 14px 10px;
      padding: 16px 12px;
    }

    .ab-stat-number {
      font-size: 22px;
    }

    .ab-feature-grid {
      grid-template-columns: 1fr;
      gap: 12px;
      margin-top: 18px;
    }

    .ab-feature-card {
      padding: 16px;
    }

    .ab-quick-links {
      display: none;
    }

    .ab-section {
      padding: 28px 14px;
    }

    .ab-footer {
      min-height: 92px;
      padding: 16px 12px;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .ab-news-track {
      animation: none;
    }

    .ab-feature-card,
    .ab-quick-link,
    .ab-hero-button {
      transition: none;
    }
  }
`;

export default function Home() {
  const [stats, setStats] = React.useState(null);
  const [popupAlerts, setPopupAlerts] = React.useState([]);
  const [activePopupIndex, setActivePopupIndex] = React.useState(0);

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

    const fetchStats = async () => {
      try {
        const response = await api.get('/stats');
        if (active && response.data) {
          setStats(response.data);
        }
      } catch (error) {
        console.error('Unable to load homepage statistics:', error);
      }
    };

    fetchStats();

    return () => {
      active = false;
    };
  }, []);

  React.useEffect(() => {
    const token = localStorage.getItem('token');
    if (!user || !token) return;

    let active = true;
    api.get('/events/home-notifications')
      .then((res) => {
        if (active && Array.isArray(res.data?.data)) {
          setPopupAlerts(res.data.data);
          setActivePopupIndex(0);
        }
      })
      .catch((err) => {
        console.error('Failed to load event pop-up alerts:', err);
      });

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
    <div className="ab-home-page">
      <style>{pageStyles}</style>

      {/* POP-UP NOTIFICATION MODAL FOR MATCHING TARGETED EVENTS */}
      {currentPopup && (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 999,
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
          }}
        >
          <div
            style={{
              width: '100%',
              maxWidth: '460px',
              backgroundColor: '#ffffff',
              borderTop: '5px solid #f4c400',
              borderRadius: '8px',
              padding: '22px',
              boxShadow: '0 20px 40px rgba(0, 0, 0, 0.25)',
            }}
          >
            <div style={{ fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', color: '#174a91' }}>
              Targeted Event Alert ({activePopupIndex + 1} of {popupAlerts.length})
            </div>
            <h3 style={{ margin: '6px 0 8px', fontSize: '20px', fontWeight: 800, color: '#17245f' }}>
              {currentPopup.title}
            </h3>
            <p style={{ margin: '0 0 12px', fontSize: '13px', color: '#475569', lineHeight: 1.6 }}>
              {currentPopup.description || 'A new event or opportunity matches your profile.'}
            </p>
            <div style={{ fontSize: '12px', color: '#334155', marginBottom: '16px' }}>
              <div><strong>Date:</strong> {currentPopup.event_date} · <strong>Location:</strong> {currentPopup.location}</div>
              <div><strong>Posted By:</strong> {currentPopup.posted_by_name} ({currentPopup.posted_by_role})</div>
            </div>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button
                type="button"
                onClick={() => handleDismissPopup(currentPopup.event_id)}
                style={{
                  padding: '9px 14px',
                  borderRadius: '6px',
                  border: '1px solid #cbd5e1',
                  backgroundColor: '#f8fafc',
                  color: '#334155',
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Dismiss
              </button>
              <Link
                to="/events"
                style={{
                  padding: '9px 16px',
                  borderRadius: '6px',
                  backgroundColor: '#202e68',
                  color: '#ffffff',
                  fontSize: '12px',
                  fontWeight: 700,
                  textDecoration: 'none',
                }}
              >
                Open Events →
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* COLLEGE HEADER */}
      <header className="bg-[#b9f1fa]">
        <div className="mx-auto flex min-h-[96px] max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-10">
          <div className="flex items-center gap-3 sm:gap-4">
            <div className="flex h-16 w-36 shrink-0 items-center justify-center sm:h-20 sm:w-44">
              <img
                src="/rit-logo.png"
                alt="Rajarambapu Institute of Technology logo"
                className="max-h-full max-w-full object-contain"
              />
            </div>

            <div className="min-w-0">
              <p className="text-[11px] font-medium text-slate-600 sm:text-xs">
                Kasegaon Education Society's
              </p>
              <h1 className="text-base font-extrabold uppercase leading-tight tracking-wide text-[#17245f] sm:text-xl lg:text-2xl">
                Rajarambapu Institute of Technology
              </h1>
              <p className="mt-0.5 text-[10px] font-semibold text-slate-600 sm:text-xs">
                An Empowered Autonomous Institute
              </p>
              <p className="text-[9px] text-slate-500 sm:text-[11px]">
                Affiliated to Shivaji University, Kolhapur
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden text-right lg:block">
              <p className="text-xs text-slate-700">
                NAAC A+ Graded Empowered Autonomous Institute
              </p>
              <div className="my-1 h-px bg-slate-500/40" />
              <p className="text-[11px] font-semibold text-slate-700">
                DTE Code: EN6214, MB6214&nbsp;&nbsp; MSBTE Code: 1740
              </p>
            </div>

            {!user && (
              <Link
                to="/login"
                className="rounded-md bg-[#17245f] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#123b7a] sm:text-sm"
              >
                Login →
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* NEWS BAR */}
      <div className="ab-news">
        <div className="ab-news-label">News</div>
        <div className="flex flex-1 items-center overflow-hidden">
          <div className="ab-news-track">
            <span>📢 Welcome to the AlumniBridge platform</span>
            <span>🎓 Connect with RIT alumni and build your professional network</span>
            <span>📅 Check upcoming alumni events and activities</span>
            <span>💬 Connect with students, faculty and alumni</span>
            <span>📢 Welcome to the AlumniBridge platform</span>
            <span>🎓 Connect with RIT alumni and build your professional network</span>
            <span>📅 Check upcoming alumni events and activities</span>
            <span>💬 Connect with students, faculty and alumni</span>
          </div>
        </div>
      </div>

      {/* HERO */}
      <section className="ab-hero">
        <img
          src="/alumni.jpg"
          alt="Rajarambapu Institute of Technology campus"
          className="ab-hero-image"
        />
        <div className="ab-hero-overlay" />

        <div className="ab-hero-content">
          <div className="ab-hero-inner">
            <div className="mb-3 inline-block bg-[#f5c400] px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-[#17245f] shadow-sm">
              RIT Alumni Network
            </div>

            <h2 className="ab-hero-title">AlumniBridge</h2>

            <p className="ab-hero-description">
              Connecting RIT students, faculty and alumni to build meaningful
              relationships, share opportunities and grow together.
            </p>

            <div className="ab-hero-actions">
              {!user ? (
                <Link to="/login" className="ab-hero-button ab-hero-primary">
                  Login / Register →
                </Link>
              ) : (
                <>
                  <Link to="/alumni-directory" className="ab-hero-button ab-hero-primary">
                    Explore Alumni Directory →
                  </Link>
                  <Link to="/events" className="ab-hero-button ab-hero-secondary">
                    View Events
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* COUNT BAR: REAL DATA ONLY */}
      <section className="ab-stat-bar" aria-label="AlumniBridge statistics">
        {countItems.map((item) => {
          const value = stats?.[item.key];

          return (
            <div className="ab-stat-item" key={item.key}>
              <p className="ab-stat-number">
                {value !== undefined && value !== null ? value : '—'}
              </p>
              <p className="ab-stat-label">{item.label}</p>
            </div>
          );
        })}
      </section>

      {/* PLATFORM FEATURES */}
      <section className="ab-section">
        <div className="ab-container">
          <p className="text-center text-[11px] font-bold uppercase tracking-[0.18em] text-[#1d4f91]">
            AlumniBridge Platform
          </p>

          <h2 className="ab-section-heading mt-1">
            Connect. Inspire. Grow.
          </h2>

          <p className="ab-section-description">
            Explore opportunities, connect with alumni and participate in
            activities that strengthen the RIT community.
          </p>

          <div className="ab-feature-grid">
            <article className="ab-feature-card">
              <div className="ab-feature-icon">🔍</div>
              <h3 className="ab-feature-title">Alumni Directory</h3>
              <p className="ab-feature-description">
                Explore alumni profiles and find graduates by department,
                batch year, job role and company.
              </p>
              <Link to={user ? '/alumni-directory' : '/login'} className="ab-feature-link">
                Explore Directory →
              </Link>
            </article>

            <article className="ab-feature-card">
              <div className="ab-feature-icon">📅</div>
              <h3 className="ab-feature-title">Workshops &amp; Meetups</h3>
              <p className="ab-feature-description">
                Discover technical guest lectures, hackathons and alumni
                activities hosted by the institute.
              </p>
              <Link to={user ? '/events' : '/login'} className="ab-feature-link">
                Browse Events →
              </Link>
            </article>

            <article className="ab-feature-card">
              <div className="ab-feature-icon">💬</div>
              <h3 className="ab-feature-title">Direct Networking</h3>
              <p className="ab-feature-description">
                Connect with graduates working across industries and build
                meaningful professional networks.
              </p>
              <Link to={user ? '/messages' : '/login'} className="ab-feature-link">
                Open Messages →
              </Link>
            </article>
          </div>
        </div>
      </section>

      {/* FLOATING SHORTCUTS: ONLY SHOWN WHEN LOGGED IN */}
      {user && (
        <div className="ab-quick-links">
          <Link
            to="/alumni-directory"
            title="Alumni Directory"
            aria-label="Alumni Directory"
            className="ab-quick-link"
            style={{ background: '#56307d' }}
          >
            🎓
          </Link>

          <Link
            to="/events"
            title="Events"
            aria-label="Events"
            className="ab-quick-link"
            style={{ background: '#2375c9' }}
          >
            📅
          </Link>

          <Link
            to="/messages"
            title="Messages"
            aria-label="Messages"
            className="ab-quick-link"
            style={{ background: '#63b936' }}
          >
            💬
          </Link>
        </div>
      )}

      {/* FOOTER */}
      <footer className="ab-footer">
        <h3 className="ab-footer-title">AlumniBridge</h3>
        <p className="ab-footer-credit">
          Designed &amp; Developed by IT Department
        </p>
      </footer>
    </div>
  );
}
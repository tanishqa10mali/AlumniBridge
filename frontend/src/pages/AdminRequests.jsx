
import { useState, useEffect } from 'react';
import api from '../api';

const CSS = `
/* ===================================
   AlumniBridge - Registration Requests
   Navy Blue | Gold | White
=================================== */

.ab-requests {
  --navy: #142b55;
  --navy-light: #203e70;
  --gold: #eabf42;
  --text: #1e293b;
  --muted: #64748b;
  --border: #e2e8f0;

  min-height: 100vh;
  padding: 36px 22px;
  background: #f3f6fb;
  color: var(--text);
  font-family: Inter, "Segoe UI", Arial, sans-serif;
}

.ab-requests *,
.ab-requests *::before,
.ab-requests *::after {
  box-sizing: border-box;
}

.ab-requests .ar-container {
  max-width: 1050px;
  margin: 0 auto;
}

/* Header */
.ab-requests .ar-header {
  padding: 27px 28px;
  margin-bottom: 24px;
  background: #fff;
  border: 1px solid var(--border);
  border-top: 5px solid var(--navy);
  border-radius: 15px;
  box-shadow: 0 5px 20px rgba(20, 43, 85, .05);
}

.ab-requests .ar-header-content {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 22px;
}

.ab-requests .ar-heading-group {
  display: flex;
  align-items: flex-start;
  gap: 16px;
}

.ab-requests .ar-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 51px;
  height: 51px;
  color: var(--gold);
  background: var(--navy);
  border-radius: 12px;
  font-size: 25px;
  font-weight: 800;
}

.ab-requests .ar-eyebrow {
  display: inline-block;
  padding: 6px 10px;
  margin-bottom: 9px;
  color: var(--navy);
  background: #fff8df;
  border: 1px solid #f3df9c;
  border-radius: 20px;
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 1px;
}

.ab-requests .ar-title {
  margin: 0;
  color: var(--navy);
  font-size: 27px;
  font-weight: 800;
  letter-spacing: -.5px;
  line-height: 1.3;
}

.ab-requests .ar-subtitle {
  margin: 8px 0 0;
  color: var(--muted);
  font-size: 13px;
  line-height: 1.7;
}

.ab-requests .ar-count {
  min-width: 120px;
  padding: 15px 20px;
  text-align: center;
  background: #f8fafc;
  border: 1px solid #d9e1ed;
  border-bottom: 4px solid var(--gold);
  border-radius: 12px;
}

.ab-requests .ar-count-number {
  color: var(--navy);
  font-size: 29px;
  font-weight: 800;
  line-height: 1.2;
}

.ab-requests .ar-count-label {
  margin-top: 6px;
  color: var(--muted);
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 1.2px;
}

/* Request list */
.ab-requests .ar-list {
  display: flex;
  flex-direction: column;
  gap: 15px;
}

/* Request card */
.ab-requests .ar-card {
  position: relative;
  overflow: hidden;
  padding: 22px 24px;
  background: #fff;
  border: 1px solid var(--border);
  border-radius: 13px;
  box-shadow: 0 4px 15px rgba(20, 43, 85, .035);
  transition: border-color .2s, box-shadow .2s, transform .2s;
}

.ab-requests .ar-card::before {
  content: "";
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  width: 4px;
  background: var(--gold);
  opacity: .9;
}

.ab-requests .ar-card:hover {
  border-color: #cbd5e1;
  box-shadow: 0 8px 22px rgba(20, 43, 85, .075);
  transform: translateY(-1px);
}

.ab-requests .ar-card-content {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 20px;
}

.ab-requests .ar-user {
  display: flex;
  align-items: center;
  gap: 15px;
  min-width: 0;
  flex: 1;
}

.ab-requests .ar-avatar {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 54px;
  height: 54px;
  color: var(--gold);
  background: var(--navy);
  border: 3px solid #e8edf5;
  border-radius: 50%;
  font-size: 20px;
  font-weight: 800;
  text-transform: uppercase;
}

.ab-requests .ar-user-details {
  min-width: 0;
}

.ab-requests .ar-name {
  margin: 0 0 5px;
  color: var(--navy);
  font-size: 16px;
  font-weight: 800;
  overflow-wrap: anywhere;
}

.ab-requests .ar-email {
  margin: 0;
  color: var(--muted);
  font-size: 13px;
  overflow-wrap: anywhere;
}

.ab-requests .ar-badges {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
  margin-top: 11px;
}

.ab-requests .ar-badge {
  display: inline-block;
  padding: 5px 10px;
  border: 1px solid #e2e8f0;
  border-radius: 6px;
  color: #475569;
  background: #f8fafc;
  font-size: 11px;
  font-weight: 700;
}

.ab-requests .ar-department {
  color: var(--navy);
  background: #eef2f8;
  border-color: #dce5f1;
}

.ab-requests .ar-actions {
  display: flex;
  align-items: center;
  gap: 9px;
  flex-shrink: 0;
}

.ab-requests .ar-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  min-height: 41px;
  padding: 10px 15px;
  border: 1px solid transparent;
  border-radius: 8px;
  font-size: 12px;
  font-weight: 800;
  transition: background .2s, border-color .2s, transform .2s;
}

.ab-requests .ar-button:hover:not(:disabled) {
  transform: translateY(-1px);
}

.ab-requests .ar-approve {
  color: #fff;
  background: var(--navy);
  border-color: var(--navy);
  border-bottom: 3px solid var(--gold);
}

.ab-requests .ar-approve:hover:not(:disabled) {
  background: var(--navy-light);
}

.ab-requests .ar-reject {
  color: #b42318;
  background: #fff;
  border-color: #fecaca;
}

.ab-requests .ar-reject:hover:not(:disabled) {
  background: #fff1f2;
  border-color: #fda4af;
}

/* Loading state */
.ab-requests .ar-state {
  padding: 62px 22px;
  text-align: center;
  background: #fff;
  border: 1px solid var(--border);
  border-radius: 14px;
  box-shadow: 0 5px 20px rgba(20, 43, 85, .04);
}

.ab-requests .ar-spinner {
  width: 40px;
  height: 40px;
  margin: 0 auto 18px;
  border: 4px solid #e2e8f0;
  border-top-color: var(--gold);
  border-right-color: var(--navy);
  border-radius: 50%;
  animation: ar-spin .8s linear infinite;
}

@keyframes ar-spin {
  to { transform: rotate(360deg); }
}

/* Empty state */
.ab-requests .ar-empty-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 68px;
  height: 68px;
  margin: 0 auto 18px;
  color: var(--gold);
  background: var(--navy);
  border: 4px solid #e8edf5;
  border-radius: 50%;
  font-size: 29px;
  font-weight: 800;
}

.ab-requests .ar-state-title {
  margin: 0 0 9px;
  color: var(--navy);
  font-size: 20px;
  font-weight: 800;
}

.ab-requests .ar-state-text {
  max-width: 480px;
  margin: 0 auto;
  color: var(--muted);
  font-size: 13px;
  line-height: 1.8;
}

/* Footer */
.ab-requests .ar-footer {
  margin-top: 25px;
  padding: 18px 10px 0;
  color: var(--muted);
  font-size: 12px;
  line-height: 1.8;
  text-align: center;
}

/* Keyboard accessibility */
.ab-requests button:focus-visible {
  outline: 3px solid var(--gold);
  outline-offset: 3px;
}

/* Responsive design */
@media (max-width: 700px) {
  .ab-requests {
    padding: 20px 12px;
  }

  .ab-requests .ar-header {
    padding: 20px 16px;
  }

  .ab-requests .ar-header-content {
    align-items: flex-start;
  }

  .ab-requests .ar-heading-group {
    gap: 11px;
  }

  .ab-requests .ar-icon {
    width: 43px;
    height: 43px;
    font-size: 21px;
  }

  .ab-requests .ar-title {
    font-size: 22px;
  }

  .ab-requests .ar-count {
    width: 100%;
    min-width: 0;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 12px 16px;
    text-align: left;
  }

  .ab-requests .ar-count-number {
    font-size: 24px;
  }

  .ab-requests .ar-count-label {
    margin-top: 0;
  }

  .ab-requests .ar-card {
    padding: 19px 16px 19px 19px;
  }

  .ab-requests .ar-card-content {
    align-items: stretch;
    flex-direction: column;
    gap: 19px;
  }

  .ab-requests .ar-user {
    align-items: flex-start;
  }

  .ab-requests .ar-avatar {
    width: 45px;
    height: 45px;
    font-size: 17px;
  }

  .ab-requests .ar-actions {
    display: grid;
    grid-template-columns: 1fr 1fr;
    width: 100%;
  }

  .ab-requests .ar-button {
    padding: 11px 8px;
  }

  .ab-requests .ar-state {
    padding: 48px 17px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .ab-requests *,
  .ab-requests *::before,
  .ab-requests *::after {
    animation-duration: .01ms !important;
    transition-duration: .01ms !important;
  }
}
`;

export default function AdminRequests() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Fetch pending alumni registrations from backend
    api.get('/admin/pending-alumni')
      .then(res => setRequests(res.data))
      .catch(err => console.error('Error fetching requests', err))
      .finally(() => setLoading(false));
  }, []);

  const handleAction = async (id, status) => {
    try {
      if (status === 'Approved') {
        await api.post(`/admin/approve-alumni/${id}`);
        alert('Alumni request approved! Credentials sent via email.');
      } else {
        await api.post(`/admin/reject-alumni/${id}`);
        alert('Alumni request rejected.');
      }

      setRequests(prev =>
        prev.filter(req => req.request_id !== id)
      );
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to process request.');
    }
  };

  return (
    <div className="ab-requests">
      <style>{CSS}</style>

      <div className="ar-container">

        {/* HEADER */}
        <header className="ar-header">
          <div className="ar-header-content">

            <div className="ar-heading-group">
              <div className="ar-icon" aria-hidden="true">
                A
              </div>

              <div>
                <div className="ar-eyebrow">
                  ALUMNI MANAGEMENT
                </div>

                <h1 className="ar-title">
                  Registration Requests
                </h1>

                <p className="ar-subtitle">
                  Review and manage pending alumni registration requests.
                </p>
              </div>
            </div>

            {/* Live pending count */}
            <div className="ar-count" aria-live="polite">
              <div className="ar-count-number">
                {requests.length}
              </div>
              <div className="ar-count-label">
                PENDING REQUESTS
              </div>
            </div>

          </div>
        </header>

        {/* LOADING STATE */}
        {loading ? (
          <div
            className="ar-state"
            role="status"
            aria-label="Loading requests"
          >
            <div className="ar-spinner" />

            <p className="ar-state-text">
              Loading registration requests...
            </p>
          </div>

        ) : requests.length === 0 ? (

          /* EMPTY STATE */
          <div className="ar-state">
            <div className="ar-empty-icon" aria-hidden="true">
              ✓
            </div>

            <h2 className="ar-state-title">
              No Pending Requests
            </h2>

            <p className="ar-state-text">
              There are currently no alumni registration requests
              waiting for approval. New registrations will appear here
              when they are submitted.
            </p>
          </div>

        ) : (

          /* REQUEST CARDS */
          <div className="ar-list">

            {requests.map(req => (
              <article
                key={req.request_id}
                className="ar-card"
              >
                <div className="ar-card-content">

                  {/* ALUMNI INFORMATION */}
                  <div className="ar-user">

                    <div className="ar-avatar" aria-hidden="true">
                      {req.full_name
                        ? req.full_name.charAt(0).toUpperCase()
                        : 'A'}
                    </div>

                    <div className="ar-user-details">

                      <h3 className="ar-name">
                        {req.full_name}
                      </h3>

                      <p className="ar-email">
                        {req.email}
                      </p>

                      <div className="ar-badges">
                        <span className="ar-badge">
                          Batch {req.batch_year}
                        </span>

                        <span className="ar-badge ar-department">
                          {req.department}
                        </span>
                      </div>

                    </div>
                  </div>

                  {/* APPROVE / REJECT */}
                  <div className="ar-actions">

                    <button
                      type="button"
                      onClick={() =>
                        handleAction(req.request_id, 'Approved')
                      }
                      className="ar-button ar-approve"
                    >
                      <span aria-hidden="true">✓</span>
                      Approve
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        handleAction(req.request_id, 'Rejected')
                      }
                      className="ar-button ar-reject"
                    >
                      <span aria-hidden="true">✕</span>
                      Reject
                    </button>

                  </div>

                </div>
              </article>
            ))}

          </div>
        )}

        {/* FOOTER */}
        <footer className="ar-footer">
          AlumniBridge · Rajarambapu Institute of Technology
          <br />
          Connecting Students, Alumni and Faculty
        </footer>

      </div>
    </div>
  );
}

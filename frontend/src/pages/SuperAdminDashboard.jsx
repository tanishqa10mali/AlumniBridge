import React, { useState, useEffect } from 'react';
import api from '../api';

const DEPARTMENTS = [
  { code: 'CSE', label: 'CSE – Computer Science and Engineering' },
  { code: 'CSIT', label: 'CSIT – Computer Science and Information Technology' },
  {
    code: 'CSE (AI & ML)',
    label: 'CSE (AI & ML) – Computer Science and Engineering (Artificial Intelligence and Machine Learning)'
  },
  { code: 'E&TC', label: 'E&TC – Electronics and Telecommunication Engineering' },
  { code: 'Mechanical', label: 'Mechanical – Mechanical Engineering' },
  { code: 'Mechatronics', label: 'Mechatronics – Mechatronics Engineering' },
  { code: 'Electrical', label: 'Electrical – Electrical Engineering' },
  { code: 'Robotics', label: 'Robotics – Robotics and Automation Engineering' },
  { code: 'Civil', label: 'Civil – Civil Engineering' },
];

const CSS = `
* {
  box-sizing: border-box;
}

.sa-page {
  min-height: calc(100vh - 60px);
  background: #f4f6fa;
  padding: 30px 22px 45px;
  color: #26314a;
  font-family: Arial, Helvetica, sans-serif;
}

.sa-container {
  max-width: 1180px;
  margin: 0 auto;
}

.sa-accent {
  height: 5px;
  background: #f4c400;
}

.sa-header {
  background: #202f68;
  color: white;
  padding: 28px 30px;
  box-shadow: 0 4px 12px rgba(22, 37, 79, .12);
}

.sa-eyebrow {
  color: #f4c400;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 1.6px;
  text-transform: uppercase;
  margin-bottom: 8px;
}

.sa-header h1 {
  margin: 0;
  font-size: 28px;
  font-weight: 750;
}

.sa-header p {
  color: #dce3f3;
  margin: 8px 0 0;
  font-size: 13px;
  line-height: 1.6;
}

.sa-stats {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
  margin: 22px 0;
}

.sa-stat {
  background: white;
  border: 1px solid #e1e6ef;
  border-left: 4px solid #f4c400;
  padding: 17px 20px;
  box-shadow: 0 3px 10px rgba(30, 45, 80, .035);
}

.sa-stat-label {
  font-size: 11px;
  color: #778197;
  text-transform: uppercase;
  letter-spacing: .6px;
  font-weight: 700;
}

.sa-stat-number {
  font-size: 25px;
  font-weight: 800;
  color: #202f68;
  margin-top: 7px;
}

.sa-grid {
  display: grid;
  grid-template-columns: minmax(0, .92fr) minmax(0, 1.08fr);
  gap: 22px;
  align-items: start;
}

.sa-card {
  background: white;
  border: 1px solid #e0e5ee;
  box-shadow: 0 4px 14px rgba(30, 45, 80, .045);
  min-width: 0;
}

.sa-card-head {
  padding: 19px 22px;
  border-bottom: 1px solid #e8ebf1;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}

.sa-card-head h2 {
  margin: 0;
  font-size: 17px;
  color: #202f68;
  font-weight: 750;
}

.sa-card-body {
  padding: 22px;
}

.sa-label {
  display: block;
  font-size: 12px;
  font-weight: 700;
  color: #46516a;
  margin-bottom: 7px;
}

.sa-field {
  margin-bottom: 17px;
}

.sa-input,
.sa-select {
  width: 100%;
  padding: 11px 12px;
  border: 1px solid #d6dce7;
  background: #fff;
  border-radius: 4px;
  color: #25304a;
  font-size: 13px;
  outline: none;
  font-family: inherit;
}

.sa-input:focus,
.sa-select:focus {
  border-color: #202f68;
  box-shadow: 0 0 0 3px rgba(32, 47, 104, .09);
}

.sa-help {
  font-size: 11px;
  color: #8790a1;
  margin-top: 6px;
  line-height: 1.5;
}

.sa-btn {
  border: 0;
  border-radius: 4px;
  padding: 11px 15px;
  font-size: 12px;
  font-weight: 750;
  cursor: pointer;
  transition: background .2s, opacity .2s;
}

.sa-btn:disabled {
  opacity: .55;
  cursor: not-allowed;
}

.sa-btn-primary {
  background: #202f68;
  color: #fff;
  width: 100%;
}

.sa-btn-primary:hover:not(:disabled) {
  background: #17244f;
}

.sa-btn-remove {
  background: #fff1f0;
  color: #b42318;
  border: 1px solid #f2d1ce;
  flex-shrink: 0;
}

.sa-btn-remove:hover:not(:disabled) {
  background: #b42318;
  color: #fff;
}

.sa-alert {
  padding: 12px 14px;
  margin-bottom: 17px;
  font-size: 12px;
  line-height: 1.6;
  border-radius: 4px;
  overflow-wrap: anywhere;
}

.sa-success {
  background: #edf9f0;
  color: #216b39;
  border: 1px solid #c8e9d0;
}

.sa-error {
  background: #fff1f0;
  color: #b42318;
  border: 1px solid #f1cfcb;
}

.sa-warning {
  margin-top: 9px;
  padding: 11px;
  background: #fff8e6;
  border: 1px solid #f3dfa3;
  color: #805b00;
  border-radius: 4px;
  font-size: 11px;
  line-height: 1.5;
  overflow-wrap: anywhere;
}

.sa-admin-list {
  display: flex;
  flex-direction: column;
  gap: 11px;
}

.sa-admin {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px;
  border: 1px solid #e2e7ef;
  background: #fbfcfe;
  border-radius: 5px;
}

.sa-person {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.sa-avatar {
  flex: 0 0 42px;
  height: 42px;
  width: 42px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #202f68;
  color: #f4c400;
  font-size: 13px;
  font-weight: 800;
}

.sa-person-info {
  min-width: 0;
}

.sa-person-name {
  font-size: 13px;
  font-weight: 750;
  color: #27334e;
  overflow-wrap: anywhere;
}

.sa-person-email {
  margin-top: 4px;
  color: #7c8596;
  font-size: 11px;
  overflow-wrap: anywhere;
}

.sa-dept-tag {
  display: inline-block;
  margin-top: 7px;
  padding: 4px 7px;
  border-radius: 3px;
  background: #edf1f8;
  color: #202f68;
  font-size: 10px;
  font-weight: 750;
}

.sa-history-group {
  margin-bottom: 20px;
}

.sa-history-title {
  margin: 0 0 9px;
  font-size: 11px;
  color: #788299;
  font-weight: 800;
  letter-spacing: 1px;
  text-transform: uppercase;
}

.sa-history-item {
  padding: 12px;
  border: 1px solid #e5e9f0;
  margin-bottom: 8px;
  background: #fbfcfe;
}

.sa-muted {
  font-size: 12px;
  line-height: 1.7;
  color: #7d8798;
}

.sa-empty {
  padding: 30px 15px;
  text-align: center;
  color: #7d8798;
  font-size: 12px;
  line-height: 1.8;
}

.sa-empty-icon {
  font-size: 25px;
  margin-bottom: 7px;
}

.sa-count {
  background: #fff3b5;
  color: #202f68;
  border-radius: 20px;
  padding: 5px 10px;
  font-size: 11px;
  font-weight: 800;
  white-space: nowrap;
}

.sa-link {
  padding: 5px 0;
  border: 0;
  background: none;
  color: #202f68;
  font-size: 11px;
  font-weight: 700;
  cursor: pointer;
  text-decoration: underline;
  flex-shrink: 0;
}

@media (max-width: 850px) {
  .sa-grid {
    grid-template-columns: 1fr;
  }

  .sa-stats {
    gap: 10px;
  }
}

@media (max-width: 520px) {
  .sa-page {
    padding: 16px 11px 30px;
  }

  .sa-header {
    padding: 22px 18px;
  }

  .sa-header h1 {
    font-size: 23px;
  }

  .sa-card-head,
  .sa-card-body {
    padding: 16px;
  }

  .sa-stats {
    grid-template-columns: 1fr;
  }

  .sa-stat {
    padding: 13px 16px;
  }

  .sa-admin {
    align-items: flex-start;
    flex-direction: column;
  }

  .sa-btn-remove {
    width: 100%;
  }
}
`;

export default function SuperAdminDashboard() {
  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    new_password: '',
    target_department: 'CSE',
  });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // Live duplicate-email check
  const [emailCheck, setEmailCheck] = useState(null);
  const [checkingEmail, setCheckingEmail] = useState(false);

  // Active admins list
  const [admins, setAdmins] = useState([]);
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState('');
  const [removingId, setRemovingId] = useState(null);

  // History panel
  const [showHistory, setShowHistory] = useState(false);
  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState('');

  useEffect(() => {
    fetchDeptAdmins();
  }, []);

  const fetchDeptAdmins = async () => {
    setListLoading(true);
    setListError('');
    try {
      const res = await api.get('/admins/dept-admins');
      setAdmins(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setListError(err.response?.data?.error || 'Failed to load Department Admins.');
    } finally {
      setListLoading(false);
    }
  };

  const fetchHistory = async () => {
    setHistoryLoading(true);
    setHistoryError('');
    try {
      const res = await api.get('/admins/dept-admin-history');
      setHistory(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setHistoryError(err.response?.data?.error || 'Failed to load history.');
    } finally {
      setHistoryLoading(false);
    }
  };

  const toggleHistory = () => {
    const next = !showHistory;
    setShowHistory(next);
    if (next && history.length === 0) fetchHistory();
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    if (name === 'email') setEmailCheck(null);
  };

  const handleEmailBlur = async () => {
    const email = formData.email.trim();
    if (!email) {
      setEmailCheck(null);
      return;
    }

    setCheckingEmail(true);
    try {
      const res = await api.get(`/admins/check-email/${encodeURIComponent(email)}`);
      setEmailCheck(res.data);
    } catch (err) {
      setEmailCheck(null);
    } finally {
      setCheckingEmail(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');

    if (checkingEmail) {
      setError('Please wait while the email availability check finishes.');
      return;
    }

    if (emailCheck?.exists) {
      setError(
        'This email is already registered as an admin. Choose a different email or remove the existing admin first.'
      );
      return;
    }

    const payload = {
      ...formData,
      full_name: formData.full_name.trim(),
      email: formData.email.trim(),
    };

    try {
      const res = await api.post('/admins/create-dept-admin', payload);
      setMessage(res.data?.message || 'Department Admin registered successfully.');
      setFormData({
        full_name: '',
        email: '',
        new_password: '',
        target_department: 'CSE',
      });
      setEmailCheck(null);
      await fetchDeptAdmins();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to register department admin.');
    }
  };

  const handleRemove = async (adminId, adminName) => {
    const confirmed = window.confirm(
      `Remove ${adminName || 'this admin'}? They'll be moved to history, not permanently deleted.`
    );
    if (!confirmed) return;

    setRemovingId(adminId);
    try {
      await api.delete(`/admins/dept-admin/${adminId}`);
      setAdmins((prev) => prev.filter((admin) => admin.admin_id !== adminId));
      setHistory([]);
      setHistoryError('');
      if (showHistory) {
        await fetchHistory();
      }
    } catch (err) {
      window.alert(err.response?.data?.error || 'Failed to remove admin.');
    } finally {
      setRemovingId(null);
    }
  };

  const historyByDept = history.reduce((acc, row) => {
    const department = row.department || 'Unknown';
    if (!acc[department]) {
      acc[department] = [];
    }
    acc[department].push(row);
    return acc;
  }, {});

  return (
    <div className="sa-page">
      <style>{CSS}</style>

      <div className="sa-container">
        <div className="sa-accent" />

        <header className="sa-header">
          <div className="sa-eyebrow">
            AlumniBridge · Administration
          </div>
          <h1>Super Admin Dashboard</h1>
          <p>
            Register, organize and manage department administrators.
          </p>
        </header>

        <div className="sa-stats">
          <div className="sa-stat">
            <div className="sa-stat-label">
              Active department admins
            </div>
            <div className="sa-stat-number">
              {listLoading ? '—' : admins.length}
            </div>
          </div>

          <div className="sa-stat">
            <div className="sa-stat-label">
              Departments available
            </div>
            <div className="sa-stat-number">
              {DEPARTMENTS.length}
            </div>
          </div>

          <div className="sa-stat">
            <div className="sa-stat-label">
              Removed admin records
            </div>
            <div className="sa-stat-number">
              {history.length || '—'}
            </div>
          </div>
        </div>

        <div className="sa-grid">
          <section className="sa-card">
            <div className="sa-card-head">
              <h2>Register Department Admin</h2>
              <span className="sa-count">NEW ADMIN</span>
            </div>

            <div className="sa-card-body">
              {message && (
                <div className="sa-alert sa-success" role="status">
                  {message}
                </div>
              )}

              {error && (
                <div className="sa-alert sa-error" role="alert">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit}>
                <div className="sa-field">
                  <label className="sa-label" htmlFor="sa-full-name">
                    Full Name
                  </label>
                  <input
                    id="sa-full-name"
                    className="sa-input"
                    type="text"
                    name="full_name"
                    autoComplete="name"
                    required
                    value={formData.full_name}
                    onChange={handleChange}
                    placeholder="Enter full name"
                  />
                </div>

                <div className="sa-field">
                  <label className="sa-label" htmlFor="sa-email">
                    Email / Login Username
                  </label>
                  <input
                    id="sa-email"
                    className="sa-input"
                    type="email"
                    name="email"
                    autoComplete="email"
                    required
                    value={formData.email}
                    onChange={handleChange}
                    onBlur={handleEmailBlur}
                    placeholder="admin@example.com"
                  />

                  {checkingEmail && (
                    <p className="sa-help">
                      Checking email availability...
                    </p>
                  )}

                  {emailCheck?.exists && (
                    <div className="sa-warning">
                      Already registered:{' '}
                      <strong>
                        {emailCheck.admin?.full_name || 'Existing admin'}
                      </strong>{' '}
                      ({emailCheck.admin?.role || 'Admin'}
                      {emailCheck.admin?.department
                        ? `, ${emailCheck.admin.department}`
                        : ''}
                      ). Please choose another email.
                    </div>
                  )}

                  {emailCheck && !emailCheck.exists && (
                    <p className="sa-help">
                      ✓ This email is available.
                    </p>
                  )}
                </div>

                <div className="sa-field">
                  <label className="sa-label" htmlFor="sa-department">
                    Department
                  </label>
                  <select
                    id="sa-department"
                    className="sa-select"
                    name="target_department"
                    value={formData.target_department}
                    onChange={handleChange}
                  >
                    {DEPARTMENTS.map((department) => (
                      <option key={department.code} value={department.code}>
                        {department.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sa-field">
                  <label className="sa-label" htmlFor="sa-password">
                    Temporary Password
                  </label>
                  <input
                    id="sa-password"
                    className="sa-input"
                    type="password"
                    name="new_password"
                    autoComplete="new-password"
                    required
                    minLength={8}
                    value={formData.new_password}
                    onChange={handleChange}
                    placeholder="Set a temporary password"
                  />
                  <p className="sa-help">
                    This will be emailed to them along with their username (email).
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={emailCheck?.exists || checkingEmail}
                  className="sa-btn sa-btn-primary"
                >
                  Register Department Admin
                </button>
              </form>
            </div>
          </section>

          <section className="sa-card">
            <div className="sa-card-head">
              <h2>
                {showHistory ? 'Removal History' : 'Department Admins'}
              </h2>

              <button
                type="button"
                className="sa-link"
                onClick={toggleHistory}
              >
                {showHistory ? '← Active Admins' : 'View History →'}
              </button>
            </div>

            <div className="sa-card-body">
              {!showHistory ? (
                <>
                  {listLoading && (
                    <div className="sa-empty">
                      Loading department administrators...
                    </div>
                  )}

                  {listError && (
                    <div className="sa-alert sa-error">
                      {listError}
                      <button
                        type="button"
                        className="sa-link"
                        onClick={fetchDeptAdmins}
                      >
                        Retry
                      </button>
                    </div>
                  )}

                  {!listLoading && !listError && admins.length === 0 && (
                    <div className="sa-empty">
                      <div className="sa-empty-icon">♙</div>
                      No department administrators registered yet.
                    </div>
                  )}

                  {!listLoading && !listError && admins.length > 0 && (
                    <div className="sa-admin-list">
                      {admins.map((admin) => {
                        const displayName =
                          admin.full_name ||
                          admin.email ||
                          admin.admin_username ||
                          'Admin';

                        const initials = displayName
                          .trim()
                          .split(/\s+/)
                          .slice(0, 2)
                          .map((word) => word[0]?.toUpperCase() || '')
                          .join('');

                        return (
                          <div key={admin.admin_id} className="sa-admin">
                            <div className="sa-person">
                              <div className="sa-avatar">
                                {initials}
                              </div>

                              <div className="sa-person-info">
                                <div className="sa-person-name">
                                  {admin.full_name || '(no name on file)'}
                                </div>

                                <div className="sa-person-email">
                                  {admin.email ||
                                    admin.admin_username ||
                                    'No email available'}
                                </div>

                                <span className="sa-dept-tag">
                                  {admin.department || 'Department not set'}
                                </span>
                              </div>
                            </div>

                            <button
                              type="button"
                              className="sa-btn sa-btn-remove"
                              onClick={() =>
                                handleRemove(admin.admin_id, admin.full_name)
                              }
                              disabled={removingId === admin.admin_id}
                            >
                              {removingId === admin.admin_id
                                ? 'Removing…'
                                : 'Remove'}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              ) : (
                <>
                  {historyLoading && (
                    <div className="sa-empty">
                      Loading removal history...
                    </div>
                  )}

                  {historyError && (
                    <div className="sa-alert sa-error">
                      {historyError}
                      <button
                        type="button"
                        className="sa-link"
                        onClick={fetchHistory}
                      >
                        Retry
                      </button>
                    </div>
                  )}

                  {!historyLoading &&
                    !historyError &&
                    history.length === 0 && (
                      <div className="sa-empty">
                        <div className="sa-empty-icon">◷</div>
                        No removed administrators on record yet.
                      </div>
                    )}

                  {!historyLoading &&
                    !historyError &&
                    Object.entries(historyByDept).map(([department, rows]) => (
                      <div key={department} className="sa-history-group">
                        <h3 className="sa-history-title">
                          {department}
                        </h3>

                        {rows.map((row, index) => (
                          <div
                            key={row.history_id ?? `${row.email}-${index}`}
                            className="sa-history-item"
                          >
                            <div className="sa-person-name">
                              {row.full_name || '(no name on file)'}
                            </div>

                            <div className="sa-person-email">
                              {row.email || 'No email available'}
                            </div>

                            <div className="sa-help">
                              Removed{' '}
                              {row.removed_at
                                ? new Date(row.removed_at).toLocaleDateString(
                                    'en-IN',
                                    {
                                      year: 'numeric',
                                      month: 'short',
                                      day: 'numeric',
                                    }
                                  )
                                : 'date unavailable'}
                            </div>
                          </div>
                        ))}
                      </div>
                    ))}
                </>
              )}
            </div>
          </section>
        </div>

        <p
          className="sa-muted"
          style={{ textAlign: 'center', marginTop: 22 }}
        >
          AlumniBridge · Department administration and access management
        </p>
      </div>
    </div>
  );
}
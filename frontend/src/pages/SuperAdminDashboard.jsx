import React, { useState, useEffect } from 'react';
import api from '../api';

const DEPARTMENTS = [
  { code: 'CSE', label: 'CSE – Computer Science and Engineering' },
  { code: 'CSIT', label: 'CSIT – Computer Science and Information Technology' },
  { code: 'CSE (AI & ML)', label: 'CSE (AI & ML) – Computer Science and Engineering (Artificial Intelligence and Machine Learning)' },
  { code: 'E&TC', label: 'E&TC – Electronics and Telecommunication Engineering' },
  { code: 'Mechanical', label: 'Mechanical – Mechanical Engineering' },
  { code: 'Mechatronics', label: 'Mechatronics – Mechatronics Engineering' },
  { code: 'Electrical', label: 'Electrical – Electrical Engineering' },
  { code: 'Robotics', label: 'Robotics – Robotics and Automation Engineering' },
  { code: 'Civil', label: 'Civil – Civil Engineering' },
];

export default function SuperAdminDashboard() {
  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    new_password: '',
    target_department: 'CSE'
  });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // Live duplicate-email check
  const [emailCheck, setEmailCheck] = useState(null); // { exists, admin } | null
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
      setAdmins(res.data);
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
      setHistory(res.data);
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
    setFormData({ ...formData, [e.target.name]: e.target.value });
    if (e.target.name === 'email') setEmailCheck(null); // reset check while they're still typing
  };

  const handleEmailBlur = async () => {
    if (!formData.email) return;
    setCheckingEmail(true);
    try {
      const res = await api.get(`/admins/check-email/${encodeURIComponent(formData.email)}`);
      setEmailCheck(res.data);
    } catch (err) {
      // Non-fatal -- the submit itself still guards against duplicates server-side
      setEmailCheck(null);
    } finally {
      setCheckingEmail(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');

    if (emailCheck?.exists) {
      setError('This email is already registered as an admin. Choose a different email or remove the existing admin first.');
      return;
    }

    try {
      const res = await api.post('/admins/create-dept-admin', formData);
      setMessage(res.data.message);
      setFormData({ full_name: '', email: '', new_password: '', target_department: 'CSE' });
      setEmailCheck(null);
      fetchDeptAdmins();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to register department admin.');
    }
  };

  const handleRemove = async (adminId, adminName) => {
    if (!window.confirm(`Remove ${adminName || 'this admin'}? They'll be moved to history, not permanently deleted.`)) return;
    setRemovingId(adminId);
    try {
      await api.delete(`/admins/dept-admin/${adminId}`);
      setAdmins(admins.filter(a => a.admin_id !== adminId));
      setHistory([]); // force a refresh next time history is opened
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to remove admin.');
    } finally {
      setRemovingId(null);
    }
  };

  // Group history rows by department for display
  const historyByDept = history.reduce((acc, row) => {
    const key = row.department || 'Unknown';
    if (!acc[key]) acc[key] = [];
    acc[key].push(row);
    return acc;
  }, {});

  return (
    <div className="p-8 text-slate-100 min-h-screen bg-slate-950">
      <h1 className="text-3xl font-bold mb-2">Super Admin Dashboard</h1>
      <p className="mb-8 text-slate-400">Register and manage Department Admins here.</p>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">

        {/* --- REGISTRATION FORM --- */}
        <div className="max-w-md bg-slate-900 p-6 rounded-xl border border-slate-800">
          <h2 className="text-xl mb-4 font-semibold text-purple-400">Register Dept Admin</h2>

          {message && <div className="mb-4 p-3 bg-green-900/50 text-green-400 rounded text-sm">{message}</div>}
          {error && <div className="mb-4 p-3 bg-red-900/50 text-red-400 rounded text-sm">{error}</div>}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block mb-1 text-sm text-slate-400">Full Name</label>
              <input type="text" name="full_name" required value={formData.full_name} onChange={handleChange} className="w-full p-2 rounded bg-slate-800 border border-slate-700 text-white" />
            </div>

            <div>
              <label className="block mb-1 text-sm text-slate-400">Email (this will be their login username)</label>
              <input
                type="email" name="email" required value={formData.email}
                onChange={handleChange} onBlur={handleEmailBlur}
                className="w-full p-2 rounded bg-slate-800 border border-slate-700 text-white"
              />
              {checkingEmail && <p className="mt-1 text-xs text-slate-500">Checking...</p>}
              {emailCheck?.exists && (
                <div className="mt-2 p-3 bg-amber-900/30 border border-amber-700/50 rounded text-xs text-amber-300">
                  Already registered: <strong>{emailCheck.admin.full_name}</strong> ({emailCheck.admin.role}
                  {emailCheck.admin.department ? `, ${emailCheck.admin.department}` : ''}). Choose a different email.
                </div>
              )}
            </div>

            <div>
              <label className="block mb-1 text-sm text-slate-400">Department</label>
              <select name="target_department" value={formData.target_department} onChange={handleChange} className="w-full p-2 rounded bg-slate-800 border border-slate-700 text-white">
                {DEPARTMENTS.map(d => <option key={d.code} value={d.code}>{d.label}</option>)}
              </select>
            </div>

            <div>
              <label className="block mb-1 text-sm text-slate-400">Temporary Password</label>
              <input type="password" name="new_password" required value={formData.new_password} onChange={handleChange} className="w-full p-2 rounded bg-slate-800 border border-slate-700 text-white" />
              <p className="mt-1 text-xs text-slate-500">This will be emailed to them along with their username (email).</p>
            </div>

            <button
              type="submit"
              disabled={emailCheck?.exists}
              className="w-full py-2 bg-purple-600 hover:bg-purple-700 rounded text-white font-bold disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Register Admin
            </button>
          </form>
        </div>

        {/* --- ACTIVE ADMINS + HISTORY --- */}
        <div className="bg-slate-900 p-6 rounded-xl border border-slate-800">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-purple-400">Department Admins</h2>
            <button onClick={toggleHistory} className="text-xs text-slate-400 hover:text-white underline">
              {showHistory ? 'Hide History' : 'View Removal History'}
            </button>
          </div>

          {!showHistory ? (
            <>
              {listLoading && <p className="text-slate-500 text-sm">Loading...</p>}
              {listError && <p className="text-red-400 text-sm">{listError}</p>}
              {!listLoading && !listError && admins.length === 0 && (
                <p className="text-slate-500 text-sm">No Department Admins registered yet.</p>
              )}
              {!listLoading && admins.length > 0 && (
                <div className="space-y-3">
                  {admins.map(admin => (
                    <div key={admin.admin_id} className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950 p-4">
                      <div>
                        <p className="font-semibold text-white text-sm">{admin.full_name || '(no name on file)'}</p>
                        <p className="text-xs text-slate-400">{admin.email || admin.admin_username}</p>
                        <p className="text-xs text-slate-500 mt-1">
                          <span className="text-purple-400">{admin.department}</span>
                        </p>
                      </div>
                      <button
                        onClick={() => handleRemove(admin.admin_id, admin.full_name)}
                        disabled={removingId === admin.admin_id}
                        className="rounded-lg bg-red-600/20 px-3 py-1.5 text-xs font-semibold text-red-400 hover:bg-red-600 hover:text-white transition disabled:opacity-50"
                      >
                        {removingId === admin.admin_id ? 'Removing...' : 'Remove'}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <>
              {historyLoading && <p className="text-slate-500 text-sm">Loading history...</p>}
              {historyError && <p className="text-red-400 text-sm">{historyError}</p>}
              {!historyLoading && !historyError && history.length === 0 && (
                <p className="text-slate-500 text-sm">No removed admins on record yet.</p>
              )}
              {!historyLoading && Object.keys(historyByDept).length > 0 && (
                <div className="space-y-5">
                  {Object.entries(historyByDept).map(([dept, rows]) => (
                    <div key={dept}>
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">{dept}</p>
                      <div className="space-y-2">
                        {rows.map(row => (
                          <div key={row.history_id} className="rounded-lg border border-slate-800 bg-slate-950 p-3">
                            <p className="text-sm text-slate-300">{row.full_name}</p>
                            <p className="text-xs text-slate-500">{row.email}</p>
                            <p className="text-xs text-slate-600 mt-1">Removed {new Date(row.removed_at).toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' })}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>

      </div>
    </div>
  );
}
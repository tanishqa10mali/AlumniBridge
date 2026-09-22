import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';

// Matches the backend regex exactly:
// /^(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/
const PASSWORD_REGEX = /^(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;

export default function ChangePassword() {
  const navigate = useNavigate();
  const storedUser = JSON.parse(localStorage.getItem('user') || '{}');
  const username = storedUser.username;

  const [step, setStep] = useState(1); // 1 = password change, 2 = profile update

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [profile, setProfile] = useState({
    native_place: '', current_company: '', past_company: '',
    job_title: '', job_field: '', experience_years: '', expertise: '',
    location: '', linkedin_url: '', phone_number: '', profile_picture_url: ''
  });

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Guard: if there's no logged-in user in localStorage, send them back to login
  if (!username) {
    navigate('/login', { replace: true });
    return null;
  }

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!PASSWORD_REGEX.test(newPassword)) {
      setError('Password must be at least 8 characters long, with 1 uppercase letter, 1 number, and 1 special character (@$!%*?&).');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      await api.post('/auth/change-password', { username, newPassword });
      setStep(2);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update password.');
    } finally {
      setLoading(false);
    }
  };

  const handleProfileChange = (e) => {
    setProfile({ ...profile, [e.target.name]: e.target.value });
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await api.put('/alumni/update-profile', { username, ...profile });
      navigate('/home');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update profile.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-slate-950 p-4 font-sans text-slate-100 overflow-hidden">
      <div className="absolute -left-20 -top-20 h-96 w-96 rounded-full bg-blue-600/20 blur-3xl"></div>
      <div className="absolute -right-20 -bottom-20 h-96 w-96 rounded-full bg-indigo-600/20 blur-3xl"></div>

      <div className="relative w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-900/80 p-8 shadow-2xl backdrop-blur-xl">

        <div className="mb-6 text-center">
          <h1 className="text-2xl font-extrabold tracking-tight text-white">
            {step === 1 ? 'Set a New Password' : 'Complete Your Profile'}
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            {step === 1
              ? 'Required for first-time login before you can access the portal.'
              : 'Tell us a bit about yourself so alumni and students can find you.'}
          </p>
          <div className="mt-4 flex items-center justify-center gap-2">
            <div className={`h-1.5 w-10 rounded-full ${step >= 1 ? 'bg-blue-500' : 'bg-slate-700'}`}></div>
            <div className={`h-1.5 w-10 rounded-full ${step >= 2 ? 'bg-blue-500' : 'bg-slate-700'}`}></div>
          </div>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400">
            {error}
          </div>
        )}

        {step === 1 ? (
          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                New Password
              </label>
              <input
                type="password" required value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-slate-700/80 bg-slate-800/90 px-4 py-3 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
              <p className="mt-1.5 text-xs text-slate-500">Min 8 characters, 1 capital letter, 1 number, 1 special character (@$!%*?&)</p>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                Confirm Password
              </label>
              <input
                type="password" required value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-slate-700/80 bg-slate-800/90 px-4 py-3 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
            <button
              type="submit" disabled={loading}
              className="mt-2 w-full rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 py-3.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/25 transition-all hover:from-blue-500 hover:to-indigo-500 active:scale-[0.98] disabled:opacity-50"
            >
              {loading ? 'Updating...' : 'Continue'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleProfileSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <input type="text" name="native_place" placeholder="Native Place" onChange={handleProfileChange}
                className="rounded-xl border border-slate-700/80 bg-slate-800/90 px-4 py-3 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20" />
              <input type="text" name="location" placeholder="Current Location" onChange={handleProfileChange}
                className="rounded-xl border border-slate-700/80 bg-slate-800/90 px-4 py-3 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <input type="text" name="current_company" placeholder="Current Company" onChange={handleProfileChange}
                className="rounded-xl border border-slate-700/80 bg-slate-800/90 px-4 py-3 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20" />
              <input type="text" name="past_company" placeholder="Past Company" onChange={handleProfileChange}
                className="rounded-xl border border-slate-700/80 bg-slate-800/90 px-4 py-3 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <input type="text" name="job_title" placeholder="Job Title" onChange={handleProfileChange}
                className="rounded-xl border border-slate-700/80 bg-slate-800/90 px-4 py-3 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20" />
              <input type="text" name="job_field" placeholder="Job Field" onChange={handleProfileChange}
                className="rounded-xl border border-slate-700/80 bg-slate-800/90 px-4 py-3 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <input type="number" name="experience_years" placeholder="Years of Experience" onChange={handleProfileChange}
                className="rounded-xl border border-slate-700/80 bg-slate-800/90 px-4 py-3 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20" />
              <input type="text" name="phone_number" placeholder="Phone Number" onChange={handleProfileChange}
                className="rounded-xl border border-slate-700/80 bg-slate-800/90 px-4 py-3 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20" />
            </div>
            <input type="text" name="expertise" placeholder="Area(s) of Expertise" onChange={handleProfileChange}
              className="w-full rounded-xl border border-slate-700/80 bg-slate-800/90 px-4 py-3 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20" />
            <input type="url" name="linkedin_url" placeholder="LinkedIn URL" onChange={handleProfileChange}
              className="w-full rounded-xl border border-slate-700/80 bg-slate-800/90 px-4 py-3 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20" />
            <input type="url" name="profile_picture_url" placeholder="Profile Picture URL (optional)" onChange={handleProfileChange}
              className="w-full rounded-xl border border-slate-700/80 bg-slate-800/90 px-4 py-3 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20" />

            <button
              type="submit" disabled={loading}
              className="mt-2 w-full rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 py-3.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/25 transition-all hover:from-blue-500 hover:to-indigo-500 active:scale-[0.98] disabled:opacity-50"
            >
              {loading ? 'Saving...' : 'Finish & Go to Dashboard'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

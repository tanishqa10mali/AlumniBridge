import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';

export default function Login() {
  const [role, setRole] = useState('Student'); // Updated default role
  const [isRegistering, setIsRegistering] = useState(false);
  
  const [formData, setFormData] = useState({
    username: '', password: '',
    email: '', fullName: '', batchYear: '', department: ''
  });
  
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleRoleChange = (e) => {
    setRole(e.target.value);
    setIsRegistering(false); 
    setError('');
    setSuccessMsg('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setLoading(true);

    try {
      if (role === 'Alumni' && isRegistering) {
        await api.post('/auth/alumni-request', {
          email: formData.email, fullName: formData.fullName, batchYear: formData.batchYear, department: formData.department
        });
        setSuccessMsg('Registration request sent to Admin!');
        setIsRegistering(false); 
      } else {
        const res = await api.post('/auth/login', {
          username: formData.username || formData.prn, 
          password: formData.password,
          role: role
        });
        
        localStorage.setItem('token', res.data.token);
        localStorage.setItem('user', JSON.stringify(res.data.user));

        const verifiedRole = res.data.user.role;

        if (role === 'Alumni' && res.data.isFirstLogin) {
          navigate('/change-password');
        } else if (verifiedRole === 'Main Admin') {
          navigate('/super-admin');
        } else if (verifiedRole === 'Department Admin') {
          navigate('/dashboard'); 
        } else {
          navigate('/home');
        }
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Action failed. Please check your details.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-slate-950 p-4 font-sans text-slate-100 overflow-hidden">
      <div className="absolute -left-20 -top-20 h-96 w-96 rounded-full bg-blue-600/20 blur-3xl"></div>
      <div className="absolute -right-20 -bottom-20 h-96 w-96 rounded-full bg-indigo-600/20 blur-3xl"></div>

      <div className="relative w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900/80 p-8 shadow-2xl backdrop-blur-xl transition-all">
        
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-500 text-2xl font-bold text-white shadow-lg shadow-blue-500/30">
            🎓
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white">Alumni Bridge</h1>
          <p className="mt-1 text-sm text-slate-400">Portal Access & Authorization</p>
        </div>

        {error && (
          <div className="mb-4 flex items-center rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400">
            {error}
          </div>
        )}
        {successMsg && (
          <div className="mb-4 flex items-center rounded-xl border border-green-500/30 bg-green-500/10 p-3 text-sm text-green-400">
            {successMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">
              Select Role
            </label>
            <select
              className="w-full rounded-xl border border-slate-700/80 bg-slate-800/90 px-4 py-3 text-sm text-white focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 cursor-pointer"
              value={role}
              onChange={handleRoleChange}
            >
              <option value="Admin">Admin</option>
              {/* Splitting Student and Faculty into separate options */}
              <option value="Student">Student</option>
              <option value="Faculty">Faculty</option>
              <option value="Alumni">Alumni</option>
            </select>
          </div>

          {role === 'Alumni' && (
            <div className="flex rounded-lg bg-slate-800 p-1">
              <button
                type="button"
                className={`w-1/2 rounded-md py-2 text-sm font-medium transition-all ${!isRegistering ? 'bg-slate-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}
                onClick={() => setIsRegistering(false)}
              >
                Login
              </button>
              <button
                type="button"
                className={`w-1/2 rounded-md py-2 text-sm font-medium transition-all ${isRegistering ? 'bg-slate-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}
                onClick={() => setIsRegistering(true)}
              >
                Register
              </button>
            </div>
          )}

          {role === 'Alumni' && isRegistering ? (
            <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
              <input type="text" name="fullName" required placeholder="Full Name" onChange={handleChange}
                className="w-full rounded-xl border border-slate-700/80 bg-slate-800/90 px-4 py-3 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20" />
              
              <input type="email" name="email" required placeholder="Email Address" onChange={handleChange}
                className="w-full rounded-xl border border-slate-700/80 bg-slate-800/90 px-4 py-3 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20" />
              
              <input type="text" name="batchYear" required placeholder="Batch Year (e.g. 2022)" onChange={handleChange}
                className="w-full rounded-xl border border-slate-700/80 bg-slate-800/90 px-4 py-3 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20" />
              
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Department
                </label>
                <select name="department" required value={formData.department} onChange={handleChange}
                  className="w-full rounded-xl border border-slate-700/80 bg-slate-800/90 px-4 py-3 text-sm text-white focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 cursor-pointer">
                  <option value="" disabled>Select Department</option>
                  <option value="CSE">CSE – Computer Science and Engineering</option>
                  <option value="CSIT">CSIT – Computer Science and Information Technology</option>
                  <option value="CSE (AI & ML)">CSE (AI &amp; ML) – Computer Science and Engineering (Artificial Intelligence and Machine Learning)</option>
                  <option value="E&TC">E&amp;TC – Electronics and Telecommunication Engineering</option>
                  <option value="Mechanical">Mechanical – Mechanical Engineering</option>
                  <option value="Mechatronics">Mechatronics – Mechatronics Engineering</option>
                  <option value="Electrical">Electrical – Electrical Engineering</option>
                  <option value="Robotics">Robotics – Robotics and Automation Engineering</option>
                  <option value="Civil">Civil – Civil Engineering</option>
                </select>
              </div>
            </div>
          ) : (
            <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Username / PRN
                </label>
                <input type="text" name="username" required placeholder="Enter Username or PRN" onChange={handleChange}
                  className="w-full rounded-xl border border-slate-700/80 bg-slate-800/90 px-4 py-3 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20" />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Password
                </label>
                <input type="password" name="password" required placeholder="••••••••" onChange={handleChange}
                  className="w-full rounded-xl border border-slate-700/80 bg-slate-800/90 px-4 py-3 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20" />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="mt-4 w-full rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 py-3.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/25 transition-all hover:from-blue-500 hover:to-indigo-500 active:scale-[0.98] disabled:opacity-50"
          >
            {loading ? 'Processing...' : (role === 'Alumni' && isRegistering ? 'Send Request' : 'Sign In')}
          </button>
        </form>
      </div>
    </div>
  );
}
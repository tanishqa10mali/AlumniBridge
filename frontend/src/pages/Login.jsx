import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';

const departments = [
  ['CSE', 'CSE – Computer Science and Engineering'],
  ['CSIT', 'CSIT – Computer Science and Information Technology'],
  ['CSE (AI & ML)', 'CSE (AI & ML) – Artificial Intelligence and Machine Learning'],
  ['E&TC', 'E&TC – Electronics and Telecommunication Engineering'],
  ['Mechanical', 'Mechanical – Mechanical Engineering'],
  ['Mechatronics', 'Mechatronics – Mechatronics Engineering'],
  ['Electrical', 'Electrical – Electrical Engineering'],
  ['Robotics', 'Robotics – Robotics and Automation Engineering'],
  ['Civil', 'Civil – Civil Engineering'],
];

const styles = `
* {
  box-sizing: border-box;
}

.login-screen {
  min-height: 100vh;
  width: 100%;
  padding: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  isolation: isolate;
  font-family: Arial, Helvetica, sans-serif;
  color: #172b49;
}

.login-screen::before {
  content: "";
  position: fixed;
  inset: 0;
  z-index: -2;
  background-image: url("/alumni.jpg");
  background-position: center;
  background-repeat: no-repeat;
  background-size: cover;
}

.login-screen::after {
  content: "";
  position: fixed;
  inset: 0;
  z-index: -1;
  background: rgba(9, 27, 54, 0.64);
}

.login-card {
  width: 100%;
  max-width: 440px;
  background: #ffffff;
  border-radius: 12px;
  overflow: hidden;
  border: 1px solid rgba(255,255,255,0.7);
  box-shadow: 0 18px 55px rgba(0,0,0,0.30);
}

.login-card-header {
  background: #102f66;
  color: white;
  padding: 20px 25px 18px;
  text-align: center;
  border-bottom: 5px solid #f5c52e;
}

.login-society {
  font-size: 12px;
  margin: 0 0 5px;
  color: #e8edf7;
}

.login-college {
  font-family: Georgia, 'Times New Roman', serif;
  font-size: clamp(20px, 3vw, 26px);
  font-weight: 700;
  line-height: 1.18;
  margin: 0;
}

.login-portal-name {
  margin: 7px 0 0;
  font-size: 12px;
  color: #e1e9f8;
  letter-spacing: 0.2px;
}

.login-card-body {
  padding: 22px 28px 18px;
}

.login-heading {
  margin: 0;
  font-size: 25px;
  font-weight: 750;
  color: #12366e;
}

.login-description {
  color: #64748b;
  font-size: 12px;
  line-height: 1.5;
  margin: 6px 0 18px;
}

.login-form {
  display: flex;
  flex-direction: column;
  gap: 13px;
}

.login-field label {
  display: block;
  color: #253c5e;
  font-size: 12px;
  font-weight: 700;
  margin-bottom: 6px;
}

.login-input-wrap {
  position: relative;
}

.login-input,
.login-select {
  display: block;
  width: 100%;
  min-height: 42px;
  padding: 10px 12px;
  border: 1px solid #cbd5e1;
  border-radius: 6px;
  background: #f8fafc;
  color: #172b49;
  font-size: 14px;
  font-family: Arial, Helvetica, sans-serif;
  outline: none;
  transition: border-color 0.2s, box-shadow 0.2s;
}

.login-input {
  padding-left: 39px;
}

.login-input::placeholder {
  color: #8b97a8;
}

.login-input:focus,
.login-select:focus {
  border-color: #1d4f91;
  box-shadow: 0 0 0 3px rgba(29,79,145,0.12);
  background: white;
}

.login-input-icon {
  position: absolute;
  left: 13px;
  top: 50%;
  transform: translateY(-50%);
  font-size: 15px;
  color: #1d4f91;
  pointer-events: none;
}

.login-password-input {
  padding-right: 43px;
}

.login-eye {
  position: absolute;
  right: 9px;
  top: 50%;
  transform: translateY(-50%);
  border: none;
  background: transparent;
  color: #425571;
  cursor: pointer;
  padding: 5px;
  font-size: 16px;
}

.login-role-switch {
  display: flex;
  border: 1px solid #d5deeb;
  border-radius: 6px;
  overflow: hidden;
  background: #f1f5f9;
}

.login-role-button {
  flex: 1;
  border: 0;
  background: transparent;
  padding: 9px;
  color: #475569;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
}

.login-role-button.active {
  background: #123b7a;
  color: white;
}

.login-submit {
  width: 100%;
  min-height: 44px;
  border: 0;
  border-radius: 6px;
  background: #123b7a;
  color: #ffffff;
  font-size: 14px;
  font-weight: 800;
  letter-spacing: 0.5px;
  cursor: pointer;
  box-shadow: 0 4px 10px rgba(18,59,122,0.18);
  transition: background 0.2s, transform 0.2s;
}

.login-submit:hover:not(:disabled) {
  background: #0b2b5c;
  transform: translateY(-1px);
}

.login-submit:disabled {
  opacity: 0.65;
  cursor: not-allowed;
}

.login-submit-arrow {
  margin-left: 10px;
  font-size: 17px;
}

.login-forgot-row {
  text-align: right;
  margin-top: -5px;
}

.login-forgot {
  border: none;
  background: transparent;
  padding: 0;
  color: #174a91;
  font-size: 11px;
  font-weight: 700;
  cursor: pointer;
}

.login-forgot:hover {
  text-decoration: underline;
}

.login-message {
  padding: 10px 12px;
  margin-bottom: 12px;
  border-radius: 5px;
  font-size: 12px;
  line-height: 1.5;
  overflow-wrap: anywhere;
}

.login-error {
  background: #fff1f0;
  color: #a52b2b;
  border: 1px solid #f0c6c2;
}

.login-success {
  background: #edf9f0;
  color: #176534;
  border: 1px solid #bfe5ca;
}

.login-card-footer {
  border-top: 1px solid #e2e8f0;
  background: #f8fafc;
  text-align: center;
  padding: 12px 15px;
  color: #64748b;
}

.login-card-footer p {
  margin: 3px 0;
  font-size: 10px;
}

.login-card-footer strong {
  color: #123b7a;
  font-size: 11px;
}

@media (max-height: 760px) and (min-width: 521px) {
  .login-screen {
    padding-top: 10px;
    padding-bottom: 10px;
  }

  .login-card-header {
    padding: 14px 22px 12px;
  }

  .login-card-body {
    padding: 16px 28px 13px;
  }

  .login-description {
    margin-bottom: 12px;
  }

  .login-form {
    gap: 9px;
  }

  .login-input,
  .login-select {
    min-height: 38px;
    padding-top: 8px;
    padding-bottom: 8px;
  }

  .login-card-footer {
    padding: 8px 12px;
  }
}

@media (max-width: 520px) {
  .login-screen {
    padding: 14px;
  }

  .login-card-header {
    padding: 20px 18px 16px;
  }

  .login-card-body {
    padding: 21px 20px 17px;
  }

  .login-heading {
    font-size: 24px;
  }
}

@media (max-height: 650px) {
  .login-screen {
    align-items: flex-start;
  }
}
`;

export default function Login() {
  const [role, setRole] = useState('Student');
  const [isRegistering, setIsRegistering] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const [formData, setFormData] = useState({
    username: '',
    password: '',
    email: '',
    fullName: '',
    batchYear: '',
    department: '',
  });

  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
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
          email: formData.email,
          fullName: formData.fullName,
          batchYear: formData.batchYear,
          department: formData.department,
        });

        setSuccessMsg('Registration request sent to Admin!');
        setIsRegistering(false);
      } else {
        const res = await api.post('/auth/login', {
          username: formData.username || formData.prn,
          password: formData.password,
          role,
        });

        localStorage.setItem('token', res.data.token);
        localStorage.setItem('user', JSON.stringify(res.data.user));

        if (role === 'Alumni' && res.data.isFirstLogin) {
          navigate('/change-password');
        } else {
          navigate('/home');
        }
      }
    } catch (err) {
      setError(
        err.response?.data?.error ||
        'Action failed. Please check your details.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-screen">
      <style>{styles}</style>

      <main className="login-card">
        <header className="login-card-header">
          <p className="login-society">K. E. Society's</p>
          <h1 className="login-college">
            Rajarambapu Institute of Technology
          </h1>
          <p className="login-portal-name">
            AlumniBridge | Alumni Management Portal
          </p>
        </header>

        <section className="login-card-body">
          <h2 className="login-heading">
            {role === 'Alumni' && isRegistering
              ? 'Alumni Registration'
              : 'Sign In'}
          </h2>

          <p className="login-description">
            Access the Alumni Management Portal.
          </p>

          {error && (
            <div className="login-message login-error" role="alert">
              {error}
            </div>
          )}

          {successMsg && (
            <div className="login-message login-success" role="status">
              {successMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="login-form">
            <div className="login-field">
              <label htmlFor="login-role">Login as</label>
              <select
                id="login-role"
                value={role}
                onChange={handleRoleChange}
                className="login-select"
              >
                <option value="Admin">Admin</option>
                <option value="Student">Student</option>
                <option value="Faculty">Faculty</option>
                <option value="Alumni">Alumni</option>
              </select>
            </div>

            {role === 'Alumni' && (
              <div className="login-role-switch">
                <button
                  type="button"
                  onClick={() => {
                    setIsRegistering(false);
                    setError('');
                    setSuccessMsg('');
                  }}
                  className={`login-role-button ${!isRegistering ? 'active' : ''}`}
                >
                  Login
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsRegistering(true);
                    setError('');
                    setSuccessMsg('');
                  }}
                  className={`login-role-button ${isRegistering ? 'active' : ''}`}
                >
                  Register
                </button>
              </div>
            )}

            {role === 'Alumni' && isRegistering ? (
              <>
                <div className="login-field">
                  <label htmlFor="login-fullname">Full Name</label>
                  <input
                    id="login-fullname"
                    type="text"
                    name="fullName"
                    required
                    value={formData.fullName}
                    placeholder="Enter full name"
                    onChange={handleChange}
                    className="login-input"
                  />
                </div>

                <div className="login-field">
                  <label htmlFor="login-email">Email Address</label>
                  <input
                    id="login-email"
                    type="email"
                    name="email"
                    required
                    value={formData.email}
                    placeholder="Enter email address"
                    onChange={handleChange}
                    className="login-input"
                  />
                </div>

                <div className="login-field">
                  <label htmlFor="login-batch">Batch Year</label>
                  <input
                    id="login-batch"
                    type="text"
                    name="batchYear"
                    required
                    value={formData.batchYear}
                    placeholder="e.g. 2022"
                    onChange={handleChange}
                    className="login-input"
                  />
                </div>

                <div className="login-field">
                  <label htmlFor="login-department">Department</label>
                  <select
                    id="login-department"
                    name="department"
                    required
                    value={formData.department}
                    onChange={handleChange}
                    className="login-select"
                  >
                    <option value="" disabled>
                      Select Department
                    </option>
                    {departments.map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
              </>
            ) : (
              <>
                <div className="login-field">
                  <label htmlFor="login-username">Username / PRN</label>
                  <div className="login-input-wrap">
                    <span className="login-input-icon" aria-hidden="true">
                      ♙
                    </span>
                    <input
                      id="login-username"
                      type="text"
                      name="username"
                      required
                      value={formData.username}
                      placeholder="Enter username or PRN"
                      autoComplete="username"
                      onChange={handleChange}
                      className="login-input"
                    />
                  </div>
                </div>

                <div className="login-field">
                  <label htmlFor="login-password">Password</label>
                  <div className="login-input-wrap">
                    <span className="login-input-icon" aria-hidden="true">
                      ♧
                    </span>
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      name="password"
                      required
                      value={formData.password}
                      placeholder="Enter password"
                      autoComplete="current-password"
                      onChange={handleChange}
                      className="login-input login-password-input"
                    />
                    <button
                      type="button"
                      className="login-eye"
                      onClick={() => setShowPassword((value) => !value)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? '◉' : '◎'}
                    </button>
                  </div>
                </div>
              </>
            )}

            <button
              type="submit"
              disabled={loading}
              className="login-submit"
            >
              {loading
                ? 'Processing...'
                : role === 'Alumni' && isRegistering
                  ? 'SEND REGISTRATION REQUEST'
                  : 'SIGN IN'}
              {!loading && (
                <span className="login-submit-arrow">→</span>
              )}
            </button>

            {!isRegistering && (
              <div className="login-forgot-row">
                <button
                  type="button"
                  onClick={() => navigate('/change-password')}
                  className="login-forgot"
                >
                  Forgot your password?
                </button>
              </div>
            )}
          </form>
        </section>

        <footer className="login-card-footer">
          <p>Designed &amp; Developed by</p>
          <strong>IT Department</strong>
          <p>Rajarambapu Institute of Technology</p>
        </footer>
      </main>
    </div>
  );
}
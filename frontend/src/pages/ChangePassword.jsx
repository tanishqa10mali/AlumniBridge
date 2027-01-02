
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import ProfileCompletion from '../components/ProfileCompletion';

const PASSWORD_REGEX =
  /^(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;

const CSS = `
/* ====================================
   AlumniBridge - Change Password
   Navy Blue | Gold | White
==================================== */

.ab-password {
  --navy: #142b55;
  --navy-light: #203e70;
  --gold: #eabf42;
  --text: #1e293b;
  --muted: #64748b;
  --border: #dbe3ef;

  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 32px 18px;
  background: #f3f6fb;
  color: var(--text);
  font-family: Inter, "Segoe UI", Arial, sans-serif;
  position: relative;
  overflow: hidden;
}

.ab-password *,
.ab-password *::before,
.ab-password *::after {
  box-sizing: border-box;
}

.ab-password .ap-decoration {
  position: absolute;
  border-radius: 50%;
  pointer-events: none;
}

.ab-password .ap-decoration-one {
  width: 360px;
  height: 360px;
  top: -210px;
  left: -150px;
  background: rgba(20, 43, 85, .07);
}

.ab-password .ap-decoration-two {
  width: 420px;
  height: 420px;
  right: -200px;
  bottom: -240px;
  background: rgba(234, 191, 66, .12);
}

.ab-password .ap-decoration-three {
  position: absolute;
  width: 130px;
  height: 130px;
  top: 12%;
  right: 10%;
  border: 1px solid rgba(20, 43, 85, .09);
  border-radius: 24px;
  transform: rotate(25deg);
  pointer-events: none;
}

.ab-password .ap-card {
  position: relative;
  z-index: 1;
  width: 100%;
  max-width: 540px;
  padding: 34px;
  background: #fff;
  border: 1px solid var(--border);
  border-top: 5px solid var(--navy);
  border-radius: 16px;
  box-shadow: 0 16px 45px rgba(20, 43, 85, .09);
}

.ab-password .ap-brand {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 11px;
  margin-bottom: 29px;
}

.ab-password .ap-brand-mark {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 43px;
  height: 43px;
  color: var(--gold);
  background: var(--navy);
  border-radius: 10px;
  font-size: 23px;
  font-weight: 900;
}

.ab-password .ap-brand-name {
  margin: 0;
  color: var(--navy);
  font-size: 21px;
  font-weight: 850;
  letter-spacing: -.5px;
}

.ab-password .ap-brand-caption {
  margin: 3px 0 0;
  color: var(--muted);
  font-size: 11px;
  letter-spacing: .5px;
}

.ab-password .ap-heading {
  margin: 0;
  color: var(--navy);
  font-size: 26px;
  font-weight: 850;
  letter-spacing: -.6px;
  line-height: 1.35;
  text-align: center;
}

.ab-password .ap-subtitle {
  max-width: 410px;
  margin: 10px auto 0;
  color: var(--muted);
  font-size: 13px;
  line-height: 1.8;
  text-align: center;
}

.ab-password .ap-step-labels {
  display: flex;
  justify-content: space-between;
  gap: 15px;
  margin-top: 28px;
}

.ab-password .ap-step-label {
  flex: 1;
  color: #94a3b8;
  font-size: 11px;
  font-weight: 700;
  text-align: center;
}

.ab-password .ap-step-label.active {
  color: var(--navy);
}

.ab-password .ap-step-line {
  height: 5px;
  margin-top: 9px;
  overflow: hidden;
  background: #e8edf5;
  border-radius: 10px;
}

.ab-password .ap-step-fill {
  width: 0;
  height: 100%;
  background: var(--navy);
  border-radius: inherit;
  transition: width .3s ease;
}

.ab-password .ap-step-fill.complete {
  width: 100%;
  background: var(--gold);
}

.ab-password .ap-step-fill.current {
  width: 50%;
}

.ab-password .ap-form {
  margin-top: 27px;
}

.ab-password .ap-field {
  min-width: 0;
  margin-bottom: 18px;
}

.ab-password .ap-label {
  display: block;
  margin-bottom: 8px;
  color: #334155;
  font-size: 12px;
  font-weight: 800;
  letter-spacing: .35px;
}

.ab-password .ap-input {
  display: block;
  width: 100%;
  min-width: 0;
  min-height: 47px;
  padding: 12px 14px;
  color: #172554;
  background: #fff;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  outline: none;
  font-family: inherit;
  font-size: 13px;
  transition: border-color .2s, box-shadow .2s;
}

.ab-password .ap-input::placeholder {
  color: #94a3b8;
}

.ab-password .ap-input:focus {
  border-color: #c49a25;
  box-shadow: 0 0 0 3px rgba(234, 191, 66, .19);
}

.ab-password .ap-hint {
  margin: 8px 0 0;
  color: var(--muted);
  font-size: 11px;
  line-height: 1.8;
}

.ab-password .ap-password-rule {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  margin-top: 14px;
  padding: 12px;
  color: #475569;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-left: 3px solid var(--gold);
  border-radius: 7px;
  font-size: 11px;
  line-height: 1.7;
}

.ab-password .ap-password-rule-icon {
  flex-shrink: 0;
  color: var(--navy);
  font-weight: 900;
}

.ab-password .ap-error {
  margin-top: 20px;
  padding: 12px 14px;
  color: #b42318;
  background: #fff1f2;
  border: 1px solid #fecdd3;
  border-radius: 8px;
  font-size: 12px;
  line-height: 1.7;
}

.ab-password .ap-submit {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
  min-height: 49px;
  margin-top: 23px;
  padding: 13px 16px;
  color: #fff;
  background: var(--navy);
  border: 1px solid var(--navy);
  border-bottom: 4px solid var(--gold);
  border-radius: 8px;
  font-family: inherit;
  font-size: 13px;
  font-weight: 800;
  cursor: pointer;
  transition: background .2s, transform .2s;
}

.ab-password .ap-submit:hover:not(:disabled) {
  background: var(--navy-light);
  transform: translateY(-1px);
}

.ab-password .ap-submit:disabled {
  opacity: .6;
  cursor: not-allowed;
}

.ab-password .ap-profile-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0 15px;
}

.ab-password .ap-footer {
  margin-top: 24px;
  color: var(--muted);
  font-size: 11px;
  line-height: 1.8;
  text-align: center;
}

.ab-password .ap-footer strong {
  color: var(--navy);
}

.ab-password button:focus-visible {
  outline: 3px solid var(--gold);
  outline-offset: 3px;
}

@media (max-width: 560px) {
  .ab-password {
    padding: 20px 12px;
  }

  .ab-password .ap-card {
    padding: 25px 18px;
  }

  .ab-password .ap-brand {
    margin-bottom: 25px;
  }

  .ab-password .ap-heading {
    font-size: 23px;
  }

  .ab-password .ap-profile-grid {
    grid-template-columns: minmax(0, 1fr);
    gap: 0;
  }

  .ab-password .ap-decoration-three {
    display: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .ab-password *,
  .ab-password *::before,
  .ab-password *::after {
    animation-duration: .01ms !important;
    transition-duration: .01ms !important;
  }
}
`;

export default function ChangePassword() {
  const navigate = useNavigate();

  const storedUser = JSON.parse(
    localStorage.getItem('user') || '{}'
  );
  const username = storedUser.username;

  const [step, setStep] = useState(1);

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [profile, setProfile] = useState({
    native_place: '',
    current_company: '',
    past_company: '',
    job_title: '',
    job_field: '',
    experience_years: '',
    expertise: '',
    location: '',
    linkedin_url: '',
    phone_number: '',
    profile_picture_url: '',
  });

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Redirect unauthenticated users after rendering.
  useEffect(() => {
    if (!username) {
      navigate('/login', { replace: true });
    }
  }, [username, navigate]);

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!PASSWORD_REGEX.test(newPassword)) {
      setError(
        'Password must be at least 8 characters long, with 1 uppercase letter, 1 number, and 1 special character (@$!%*?&).'
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);

    try {
      await api.post('/auth/change-password', {
        username,
        newPassword,
      });

      setStep(2);
    } catch (err) {
      setError(
        err.response?.data?.error || 'Failed to update password.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleProfileChange = (e) => {
    setProfile({
      ...profile,
      [e.target.name]: e.target.value,
    });
  };
  const handleResume = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setError('');
    setLoading(true);

    try {
      const form = new FormData();
      form.append('resume', file);
      const { data } = await api.post('/parse-resume', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      const link = data.linkedin_url ? `https://www.${data.linkedin_url}` : '';

      // Fill only empty boxes, so typed values are not replaced
      setProfile((p) => ({
        ...p,
        phone_number: p.phone_number || data.phone_number,
        linkedin_url: p.linkedin_url || link,
        job_title: p.job_title || data.job_title,
        expertise: p.expertise || data.skills,
      }));
    } catch (err) {
      setError(err.response?.data?.message || 'Could not read the resume.');
    } finally {
      setLoading(false);
    }
  };
  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await api.put('/alumni/update-profile', {
        username,
        ...profile,
      });

      navigate('/home');
    } catch (err) {
      setError(
        err.response?.data?.error || 'Failed to update profile.'
      );
    } finally {
      setLoading(false);
    }
  };

  if (!username) {
    return null;
  }

  const profileFields = [
    {
      name: 'native_place',
      label: 'Native Place',
      placeholder: 'Enter native place',
    },
    {
      name: 'location',
      label: 'Current Location',
      placeholder: 'City, State',
    },
    {
      name: 'current_company',
      label: 'Current Company',
      placeholder: 'Company name',
    },
    {
      name: 'past_company',
      label: 'Past Company',
      placeholder: 'Previous company',
    },
    {
      name: 'job_title',
      label: 'Job Title',
      placeholder: 'Your job title',
    },
    {
      name: 'job_field',
      label: 'Job Field',
      placeholder: 'e.g. IT, Finance',
    },
    {
      name: 'experience_years',
      label: 'Years of Experience',
      placeholder: 'e.g. 2',
      type: 'number',
    },
    {
      name: 'phone_number',
      label: 'Phone Number',
      placeholder: 'Enter phone number',
      type: 'tel',
    },
  ];

  return (
    <div className="ab-password">
      <style>{CSS}</style>

      <div className="ap-decoration ap-decoration-one" />
      <div className="ap-decoration ap-decoration-two" />
      <div className="ap-decoration-three" />

      <main className="ap-card">

        {/* BRAND */}
        <div className="ap-brand">
          <div className="ap-brand-mark">A</div>

          <div>
            <p className="ap-brand-name">AlumniBridge</p>
            <p className="ap-brand-caption">
              ALUMNI & STUDENT NETWORK
            </p>
          </div>
        </div>

        {/* HEADING */}
        <h1 className="ap-heading">
          {step === 1
            ? 'Set a New Password'
            : 'Complete Your Profile'}
        </h1>

        <p className="ap-subtitle">
          {step === 1
            ? 'Secure your account with a new password before accessing the portal.'
            : 'Share your professional details to help alumni and students connect with you.'}
        </p>

        {/* PROGRESS */}
        <div
          className="ap-step-labels"
          aria-label={`Step ${step} of 2`}
        >
          <div
            className={`ap-step-label ${
              step === 1 ? 'active' : ''
            }`}
          >
            <div>01 · Password</div>
            <div className="ap-step-line">
              <div
                className={`ap-step-fill ${
                  step === 1 ? 'current' : 'complete'
                }`}
              />
            </div>
          </div>

          <div
            className={`ap-step-label ${
              step === 2 ? 'active' : ''
            }`}
          >
            <div>02 · Profile</div>
            <div className="ap-step-line">
              <div
                className={`ap-step-fill ${
                  step === 2 ? 'complete' : ''
                }`}
              />
            </div>
          </div>
        </div>
       {step === 2 && <ProfileCompletion profile={profile} />}
        {/* ERROR MESSAGE */}
        {error && (
          <div className="ap-error" role="alert">
            {error}
          </div>
        )}

        {/* STEP 1: CHANGE PASSWORD */}
        {step === 1 ? (
          <form
            onSubmit={handlePasswordSubmit}
            className="ap-form"
          >
            <div className="ap-field">
              <label
                className="ap-label"
                htmlFor="new-password"
              >
                New Password
              </label>

              <input
                id="new-password"
                type="password"
                autoComplete="new-password"
                required
                value={newPassword}
                onChange={(e) =>
                  setNewPassword(e.target.value)
                }
                placeholder="Enter your new password"
                className="ap-input"
              />

              <div className="ap-password-rule">
                <span className="ap-password-rule-icon">i</span>
                <span>
                  At least 8 characters, including one uppercase
                  letter, one number, and one special character
                  (@$!%*?&).
                </span>
              </div>
            </div>

            <div className="ap-field">
              <label
                className="ap-label"
                htmlFor="confirm-password"
              >
                Confirm Password
              </label>

              <input
                id="confirm-password"
                type="password"
                autoComplete="new-password"
                required
                value={confirmPassword}
                onChange={(e) =>
                  setConfirmPassword(e.target.value)
                }
                placeholder="Re-enter your new password"
                className="ap-input"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="ap-submit"
            >
              {loading ? 'Updating...' : 'Continue'}
              {!loading && <span aria-hidden="true">→</span>}
            </button>
          </form>
        ) : (

          /* STEP 2: COMPLETE PROFILE */
          <form
            onSubmit={handleProfileSubmit}
            className="ap-form"
          >
                        <div className="ap-field">
              <label className="ap-label" htmlFor="resume">
                Upload Resume to Auto-fill (PDF, optional)
              </label>
              <input
                id="resume"
                type="file"
                accept="application/pdf"
                onChange={handleResume}
                disabled={loading}
                className="ap-input"
              />
              <p className="ap-hint">Please check the filled details before saving.</p>
            </div>
            <div className="ap-profile-grid">
              {profileFields.map((field) => (
                <div className="ap-field" key={field.name}>
                  <label
                    className="ap-label"
                    htmlFor={`profile-${field.name}`}
                  >
                    {field.label}
                  </label>

                  <input
                    id={`profile-${field.name}`}
                    className="ap-input"
                    type={field.type || 'text'}
                    name={field.name}
                    placeholder={field.placeholder}
                    value={profile[field.name]}
                    onChange={handleProfileChange}
                    min={field.type === 'number' ? 0 : undefined}
                  />
                </div>
              ))}
            </div>

            <div className="ap-field">
              <label
                className="ap-label"
                htmlFor="profile-expertise"
              >
                Areas of Expertise
              </label>

              <input
                id="profile-expertise"
                type="text"
                name="expertise"
                placeholder="e.g. Web Development, Marketing"
                value={profile.expertise}
                onChange={handleProfileChange}
                className="ap-input"
              />
            </div>

            <div className="ap-field">
              <label
                className="ap-label"
                htmlFor="profile-linkedin"
              >
                LinkedIn Profile URL
              </label>

              <input
                id="profile-linkedin"
                type="url"
                name="linkedin_url"
                placeholder="https://www.linkedin.com/in/..."
                value={profile.linkedin_url}
                onChange={handleProfileChange}
                className="ap-input"
              />
            </div>

            <div className="ap-field">
              <label
                className="ap-label"
                htmlFor="profile-picture"
              >
                Profile Picture URL (Optional)
              </label>

              <input
                id="profile-picture"
                type="url"
                name="profile_picture_url"
                placeholder="Paste an image URL"
                value={profile.profile_picture_url}
                onChange={handleProfileChange}
                className="ap-input"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="ap-submit"
            >
              {loading
                ? 'Saving...'
                : 'Finish & Go to Dashboard'}
              {!loading && (
                <span aria-hidden="true">→</span>
              )}
            </button>
          </form>
        )}

        <footer className="ap-footer">
          <strong>AlumniBridge</strong>
          <br />
          Rajarambapu Institute of Technology
        </footer>
      </main>
    </div>
  );
}

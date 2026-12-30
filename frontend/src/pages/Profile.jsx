import React, { useState, useEffect } from 'react';
import api from '../api';

const ALUMNI_COMPULSORY_FIELDS = [
  { name: 'job_title', label: 'Job Title', placeholder: 'e.g. Software Engineer' },
  { name: 'current_company', label: 'Current Company', placeholder: 'e.g. Infosys' },
  { name: 'job_field', label: 'Job Field', placeholder: 'e.g. Software / Core / AI' },
  { name: 'location', label: 'Current Location', placeholder: 'e.g. Pune / Bengaluru' },
  { name: 'phone_number', label: 'Phone Number', placeholder: 'e.g. 9876543210' },
];

const ALUMNI_OPTIONAL_FIELDS = [
  { name: 'past_company', label: 'Past Company', placeholder: 'Optional' },
  { name: 'experience_years', label: 'Years of Experience', placeholder: 'Optional (e.g. 3)' },
  { name: 'expertise', label: 'Key Expertise', placeholder: 'Optional (e.g. Cloud, Java, React)' },
  { name: 'native_place', label: 'Native Place', placeholder: 'Optional' },
  { name: 'linkedin_url', label: 'LinkedIn URL', placeholder: 'Optional (https://linkedin.com/in/...)' },
  { name: 'profile_picture_url', label: 'Profile Picture URL', placeholder: 'Optional (https://...)' },
];

const ALUMNI_EDITABLE_FIELDS = [
  ...ALUMNI_COMPULSORY_FIELDS,
  ...ALUMNI_OPTIONAL_FIELDS,
];

export default function Profile() {
  const currentUser = (() => {
    try {
      return JSON.parse(localStorage.getItem('user') || '{}');
    } catch {
      return {};
    }
  })();

  const currentRole = currentUser.role || 'Student';

  const isAdminRole =
    currentRole === 'Main Admin' ||
    currentRole === 'Department Admin';

  const [isEditing, setIsEditing] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [error, setError] = useState('');

  const [loading, setLoading] = useState(
    currentRole === 'Alumni' ||
    currentRole === 'Student' ||
    currentRole === 'Faculty' ||
    isAdminRole
  );

  const [alumniProfile, setAlumniProfile] = useState(null);
  const [studentProfile, setStudentProfile] = useState(null);
  const [facultyProfile, setFacultyProfile] = useState(null);
  const [adminProfile, setAdminProfile] = useState(null);

  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [pwCurrent, setPwCurrent] = useState('');
  const [pwNew, setPwNew] = useState('');
  const [pwConfirm, setPwConfirm] = useState('');
  const [pwMessage, setPwMessage] = useState('');
  const [pwError, setPwError] = useState('');
  const [pwSubmitting, setPwSubmitting] = useState(false);

  // Local AI preference toggles (wired to backend in the next stage)
  const [mentorOptIn, setMentorOptIn] = useState(true);
  const [weeklyDigestOptIn, setWeeklyDigestOptIn] = useState(true);

  useEffect(() => {
    if (currentRole === 'Alumni' && currentUser.id) {
      api
        .get(`/alumni/profile/${currentUser.id}`)
        .then(res => {
          const data = res.data.data;
          setAlumniProfile(data);
          const missingCompulsory = ALUMNI_COMPULSORY_FIELDS.some(
            f => !String(data?.[f.name] ?? '').trim()
          );
          if (missingCompulsory) {
            setIsEditing(true);
          }
        })
        .catch(err =>
          setError(err.response?.data?.error || 'Failed to load profile.')
        )
        .finally(() => setLoading(false));
    } else if (currentRole === 'Student') {
      api
        .get('/student/profile')
        .then(res => setStudentProfile(res.data.data))
        .catch(err =>
          setError(err.response?.data?.error || 'Failed to load profile.')
        )
        .finally(() => setLoading(false));
    } else if (currentRole === 'Faculty') {
      api
        .get('/faculty/profile')
        .then(res => setFacultyProfile(res.data.data))
        .catch(err =>
          setError(err.response?.data?.error || 'Failed to load profile.')
        )
        .finally(() => setLoading(false));
    } else if (isAdminRole) {
      api
        .get('/admin/profile')
        .then(res => setAdminProfile(res.data.data))
        .catch(err =>
          setError(err.response?.data?.error || 'Failed to load profile.')
        )
        .finally(() => setLoading(false));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleAlumniChange = e => {
    const { name, value } = e.target;
    setAlumniProfile(prev => ({ ...prev, [name]: value }));
  };

  const handleStudentChange = e => {
    const { name, value } = e.target;
    setStudentProfile(prev => ({ ...prev, [name]: value }));
  };

  const handleFacultyChange = e => {
    const { name, value } = e.target;
    setFacultyProfile(prev => ({ ...prev, [name]: value }));
  };

  const handleAdminChange = e => {
    const { name, value } = e.target;
    setAdminProfile(prev => ({ ...prev, [name]: value }));
  };

  const handlePasswordChange = async e => {
    e.preventDefault();
    setPwMessage('');
    setPwError('');

    if (pwNew !== pwConfirm) {
      setPwError('New passwords do not match.');
      return;
    }

    setPwSubmitting(true);

    try {
      const res = await api.put('/user/change-password', {
        currentPassword: pwCurrent,
        newPassword: pwNew,
      });

      setPwMessage(res.data.message);
      setPwCurrent('');
      setPwNew('');
      setPwConfirm('');
    } catch (err) {
      setPwError(err.response?.data?.error || 'Failed to change password.');
    } finally {
      setPwSubmitting(false);
    }
  };

  const handleSave = async e => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');

    if (currentRole === 'Alumni') {
      const missingLabels = ALUMNI_COMPULSORY_FIELDS
        .filter(f => !String(alumniProfile?.[f.name] ?? '').trim())
        .map(f => f.label);

      if (missingLabels.length > 0) {
        setError(
          `Compulsory fields required to appear in Alumni Directory: ${missingLabels.join(', ')}.`
        );
        return;
      }

      try {
        const payload = {
          username: currentUser.username || alumniProfile.username,
        };

        ALUMNI_EDITABLE_FIELDS.forEach(f => {
          payload[f.name] = alumniProfile[f.name];
        });

        const res = await api.put('/alumni/update-profile', payload);

        setIsEditing(false);
        setSuccessMessage(
          res.data?.message ||
            'Profile completed! You are now visible in the Alumni Directory.'
        );
        setTimeout(() => setSuccessMessage(''), 4000);
      } catch (err) {
        setError(err.response?.data?.error || 'Failed to save profile.');
      }
    } else if (currentRole === 'Student') {
      try {
        await api.put('/student/update-profile', {
          headline: studentProfile.headline,
          skills: studentProfile.skills,
          phone_number: studentProfile.phone_number,
        });
        setIsEditing(false);
        setSuccessMessage('Profile updated successfully!');
        setTimeout(() => setSuccessMessage(''), 3000);
      } catch (err) {
        setError(err.response?.data?.error || 'Failed to save profile.');
      }
    } else if (currentRole === 'Faculty') {
      try {
        await api.put('/faculty/update-profile', {
          qualifications: facultyProfile.qualifications,
          phone_number: facultyProfile.phone_number,
        });
        setIsEditing(false);
        setSuccessMessage('Profile updated successfully!');
        setTimeout(() => setSuccessMessage(''), 3000);
      } catch (err) {
        setError(err.response?.data?.error || 'Failed to save profile.');
      }
    } else if (isAdminRole) {
      try {
        await api.put('/admin/update-profile', {
          full_name: adminProfile.full_name,
          email: adminProfile.email,
          contact_number: adminProfile.contact_number,
        });
        setIsEditing(false);
        setSuccessMessage('Profile updated successfully!');
        setTimeout(() => setSuccessMessage(''), 3000);
      } catch (err) {
        setError(err.response?.data?.error || 'Failed to save profile.');
      }
    }
  };

  if (
    (currentRole === 'Alumni' ||
      currentRole === 'Student' ||
      currentRole === 'Faculty' ||
      isAdminRole) &&
    loading
  ) {
    return (
      <div className="min-h-[calc(100vh-56px)] bg-slate-100 flex items-center justify-center p-4">
        <div className="text-center">
          <div className="w-10 h-10 rounded-full border-4 border-slate-200 border-t-[#202f68] mx-auto mb-3 animate-spin" />
          <p className="m-0 text-slate-500 text-sm">Loading profile...</p>
        </div>
      </div>
    );
  }

  if (currentRole === 'Alumni' && !alumniProfile) {
    return <ErrorScreen message={error || 'Could not load profile.'} />;
  }
  if (currentRole === 'Student' && !studentProfile) {
    return <ErrorScreen message={error || 'Could not load profile.'} />;
  }
  if (currentRole === 'Faculty' && !facultyProfile) {
    return <ErrorScreen message={error || 'Could not load profile.'} />;
  }
  if (isAdminRole && !adminProfile) {
    return <ErrorScreen message={error || 'Could not load profile.'} />;
  }

  const displayName =
    currentRole === 'Alumni'
      ? alumniProfile.full_name
      : currentRole === 'Student'
      ? studentProfile.full_name
      : currentRole === 'Faculty'
      ? facultyProfile.full_name
      : isAdminRole
      ? adminProfile.full_name || adminProfile.admin_username
      : '';

  const displaySubtitle =
    currentRole === 'Alumni'
      ? [alumniProfile.job_title, alumniProfile.current_company]
          .filter(Boolean)
          .join(' at ') || alumniProfile.department
      : currentRole === 'Student'
      ? studentProfile.headline || studentProfile.department
      : currentRole === 'Faculty'
      ? facultyProfile.qualifications || facultyProfile.department
      : isAdminRole
      ? `${adminProfile.role}${adminProfile.department ? ' • ' + adminProfile.department : ''}`
      : '';

  const profilePicture =
    currentRole === 'Alumni' ? alumniProfile.profile_picture_url : null;

  return (
    <div className="min-h-[calc(100vh-56px)] bg-slate-100 px-3 py-4 pb-8 text-slate-900">
      <div className="max-w-2xl mx-auto">
        <div className="mb-3 px-1">
          <div className="text-[10px] font-extrabold text-amber-600 tracking-widest uppercase">
            AlumniBridge
          </div>
          <h1 className="m-0 text-[#202f68] text-2xl font-extrabold">My Profile</h1>
          <p className="m-0 mt-0.5 text-slate-500 text-xs">
            Manage your personal and professional information.
          </p>
        </div>

        {successMessage && (
          <div className="mb-3 px-3 py-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
            ✓ {successMessage}
          </div>
        )}

        {error && (
          <div className="mb-3 px-3 py-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
            {error}
          </div>
        )}

        <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
          <div className="h-1 bg-[#f4c400]" />

          {/* Header */}
          <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {profilePicture ? (
                <img
                  src={profilePicture}
                  alt={displayName}
                  className="w-14 h-14 rounded-full object-cover border-2 border-slate-200 shrink-0"
                />
              ) : (
                <div className="w-14 h-14 rounded-full bg-[#202f68] border-2 border-slate-200 text-white flex items-center justify-center text-xl font-extrabold shrink-0">
                  {displayName ? displayName.charAt(0).toUpperCase() : 'U'}
                </div>
              )}

              <div className="min-w-0">
                <span className="inline-block px-2 py-0.5 rounded bg-blue-50 text-[#202f68] text-[10px] font-extrabold uppercase tracking-wider mb-1">
                  {currentRole}
                </span>
                <h2 className="m-0 text-[#202f68] text-lg font-extrabold truncate">
                  {displayName}
                </h2>
                <p className="m-0 text-slate-500 text-xs truncate">{displaySubtitle}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsEditing(!isEditing)}
              className={`w-full sm:w-auto min-h-[42px] px-4 rounded-lg text-xs font-extrabold transition ${
                isEditing
                  ? 'bg-slate-100 text-[#202f68] border border-slate-300'
                  : 'bg-[#202f68] text-white'
              }`}
            >
              {isEditing ? 'Cancel' : 'Edit Profile'}
            </button>
          </div>

          <form onSubmit={handleSave} className="p-4">
            {currentRole === 'Student' && (
              <div className="flex flex-col gap-4">
                <ProfileSection title="About" subtitle="Tell others about your interests and abilities.">
                  <EditableField
                    label="Headline"
                    name="headline"
                    value={studentProfile.headline}
                    isEditing={isEditing}
                    onChange={handleStudentChange}
                  />
                  <EditableField
                    label="Skills"
                    name="skills"
                    value={studentProfile.skills}
                    isEditing={isEditing}
                    onChange={handleStudentChange}
                  />
                </ProfileSection>

                <ProfileSection title="Contact Information" subtitle="Your contact information.">
                  <EditableField
                    label="Phone Number"
                    name="phone_number"
                    value={studentProfile.phone_number}
                    isEditing={isEditing}
                    onChange={handleStudentChange}
                  />
                  <EditableField
                    label="Email Address"
                    value={studentProfile.email}
                    isEditing={false}
                  />
                </ProfileSection>

                <ProfileSection title="Academic Information" subtitle="Your academic details.">
                  <EditableField label="Full Name" value={studentProfile.full_name} isEditing={false} />
                  <EditableField label="Department" value={studentProfile.department} isEditing={false} />
                  <EditableField label="Graduation Year" value={studentProfile.graduation_year} isEditing={false} />
                </ProfileSection>
              </div>
            )}

            {currentRole === 'Faculty' && (
              <div className="flex flex-col gap-4">
                <ProfileSection
                  title="Professional Information"
                  subtitle="Your qualifications and professional contact."
                >
                  <EditableField
                    label="Qualifications"
                    name="qualifications"
                    value={facultyProfile.qualifications}
                    isEditing={isEditing}
                    onChange={handleFacultyChange}
                    highlight
                  />
                  <EditableField
                    label="Phone Number"
                    name="phone_number"
                    value={facultyProfile.phone_number}
                    isEditing={isEditing}
                    onChange={handleFacultyChange}
                  />
                </ProfileSection>

                <ProfileSection
                  title="Account Information"
                  subtitle="These details are managed by the institution."
                >
                  <EditableField label="Full Name" value={facultyProfile.full_name} isEditing={false} />
                  <EditableField label="Department" value={facultyProfile.department} isEditing={false} />
                  <EditableField label="Email Address" value={facultyProfile.email} isEditing={false} />
                </ProfileSection>
              </div>
            )}

            {currentRole === 'Alumni' && (
              <div className="flex flex-col gap-4">
                <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 leading-relaxed">
                  <strong>Directory Visibility Rule:</strong>{' '}
                  <span className="text-red-700 font-bold">* Compulsory</span> fields are required to
                  appear in the <strong>Alumni Directory</strong>;{' '}
                  <span className="text-slate-700 font-bold">Optional</span> fields can be filled anytime.
                </div>

                <ProfileSection
                  title="Personal Information"
                  subtitle="Basic information associated with your account."
                >
                  <EditableField label="Full Name" value={alumniProfile.full_name} isEditing={false} />
                  <EditableField label="Email Address" value={alumniProfile.email} isEditing={false} />
                </ProfileSection>

                <ProfileSection
                  title="Academic Background"
                  subtitle="Your college and graduation information."
                >
                  <EditableField label="Department" value={alumniProfile.department} isEditing={false} />
                  <EditableField label="Batch Year" value={alumniProfile.batch_year} isEditing={false} />
                </ProfileSection>

                <ProfileSection
                  title="Compulsory Profile Details (*)"
                  subtitle="Required on first login to unlock your presence in the Alumni Directory."
                >
                  {ALUMNI_COMPULSORY_FIELDS.map(field => (
                    <EditableField
                      key={field.name}
                      label={field.label}
                      name={field.name}
                      value={alumniProfile[field.name]}
                      placeholder={field.placeholder}
                      required
                      badge="Compulsory"
                      isEditing={isEditing}
                      onChange={handleAlumniChange}
                    />
                  ))}
                </ProfileSection>

                <ProfileSection
                  title="Optional Profile Details"
                  subtitle="Helpful extra details for students and fellow alumni."
                >
                  {ALUMNI_OPTIONAL_FIELDS.map(field => (
                    <EditableField
                      key={field.name}
                      label={field.label}
                      name={field.name}
                      value={alumniProfile[field.name]}
                      placeholder={field.placeholder}
                      badge="Optional"
                      isEditing={isEditing}
                      onChange={handleAlumniChange}
                    />
                  ))}
                </ProfileSection>
              </div>
            )}

            {isAdminRole && (
              <div className="flex flex-col gap-4">
                <ProfileSection
                  title="Contact Information"
                  subtitle="Update your administrator contact details."
                >
                  <EditableField
                    label="Full Name"
                    name="full_name"
                    value={adminProfile.full_name}
                    isEditing={isEditing}
                    onChange={handleAdminChange}
                  />
                  <EditableField
                    label="Email"
                    name="email"
                    value={adminProfile.email}
                    isEditing={isEditing}
                    onChange={handleAdminChange}
                  />
                  <EditableField
                    label="Contact Number"
                    name="contact_number"
                    value={adminProfile.contact_number}
                    isEditing={isEditing}
                    onChange={handleAdminChange}
                  />
                </ProfileSection>

                <ProfileSection
                  title="Account Details"
                  subtitle="Institution-managed administrator information."
                >
                  <EditableField
                    label="Username"
                    value={adminProfile.admin_username}
                    isEditing={false}
                    highlight
                  />
                  <EditableField label="Role" value={adminProfile.role} isEditing={false} />
                  {adminProfile.department && (
                    <EditableField
                      label="Department"
                      value={adminProfile.department}
                      isEditing={false}
                    />
                  )}
                  <EditableField
                    label="Admin Since"
                    value={
                      adminProfile.created_at
                        ? new Date(adminProfile.created_at).toLocaleDateString('en-IN', {
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric',
                          })
                        : '—'
                    }
                    isEditing={false}
                  />
                </ProfileSection>
              </div>
            )}

            {isEditing && (
              <div className="mt-4 pt-3 border-t border-slate-200 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="min-h-[44px] px-4 rounded-lg bg-white text-slate-700 border border-slate-300 text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] px-5 rounded-lg bg-[#55b957] text-white text-xs font-extrabold"
                >
                  Save Changes
                </button>
              </div>
            )}
          </form>
        </div>

        {/* Change Password (Student & Faculty) */}
        {(currentRole === 'Student' || currentRole === 'Faculty') && (
          <div className="mt-3 bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
            <div className="h-1 bg-[#f4c400]" />
            <div className="p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="m-0 text-[#202f68] text-sm font-bold">Change Password</h3>
                  <p className="m-0 text-slate-500 text-xs">
                    Update your account password securely.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setShowPasswordForm(!showPasswordForm)}
                  className={`min-h-[40px] px-3.5 rounded-lg text-xs font-bold shrink-0 ${
                    showPasswordForm
                      ? 'bg-slate-100 text-[#202f68] border border-slate-300'
                      : 'bg-[#202f68] text-white'
                  }`}
                >
                  {showPasswordForm ? 'Cancel' : 'Change'}
                </button>
              </div>

              {showPasswordForm && (
                <form
                  onSubmit={handlePasswordChange}
                  className="mt-3 pt-3 border-t border-slate-200 flex flex-col gap-2.5"
                >
                  {pwMessage && (
                    <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
                      ✓ {pwMessage}
                    </div>
                  )}

                  {pwError && (
                    <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
                      {pwError}
                    </div>
                  )}

                  <PasswordInput
                    placeholder="Current Password"
                    value={pwCurrent}
                    onChange={e => setPwCurrent(e.target.value)}
                  />
                  <PasswordInput
                    placeholder="New Password (min 8 chars, 1 capital, 1 number, 1 special char)"
                    value={pwNew}
                    onChange={e => setPwNew(e.target.value)}
                  />
                  <PasswordInput
                    placeholder="Confirm New Password"
                    value={pwConfirm}
                    onChange={e => setPwConfirm(e.target.value)}
                  />

                  <button
                    type="submit"
                    disabled={pwSubmitting}
                    className="min-h-[44px] rounded-lg bg-[#55b957] text-white text-xs font-extrabold disabled:opacity-60"
                  >
                    {pwSubmitting ? 'Updating...' : 'Update Password'}
                  </button>
                </form>
              )}
            </div>
          </div>
        )}

        {/* AI Preferences (Preview shell for Mentor Recommendation & Weekly Updates) */}
        <div className="mt-3 bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-blue-700">
            AI Preferences (Preview)
          </div>
          <h3 className="m-0 mt-0.5 text-sm font-bold text-[#202f68]">
            Mentorship &amp; Weekly Updates
          </h3>
          <div className="mt-3 flex flex-col gap-2.5 text-xs">
            <label className="flex items-center justify-between min-h-[42px] cursor-pointer gap-3">
              <span className="font-semibold text-slate-700">
                Include me in Mentor Recommendations
              </span>
              <input
                type="checkbox"
                checked={mentorOptIn}
                onChange={e => setMentorOptIn(e.target.checked)}
                className="w-5 h-5 accent-[#202f68] shrink-0"
              />
            </label>
            <label className="flex items-center justify-between min-h-[42px] cursor-pointer gap-3">
              <span className="font-semibold text-slate-700">
                Receive Weekly Updates digest
              </span>
              <input
                type="checkbox"
                checked={weeklyDigestOptIn}
                onChange={e => setWeeklyDigestOptIn(e.target.checked)}
                className="w-5 h-5 accent-[#202f68] shrink-0"
              />
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}

function ProfileSection({ title, subtitle, children }) {
  return (
    <section>
      <div className="mb-1.5">
        <h3 className="m-0 text-[#202f68] text-sm font-bold">{title}</h3>
        {subtitle && (
          <p className="m-0 mt-0.5 text-slate-500 text-[11px]">{subtitle}</p>
        )}
      </div>
      <div className="flex flex-col gap-1.5">{children}</div>
    </section>
  );
}

function EditableField({
  label,
  name,
  value,
  placeholder,
  required,
  badge,
  isEditing,
  onChange,
  highlight,
}) {
  return (
    <div
      className={`flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-3 px-3 py-2 rounded-lg border border-slate-200 ${
        isEditing ? 'bg-slate-50' : 'bg-slate-50/70'
      }`}
    >
      <div className="flex items-center gap-1.5 sm:min-w-[190px] flex-wrap">
        <span className="text-slate-600 text-xs font-semibold">
          {label}
          {required && <span className="text-red-700 ml-0.5">*</span>}
        </span>

        {badge && (
          <span
            className={`text-[9.5px] font-bold px-1.5 py-0.5 rounded ${
              badge === 'Compulsory'
                ? 'bg-red-100 text-red-700'
                : 'bg-blue-50 text-slate-600'
            }`}
          >
            {badge}
          </span>
        )}
      </div>

      {isEditing ? (
        <input
          type="text"
          name={name}
          value={value || ''}
          placeholder={placeholder || ''}
          onChange={onChange}
          className="flex-1 min-w-0 px-2.5 py-2 bg-white border border-slate-300 rounded-md text-[16px] text-slate-900 outline-none"
        />
      ) : (
        <span
          className={`flex-1 min-w-0 text-xs sm:text-right break-words ${
            highlight ? 'text-[#202f68] font-bold' : 'text-slate-800 font-medium'
          }`}
        >
          {value || '—'}
        </span>
      )}
    </div>
  );
}

function PasswordInput({ placeholder, value, onChange }) {
  return (
    <input
      type="password"
      placeholder={placeholder}
      required
      value={value}
      onChange={onChange}
      className="w-full px-3 py-2.5 bg-white border border-slate-300 rounded-lg text-[16px] text-slate-900 outline-none"
    />
  );
}

function ErrorScreen({ message }) {
  return (
    <div className="min-h-[calc(100vh-56px)] bg-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-sm bg-white border border-slate-200 border-t-4 border-t-[#f4c400] rounded-xl p-6 text-center shadow-sm">
        <div className="w-11 h-11 mx-auto mb-3 rounded-full bg-red-50 text-red-700 flex items-center justify-center text-xl font-extrabold">
          !
        </div>
        <h3 className="m-0 mb-1 text-[#202f68] text-base font-extrabold">
          Profile Unavailable
        </h3>
        <p className="m-0 text-slate-500 text-xs">{message}</p>
      </div>
    </div>
  );
}
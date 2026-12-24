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
      <div
        style={{
          minHeight: 'calc(100vh - 56px)',
          backgroundColor: '#f5f6f8',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily: 'Arial, Helvetica, sans-serif',
        }}
      >
        <div style={{ textAlign: 'center' }}>
          <div
            style={{
              width: '38px',
              height: '38px',
              borderRadius: '50%',
              border: '4px solid #dfe4ed',
              borderTop: '4px solid #202f68',
              margin: '0 auto 10px',
              animation: 'profileSpin 1s linear infinite',
            }}
          />
          <p style={{ margin: 0, color: '#6f7887', fontSize: '12.5px' }}>
            Loading profile...
          </p>
        </div>
        <style>
          {`
            @keyframes profileSpin {
              from { transform: rotate(0deg); }
              to { transform: rotate(360deg); }
            }
          `}
        </style>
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
    <div
      style={{
        minHeight: 'calc(100vh - 56px)',
        backgroundColor: '#f5f6f8',
        padding: '14px 16px 28px',
        fontFamily: 'Arial, Helvetica, sans-serif',
        color: '#252525',
      }}
    >
      <div style={{ maxWidth: '980px', margin: '0 auto' }}>
        <div style={{ marginBottom: '12px' }}>
          <div
            style={{
              fontSize: '10.5px',
              fontWeight: '700',
              color: '#d99b00',
              letterSpacing: '1.2px',
              textTransform: 'uppercase',
              marginBottom: '2px',
            }}
          >
            AlumniBridge
          </div>
          <h1 style={{ margin: 0, color: '#202f68', fontSize: '23px', fontWeight: '700' }}>
            My Profile
          </h1>
          <p style={{ margin: '2px 0 0', color: '#747d8c', fontSize: '12px' }}>
            Manage your personal and professional information.
          </p>
        </div>

        {successMessage && (
          <div
            style={{
              marginBottom: '10px',
              padding: '8px 12px',
              backgroundColor: '#eef9f0',
              border: '1px solid #b8dfbf',
              color: '#277b35',
              borderRadius: '4px',
              fontSize: '12px',
              fontWeight: '600',
            }}
          >
            ✓ {successMessage}
          </div>
        )}

        {error && (
          <div
            style={{
              marginBottom: '10px',
              padding: '8px 12px',
              backgroundColor: '#fff2f2',
              border: '1px solid #edc5c5',
              color: '#b42318',
              borderRadius: '4px',
              fontSize: '12px',
              fontWeight: '600',
            }}
          >
            {error}
          </div>
        )}

        <div
          style={{
            backgroundColor: '#fff',
            border: '1px solid #dfe3ea',
            borderRadius: '5px',
            boxShadow: '0 2px 10px rgba(0,0,0,0.05)',
          }}
        >
          <div style={{ height: '4px', backgroundColor: '#f4c400' }} />

          <div
            className="profile-header-responsive"
            style={{
              padding: '14px 18px',
              borderBottom: '1px solid #e4e7ed',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '12px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
              {profilePicture ? (
                <img
                  src={profilePicture}
                  alt={displayName}
                  style={{
                    width: '56px',
                    height: '56px',
                    minWidth: '56px',
                    borderRadius: '50%',
                    objectFit: 'cover',
                    border: '3px solid #edf1f8',
                  }}
                />
              ) : (
                <div
                  style={{
                    width: '56px',
                    height: '56px',
                    minWidth: '56px',
                    borderRadius: '50%',
                    backgroundColor: '#202f68',
                    border: '3px solid #edf1f8',
                    color: '#fff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '21px',
                    fontWeight: '700',
                  }}
                >
                  {displayName ? displayName.charAt(0).toUpperCase() : 'U'}
                </div>
              )}

              <div style={{ minWidth: 0 }}>
                <div
                  style={{
                    display: 'inline-block',
                    padding: '2px 7px',
                    backgroundColor: '#eef2f8',
                    color: '#202f68',
                    fontSize: '9.5px',
                    fontWeight: '700',
                    letterSpacing: '0.6px',
                    textTransform: 'uppercase',
                    borderRadius: '3px',
                    marginBottom: '3px',
                  }}
                >
                  {currentRole}
                </div>
                <h2
                  style={{
                    margin: 0,
                    color: '#202f68',
                    fontSize: '18px',
                    fontWeight: '700',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {displayName}
                </h2>
                <p style={{ margin: '2px 0 0', color: '#717b89', fontSize: '12px' }}>
                  {displaySubtitle}
                </p>
              </div>
            </div>

            <button
              type="button"
              className="profile-edit-btn"
              onClick={() => setIsEditing(!isEditing)}
              style={{
                flexShrink: 0,
                padding: '7px 13px',
                backgroundColor: isEditing ? '#eef1f5' : '#202f68',
                color: isEditing ? '#202f68' : '#fff',
                border: isEditing ? '1px solid #cbd2dc' : '1px solid #202f68',
                borderRadius: '4px',
                fontSize: '11.5px',
                fontWeight: '700',
                cursor: 'pointer',
              }}
            >
              {isEditing ? 'Cancel' : 'Edit Profile'}
            </button>
          </div>

          <form onSubmit={handleSave} style={{ padding: '14px 18px 18px' }}>
            {currentRole === 'Student' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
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
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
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
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div
                  style={{
                    padding: '8px 12px',
                    backgroundColor: '#fffbeb',
                    border: '1px solid #fde68a',
                    borderRadius: '4px',
                    fontSize: '11.5px',
                    color: '#78350f',
                    lineHeight: 1.4,
                  }}
                >
                  <strong>Directory Visibility Rule:</strong>{' '}
                  <span style={{ color: '#b42318', fontWeight: 700 }}>* Compulsory</span> fields
                  are required to appear in the <strong>Alumni Directory</strong>;{' '}
                  <span style={{ color: '#475569', fontWeight: 700 }}>Optional</span> fields can be
                  filled anytime.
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
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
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
              <div
                className="profile-actions-row"
                style={{
                  marginTop: '14px',
                  paddingTop: '12px',
                  borderTop: '1px solid #e3e6eb',
                  display: 'flex',
                  justifyContent: 'flex-end',
                  gap: '8px',
                }}
              >
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  style={{
                    padding: '8px 15px',
                    backgroundColor: '#fff',
                    color: '#4b5563',
                    border: '1px solid #cbd2dc',
                    borderRadius: '4px',
                    fontSize: '12px',
                    fontWeight: '700',
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  style={{
                    padding: '8px 18px',
                    backgroundColor: '#55b957',
                    color: '#fff',
                    border: 'none',
                    borderRadius: '4px',
                    fontSize: '12px',
                    fontWeight: '700',
                    cursor: 'pointer',
                  }}
                >
                  Save Changes
                </button>
              </div>
            )}
          </form>
        </div>

        {(currentRole === 'Student' || currentRole === 'Faculty') && (
          <div
            style={{
              marginTop: '12px',
              backgroundColor: '#fff',
              border: '1px solid #dfe3ea',
              borderRadius: '5px',
              boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
            }}
          >
            <div style={{ height: '4px', backgroundColor: '#f4c400' }} />
            <div style={{ padding: '14px 18px' }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '12px',
                  flexWrap: 'wrap',
                }}
              >
                <div>
                  <h3 style={{ margin: '0 0 2px', color: '#202f68', fontSize: '15px' }}>
                    Change Password
                  </h3>
                  <p style={{ margin: 0, color: '#7a8391', fontSize: '11.5px' }}>
                    Update your account password securely.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setShowPasswordForm(!showPasswordForm)}
                  style={{
                    padding: '7px 13px',
                    backgroundColor: showPasswordForm ? '#eef1f5' : '#202f68',
                    color: showPasswordForm ? '#202f68' : '#fff',
                    border: showPasswordForm ? '1px solid #cbd2dc' : 'none',
                    borderRadius: '4px',
                    fontSize: '11.5px',
                    fontWeight: '700',
                    cursor: 'pointer',
                  }}
                >
                  {showPasswordForm ? 'Cancel' : 'Change Password'}
                </button>
              </div>

              {showPasswordForm && (
                <form
                  onSubmit={handlePasswordChange}
                  style={{
                    marginTop: '12px',
                    paddingTop: '12px',
                    borderTop: '1px solid #e4e7ed',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '9px',
                  }}
                >
                  {pwMessage && (
                    <div
                      style={{
                        padding: '8px 11px',
                        backgroundColor: '#eef9f0',
                        border: '1px solid #b8dfbf',
                        color: '#277b35',
                        fontSize: '12px',
                        borderRadius: '4px',
                      }}
                    >
                      ✓ {pwMessage}
                    </div>
                  )}

                  {pwError && (
                    <div
                      style={{
                        padding: '8px 11px',
                        backgroundColor: '#fff2f2',
                        border: '1px solid #edc5c5',
                        color: '#b42318',
                        fontSize: '12px',
                        borderRadius: '4px',
                      }}
                    >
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
                    style={{
                      marginTop: '2px',
                      padding: '9px',
                      backgroundColor: '#55b957',
                      color: '#fff',
                      border: 'none',
                      borderRadius: '4px',
                      fontSize: '12px',
                      fontWeight: '700',
                      cursor: pwSubmitting ? 'not-allowed' : 'pointer',
                      opacity: pwSubmitting ? 0.6 : 1,
                    }}
                  >
                    {pwSubmitting ? 'Updating...' : 'Update Password'}
                  </button>
                </form>
              )}
            </div>
          </div>
        )}
      </div>

      <style>
        {`
          @media (max-width: 650px) {
            .profile-header-responsive {
              flex-direction: column !important;
              align-items: stretch !important;
            }
            .profile-edit-btn {
              width: 100%;
              text-align: center;
            }
            .profile-field-row {
              flex-direction: column !important;
              align-items: stretch !important;
              gap: 5px !important;
              padding: 7px 10px !important;
            }
            .profile-field-label-col {
              min-width: 0 !important;
            }
            .profile-field-value-read {
              text-align: left !important;
            }
            .profile-actions-row {
              flex-direction: column-reverse !important;
            }
            .profile-actions-row button {
              width: 100%;
            }
          }
        `}
      </style>
    </div>
  );
}

function ProfileSection({ title, subtitle, children }) {
  return (
    <section>
      <div style={{ marginBottom: '6px' }}>
        <h3 style={{ margin: 0, color: '#202f68', fontSize: '13.5px', fontWeight: '700' }}>
          {title}
        </h3>
        {subtitle && (
          <p style={{ margin: '1px 0 0', color: '#8a929f', fontSize: '11px' }}>
            {subtitle}
          </p>
        )}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
        {children}
      </div>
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
      className="profile-field-row"
      style={{
        display: 'flex',
        alignItems: 'center',
        minHeight: '38px',
        padding: '5px 10px',
        backgroundColor: isEditing ? '#fafbfc' : '#f7f8fa',
        border: '1px solid #e1e5eb',
        borderRadius: '4px',
        gap: '10px',
      }}
    >
      <div
        className="profile-field-label-col"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '5px',
          minWidth: '205px',
          flexWrap: 'wrap',
        }}
      >
        <span style={{ color: '#687282', fontSize: '12px', fontWeight: '600' }}>
          {label}
          {required && <span style={{ color: '#b42318', marginLeft: '2px' }}>*</span>}
        </span>

        {badge && (
          <span
            style={{
              fontSize: '9.5px',
              fontWeight: '700',
              padding: '1.5px 5px',
              borderRadius: '3px',
              backgroundColor: badge === 'Compulsory' ? '#fee2e2' : '#eef2f8',
              color: badge === 'Compulsory' ? '#b42318' : '#475569',
            }}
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
          style={{
            flex: 1,
            minWidth: 0,
            padding: '6px 9px',
            backgroundColor: '#fff',
            border: '1px solid #cbd3df',
            borderRadius: '4px',
            color: '#20252d',
            fontSize: '12px',
            outline: 'none',
            boxSizing: 'border-box',
          }}
        />
      ) : (
        <span
          className="profile-field-value-read"
          style={{
            flex: 1,
            minWidth: 0,
            color: highlight ? '#202f68' : '#303640',
            fontSize: '12.5px',
            fontWeight: highlight ? '700' : '500',
            textAlign: 'right',
            wordBreak: 'break-word',
          }}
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
      style={{
        width: '100%',
        boxSizing: 'border-box',
        padding: '9px 11px',
        backgroundColor: '#fff',
        border: '1px solid #cbd3df',
        borderRadius: '4px',
        color: '#20252d',
        fontSize: '12px',
        outline: 'none',
      }}
    />
  );
}

function ErrorScreen({ message }) {
  return (
    <div
      style={{
        minHeight: 'calc(100vh - 56px)',
        backgroundColor: '#f5f6f8',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
        fontFamily: 'Arial, Helvetica, sans-serif',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '400px',
          backgroundColor: '#fff',
          border: '1px solid #e1e4ea',
          borderTop: '4px solid #f4c400',
          borderRadius: '5px',
          padding: '22px',
          textAlign: 'center',
          boxShadow: '0 3px 10px rgba(0,0,0,0.05)',
        }}
      >
        <div
          style={{
            width: '44px',
            height: '44px',
            margin: '0 auto 10px',
            borderRadius: '50%',
            backgroundColor: '#fff0f0',
            color: '#c62828',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '20px',
            fontWeight: '700',
          }}
        >
          !
        </div>
        <h3 style={{ margin: '0 0 6px', color: '#202f68', fontSize: '16px' }}>
          Profile Unavailable
        </h3>
        <p style={{ margin: 0, color: '#777f8d', fontSize: '12.5px' }}>
          {message}
        </p>
      </div>
    </div>
  );
}

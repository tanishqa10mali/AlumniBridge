import React, { useState, useEffect } from 'react';
import api from '../api';

// Alumni editable fields must match the columns accepted by
// PUT /api/alumni/update-profile exactly (snake_case, matches alumni_users table)
const ALUMNI_EDITABLE_FIELDS = [
  { name: 'current_company', label: 'Current Company' },
  { name: 'past_company', label: 'Past Company' },
  { name: 'job_title', label: 'Job Title' },
  { name: 'job_field', label: 'Job Field' },
  { name: 'experience_years', label: 'Years of Experience' },
  { name: 'expertise', label: 'Key Expertise' },
  { name: 'location', label: 'Current Location' },
  { name: 'native_place', label: 'Native Place' },
  { name: 'linkedin_url', label: 'LinkedIn URL' },
  { name: 'phone_number', label: 'Phone Number' },
  { name: 'profile_picture_url', label: 'Profile Picture URL' },
];

export default function Profile() {
  // Login.jsx stores the logged-in user as a JSON object under the 'user' key.
  const currentUser = JSON.parse(localStorage.getItem('user') || '{}');
  const currentRole = currentUser.role || 'Student';
  const isAdminRole = currentRole === 'Main Admin' || currentRole === 'Department Admin';

  const [isEditing, setIsEditing] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(currentRole === 'Alumni' || currentRole === 'Student' || currentRole === 'Faculty' || isAdminRole);

  // --- ALUMNI: real data from the database ---
  const [alumniProfile, setAlumniProfile] = useState(null);

  // --- STUDENT: real data from the database ---
  const [studentProfile, setStudentProfile] = useState(null);

  // --- FACULTY: real data from the database ---
  const [facultyProfile, setFacultyProfile] = useState(null);

  // --- ADMIN (Main Admin / Department Admin): real data from the database ---
  const [adminProfile, setAdminProfile] = useState(null);

  useEffect(() => {
    if (currentRole === 'Alumni' && currentUser.id) {
      api.get(`/alumni/profile/${currentUser.id}`)
        .then(res => setAlumniProfile(res.data.data))
        .catch(err => setError(err.response?.data?.error || 'Failed to load profile.'))
        .finally(() => setLoading(false));
    } else if (currentRole === 'Student') {
      api.get('/student/profile')
        .then(res => setStudentProfile(res.data.data))
        .catch(err => setError(err.response?.data?.error || 'Failed to load profile.'))
        .finally(() => setLoading(false));
    } else if (currentRole === 'Faculty') {
      api.get('/faculty/profile')
        .then(res => setFacultyProfile(res.data.data))
        .catch(err => setError(err.response?.data?.error || 'Failed to load profile.'))
        .finally(() => setLoading(false));
    } else if (isAdminRole) {
      api.get('/admin/profile')
        .then(res => setAdminProfile(res.data.data))
        .catch(err => setError(err.response?.data?.error || 'Failed to load profile.'))
        .finally(() => setLoading(false));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleAlumniChange = (e) => {
    const { name, value } = e.target;
    setAlumniProfile(prev => ({ ...prev, [name]: value }));
  };

  const handleStudentChange = (e) => {
    const { name, value } = e.target;
    setStudentProfile(prev => ({ ...prev, [name]: value }));
  };

  const handleFacultyChange = (e) => {
    const { name, value } = e.target;
    setFacultyProfile(prev => ({ ...prev, [name]: value }));
  };

  const handleAdminChange = (e) => {
    const { name, value } = e.target;
    setAdminProfile(prev => ({ ...prev, [name]: value }));
  };

  // --- OPTIONAL PASSWORD CHANGE (Student/Faculty only) ---
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [pwCurrent, setPwCurrent] = useState('');
  const [pwNew, setPwNew] = useState('');
  const [pwConfirm, setPwConfirm] = useState('');
  const [pwMessage, setPwMessage] = useState('');
  const [pwError, setPwError] = useState('');
  const [pwSubmitting, setPwSubmitting] = useState(false);

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setPwMessage('');
    setPwError('');

    if (pwNew !== pwConfirm) {
      setPwError('New passwords do not match.');
      return;
    }

    setPwSubmitting(true);
    try {
      const res = await api.put('/user/change-password', { currentPassword: pwCurrent, newPassword: pwNew });
      setPwMessage(res.data.message);
      setPwCurrent(''); setPwNew(''); setPwConfirm('');
    } catch (err) {
      setPwError(err.response?.data?.error || 'Failed to change password.');
    } finally {
      setPwSubmitting(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');

    if (currentRole === 'Alumni') {
      try {
        const payload = { username: currentUser.username };
        ALUMNI_EDITABLE_FIELDS.forEach(f => { payload[f.name] = alumniProfile[f.name]; });
        await api.put('/alumni/update-profile', payload);
        setIsEditing(false);
        setSuccessMessage('Profile updated successfully!');
        setTimeout(() => setSuccessMessage(''), 3000);
      } catch (err) {
        setError(err.response?.data?.error || 'Failed to save profile.');
      }
    } else if (currentRole === 'Student') {
      try {
        await api.put('/student/update-profile', {
          headline: studentProfile.headline,
          skills: studentProfile.skills,
          phone_number: studentProfile.phone_number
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
          phone_number: facultyProfile.phone_number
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
          contact_number: adminProfile.contact_number
        });
        setIsEditing(false);
        setSuccessMessage('Profile updated successfully!');
        setTimeout(() => setSuccessMessage(''), 3000);
      } catch (err) {
        setError(err.response?.data?.error || 'Failed to save profile.');
      }
    }
  };

  if ((currentRole === 'Alumni' || currentRole === 'Student' || currentRole === 'Faculty' || isAdminRole) && loading) {
    return (
      <div style={{ minHeight: 'calc(100vh - 60px)', backgroundColor: '#090d16', color: '#94a3b8', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'sans-serif' }}>
        Loading profile...
      </div>
    );
  }

  if (currentRole === 'Alumni' && !alumniProfile) {
    return (
      <div style={{ minHeight: 'calc(100vh - 60px)', backgroundColor: '#090d16', color: '#f87171', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'sans-serif' }}>
        {error || 'Could not load profile.'}
      </div>
    );
  }

  if (currentRole === 'Student' && !studentProfile) {
    return (
      <div style={{ minHeight: 'calc(100vh - 60px)', backgroundColor: '#090d16', color: '#f87171', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'sans-serif' }}>
        {error || 'Could not load profile.'}
      </div>
    );
  }

  if (currentRole === 'Faculty' && !facultyProfile) {
    return (
      <div style={{ minHeight: 'calc(100vh - 60px)', backgroundColor: '#090d16', color: '#f87171', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'sans-serif' }}>
        {error || 'Could not load profile.'}
      </div>
    );
  }

  if (isAdminRole && !adminProfile) {
    return (
      <div style={{ minHeight: 'calc(100vh - 60px)', backgroundColor: '#090d16', color: '#f87171', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'sans-serif' }}>
        {error || 'Could not load profile.'}
      </div>
    );
  }

  const displayName = currentRole === 'Alumni' ? alumniProfile.full_name
    : currentRole === 'Student' ? studentProfile.full_name
    : currentRole === 'Faculty' ? facultyProfile.full_name
    : isAdminRole ? (adminProfile.full_name || adminProfile.admin_username)
    : '';

  const displaySubtitle = currentRole === 'Alumni'
    ? [alumniProfile.job_title, alumniProfile.current_company].filter(Boolean).join(' at ') || alumniProfile.department
    : currentRole === 'Student'
    ? studentProfile.headline || studentProfile.department
    : currentRole === 'Faculty'
    ? facultyProfile.qualifications || facultyProfile.department
    : isAdminRole
    ? `${adminProfile.role}${adminProfile.department ? ' • ' + adminProfile.department : ''}`
    : '';

  return (
    <div style={{ minHeight: 'calc(100vh - 60px)', backgroundColor: '#090d16', color: '#f8fafc', padding: '40px 20px', fontFamily: 'sans-serif' }}>
      <div style={{ maxWidth: '750px', margin: '0 auto' }}>

        {successMessage && (
          <div style={{ marginBottom: '20px', padding: '12px', backgroundColor: 'rgba(34, 197, 94, 0.1)', border: '1px solid rgba(34, 197, 94, 0.3)', color: '#4ade80', borderRadius: '8px', textAlign: 'center', fontSize: '14px' }}>
            {successMessage}
          </div>
        )}
        {error && (
          <div style={{ marginBottom: '20px', padding: '12px', backgroundColor: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.3)', color: '#f87171', borderRadius: '8px', textAlign: 'center', fontSize: '14px' }}>
            {error}
          </div>
        )}

        {/* PROFILE CARD CONTAINER */}
        <div style={{ backgroundColor: '#1e293b', borderRadius: '16px', border: '1px solid #334155', padding: '30px', boxShadow: '0 10px 25px rgba(0,0,0,0.5)' }}>

          {/* HEADER */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px', paddingBottom: '20px', borderBottom: '1px solid #334155' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
              <div style={{ width: '80px', height: '80px', borderRadius: '50%', backgroundColor: 'rgba(59, 130, 246, 0.2)', color: '#60a5fa', border: '2px solid #3b82f6', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', fontSize: '32px' }}>
                {displayName ? displayName.charAt(0) : 'U'}
              </div>
              <div>
                <h2 style={{ margin: '0 0 4px 0', fontSize: '22px' }}>{displayName}</h2>
                <p style={{ margin: 0, color: '#94a3b8', fontSize: '13px' }}>{displaySubtitle}</p>
              </div>
            </div>

            <button
              onClick={() => setIsEditing(!isEditing)}
              style={{ padding: '8px 16px', backgroundColor: isEditing ? '#334155' : '#2563eb', color: '#fff', border: 'none', borderRadius: '8px', fontSize: '13px', fontWeight: 'bold', cursor: 'pointer' }}
            >
              {isEditing ? 'Cancel' : 'Edit Profile'}
            </button>
          </div>

          <form onSubmit={handleSave}>

            {/* STUDENT FIELDS — real data from student_users via the API */}
            {currentRole === 'Student' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <SectionHeader title="About (optional)" />
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <EditableField label="Headline" name="headline" value={studentProfile.headline} isEditing={isEditing} onChange={handleStudentChange} />
                  <EditableField label="Skills" name="skills" value={studentProfile.skills} isEditing={isEditing} onChange={handleStudentChange} />
                </div>

                <SectionHeader title="Contact (read-only except phone)" />
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <EditableField label="Phone Number" name="phone_number" value={studentProfile.phone_number} isEditing={isEditing} onChange={handleStudentChange} />
                  <EditableField label="Email Address" value={studentProfile.email} isEditing={false} />
                </div>

                <SectionHeader title="Academic (read-only)" />
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <EditableField label="Full Name" value={studentProfile.full_name} isEditing={false} />
                  <EditableField label="Department" value={studentProfile.department} isEditing={false} />
                  <EditableField label="Graduation Year" value={studentProfile.graduation_year} isEditing={false} />
                </div>
              </div>
            )}

            {/* FACULTY FIELDS — real data from faculty_users via the API */}
            {currentRole === 'Faculty' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <SectionHeader title="Professional (editable)" />
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <EditableField label="Qualifications" name="qualifications" value={facultyProfile.qualifications} isEditing={isEditing} onChange={handleFacultyChange} highlight />
                  <EditableField label="Phone Number" name="phone_number" value={facultyProfile.phone_number} isEditing={isEditing} onChange={handleFacultyChange} />
                </div>

                <SectionHeader title="Account (read-only)" />
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <EditableField label="Full Name" value={facultyProfile.full_name} isEditing={false} />
                  <EditableField label="Department" value={facultyProfile.department} isEditing={false} />
                  <EditableField label="Email Address" value={facultyProfile.email} isEditing={false} />
                </div>
              </div>
            )}

            {/* ALUMNI FIELDS — real data from alumni_users via the API */}
            {currentRole === 'Alumni' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <SectionHeader title="Personal Details (read-only)" />
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <EditableField label="Full Name" value={alumniProfile.full_name} isEditing={false} />
                  <EditableField label="Email Address" value={alumniProfile.email} isEditing={false} />
                </div>

                <SectionHeader title="Academic Background (read-only)" />
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <EditableField label="Department" value={alumniProfile.department} isEditing={false} />
                  <EditableField label="Batch Year" value={alumniProfile.batch_year} isEditing={false} />
                </div>

                <SectionHeader title="Professional & Contact Details" />
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {ALUMNI_EDITABLE_FIELDS.map(f => (
                    <EditableField
                      key={f.name}
                      label={f.label}
                      name={f.name}
                      value={alumniProfile[f.name]}
                      isEditing={isEditing}
                      onChange={handleAlumniChange}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* ADMIN FIELDS (Main Admin / Department Admin) — real data from admin_users via the API */}
            {isAdminRole && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <SectionHeader title="Contact Details" />
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <EditableField label="Full Name" name="full_name" value={adminProfile.full_name} isEditing={isEditing} onChange={handleAdminChange} />
                  <EditableField label="Email" name="email" value={adminProfile.email} isEditing={isEditing} onChange={handleAdminChange} />
                  <EditableField label="Contact Number" name="contact_number" value={adminProfile.contact_number} isEditing={isEditing} onChange={handleAdminChange} />
                </div>

                <SectionHeader title="Account Details (read-only)" />
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <EditableField label="Username" value={adminProfile.admin_username} isEditing={false} highlight />
                  <EditableField label="Role" value={adminProfile.role} isEditing={false} />
                  {adminProfile.department && <EditableField label="Department" value={adminProfile.department} isEditing={false} />}
                  <EditableField
                    label="Admin Since"
                    value={adminProfile.created_at ? new Date(adminProfile.created_at).toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' }) : '—'}
                    isEditing={false}
                  />
                </div>
              </div>
            )}

            {isEditing && (
              <div style={{ marginTop: '25px', textAlign: 'right' }}>
                <button type="submit" style={{ padding: '12px 24px', backgroundColor: '#22c55e', color: '#fff', border: 'none', borderRadius: '8px', fontSize: '14px', fontWeight: 'bold', cursor: 'pointer' }}>
                  Save Changes
                </button>
              </div>
            )}
          </form>

        </div>

        {/* OPTIONAL PASSWORD CHANGE — Student/Faculty only */}
        {(currentRole === 'Student' || currentRole === 'Faculty') && (
          <div style={{ backgroundColor: '#1e293b', borderRadius: '16px', border: '1px solid #334155', padding: '25px', marginTop: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3 style={{ margin: '0 0 4px 0', fontSize: '16px' }}>Change Password</h3>
                <p style={{ margin: 0, color: '#64748b', fontSize: '12px' }}>Optional — your current password will keep working if you skip this.</p>
              </div>
              <button
                onClick={() => setShowPasswordForm(!showPasswordForm)}
                style={{ padding: '8px 16px', backgroundColor: showPasswordForm ? '#334155' : '#2563eb', color: '#fff', border: 'none', borderRadius: '8px', fontSize: '13px', fontWeight: 'bold', cursor: 'pointer' }}
              >
                {showPasswordForm ? 'Cancel' : 'Change Password'}
              </button>
            </div>

            {showPasswordForm && (
              <form onSubmit={handlePasswordChange} style={{ marginTop: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {pwMessage && (
                  <div style={{ padding: '10px', backgroundColor: 'rgba(34, 197, 94, 0.1)', border: '1px solid rgba(34, 197, 94, 0.3)', color: '#4ade80', borderRadius: '8px', fontSize: '13px' }}>
                    {pwMessage}
                  </div>
                )}
                {pwError && (
                  <div style={{ padding: '10px', backgroundColor: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.3)', color: '#f87171', borderRadius: '8px', fontSize: '13px' }}>
                    {pwError}
                  </div>
                )}
                <input
                  type="password" placeholder="Current Password" required
                  value={pwCurrent} onChange={(e) => setPwCurrent(e.target.value)}
                  style={{ padding: '10px 14px', backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '8px', color: '#fff', fontSize: '13px', outline: 'none' }}
                />
                <input
                  type="password" placeholder="New Password (min 8 chars, 1 capital, 1 number, 1 special char)" required
                  value={pwNew} onChange={(e) => setPwNew(e.target.value)}
                  style={{ padding: '10px 14px', backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '8px', color: '#fff', fontSize: '13px', outline: 'none' }}
                />
                <input
                  type="password" placeholder="Confirm New Password" required
                  value={pwConfirm} onChange={(e) => setPwConfirm(e.target.value)}
                  style={{ padding: '10px 14px', backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '8px', color: '#fff', fontSize: '13px', outline: 'none' }}
                />
                <button
                  type="submit" disabled={pwSubmitting}
                  style={{ padding: '12px', backgroundColor: '#22c55e', color: '#fff', border: 'none', borderRadius: '8px', fontSize: '14px', fontWeight: 'bold', cursor: 'pointer', opacity: pwSubmitting ? 0.5 : 1 }}
                >
                  {pwSubmitting ? 'Updating...' : 'Update Password'}
                </button>
              </form>
            )}
          </div>
        )}

      </div>
    </div>
  );
}

function EditableField({ label, name, value, isEditing, onChange, highlight }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', backgroundColor: '#0f172a', borderRadius: '8px', border: '1px solid #334155' }}>
      <span style={{ color: '#94a3b8', fontSize: '13px', minWidth: '130px' }}>{label}</span>
      {isEditing ? (
        <input
          type="text"
          name={name}
          value={value || ''}
          onChange={onChange}
          style={{ flex: 1, padding: '6px 10px', backgroundColor: '#1e293b', border: '1px solid #475569', borderRadius: '6px', color: '#fff', fontSize: '13px', outline: 'none', textAlign: 'right' }}
        />
      ) : (
        <span style={{ color: highlight ? '#60a5fa' : '#fff', fontSize: '14px', fontWeight: highlight ? 'bold' : '500', textAlign: 'right' }}>
          {value}
        </span>
      )}
    </div>
  );
}

function SectionHeader({ title }) {
  return (
    <p style={{ fontSize: '11px', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '1px', color: '#64748b', margin: '15px 0 5px 0' }}>
      {title}
    </p>
  );
}
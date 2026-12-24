import React, { useState } from 'react';
import api from '../api';

const DEPARTMENTS = [
  { code: 'CSE', label: 'CSE – Computer Science and Engineering' },
  { code: 'CSIT', label: 'CSIT – Computer Science and Information Technology' },
  { code: 'CSE (AI & ML)', label: 'CSE (AI & ML) – Computer Science and Engineering (AI & ML)' },
  { code: 'E&TC', label: 'E&TC – Electronics and Telecommunication Engineering' },
  { code: 'Mechanical', label: 'Mechanical – Mechanical Engineering' },
  { code: 'Mechatronics', label: 'Mechatronics – Mechatronics Engineering' },
  { code: 'Electrical', label: 'Electrical – Electrical Engineering' },
  { code: 'Robotics', label: 'Robotics – Robotics and Automation Engineering' },
  { code: 'Civil', label: 'Civil – Civil Engineering' },
];

const EMPTY_FORM = {
  role: 'student',
  full_name: '',
  email: '',
  department: 'CSE',
  phone_number: '',
  graduation_year: '',
  qualifications: '',
  prn: '',
};

const inputStyle = {
  width: '100%',
  padding: '10px 12px',
  borderRadius: '6px',
  border: '1px solid #d6dbe5',
  backgroundColor: '#ffffff',
  color: '#222222',
  fontSize: '13px',
  outline: 'none',
  boxSizing: 'border-box',
};

const labelStyle = {
  display: 'block',
  fontSize: '12px',
  color: '#4d5565',
  marginBottom: '6px',
  fontWeight: '700',
};

export default function AdminDashboard() {
  const [uploadMode, setUploadMode] = useState('single'); // 'single' or 'bulk'

  // --- SINGLE ENTRY ---
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [singleSubmitting, setSingleSubmitting] = useState(false);
  const [singleMessage, setSingleMessage] = useState('');
  const [singleError, setSingleError] = useState('');

  const handleFormChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSingleSubmit = async (e) => {
    e.preventDefault();
    setSingleMessage('');
    setSingleError('');
    setSingleSubmitting(true);

    try {
      if (formData.role === 'student') {
        const res = await api.post('/admin/add-student', {
          prn: formData.prn,
          full_name: formData.full_name,
          email: formData.email,
          department: formData.department,
          phone_number: formData.phone_number,
          graduation_year: formData.graduation_year,
        });
        setSingleMessage(res.data.message);
      } else {
        const res = await api.post('/admin/add-faculty', {
          prn: formData.prn,
          full_name: formData.full_name,
          email: formData.email,
          department: formData.department,
          phone_number: formData.phone_number,
          qualifications: formData.qualifications,
        });
        setSingleMessage(res.data.message);
      }
      setFormData(EMPTY_FORM);
    } catch (err) {
      setSingleError(err.response?.data?.error || 'Failed to save record.');
    } finally {
      setSingleSubmitting(false);
    }
  };

  // --- BULK UPLOAD ---
  const [bulkRole, setBulkRole] = useState('student');
  const [bulkFile, setBulkFile] = useState(null);
  const [bulkSubmitting, setBulkSubmitting] = useState(false);
  const [bulkMessage, setBulkMessage] = useState('');
  const [bulkError, setBulkError] = useState('');

  const handleBulkSubmit = async (e) => {
    e.preventDefault();
    setBulkMessage('');
    setBulkError('');
    if (!bulkFile) {
      setBulkError('Please choose a file first.');
      return;
    }
    setBulkSubmitting(true);

    const payload = new FormData();
    payload.append('file', bulkFile);

    try {
      const endpoint =
        bulkRole === 'student'
          ? '/admin/bulk-upload-students'
          : '/admin/bulk-upload-faculty';
      const res = await api.post(endpoint, payload, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setBulkMessage(res.data.message);
      setBulkFile(null);
      e.target.reset();
    } catch (err) {
      setBulkError(err.response?.data?.error || 'Bulk upload failed.');
    } finally {
      setBulkSubmitting(false);
    }
  };

  const handleDownloadSample = async () => {
    try {
      const endpoint =
        bulkRole === 'student'
          ? '/admin/sample-student-file'
          : '/admin/sample-faculty-file';
      const res = await api.get(endpoint, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute(
        'download',
        bulkRole === 'student'
          ? 'student_bulk_upload_sample.xlsx'
          : 'faculty_bulk_upload_sample.xlsx'
      );
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setBulkError('Failed to download sample file.');
    }
  };

  return (
    <div
      style={{
        minHeight: 'calc(100vh - 60px)',
        backgroundColor: '#f5f6f8',
        color: '#222222',
        padding: '24px 16px 45px',
        fontFamily: 'Arial, Helvetica, sans-serif',
      }}
    >
      <div style={{ maxWidth: '880px', margin: '0 auto' }}>
        {/* GOLD TOP STRIP */}
        <div style={{ height: '5px', backgroundColor: '#f4c400' }} />

        {/* NAVY HEADER CARD */}
        <div
          style={{
            backgroundColor: '#202f68',
            padding: '22px 24px',
            color: '#ffffff',
            boxShadow: '0 3px 10px rgba(0,0,0,0.08)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '14px',
          }}
        >
          <div>
            <div
              style={{
                fontSize: '11px',
                color: '#f4c400',
                fontWeight: '700',
                letterSpacing: '1px',
                textTransform: 'uppercase',
                marginBottom: '5px',
              }}
            >
              AlumniBridge
            </div>
            <h1 style={{ margin: 0, fontSize: '26px', fontWeight: '700' }}>
              Data Management
            </h1>
            <p style={{ margin: '6px 0 0', fontSize: '13px', color: '#d8deee' }}>
              Add student and faculty records individually or upload Excel sheets in bulk.
            </p>
          </div>

          <div
            style={{
              display: 'flex',
              backgroundColor: '#16214b',
              padding: '4px',
              borderRadius: '6px',
              gap: '4px',
            }}
          >
            <button
              type="button"
              onClick={() => {
                setUploadMode('single');
                setSingleError('');
                setSingleMessage('');
              }}
              style={{
                padding: '8px 16px',
                borderRadius: '4px',
                border: 'none',
                fontSize: '13px',
                fontWeight: '700',
                cursor: 'pointer',
                backgroundColor: uploadMode === 'single' ? '#f4c400' : 'transparent',
                color: uploadMode === 'single' ? '#202f68' : '#d8deee',
              }}
            >
              Single Entry
            </button>
            <button
              type="button"
              onClick={() => {
                setUploadMode('bulk');
                setBulkError('');
                setBulkMessage('');
              }}
              style={{
                padding: '8px 16px',
                borderRadius: '4px',
                border: 'none',
                fontSize: '13px',
                fontWeight: '700',
                cursor: 'pointer',
                backgroundColor: uploadMode === 'bulk' ? '#f4c400' : 'transparent',
                color: uploadMode === 'bulk' ? '#202f68' : '#d8deee',
              }}
            >
              Bulk Upload
            </button>
          </div>
        </div>

        {/* FORM CARD */}
        <div
          style={{
            marginTop: '20px',
            backgroundColor: '#ffffff',
            border: '1px solid #dfe3ea',
            borderTop: '4px solid #202f68',
            borderRadius: '6px',
            padding: '22px',
            boxShadow: '0 2px 10px rgba(0,0,0,0.05)',
          }}
        >
          {uploadMode === 'single' ? (
            <form onSubmit={handleSingleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <h2 style={{ margin: 0, fontSize: '18px', color: '#202f68' }}>
                Add Single Record
              </h2>

              {singleMessage && (
                <div
                  role="status"
                  style={{
                    padding: '12px 14px',
                    backgroundColor: '#edf8ef',
                    border: '1px solid #b9dfbf',
                    color: '#216b39',
                    borderRadius: '5px',
                    fontSize: '13px',
                  }}
                >
                  ✓ {singleMessage}
                </div>
              )}

              {singleError && (
                <div
                  role="alert"
                  style={{
                    padding: '12px 14px',
                    backgroundColor: '#fff1f1',
                    border: '1px solid #efcaca',
                    color: '#b42318',
                    borderRadius: '5px',
                    fontSize: '13px',
                  }}
                >
                  {singleError}
                </div>
              )}

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                  gap: '14px',
                }}
              >
                <div>
                  <label style={labelStyle}>Full Name *</label>
                  <input
                    type="text"
                    name="full_name"
                    placeholder="Full Name"
                    value={formData.full_name}
                    onChange={handleFormChange}
                    style={inputStyle}
                    required
                  />
                </div>

                <div>
                  <label style={labelStyle}>Email Address *</label>
                  <input
                    type="email"
                    name="email"
                    placeholder="Email Address"
                    value={formData.email}
                    onChange={handleFormChange}
                    style={inputStyle}
                    required
                  />
                </div>

                <div>
                  <label style={labelStyle}>Role *</label>
                  <select
                    name="role"
                    value={formData.role}
                    onChange={handleFormChange}
                    style={{ ...inputStyle, cursor: 'pointer' }}
                  >
                    <option value="student">Student</option>
                    <option value="faculty">Faculty</option>
                  </select>
                </div>

                <div>
                  <label style={labelStyle}>Department *</label>
                  <select
                    name="department"
                    value={formData.department}
                    onChange={handleFormChange}
                    style={{ ...inputStyle, cursor: 'pointer' }}
                  >
                    {DEPARTMENTS.map((d) => (
                      <option key={d.code} value={d.code}>
                        {d.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={labelStyle}>Phone Number *</label>
                  <input
                    type="text"
                    name="phone_number"
                    placeholder="Phone Number"
                    value={formData.phone_number}
                    onChange={handleFormChange}
                    style={inputStyle}
                    required
                  />
                </div>

                <div>
                  <label style={labelStyle}>
                    {formData.role === 'student' ? 'Student PRN *' : 'Faculty PRN *'}
                  </label>
                  <input
                    type="text"
                    name="prn"
                    placeholder={formData.role === 'student' ? 'Student PRN' : 'Faculty PRN'}
                    value={formData.prn}
                    onChange={handleFormChange}
                    style={inputStyle}
                    required
                  />
                </div>

                {formData.role === 'student' ? (
                  <div>
                    <label style={labelStyle}>Graduation Year *</label>
                    <input
                      type="number"
                      name="graduation_year"
                      placeholder="e.g. 2028"
                      value={formData.graduation_year}
                      onChange={handleFormChange}
                      style={inputStyle}
                      required
                    />
                  </div>
                ) : (
                  <div>
                    <label style={labelStyle}>Qualifications *</label>
                    <input
                      type="text"
                      name="qualifications"
                      placeholder="e.g. M.Tech, PhD"
                      value={formData.qualifications}
                      onChange={handleFormChange}
                      style={inputStyle}
                      required
                    />
                  </div>
                )}
              </div>

              <p style={{ margin: '2px 0 0', fontSize: '12px', color: '#697386' }}>
                Login username and initial password are both set to the PRN entered above.
              </p>

              <button
                type="submit"
                disabled={singleSubmitting}
                style={{
                  marginTop: '6px',
                  width: '100%',
                  padding: '12px',
                  backgroundColor: '#202f68',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '5px',
                  fontSize: '14px',
                  fontWeight: '700',
                  cursor: singleSubmitting ? 'not-allowed' : 'pointer',
                  opacity: singleSubmitting ? 0.6 : 1,
                }}
              >
                {singleSubmitting ? 'Saving...' : 'Save Record'}
              </button>
            </form>
          ) : (
            <form
              onSubmit={handleBulkSubmit}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '14px',
                padding: '16px 8px',
                textAlign: 'center',
              }}
            >
              <h2 style={{ margin: 0, fontSize: '18px', color: '#202f68' }}>
                Bulk Upload
              </h2>

              {bulkMessage && (
                <div
                  role="status"
                  style={{
                    width: '100%',
                    maxWidth: '460px',
                    padding: '12px 14px',
                    backgroundColor: '#edf8ef',
                    border: '1px solid #b9dfbf',
                    color: '#216b39',
                    borderRadius: '5px',
                    fontSize: '13px',
                  }}
                >
                  ✓ {bulkMessage}
                </div>
              )}

              {bulkError && (
                <div
                  role="alert"
                  style={{
                    width: '100%',
                    maxWidth: '460px',
                    padding: '12px 14px',
                    backgroundColor: '#fff1f1',
                    border: '1px solid #efcaca',
                    color: '#b42318',
                    borderRadius: '5px',
                    fontSize: '13px',
                  }}
                >
                  {bulkError}
                </div>
              )}

              <div
                style={{
                  display: 'flex',
                  backgroundColor: '#edf1f8',
                  padding: '4px',
                  borderRadius: '6px',
                  gap: '4px',
                }}
              >
                <button
                  type="button"
                  onClick={() => setBulkRole('student')}
                  style={{
                    padding: '8px 18px',
                    borderRadius: '4px',
                    border: 'none',
                    fontSize: '13px',
                    fontWeight: '700',
                    cursor: 'pointer',
                    backgroundColor: bulkRole === 'student' ? '#202f68' : 'transparent',
                    color: bulkRole === 'student' ? '#ffffff' : '#4d5565',
                  }}
                >
                  Students
                </button>
                <button
                  type="button"
                  onClick={() => setBulkRole('faculty')}
                  style={{
                    padding: '8px 18px',
                    borderRadius: '4px',
                    border: 'none',
                    fontSize: '13px',
                    fontWeight: '700',
                    cursor: 'pointer',
                    backgroundColor: bulkRole === 'faculty' ? '#202f68' : 'transparent',
                    color: bulkRole === 'faculty' ? '#ffffff' : '#4d5565',
                  }}
                >
                  Faculty
                </button>
              </div>

              <div style={{ maxWidth: '520px', fontSize: '13px', color: '#5e6777', lineHeight: 1.55 }}>
                <p style={{ margin: '0 0 6px' }}>
                  Upload an Excel (.xlsx) file with these column headers:
                </p>
                <div
                  style={{
                    backgroundColor: '#f8fafc',
                    border: '1px solid #e2e8f0',
                    borderRadius: '5px',
                    padding: '8px 12px',
                    fontFamily: 'monospace',
                    fontSize: '12px',
                    color: '#202f68',
                    wordBreak: 'break-word',
                  }}
                >
                  {bulkRole === 'student'
                    ? 'Full Name, PRN, Department, Graduation Year, Phone No., College email'
                    : 'Full Name, PRN, Department, Email Id, Phone No., Qualifications'}
                </div>
                <p style={{ margin: '6px 0 0', fontSize: '12px', color: '#7b8493' }}>
                  Login password is set to each {bulkRole === 'student' ? "student's" : 'faculty member\'s'} PRN.
                </p>
              </div>

              <button
                type="button"
                onClick={handleDownloadSample}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#174a91',
                  fontSize: '12px',
                  fontWeight: '700',
                  textDecoration: 'underline',
                  cursor: 'pointer',
                }}
              >
                Download sample {bulkRole === 'student' ? 'Student' : 'Faculty'} file
              </button>

              <input
                type="file"
                accept=".xlsx"
                onChange={(e) => setBulkFile(e.target.files[0] || null)}
                style={{
                  width: '100%',
                  maxWidth: '380px',
                  padding: '8px',
                  border: '1px solid #d6dbe5',
                  borderRadius: '6px',
                  backgroundColor: '#f8fafc',
                  fontSize: '12px',
                  color: '#334155',
                  boxSizing: 'border-box',
                }}
                required
              />

              <button
                type="submit"
                disabled={bulkSubmitting}
                style={{
                  width: '100%',
                  maxWidth: '380px',
                  padding: '12px',
                  backgroundColor: '#55b957',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '5px',
                  fontSize: '14px',
                  fontWeight: '700',
                  cursor: bulkSubmitting ? 'not-allowed' : 'pointer',
                  opacity: bulkSubmitting ? 0.6 : 1,
                }}
              >
                {bulkSubmitting ? 'Uploading...' : 'Upload File'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

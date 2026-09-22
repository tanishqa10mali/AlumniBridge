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
  prn: ''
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
          graduation_year: formData.graduation_year
        });
        setSingleMessage(res.data.message);
      } else {
        const res = await api.post('/admin/add-faculty', {
          prn: formData.prn,
          full_name: formData.full_name,
          email: formData.email,
          department: formData.department,
          phone_number: formData.phone_number,
          qualifications: formData.qualifications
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
      const endpoint = bulkRole === 'student' ? '/admin/bulk-upload-students' : '/admin/bulk-upload-faculty';
      const res = await api.post(endpoint, payload, {
        headers: { 'Content-Type': 'multipart/form-data' }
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
      const endpoint = bulkRole === 'student' ? '/admin/sample-student-file' : '/admin/sample-faculty-file';
      const res = await api.get(endpoint, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', bulkRole === 'student' ? 'student_bulk_upload_sample.xlsx' : 'faculty_bulk_upload_sample.xlsx');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setBulkError('Failed to download sample file.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 p-8 text-slate-100">
      <div className="max-w-3xl mx-auto space-y-6">

        {/* Header & Toggle */}
        <div className="flex items-center justify-between bg-slate-900 p-6 rounded-xl border border-slate-800">
          <h1 className="text-2xl font-bold text-blue-400">Data Management</h1>
          <div className="flex bg-slate-800 p-1 rounded-lg">
            <button
              onClick={() => setUploadMode('single')}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${uploadMode === 'single' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'}`}
            >
              Single Entry
            </button>
            <button
              onClick={() => setUploadMode('bulk')}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${uploadMode === 'bulk' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'}`}
            >
              Bulk Upload
            </button>
          </div>
        </div>

        {/* Dynamic Form Area */}
        <div className="bg-slate-900 p-6 rounded-xl border border-slate-800">

          {uploadMode === 'single' ? (
            <form onSubmit={handleSingleSubmit} className="space-y-4">
              <h2 className="text-lg font-semibold mb-4">Add Single Record</h2>

              {singleMessage && <div className="mb-2 p-3 bg-green-900/50 text-green-400 rounded text-sm">{singleMessage}</div>}
              {singleError && <div className="mb-2 p-3 bg-red-900/50 text-red-400 rounded text-sm">{singleError}</div>}

              <div className="grid grid-cols-2 gap-4">
                <input
                  type="text" name="full_name" placeholder="Full Name" value={formData.full_name} onChange={handleFormChange}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg p-3 outline-none focus:border-blue-500" required
                />
                <input
                  type="email" name="email" placeholder="Email Address" value={formData.email} onChange={handleFormChange}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg p-3 outline-none focus:border-blue-500" required
                />
                <select
                  name="role" value={formData.role} onChange={handleFormChange}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg p-3 outline-none focus:border-blue-500"
                >
                  <option value="student">Student</option>
                  <option value="faculty">Faculty</option>
                </select>
                <select
                  name="department" value={formData.department} onChange={handleFormChange}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg p-3 outline-none focus:border-blue-500"
                >
                  {DEPARTMENTS.map(d => <option key={d.code} value={d.code}>{d.code}</option>)}
                </select>

                <input
                  type="text" name="phone_number" placeholder="Phone Number" value={formData.phone_number} onChange={handleFormChange}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg p-3 outline-none focus:border-blue-500" required
                />

                {formData.role === 'student' ? (
                  <>
                    <input
                      type="text" name="prn" placeholder="Student PRN" value={formData.prn} onChange={handleFormChange}
                      className="w-full bg-slate-800 border border-slate-700 rounded-lg p-3 outline-none focus:border-blue-500" required
                    />
                    <input
                      type="number" name="graduation_year" placeholder="Graduation Year (e.g. 2028)" value={formData.graduation_year} onChange={handleFormChange}
                      className="w-full bg-slate-800 border border-slate-700 rounded-lg p-3 outline-none focus:border-blue-500" required
                    />
                  </>
                ) : (
                  <>
                    <input
                      type="text" name="prn" placeholder="Faculty PRN" value={formData.prn} onChange={handleFormChange}
                      className="w-full bg-slate-800 border border-slate-700 rounded-lg p-3 outline-none focus:border-blue-500" required
                    />
                    <input
                      type="text" name="qualifications" placeholder="Qualifications" value={formData.qualifications} onChange={handleFormChange}
                      className="w-full bg-slate-800 border border-slate-700 rounded-lg p-3 outline-none focus:border-blue-500 col-span-2" required
                    />
                  </>
                )}
              </div>

              <p className="text-xs text-slate-500">
                Login username and initial password are both set to the PRN entered above.
              </p>

              <button type="submit" disabled={singleSubmitting} className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-lg transition-all mt-4 disabled:opacity-50">
                {singleSubmitting ? 'Saving...' : 'Save Record'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleBulkSubmit} className="space-y-4 text-center py-8">
              <h2 className="text-lg font-semibold mb-2">Bulk Upload</h2>

              {bulkMessage && <div className="mb-2 p-3 bg-green-900/50 text-green-400 rounded text-sm max-w-sm mx-auto">{bulkMessage}</div>}
              {bulkError && <div className="mb-2 p-3 bg-red-900/50 text-red-400 rounded text-sm max-w-sm mx-auto">{bulkError}</div>}

              <div className="flex justify-center bg-slate-800 p-1 rounded-lg max-w-xs mx-auto mb-4">
                <button
                  type="button"
                  onClick={() => setBulkRole('student')}
                  className={`flex-1 px-4 py-2 rounded-md text-sm font-medium transition-all ${bulkRole === 'student' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'}`}
                >
                  Students
                </button>
                <button
                  type="button"
                  onClick={() => setBulkRole('faculty')}
                  className={`flex-1 px-4 py-2 rounded-md text-sm font-medium transition-all ${bulkRole === 'faculty' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'}`}
                >
                  Faculty
                </button>
              </div>

              {bulkRole === 'student' ? (
                <div className="text-sm text-slate-400 mb-4 max-w-sm mx-auto">
                  <p className="mb-1">Upload an Excel (.xlsx) file with these column headers:</p>
                  <p className="text-slate-300 font-mono text-xs">Full Name, PRN, Department, Graduation Year, Phone No., College email</p>
                  <p className="mt-1 text-xs text-slate-500">Login password is set to each student's PRN.</p>
                </div>
              ) : (
                <div className="text-sm text-slate-400 mb-4 max-w-sm mx-auto">
                  <p className="mb-1">Upload an Excel (.xlsx) file with these column headers:</p>
                  <p className="text-slate-300 font-mono text-xs">Full Name, PRN, Department, Email Id, Phone No., Qualifications</p>
                  <p className="mt-1 text-xs text-slate-500">Login password is set to each faculty member's PRN.</p>
                </div>
              )}

              <button
                type="button"
                onClick={handleDownloadSample}
                className="text-xs text-blue-400 hover:text-blue-300 underline mb-6"
              >
                Download sample {bulkRole === 'student' ? 'Student' : 'Faculty'} file
              </button>

              <input
                type="file"
                accept=".xlsx"
                onChange={(e) => setBulkFile(e.target.files[0])}
                className="block w-full max-w-sm mx-auto text-sm text-slate-400 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-600/20 file:text-blue-400 hover:file:bg-blue-600/30"
                required
              />

              <button type="submit" disabled={bulkSubmitting} className="w-full max-w-sm mx-auto block bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-lg transition-all mt-6 disabled:opacity-50">
                {bulkSubmitting ? 'Uploading...' : 'Upload File'}
              </button>
            </form>
          )}
        </div>

      </div>
    </div>
  );
}
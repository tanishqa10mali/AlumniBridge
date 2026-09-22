import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';

// Same 9-department code list used in Login.jsx / SuperAdminDashboard.jsx.
// Values match what's actually stored in alumni_users.department; labels are for display only.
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
const DEPARTMENT_LABELS = Object.fromEntries(DEPARTMENTS.map(d => [d.code, d.label]));

export default function AlumniDirectory() {
  const navigate = useNavigate();

  const [alumniList, setAlumniList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  const [selectedDept, setSelectedDept] = useState('All');
  const [selectedBatch, setSelectedBatch] = useState('All');
  const [selectedJobField, setSelectedJobField] = useState('All');
  const [selectedLocation, setSelectedLocation] = useState('All');
  const [selectedCompany, setSelectedCompany] = useState('All');

  const [selectedAlumniId, setSelectedAlumniId] = useState(null);
  const [selectedAlumni, setSelectedAlumni] = useState(null);
  const [modalLoading, setModalLoading] = useState(false);

  useEffect(() => {
    fetchAlumniFromBackend();
  }, []);

  const fetchAlumniFromBackend = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/alumni/directory');
      setAlumniList(res.data.data || []);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load alumni directory.');
    } finally {
      setLoading(false);
    }
  };

  // Fetch full profile detail (email, phone, native place, etc. — not included
  // in the directory list response) when a card is clicked.
  useEffect(() => {
    if (!selectedAlumniId) {
      setSelectedAlumni(null);
      return;
    }
    setModalLoading(true);
    api.get(`/alumni/profile/${selectedAlumniId}`)
      .then(res => setSelectedAlumni(res.data.data))
      .catch(() => setSelectedAlumni(null))
      .finally(() => setModalLoading(false));
  }, [selectedAlumniId]);

  // Build filter dropdown options dynamically from whatever data actually exists
  const uniqueValues = (key) =>
    [...new Set(alumniList.map(a => a[key]).filter(Boolean))].sort();

  const batchOptions = [...new Set(alumniList.map(a => a.batch_year).filter(Boolean))].sort((a, b) => b - a);
  const jobFieldOptions = uniqueValues('job_field');
  const locationOptions = uniqueValues('location');
  const companyOptions = uniqueValues('current_company');

  const filteredAlumni = alumniList.filter(alumni => {
    const term = searchTerm.toLowerCase();
    const matchesSearch =
      alumni.full_name.toLowerCase().includes(term) ||
      (alumni.job_title || '').toLowerCase().includes(term);

    const matchesDept = selectedDept === 'All' || alumni.department === selectedDept;
    const matchesBatch = selectedBatch === 'All' || String(alumni.batch_year) === String(selectedBatch);
    const matchesJobField = selectedJobField === 'All' || alumni.job_field === selectedJobField;
    const matchesLocation = selectedLocation === 'All' || alumni.location === selectedLocation;
    const matchesCompany = selectedCompany === 'All' || alumni.current_company === selectedCompany;

    return matchesSearch && matchesDept && matchesBatch && matchesJobField && matchesLocation && matchesCompany;
  });

  const handleMessage = (alumni) => {
    navigate('/messages', { state: { contactEmail: alumni.email, contactName: alumni.full_name } });
    setSelectedAlumniId(null);
  };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#090d16', color: '#f8fafc', fontFamily: 'sans-serif', position: 'relative' }}>

      <div style={{ padding: '30px 20px', maxWidth: '1100px', margin: '0 auto' }}>
        <div style={{ marginBottom: '25px' }}>
          <h2 style={{ margin: '0 0 5px 0', fontSize: '28px' }}>Alumni Directory</h2>
          <p style={{ margin: 0, color: '#94a3b8', fontSize: '14px' }}>Connect and network with fellow graduates from your institution.</p>
        </div>

        {/* --- FILTER CONTROLS BAR --- */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '10px', marginBottom: '30px', backgroundColor: '#1e293b', padding: '16px', borderRadius: '12px', border: '1px solid #334155' }}>

          <input
            type="text"
            placeholder="Search name/role..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ padding: '10px 12px', borderRadius: '8px', border: '1px solid #334155', backgroundColor: '#0f172a', color: '#fff', fontSize: '13px', outline: 'none' }}
          />

          <select
            value={selectedDept}
            onChange={(e) => setSelectedDept(e.target.value)}
            style={{ padding: '10px 12px', borderRadius: '8px', border: '1px solid #334155', backgroundColor: '#0f172a', color: '#fff', fontSize: '13px', outline: 'none', cursor: 'pointer' }}
          >
            <option value="All">All Departments</option>
            {DEPARTMENTS.map(d => (
              <option key={d.code} value={d.code}>{d.code}</option>
            ))}
          </select>

          <select
            value={selectedBatch}
            onChange={(e) => setSelectedBatch(e.target.value)}
            style={{ padding: '10px 12px', borderRadius: '8px', border: '1px solid #334155', backgroundColor: '#0f172a', color: '#fff', fontSize: '13px', outline: 'none', cursor: 'pointer' }}
          >
            <option value="All">All Batches</option>
            {batchOptions.map(y => <option key={y} value={y}>{y}</option>)}
          </select>

          <select
            value={selectedJobField}
            onChange={(e) => setSelectedJobField(e.target.value)}
            style={{ padding: '10px 12px', borderRadius: '8px', border: '1px solid #334155', backgroundColor: '#0f172a', color: '#fff', fontSize: '13px', outline: 'none', cursor: 'pointer' }}
          >
            <option value="All">All Job Fields</option>
            {jobFieldOptions.map(v => <option key={v} value={v}>{v}</option>)}
          </select>

          <select
            value={selectedLocation}
            onChange={(e) => setSelectedLocation(e.target.value)}
            style={{ padding: '10px 12px', borderRadius: '8px', border: '1px solid #334155', backgroundColor: '#0f172a', color: '#fff', fontSize: '13px', outline: 'none', cursor: 'pointer' }}
          >
            <option value="All">All Locations</option>
            {locationOptions.map(v => <option key={v} value={v}>{v}</option>)}
          </select>

          <select
            value={selectedCompany}
            onChange={(e) => setSelectedCompany(e.target.value)}
            style={{ padding: '10px 12px', borderRadius: '8px', border: '1px solid #334155', backgroundColor: '#0f172a', color: '#fff', fontSize: '13px', outline: 'none', cursor: 'pointer' }}
          >
            <option value="All">All Companies</option>
            {companyOptions.map(v => <option key={v} value={v}>{v}</option>)}
          </select>

        </div>

        {loading && <p>Loading alumni directory...</p>}
        {error && <p style={{ color: '#f87171', fontWeight: 'bold' }}>{error}</p>}

        {!loading && !error && filteredAlumni.length === 0 ? (
          <div style={{ padding: '40px', textAlign: 'center', backgroundColor: '#1e293b', borderRadius: '8px', border: '1px solid #334155' }}>
            <p style={{ margin: 0, color: '#94a3b8' }}>No alumni found matching your selected filters.</p>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '20px' }}>
            {filteredAlumni.map((alumni) => (
              <div
                key={alumni.alumni_id}
                onClick={() => setSelectedAlumniId(alumni.alumni_id)}
                style={{
                  border: '1px solid #334155', borderRadius: '12px', padding: '20px', backgroundColor: '#1e293b',
                  display: 'flex', flexDirection: 'column', justifyContent: 'space-between', cursor: 'pointer',
                  transition: 'transform 0.2s, border-color 0.2s'
                }}
                onMouseEnter={(e) => e.currentTarget.style.borderColor = '#60a5fa'}
                onMouseLeave={(e) => e.currentTarget.style.borderColor = '#334155'}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '15px' }}>
                    <Avatar url={alumni.profile_picture_url} name={alumni.full_name} size={48} fontSize={20} />
                    <div>
                      <h4 style={{ margin: '0 0 4px 0', fontSize: '16px', color: '#fff' }}>{alumni.full_name}</h4>
                      <span style={{ fontSize: '11px', padding: '2px 8px', backgroundColor: '#0f172a', borderRadius: '12px', color: '#cbd5e1', border: '1px solid #334155' }}>
                        Batch {alumni.batch_year}
                      </span>
                    </div>
                  </div>

                  {alumni.job_title && <p style={{ margin: '0 0 2px 0', fontSize: '13px', fontWeight: '600', color: '#94a3b8' }}>{alumni.job_title}</p>}
                  {alumni.current_company && <p style={{ margin: '0 0 10px 0', fontSize: '12px', color: '#60a5fa' }}>{alumni.current_company}</p>}
                  <p style={{ margin: '0 0 15px 0', fontSize: '12px', color: '#cbd5e1', lineHeight: '1.4' }}>{DEPARTMENT_LABELS[alumni.department] || alumni.department}</p>
                </div>

                <div style={{ width: '100%', padding: '8px', backgroundColor: '#0f172a', color: '#f8fafc', border: '1px solid #334155', borderRadius: '6px', textAlign: 'center', fontSize: '12px', fontWeight: 'bold' }}>
                  View Profile
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* DETAILED ALUMNI MODAL */}
      {selectedAlumniId && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0, 0, 0, 0.75)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000, padding: '20px', backdropFilter: 'blur(5px)' }}>
          <div style={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '16px', width: '100%', maxWidth: '480px', maxHeight: '90vh', overflowY: 'auto', padding: '25px', position: 'relative', boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.5)' }}>

            <button
              onClick={() => setSelectedAlumniId(null)}
              style={{ position: 'absolute', top: '20px', right: '20px', background: 'none', border: 'none', color: '#94a3b8', fontSize: '20px', cursor: 'pointer' }}
            >
              ✕
            </button>

            {modalLoading || !selectedAlumni ? (
              <p style={{ textAlign: 'center', color: '#94a3b8', padding: '40px 0' }}>
                {modalLoading ? 'Loading profile...' : 'Could not load this profile.'}
              </p>
            ) : (
              <>
                <div style={{ textAlign: 'center', marginBottom: '20px' }}>
                  <div style={{ margin: '0 auto 12px auto' }}>
                    <Avatar url={selectedAlumni.profile_picture_url} name={selectedAlumni.full_name} size={72} fontSize={28} />
                  </div>
                  <h3 style={{ margin: '0 0 4px 0', fontSize: '20px', color: '#fff' }}>{selectedAlumni.full_name}</h3>
                  {selectedAlumni.job_title && <p style={{ margin: '0 0 6px 0', fontSize: '13px', color: '#94a3b8' }}>{selectedAlumni.job_title}</p>}
                  {selectedAlumni.current_company && (
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12px', padding: '4px 10px', backgroundColor: '#0f172a', borderRadius: '20px', border: '1px solid #334155', color: '#cbd5e1', marginBottom: '15px' }}>
                      <span style={{ color: '#60a5fa', fontWeight: 'bold' }}>💼</span> {selectedAlumni.current_company}
                    </div>
                  )}
                  <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '11px', padding: '4px 12px', backgroundColor: '#0f172a', borderRadius: '16px', border: '1px solid #334155', color: '#94a3b8' }}>Batch {selectedAlumni.batch_year}</span>
                    {selectedAlumni.location && <span style={{ fontSize: '11px', padding: '4px 12px', backgroundColor: '#0f172a', borderRadius: '16px', border: '1px solid #334155', color: '#94a3b8' }}>{selectedAlumni.location}</span>}
                  </div>
                </div>

                <div style={{ marginBottom: '20px' }}>
                  <p style={{ fontSize: '10px', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '1px', color: '#64748b', marginBottom: '8px', textAlign: 'center' }}>Personal</p>
                  <div style={{ backgroundColor: '#0f172a', borderRadius: '10px', border: '1px solid #334155', padding: '4px 16px' }}>
                    <DetailRow label="Native Place" value={selectedAlumni.native_place} />
                    <DetailRow label="Phone" value={selectedAlumni.phone_number} />
                    <DetailRow label="Email" value={selectedAlumni.email} last />
                  </div>
                </div>

                <div style={{ marginBottom: '20px' }}>
                  <p style={{ fontSize: '10px', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '1px', color: '#64748b', marginBottom: '8px', textAlign: 'center' }}>Academic</p>
                  <div style={{ backgroundColor: '#0f172a', borderRadius: '10px', border: '1px solid #334155', padding: '4px 16px' }}>
                    <DetailRow label="Department" value={DEPARTMENT_LABELS[selectedAlumni.department] || selectedAlumni.department} />
                    <DetailRow label="Batch Year" value={selectedAlumni.batch_year} last />
                  </div>
                </div>

                <div style={{ marginBottom: '25px' }}>
                  <p style={{ fontSize: '10px', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '1px', color: '#64748b', marginBottom: '8px', textAlign: 'center' }}>Professional</p>
                  <div style={{ backgroundColor: '#0f172a', borderRadius: '10px', border: '1px solid #334155', padding: '4px 16px' }}>
                    <DetailRow label="Job Field" value={selectedAlumni.job_field} />
                    <DetailRow label="Location" value={selectedAlumni.location} />
                    <DetailRow label="Experience" value={selectedAlumni.experience_years != null ? `${selectedAlumni.experience_years} years` : null} />
                    <DetailRow label="Past Company" value={selectedAlumni.past_company} />
                    <DetailRow label="Expertise" value={selectedAlumni.expertise} />
                    {selectedAlumni.linkedin_url ? (
                      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', fontSize: '13px' }}>
                        <span style={{ color: '#94a3b8' }}>LinkedIn</span>
                        <a href={selectedAlumni.linkedin_url.startsWith('http') ? selectedAlumni.linkedin_url : `https://${selectedAlumni.linkedin_url}`}
                           target="_blank" rel="noreferrer" style={{ fontWeight: '500', color: '#60a5fa', textDecoration: 'none' }}>
                          View Profile
                        </a>
                      </div>
                    ) : (
                      <DetailRow label="LinkedIn" value={null} last />
                    )}
                  </div>
                </div>

                <button
                  onClick={() => handleMessage(selectedAlumni)}
                  style={{ width: '100%', padding: '12px', backgroundColor: '#1e40af', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontSize: '14px', fontWeight: 'bold', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px' }}
                >
                  💬 Direct Message {selectedAlumni.full_name.split(' ')[0]}
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function DetailRow({ label, value, last }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: last ? 'none' : '1px solid #1e293b', fontSize: '13px', gap: '15px' }}>
      <span style={{ color: '#94a3b8', minWidth: '90px' }}>{label}</span>
      <span style={{ fontWeight: '500', color: '#fff', textAlign: 'right' }}>{value || '—'}</span>
    </div>
  );
}

function Avatar({ url, name, size, fontSize }) {
  const style = {
    width: `${size}px`, height: `${size}px`, borderRadius: '50%',
    backgroundColor: 'rgba(59, 130, 246, 0.2)', color: '#60a5fa',
    border: '1px solid rgba(59, 130, 246, 0.3)', display: 'flex',
    alignItems: 'center', justifyContent: 'center', fontWeight: 'bold',
    fontSize: `${fontSize}px`, overflow: 'hidden', flexShrink: 0
  };
  if (url) {
    return <img src={url} alt={name} style={{ ...style, objectFit: 'cover' }} />;
  }
  return <div style={style}>{name ? name.charAt(0) : 'U'}</div>;
}
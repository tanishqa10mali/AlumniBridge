import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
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

const DEPARTMENT_LABELS = Object.fromEntries(DEPARTMENTS.map((d) => [d.code, d.label]));

export default function AlumniDirectory({ mode = 'directory' }) {
  const navigate = useNavigate();

  const [viewMode, setViewMode] = useState(mode === 'mentors' ? 'mentors' : 'directory');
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
    setViewMode(mode === 'mentors' ? 'mentors' : 'directory');
  }, [mode]);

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

  useEffect(() => {
    if (!selectedAlumniId) {
      setSelectedAlumni(null);
      return;
    }
    setModalLoading(true);
    api
      .get(`/alumni/profile/${selectedAlumniId}`)
      .then((res) => setSelectedAlumni(res.data.data))
      .catch(() => setSelectedAlumni(null))
      .finally(() => setModalLoading(false));
  }, [selectedAlumniId]);

  const uniqueValues = (key) =>
    [...new Set(alumniList.map((a) => a[key]).filter(Boolean))].sort();

  const batchOptions = [...new Set(alumniList.map((a) => a.batch_year).filter(Boolean))].sort(
    (a, b) => b - a
  );
  const jobFieldOptions = uniqueValues('job_field');
  const locationOptions = uniqueValues('location');
  const companyOptions = uniqueValues('current_company');

  const filteredAlumni = alumniList.filter((alumni) => {
    const term = searchTerm.toLowerCase();
    const matchesSearch =
      alumni.full_name.toLowerCase().includes(term) ||
      (alumni.job_title || '').toLowerCase().includes(term) ||
      (alumni.expertise || '').toLowerCase().includes(term);

    return (
      matchesSearch &&
      (selectedDept === 'All' || alumni.department === selectedDept) &&
      (selectedBatch === 'All' || String(alumni.batch_year) === String(selectedBatch)) &&
      (selectedJobField === 'All' || alumni.job_field === selectedJobField) &&
      (selectedLocation === 'All' || alumni.location === selectedLocation) &&
      (selectedCompany === 'All' || alumni.current_company === selectedCompany)
    );
  });

  const handleMessage = (alumni) => {
    navigate('/messages', {
      state: { contactEmail: alumni.email, contactName: alumni.full_name },
    });
    setSelectedAlumniId(null);
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 pb-6">
      <section className="bg-[#202f68] text-white px-4 py-4 border-b-4 border-[#f4c400]">
        <div className="max-w-4xl mx-auto">
          <h1 className="m-0 text-xl font-extrabold">
            {viewMode === 'mentors' ? 'Mentor Recommendations' : 'Alumni Directory'}
          </h1>
          <p className="mt-1 text-xs text-blue-100">
            {viewMode === 'mentors'
              ? 'AI Mentor Recommendation shell — connect with RIT alumni by domain & batch.'
              : 'Discover and connect with RIT graduates across departments and cities.'}
          </p>

          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={() => setViewMode('directory')}
              className={`min-h-[38px] px-3.5 rounded-full text-xs font-bold ${
                viewMode === 'directory' ? 'bg-[#f4c400] text-slate-900' : 'bg-white/15 text-white'
              }`}
            >
              Directory
            </button>
            <button
              type="button"
              onClick={() => setViewMode('mentors')}
              className={`min-h-[38px] px-3.5 rounded-full text-xs font-bold ${
                viewMode === 'mentors' ? 'bg-[#f4c400] text-slate-900' : 'bg-white/15 text-white'
              }`}
            >
              ✨ Mentor Matches
            </button>
          </div>
        </div>
      </section>

      <main className="max-w-4xl mx-auto px-3 pt-3">
        <div className="bg-white border border-slate-200 rounded-xl p-3 mb-3 shadow-sm">
          <input
            type="text"
            placeholder="Search by name, role, or expertise..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-[16px] outline-none"
          />

          <div className="mt-2.5 flex gap-2 overflow-x-auto pb-1">
            <FilterSelect
              value={selectedDept}
              onChange={setSelectedDept}
              options={DEPARTMENTS.map((d) => ({ value: d.code, label: d.code }))}
              placeholder="All Depts"
            />
            <FilterSelect
              value={selectedBatch}
              onChange={setSelectedBatch}
              options={batchOptions.map((y) => ({ value: y, label: `Batch ${y}` }))}
              placeholder="All Batches"
            />
            <FilterSelect
              value={selectedJobField}
              onChange={setSelectedJobField}
              options={jobFieldOptions.map((v) => ({ value: v, label: v }))}
              placeholder="All Fields"
            />
            <FilterSelect
              value={selectedLocation}
              onChange={setSelectedLocation}
              options={locationOptions.map((v) => ({ value: v, label: v }))}
              placeholder="All Cities"
            />
            <FilterSelect
              value={selectedCompany}
              onChange={setSelectedCompany}
              options={companyOptions.map((v) => ({ value: v, label: v }))}
              placeholder="All Companies"
            />
          </div>
        </div>

        {!loading && !error && (
          <div className="mb-2 px-1 text-xs font-bold text-[#202f68]">
            {filteredAlumni.length} {viewMode === 'mentors' ? 'mentor candidates' : 'alumni found'}
          </div>
        )}

        {loading && (
          <div className="bg-white border border-slate-200 rounded-xl p-6 text-center text-sm text-slate-500">
            Loading alumni directory...
          </div>
        )}

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-xs font-semibold text-red-700 mb-3">
            {error}
          </div>
        )}

        {!loading && !error && filteredAlumni.length === 0 && (
          <div className="bg-white border border-slate-200 rounded-xl p-6 text-center">
            <div className="text-2xl mb-1">🔎</div>
            <h3 className="m-0 text-sm font-bold text-[#202f68]">No Alumni Found</h3>
            <p className="mt-1 text-xs text-slate-500">Try clearing a filter or search term.</p>
          </div>
        )}

        {!loading && !error && filteredAlumni.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {filteredAlumni.map((alumni) => (
              <div
                key={alumni.alumni_id}
                onClick={() => setSelectedAlumniId(alumni.alumni_id)}
                className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-sm active:scale-[0.99] cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <Avatar url={alumni.profile_picture_url} name={alumni.full_name} size={44} fontSize={16} />
                  <div className="min-w-0 flex-1">
                    <h3 className="m-0 text-sm font-bold text-[#202f68] truncate">{alumni.full_name}</h3>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded bg-[#f4c400] text-[#202f68] text-[10px] font-extrabold">
                        Batch {alumni.batch_year}
                      </span>
                      {viewMode === 'mentors' && (
                        <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-800 border border-blue-200 text-[10px] font-bold">
                          Match slot
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {alumni.job_title && (
                  <p className="mt-2 mb-0 text-xs font-bold text-slate-800">{alumni.job_title}</p>
                )}
                {alumni.current_company && (
                  <p className="mt-0.5 mb-0 text-xs font-semibold text-blue-700">{alumni.current_company}</p>
                )}
                <p className="mt-1 mb-0 text-[11px] text-slate-500 line-clamp-1">
                  {DEPARTMENT_LABELS[alumni.department] || alumni.department}
                </p>

                <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-[#202f68]">
                  <span>{viewMode === 'mentors' ? 'View Mentor Profile' : 'View Profile'}</span>
                  <span>→</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {selectedAlumniId && (
        <div
          className="fixed inset-0 z-[1000] bg-slate-900/70 flex items-end sm:items-center justify-center"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedAlumniId(null);
          }}
        >
          <div className="w-full sm:max-w-lg max-h-[90vh] overflow-y-auto bg-white rounded-t-2xl sm:rounded-xl shadow-2xl">
            <div className="bg-[#202f68] text-white p-5 text-center border-b-4 border-[#f4c400] relative">
              <button
                type="button"
                onClick={() => setSelectedAlumniId(null)}
                className="absolute right-3 top-3 w-9 h-9 rounded-full bg-white/15 text-white font-bold"
              >
                ✕
              </button>

              {modalLoading || !selectedAlumni ? (
                <p className="m-0 py-6 text-blue-100 text-sm">
                  {modalLoading ? 'Loading profile...' : 'Could not load this profile.'}
                </p>
              ) : (
                <>
                  <div className="flex justify-center">
                    <Avatar
                      url={selectedAlumni.profile_picture_url}
                      name={selectedAlumni.full_name}
                      size={72}
                      fontSize={26}
                    />
                  </div>
                  <h2 className="mt-2.5 mb-0 text-lg font-extrabold">{selectedAlumni.full_name}</h2>
                  {selectedAlumni.job_title && (
                    <p className="mt-0.5 mb-0 text-xs text-blue-100">{selectedAlumni.job_title}</p>
                  )}
                  {selectedAlumni.current_company && (
                    <p className="mt-0.5 mb-0 text-xs font-bold text-[#f4c400]">
                      {selectedAlumni.current_company}
                    </p>
                  )}
                </>
              )}
            </div>

            {!modalLoading && selectedAlumni && (
              <div className="p-4">
                <div className="flex flex-wrap gap-1.5 mb-3">
                  <Tag>Batch {selectedAlumni.batch_year}</Tag>
                  {selectedAlumni.location && <Tag>📍 {selectedAlumni.location}</Tag>}
                </div>

                <DetailSection title="Personal Information">
                  <DetailRow label="Native Place" value={selectedAlumni.native_place} />
                  <DetailRow label="Phone" value={selectedAlumni.phone_number} />
                  <DetailRow label="Email" value={selectedAlumni.email} last />
                </DetailSection>

                <DetailSection title="Academic Information">
                  <DetailRow
                    label="Department"
                    value={DEPARTMENT_LABELS[selectedAlumni.department] || selectedAlumni.department}
                  />
                  <DetailRow label="Batch Year" value={selectedAlumni.batch_year} last />
                </DetailSection>

                <DetailSection title="Professional Information">
                  <DetailRow label="Job Field" value={selectedAlumni.job_field} />
                  <DetailRow label="Location" value={selectedAlumni.location} />
                  <DetailRow
                    label="Experience"
                    value={
                      selectedAlumni.experience_years != null
                        ? `${selectedAlumni.experience_years} years`
                        : null
                    }
                  />
                  <DetailRow label="Past Company" value={selectedAlumni.past_company} />
                  <DetailRow label="Expertise" value={selectedAlumni.expertise} />
                  <DetailRow label="LinkedIn" value={selectedAlumni.linkedin_url} last />
                </DetailSection>

                <button
                  type="button"
                  onClick={() => handleMessage(selectedAlumni)}
                  className="w-full min-h-[46px] rounded-lg bg-[#55b957] text-white text-sm font-bold"
                >
                  💬 Direct Message {selectedAlumni.full_name.split(' ')[0]}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function FilterSelect({ value, onChange, options, placeholder }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="shrink-0 min-h-[38px] px-3 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700"
    >
      <option value="All">{placeholder}</option>
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  );
}

function DetailSection({ title, children }) {
  return (
    <div className="mb-3">
      <h3 className="m-0 mb-1.5 pb-1 text-[11px] font-extrabold uppercase tracking-wider text-[#202f68] border-b-2 border-[#f4c400]">
        {title}
      </h3>
      <div className="border border-slate-200 rounded-lg px-3 bg-slate-50">{children}</div>
    </div>
  );
}

function DetailRow({ label, value, last }) {
  return (
    <div
      className={`flex justify-between gap-3 py-2 text-xs ${
        last ? '' : 'border-b border-slate-200'
      }`}
    >
      <span className="text-slate-500">{label}</span>
      <span className="font-semibold text-slate-800 text-right break-all">{value || '—'}</span>
    </div>
  );
}

function Avatar({ url, name, size, fontSize }) {
  const style = {
    width: `${size}px`,
    height: `${size}px`,
    fontSize: `${fontSize}px`,
  };
  if (url) {
    return (
      <img
        src={url}
        alt={name}
        style={style}
        className="rounded-full object-cover border-2 border-[#f4c400] shrink-0"
      />
    );
  }
  return (
    <div
      style={style}
      className="rounded-full bg-[#202f68] text-white border-2 border-[#f4c400] flex items-center justify-center font-bold shrink-0"
    >
      {name ? name.charAt(0) : 'U'}
    </div>
  );
}

function Tag({ children }) {
  return (
    <span className="px-2.5 py-1 rounded-md bg-slate-100 border border-slate-200 text-[11px] font-semibold text-slate-700">
      {children}
    </span>
  );
}
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';

// Same department list — DO NOT CHANGE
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

const DEPARTMENT_LABELS = Object.fromEntries(
  DEPARTMENTS.map(d => [d.code, d.label])
);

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
      setError(
        err.response?.data?.error ||
        'Failed to load alumni directory.'
      );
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
      .then(res => setSelectedAlumni(res.data.data))
      .catch(() => setSelectedAlumni(null))
      .finally(() => setModalLoading(false));
  }, [selectedAlumniId]);

  const uniqueValues = (key) =>
    [...new Set(
      alumniList
        .map(a => a[key])
        .filter(Boolean)
    )].sort();

  const batchOptions = [
    ...new Set(
      alumniList
        .map(a => a.batch_year)
        .filter(Boolean)
    )
  ].sort((a, b) => b - a);

  const jobFieldOptions = uniqueValues('job_field');
  const locationOptions = uniqueValues('location');
  const companyOptions = uniqueValues('current_company');

  const filteredAlumni = alumniList.filter(alumni => {
    const term = searchTerm.toLowerCase();

    const matchesSearch =
      alumni.full_name.toLowerCase().includes(term) ||
      (alumni.job_title || '').toLowerCase().includes(term);

    const matchesDept =
      selectedDept === 'All' ||
      alumni.department === selectedDept;

    const matchesBatch =
      selectedBatch === 'All' ||
      String(alumni.batch_year) === String(selectedBatch);

    const matchesJobField =
      selectedJobField === 'All' ||
      alumni.job_field === selectedJobField;

    const matchesLocation =
      selectedLocation === 'All' ||
      alumni.location === selectedLocation;

    const matchesCompany =
      selectedCompany === 'All' ||
      alumni.current_company === selectedCompany;

    return (
      matchesSearch &&
      matchesDept &&
      matchesBatch &&
      matchesJobField &&
      matchesLocation &&
      matchesCompany
    );
  });

  const handleMessage = (alumni) => {
    navigate('/messages', {
      state: {
        contactEmail: alumni.email,
        contactName: alumni.full_name
      }
    });

    setSelectedAlumniId(null);
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        background: '#f5f6f8',
        color: '#172033',
        fontFamily: 'Arial, Helvetica, sans-serif'
      }}
    >

      {/* =====================================================
          PAGE HEADER
      ===================================================== */}

      <section
        style={{
          background: '#202f68',
          color: '#fff',
          padding: '18px 20px',
          borderBottom: '4px solid #f4c400'
        }}
      >
        <div
          style={{
            maxWidth: '1280px',
            margin: '0 auto'
          }}
        >
          <h1
            style={{
              margin: 0,
              fontSize: '26px',
              fontWeight: '800',
              letterSpacing: '-0.3px'
            }}
          >
            Alumni Directory
          </h1>

          <p
            style={{
              margin: '4px 0 0',
              maxWidth: '780px',
              color: '#dbe3f5',
              fontSize: '12.5px',
              lineHeight: '1.35'
            }}
          >
            Discover and connect with graduates of Rajarambapu Institute
            of Technology across different departments, industries and
            locations.
          </p>
        </div>
      </section>


      {/* =====================================================
          MAIN CONTENT
      ===================================================== */}

      <main
        style={{
          maxWidth: '1280px',
          margin: '0 auto',
          padding: '12px 20px 22px'
        }}
      >

        {/* =================================================
            SEARCH + FILTERS
        ================================================= */}

        <div
          style={{
            background: '#fff',
            border: '1px solid #d9dde7',
            borderRadius: '6px',
            padding: '10px 14px',
            marginBottom: '12px',
            boxShadow: '0 2px 6px rgba(0,0,0,0.04)'
          }}
        >

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '7px',
              marginBottom: '8px'
            }}
          >
            <div
              style={{
                width: '4px',
                height: '16px',
                background: '#f4c400'
              }}
            />

            <h2
              style={{
                margin: 0,
                fontSize: '15px',
                color: '#202f68'
              }}
            >
              Find Alumni
            </h2>
          </div>


          {/* Search */}

          <div style={{ marginBottom: '8px' }}>
            <input
              type="text"
              placeholder="Search by alumni name or job title..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{
                width: '100%',
                boxSizing: 'border-box',
                padding: '7px 11px',
                border: '1px solid #cbd1dc',
                borderRadius: '5px',
                background: '#fff',
                color: '#172033',
                fontSize: '12.5px',
                outline: 'none'
              }}
            />
          </div>


          {/* Filters */}

          <div
            style={{
              display: 'grid',
              gridTemplateColumns:
                'repeat(auto-fit, minmax(150px, 1fr))',
              gap: '7px'
            }}
          >

            <FilterSelect
              value={selectedDept}
              onChange={setSelectedDept}
              options={DEPARTMENTS.map(d => ({
                value: d.code,
                label: d.code
              }))}
              placeholder="All Departments"
            />

            <FilterSelect
              value={selectedBatch}
              onChange={setSelectedBatch}
              options={batchOptions.map(y => ({
                value: y,
                label: y
              }))}
              placeholder="All Batches"
            />

            <FilterSelect
              value={selectedJobField}
              onChange={setSelectedJobField}
              options={jobFieldOptions.map(v => ({
                value: v,
                label: v
              }))}
              placeholder="All Job Fields"
            />

            <FilterSelect
              value={selectedLocation}
              onChange={setSelectedLocation}
              options={locationOptions.map(v => ({
                value: v,
                label: v
              }))}
              placeholder="All Locations"
            />

            <FilterSelect
              value={selectedCompany}
              onChange={setSelectedCompany}
              options={companyOptions.map(v => ({
                value: v,
                label: v
              }))}
              placeholder="All Companies"
            />

          </div>

        </div>


        {/* =================================================
            RESULT COUNT
        ================================================= */}

        {!loading && !error && (
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '8px'
            }}
          >
            <div>
              <span
                style={{
                  fontSize: '12.5px',
                  fontWeight: 'bold',
                  color: '#202f68'
                }}
              >
                Alumni Directory
              </span>

              <span
                style={{
                  marginLeft: '7px',
                  fontSize: '11.5px',
                  color: '#6b7280'
                }}
              >
                {filteredAlumni.length} alumni found
              </span>
            </div>
          </div>
        )}


        {/* =================================================
            LOADING
        ================================================= */}

        {loading && (
          <div
            style={{
              background: '#fff',
              border: '1px solid #d9dde7',
              borderRadius: '6px',
              padding: '24px 14px',
              textAlign: 'center'
            }}
          >
            <div
              style={{
                fontSize: '13px',
                color: '#5d6677'
              }}
            >
              Loading alumni directory...
            </div>
          </div>
        )}


        {/* =================================================
            ERROR
        ================================================= */}

        {error && (
          <div
            style={{
              background: '#fff',
              border: '1px solid #e6b8b8',
              borderLeft: '5px solid #c62828',
              borderRadius: '5px',
              padding: '10px 12px',
              color: '#a32020',
              fontSize: '12.5px',
              marginBottom: '10px'
            }}
          >
            {error}
          </div>
        )}


        {/* =================================================
            NO RESULTS
        ================================================= */}

        {!loading &&
          !error &&
          filteredAlumni.length === 0 && (
            <div
              style={{
                background: '#fff',
                border: '1px solid #d9dde7',
                borderRadius: '6px',
                padding: '24px 14px',
                textAlign: 'center'
              }}
            >
              <div
                style={{
                  fontSize: '26px',
                  marginBottom: '6px'
                }}
              >
                🔎
              </div>

              <h3
                style={{
                  margin: '0 0 3px',
                  color: '#202f68',
                  fontSize: '15px'
                }}
              >
                No Alumni Found
              </h3>

              <p
                style={{
                  margin: 0,
                  color: '#707887',
                  fontSize: '12px'
                }}
              >
                No alumni match your selected filters.
              </p>
            </div>
          )}


        {/* =================================================
            ALUMNI CARDS
        ================================================= */}

        {!loading &&
          !error &&
          filteredAlumni.length > 0 && (

            <div
              style={{
                display: 'grid',
                gridTemplateColumns:
                  'repeat(auto-fill, minmax(265px, 1fr))',
                gap: '10px'
              }}
            >

              {filteredAlumni.map((alumni) => (

                <div
                  key={alumni.alumni_id}
                  onClick={() =>
                    setSelectedAlumniId(alumni.alumni_id)
                  }
                  style={{
                    background: '#fff',
                    border: '1px solid #d9dde7',
                    borderRadius: '6px',
                    padding: '11px 12px',
                    cursor: 'pointer',
                    transition:
                      'transform 0.16s, box-shadow 0.16s, border-color 0.16s',
                    boxShadow:
                      '0 2px 5px rgba(0,0,0,0.04)'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform =
                      'translateY(-2px)';
                    e.currentTarget.style.boxShadow =
                      '0 5px 14px rgba(0,0,0,0.09)';
                    e.currentTarget.style.borderColor =
                      '#202f68';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform =
                      'translateY(0)';
                    e.currentTarget.style.boxShadow =
                      '0 2px 5px rgba(0,0,0,0.04)';
                    e.currentTarget.style.borderColor =
                      '#d9dde7';
                  }}
                >

                  {/* Card Top */}

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '9px',
                      marginBottom: '7px'
                    }}
                  >

                    <Avatar
                      url={alumni.profile_picture_url}
                      name={alumni.full_name}
                      size={40}
                      fontSize={15}
                    />

                    <div style={{ minWidth: 0 }}>

                      <h3
                        style={{
                          margin: '0 0 2px',
                          fontSize: '14px',
                          color: '#202f68',
                          fontWeight: '700',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis'
                        }}
                      >
                        {alumni.full_name}
                      </h3>

                      <span
                        style={{
                          display: 'inline-block',
                          background: '#f4c400',
                          color: '#202f68',
                          padding: '1.5px 6px',
                          borderRadius: '3px',
                          fontSize: '9.5px',
                          fontWeight: 'bold'
                        }}
                      >
                        Batch {alumni.batch_year}
                      </span>

                    </div>

                  </div>


                  {/* Job */}

                  {alumni.job_title && (
                    <p
                      style={{
                        margin: '0 0 1px',
                        color: '#333d50',
                        fontSize: '12px',
                        fontWeight: 'bold'
                      }}
                    >
                      {alumni.job_title}
                    </p>
                  )}

                  {alumni.current_company && (
                    <p
                      style={{
                        margin: '0 0 4px',
                        color: '#1d5ca8',
                        fontSize: '11.5px',
                        fontWeight: '600'
                      }}
                    >
                      {alumni.current_company}
                    </p>
                  )}

                  <p
                    style={{
                      margin: '0 0 7px',
                      color: '#697386',
                      fontSize: '11px',
                      lineHeight: '1.25'
                    }}
                  >
                    {DEPARTMENT_LABELS[alumni.department] ||
                      alumni.department}
                  </p>


                  {/* View Button */}

                  <div
                    style={{
                      borderTop: '1px solid #edf0f4',
                      paddingTop: '6px',
                      color: '#202f68',
                      fontSize: '11.5px',
                      fontWeight: 'bold',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center'
                    }}
                  >
                    <span>View Profile</span>
                    <span style={{ fontSize: '13px' }}>
                      →
                    </span>
                  </div>

                </div>

              ))}

            </div>
          )}

      </main>


      {/* =====================================================
          DETAILED ALUMNI MODAL
      ===================================================== */}

      {selectedAlumniId && (

        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(13, 24, 53, 0.72)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            zIndex: 1000,
            padding: '16px',
            backdropFilter: 'blur(3px)'
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setSelectedAlumniId(null);
            }
          }}
        >

          <div
            style={{
              background: '#fff',
              width: '100%',
              maxWidth: '500px',
              maxHeight: '90vh',
              overflowY: 'auto',
              borderRadius: '7px',
              position: 'relative',
              boxShadow: '0 20px 60px rgba(0,0,0,0.3)'
            }}
          >

            {/* Modal Header */}

            <div
              style={{
                background: '#202f68',
                color: '#fff',
                padding: '22px',
                textAlign: 'center',
                borderBottom: '5px solid #f4c400',
                position: 'relative'
              }}
            >

              <button
                onClick={() => setSelectedAlumniId(null)}
                style={{
                  position: 'absolute',
                  right: '14px',
                  top: '12px',
                  background: 'rgba(255,255,255,0.12)',
                  border: 'none',
                  color: '#fff',
                  width: '30px',
                  height: '30px',
                  borderRadius: '50%',
                  cursor: 'pointer',
                  fontSize: '15px'
                }}
              >
                ✕
              </button>


              {modalLoading || !selectedAlumni ? (

                <p
                  style={{
                    margin: 0,
                    padding: '24px 0',
                    color: '#dbe3f5'
                  }}
                >
                  {modalLoading
                    ? 'Loading profile...'
                    : 'Could not load this profile.'}
                </p>

              ) : (

                <>
                  <Avatar
                    url={selectedAlumni.profile_picture_url}
                    name={selectedAlumni.full_name}
                    size={76}
                    fontSize={28}
                  />

                  <h2
                    style={{
                      margin: '10px 0 4px',
                      fontSize: '21px'
                    }}
                  >
                    {selectedAlumni.full_name}
                  </h2>

                  {selectedAlumni.job_title && (
                    <p
                      style={{
                        margin: '0 0 4px',
                        color: '#dbe3f5',
                        fontSize: '13px'
                      }}
                    >
                      {selectedAlumni.job_title}
                    </p>
                  )}

                  {selectedAlumni.current_company && (
                    <p
                      style={{
                        margin: 0,
                        color: '#f4c400',
                        fontWeight: 'bold',
                        fontSize: '13px'
                      }}
                    >
                      {selectedAlumni.current_company}
                    </p>
                  )}
                </>

              )}

            </div>


            {/* Modal Body */}

            {!modalLoading && selectedAlumni && (

              <div style={{ padding: '20px' }}>

                {/* Basic Tags */}

                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '6px',
                    marginBottom: '16px'
                  }}
                >

                  <Tag>
                    Batch {selectedAlumni.batch_year}
                  </Tag>

                  {selectedAlumni.location && (
                    <Tag>
                      📍 {selectedAlumni.location}
                    </Tag>
                  )}

                </div>


                {/* Personal */}

                <DetailSection title="Personal Information">

                  <DetailRow
                    label="Native Place"
                    value={selectedAlumni.native_place}
                  />

                  <DetailRow
                    label="Phone"
                    value={selectedAlumni.phone_number}
                  />

                  <DetailRow
                    label="Email"
                    value={selectedAlumni.email}
                    last
                  />

                </DetailSection>


                {/* Academic */}

                <DetailSection title="Academic Information">

                  <DetailRow
                    label="Department"
                    value={
                      DEPARTMENT_LABELS[
                        selectedAlumni.department
                      ] || selectedAlumni.department
                    }
                  />

                  <DetailRow
                    label="Batch Year"
                    value={selectedAlumni.batch_year}
                    last
                  />

                </DetailSection>


                {/* Professional */}

                <DetailSection title="Professional Information">

                  <DetailRow
                    label="Job Field"
                    value={selectedAlumni.job_field}
                  />

                  <DetailRow
                    label="Location"
                    value={selectedAlumni.location}
                  />

                  <DetailRow
                    label="Experience"
                    value={
                      selectedAlumni.experience_years != null
                        ? `${selectedAlumni.experience_years} years`
                        : null
                    }
                  />

                  <DetailRow
                    label="Past Company"
                    value={selectedAlumni.past_company}
                  />

                  <DetailRow
                    label="Expertise"
                    value={selectedAlumni.expertise}
                  />

                  {selectedAlumni.linkedin_url ? (

                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '9px 0'
                      }}
                    >
                      <span
                        style={{
                          color: '#687386',
                          fontSize: '13px'
                        }}
                      >
                        LinkedIn
                      </span>

                      <a
                        href={
                          selectedAlumni.linkedin_url.startsWith('http')
                            ? selectedAlumni.linkedin_url
                            : `https://${selectedAlumni.linkedin_url}`
                        }
                        target="_blank"
                        rel="noreferrer"
                        style={{
                          color: '#1d5ca8',
                          fontWeight: 'bold',
                          fontSize: '13px',
                          textDecoration: 'none'
                        }}
                      >
                        View Profile →
                      </a>
                    </div>

                  ) : (

                    <DetailRow
                      label="LinkedIn"
                      value={null}
                      last
                    />

                  )}

                </DetailSection>


                {/* Message */}

                <button
                  onClick={() => handleMessage(selectedAlumni)}
                  style={{
                    width: '100%',
                    padding: '11px',
                    background: '#55b957',
                    color: '#fff',
                    border: 'none',
                    borderRadius: '4px',
                    cursor: 'pointer',
                    fontSize: '13px',
                    fontWeight: 'bold',
                    marginTop: '4px',
                    transition: 'background 0.2s'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background =
                      '#46a948';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background =
                      '#55b957';
                  }}
                >
                  💬 Direct Message{' '}
                  {selectedAlumni.full_name.split(' ')[0]}
                </button>

              </div>

            )}

          </div>

        </div>

      )}

    </div>
  );
}


/* =========================================================
   FILTER SELECT
========================================================= */

function FilterSelect({
  value,
  onChange,
  options,
  placeholder
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      style={{
        width: '100%',
        padding: '6.5px 9px',
        border: '1px solid #cbd1dc',
        borderRadius: '5px',
        background: '#fff',
        color: '#293246',
        fontSize: '12px',
        outline: 'none',
        cursor: 'pointer'
      }}
    >
      <option value="All">{placeholder}</option>

      {options.map(option => (
        <option
          key={option.value}
          value={option.value}
        >
          {option.label}
        </option>
      ))}
    </select>
  );
}


/* =========================================================
   DETAIL SECTION
========================================================= */

function DetailSection({ title, children }) {
  return (
    <div style={{ marginBottom: '16px' }}>

      <h3
        style={{
          margin: '0 0 8px',
          color: '#202f68',
          fontSize: '12px',
          fontWeight: 'bold',
          textTransform: 'uppercase',
          letterSpacing: '0.7px',
          borderBottom: '2px solid #f4c400',
          paddingBottom: '5px'
        }}
      >
        {title}
      </h3>

      <div
        style={{
          border: '1px solid #e0e4eb',
          borderRadius: '5px',
          padding: '2px 12px',
          background: '#fafbfc'
        }}
      >
        {children}
      </div>

    </div>
  );
}


/* =========================================================
   DETAIL ROW
========================================================= */

function DetailRow({ label, value, last }) {
  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        gap: '12px',
        padding: '8px 0',
        borderBottom: last
          ? 'none'
          : '1px solid #e7eaf0',
        fontSize: '13px'
      }}
    >
      <span
        style={{
          color: '#687386',
          minWidth: '90px'
        }}
      >
        {label}
      </span>

      <span
        style={{
          color: '#202938',
          fontWeight: '600',
          textAlign: 'right',
          wordBreak: 'break-word'
        }}
      >
        {value || '—'}
      </span>
    </div>
  );
}


/* =========================================================
   AVATAR
========================================================= */

function Avatar({
  url,
  name,
  size,
  fontSize
}) {
  const style = {
    width: `${size}px`,
    height: `${size}px`,
    borderRadius: '50%',
    background: '#202f68',
    color: '#fff',
    border: '2px solid #f4c400',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: 'bold',
    fontSize: `${fontSize}px`,
    overflow: 'hidden',
    flexShrink: 0
  };

  if (url) {
    return (
      <img
        src={url}
        alt={name}
        style={{
          ...style,
          objectFit: 'cover'
        }}
      />
    );
  }

  return (
    <div style={style}>
      {name ? name.charAt(0) : 'U'}
    </div>
  );
}


/* =========================================================
   TAG
========================================================= */

function Tag({ children }) {
  return (
    <span
      style={{
        background: '#eef2f8',
        color: '#34415b',
        border: '1px solid #d6dce7',
        padding: '4px 9px',
        borderRadius: '3px',
        fontSize: '11px',
        fontWeight: '600'
      }}
    >
      {children}
    </span>
  );
}

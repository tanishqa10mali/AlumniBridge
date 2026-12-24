import React, { useState, useEffect, useCallback } from 'react';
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

const OFFICIAL_EVENT_TYPES = [
  'General',
  'Webinar',
  'Reunion',
  'Workshop',
  'Networking',
  'Placement Drive',
];

const ALUMNI_POST_TYPES = ['Job', 'Internship'];

const EMPTY_POST_FORM = {
  title: '',
  description: '',
  event_date: '',
  location: '',
  event_type: 'Reunion',
  apply_link: '',
  target_role: 'All',
  target_department: '',
  target_year: '',
  target_location: '',
  target_job_field: '',
};

const inputStyle = {
  width: '100%',
  boxSizing: 'border-box',
  padding: '8px 10px',
  borderRadius: '4px',
  border: '1px solid #cbd1dc',
  backgroundColor: '#ffffff',
  color: '#172033',
  fontSize: '12.5px',
  outline: 'none',
};

const labelStyle = {
  display: 'block',
  fontSize: '11.5px',
  fontWeight: '700',
  color: '#475569',
  marginBottom: '4px',
};

export default function Events() {
  const currentUser = (() => {
    try {
      return JSON.parse(localStorage.getItem('user') || '{}');
    } catch {
      return {};
    }
  })();

  const role = currentUser.role || 'Student';
  const isAdmin = role === 'Main Admin' || role === 'Department Admin';
  const isAlumni = role === 'Alumni';
  const canPost = isAdmin || isAlumni;

  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'events' | 'jobs'

  const [showModal, setShowModal] = useState(false);
  const [postForm, setPostForm] = useState({
    ...EMPTY_POST_FORM,
    event_type: isAlumni ? 'Job' : 'Reunion',
  });
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const fetchEvents = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/events');
      setEvents(res.data.data || []);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load events.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  const openPostModal = () => {
    setFormError('');
    setPostForm({
      ...EMPTY_POST_FORM,
      event_type: isAlumni ? 'Job' : 'Reunion',
    });
    setShowModal(true);
  };

  const handlePostChange = (e) => {
    const { name, value } = e.target;
    setPostForm(prev => ({ ...prev, [name]: value }));
  };

  const handleCreatePost = async (e) => {
    e.preventDefault();
    setFormError('');
    setStatusMessage('');
    setSubmitting(true);

    try {
      const res = await api.post('/events', postForm);
      setShowModal(false);
      setStatusMessage(res.data.message || 'Posted successfully!');
      await fetchEvents();
      setTimeout(() => setStatusMessage(''), 3500);
    } catch (err) {
      setFormError(err.response?.data?.error || 'Failed to create post.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteEvent = async (eventId) => {
    setError('');
    setStatusMessage('');
    try {
      const res = await api.delete(`/events/${eventId}`);
      setStatusMessage(res.data.message || 'Post deleted.');
      setEvents(prev => prev.filter(ev => ev.event_id !== eventId));
      setTimeout(() => setStatusMessage(''), 3000);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to delete post.');
    }
  };

  const eventItems = events.filter(
    ev => !ALUMNI_POST_TYPES.includes(ev.event_type)
  );
  const jobItems = events.filter(
    ev => ALUMNI_POST_TYPES.includes(ev.event_type)
  );

  const visibleItems =
    activeTab === 'events'
      ? eventItems
      : activeTab === 'jobs'
      ? jobItems
      : events;

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    const d = new Date(`${dateStr}T00:00:00`);
    if (Number.isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  const formatAudience = (ev) => {
    const parts = [];
    if (ev.target_role && ev.target_role !== 'All') {
      parts.push(ev.target_role);
    } else {
      parts.push('All Roles');
    }
    if (ev.target_department) parts.push(`Dept: ${ev.target_department}`);
    if (ev.target_year) parts.push(`Batch: ${ev.target_year}`);
    if (ev.target_location) parts.push(`City: ${ev.target_location}`);
    if (ev.target_job_field) parts.push(`Field: ${ev.target_job_field}`);
    return parts.join(' • ');
  };

  return (
    <div
      style={{
        minHeight: 'calc(100vh - 56px)',
        backgroundColor: '#f5f6f8',
        color: '#172033',
        padding: '14px 16px 28px',
        fontFamily: 'Arial, Helvetica, sans-serif',
      }}
    >
      <div style={{ maxWidth: '1120px', margin: '0 auto' }}>
        {/* TOP GOLD BAR + COMPACT NAVY HEADER */}
        <div style={{ height: '4px', backgroundColor: '#f4c400' }} />
        <div
          style={{
            backgroundColor: '#202f68',
            color: '#ffffff',
            padding: '16px 20px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '12px',
            flexWrap: 'wrap',
            boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
          }}
        >
          <div>
            <h1 style={{ margin: 0, fontSize: '23px', fontWeight: '800' }}>
              Events &amp; Opportunities
            </h1>
            <p style={{ margin: '3px 0 0', fontSize: '12.5px', color: '#dbe3f5' }}>
              Official institute events and job / internship opportunities shared by alumni.
            </p>
          </div>

          {canPost && (
            <button
              type="button"
              onClick={openPostModal}
              style={{
                backgroundColor: '#f4c400',
                color: '#172033',
                border: 'none',
                borderRadius: '4px',
                padding: '8px 14px',
                fontSize: '12.5px',
                fontWeight: '700',
                cursor: 'pointer',
              }}
            >
              + Post Event
            </button>
          )}
        </div>

        {/* ALERTS */}
        {statusMessage && (
          <div
            style={{
              marginTop: '10px',
              padding: '9px 13px',
              backgroundColor: '#eef9f0',
              border: '1px solid #b8dfbf',
              color: '#216b39',
              borderRadius: '4px',
              fontSize: '12.5px',
              fontWeight: '600',
            }}
          >
            ✓ {statusMessage}
          </div>
        )}

        {error && (
          <div
            style={{
              marginTop: '10px',
              padding: '9px 13px',
              backgroundColor: '#fff1f1',
              border: '1px solid #efcaca',
              color: '#b42318',
              borderRadius: '4px',
              fontSize: '12.5px',
              fontWeight: '600',
            }}
          >
            {error}
          </div>
        )}

        {/* COMPACT FILTER TABS */}
        <div
          style={{
            marginTop: '12px',
            backgroundColor: '#ffffff',
            border: '1px solid #dfe3ea',
            borderRadius: '5px',
            padding: '0 14px',
            display: 'flex',
            gap: '20px',
            alignItems: 'center',
            overflowX: 'auto',
          }}
        >
          {[
            { id: 'all', label: `All (${events.length})` },
            { id: 'events', label: `Events (${eventItems.length})` },
            { id: 'jobs', label: `Jobs & Internships (${jobItems.length})` },
          ].map(tab => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                style={{
                  background: 'none',
                  border: 'none',
                  borderBottom: active ? '2.5px solid #f4c400' : '2.5px solid transparent',
                  padding: '9px 2px',
                  fontSize: '12.5px',
                  fontWeight: active ? '700' : '600',
                  color: active ? '#172033' : '#64748b',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* LIST AREA */}
        <div style={{ marginTop: '10px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {loading ? (
            <div
              style={{
                backgroundColor: '#ffffff',
                border: '1px solid #dfe3ea',
                borderRadius: '5px',
                padding: '24px',
                textAlign: 'center',
                fontSize: '13px',
                color: '#64748b',
              }}
            >
              Loading events &amp; opportunities...
            </div>
          ) : visibleItems.length === 0 ? (
            <div
              style={{
                backgroundColor: '#ffffff',
                border: '1px solid #dfe3ea',
                borderRadius: '5px',
                padding: '24px',
                textAlign: 'center',
                fontSize: '13px',
                color: '#64748b',
              }}
            >
              No upcoming posts in this category.
            </div>
          ) : (
            visibleItems.map(ev => (
              <div
                key={ev.event_id}
                style={{
                  backgroundColor: '#ffffff',
                  border: '1px solid #dfe3ea',
                  borderRadius: '5px',
                  padding: '12px 16px',
                  boxShadow: '0 1px 4px rgba(0,0,0,0.03)',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: '10px',
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <h2
                      style={{
                        margin: 0,
                        fontSize: '16px',
                        fontWeight: '700',
                        color: '#202f68',
                      }}
                    >
                      {ev.title}
                    </h2>

                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: '14px',
                        marginTop: '5px',
                        fontSize: '12px',
                        color: '#475569',
                      }}
                    >
                      <span>📅 {formatDate(ev.event_date)}</span>
                      <span>📍 {ev.location}</span>
                    </div>

                    <div
                      style={{
                        marginTop: '4px',
                        fontSize: '11.5px',
                        fontWeight: '700',
                        color: '#1d5ca8',
                      }}
                    >
                      Audience: {formatAudience(ev)}
                    </div>

                    {ev.description && (
                      <p
                        style={{
                          margin: '6px 0 0',
                          fontSize: '12.5px',
                          color: '#334155',
                          lineHeight: 1.4,
                        }}
                      >
                        {ev.description}
                      </p>
                    )}

                    {ev.apply_link && (
                      <div style={{ marginTop: '6px' }}>
                        <a
                          href={ev.apply_link}
                          target="_blank"
                          rel="noreferrer"
                          style={{
                            fontSize: '12px',
                            fontWeight: '700',
                            color: '#1d5ca8',
                            textDecoration: 'none',
                          }}
                        >
                          Apply / View Link →
                        </a>
                      </div>
                    )}
                  </div>

                  <span
                    style={{
                      flexShrink: 0,
                      backgroundColor: '#f1f5f9',
                      color: '#334155',
                      border: '1px solid #cbd5e1',
                      borderRadius: '4px',
                      padding: '3px 9px',
                      fontSize: '11px',
                      fontWeight: '700',
                    }}
                  >
                    {ev.event_type}
                  </span>
                </div>

                <div
                  style={{
                    marginTop: '10px',
                    paddingTop: '8px',
                    borderTop: '1px solid #f1f5f9',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '10px',
                  }}
                >
                  <span style={{ fontSize: '11.5px', color: '#64748b' }}>
                    Posted by <strong style={{ color: '#334155' }}>{ev.posted_by_name}</strong> ·{' '}
                    {ev.posted_by_role}
                  </span>

                  {ev.can_delete && (
                    <button
                      type="button"
                      onClick={() => handleDeleteEvent(ev.event_id)}
                      style={{
                        backgroundColor: '#fff5f5',
                        color: '#c62828',
                        border: '1px solid #f5c2c7',
                        borderRadius: '4px',
                        padding: '4px 10px',
                        fontSize: '11.5px',
                        fontWeight: '700',
                        cursor: 'pointer',
                      }}
                    >
                      Delete
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* CREATE EVENT / OPENING MODAL */}
      {showModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            zIndex: 1000,
            padding: '14px',
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowModal(false);
          }}
        >
          <div
            style={{
              backgroundColor: '#ffffff',
              width: '100%',
              maxWidth: '520px',
              maxHeight: '90vh',
              overflowY: 'auto',
              borderRadius: '6px',
              borderTop: '4px solid #f4c400',
              padding: '18px',
              boxShadow: '0 16px 40px rgba(0,0,0,0.25)',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '12px',
              }}
            >
              <h2 style={{ margin: 0, fontSize: '17px', color: '#202f68' }}>
                {isAlumni ? 'Post Job / Internship' : 'Post Event'}
              </h2>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: '16px',
                  cursor: 'pointer',
                  color: '#64748b',
                }}
              >
                ✕
              </button>
            </div>

            {formError && (
              <div
                style={{
                  marginBottom: '10px',
                  padding: '8px 10px',
                  backgroundColor: '#fff1f1',
                  border: '1px solid #efcaca',
                  color: '#b42318',
                  borderRadius: '4px',
                  fontSize: '12px',
                }}
              >
                {formError}
              </div>
            )}

            <form onSubmit={handleCreatePost} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div>
                <label style={labelStyle}>Title *</label>
                <input
                  type="text"
                  name="title"
                  value={postForm.title}
                  onChange={handlePostChange}
                  style={inputStyle}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={labelStyle}>Date *</label>
                  <input
                    type="date"
                    name="event_date"
                    value={postForm.event_date}
                    onChange={handlePostChange}
                    style={inputStyle}
                    required
                  />
                </div>

                <div>
                  <label style={labelStyle}>Type *</label>
                  <select
                    name="event_type"
                    value={postForm.event_type}
                    onChange={handlePostChange}
                    style={inputStyle}
                  >
                    {(isAlumni ? ALUMNI_POST_TYPES : OFFICIAL_EVENT_TYPES).map(t => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={labelStyle}>Location / Venue *</label>
                  <input
                    type="text"
                    name="location"
                    value={postForm.location}
                    onChange={handlePostChange}
                    style={inputStyle}
                    required
                  />
                </div>

                <div>
                  <label style={labelStyle}>Apply / Registration Link</label>
                  <input
                    type="url"
                    name="apply_link"
                    placeholder="https://..."
                    value={postForm.apply_link}
                    onChange={handlePostChange}
                    style={inputStyle}
                  />
                </div>
              </div>

              <div>
                <label style={labelStyle}>Description</label>
                <textarea
                  name="description"
                  rows={2}
                  value={postForm.description}
                  onChange={handlePostChange}
                  style={{ ...inputStyle, resize: 'vertical' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={labelStyle}>Target Role</label>
                  <select
                    name="target_role"
                    value={postForm.target_role}
                    onChange={handlePostChange}
                    style={inputStyle}
                  >
                    <option value="All">All</option>
                    <option value="Student">Student</option>
                    <option value="Alumni">Alumni</option>
                    <option value="Faculty">Faculty</option>
                  </select>
                </div>

                <div>
                  <label style={labelStyle}>Target Department</label>
                  <select
                    name="target_department"
                    value={postForm.target_department}
                    onChange={handlePostChange}
                    style={inputStyle}
                  >
                    <option value="">All Departments</option>
                    {DEPARTMENTS.map(d => (
                      <option key={d.code} value={d.code}>
                        {d.code}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px' }}>
                <div>
                  <label style={labelStyle}>Target Batch/Year</label>
                  <input
                    type="number"
                    name="target_year"
                    placeholder="e.g. 2028"
                    value={postForm.target_year}
                    onChange={handlePostChange}
                    style={inputStyle}
                  />
                </div>

                <div>
                  <label style={labelStyle}>Target City</label>
                  <input
                    type="text"
                    name="target_location"
                    placeholder="e.g. Pune"
                    value={postForm.target_location}
                    onChange={handlePostChange}
                    style={inputStyle}
                  />
                </div>

                <div>
                  <label style={labelStyle}>Target Job Field</label>
                  <input
                    type="text"
                    name="target_job_field"
                    placeholder="e.g. IT"
                    value={postForm.target_job_field}
                    onChange={handlePostChange}
                    style={inputStyle}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '6px' }}>
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  style={{
                    padding: '8px 14px',
                    borderRadius: '4px',
                    border: '1px solid #cbd1dc',
                    backgroundColor: '#ffffff',
                    color: '#475569',
                    fontSize: '12px',
                    fontWeight: '700',
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  style={{
                    padding: '8px 16px',
                    borderRadius: '4px',
                    border: 'none',
                    backgroundColor: '#202f68',
                    color: '#ffffff',
                    fontSize: '12px',
                    fontWeight: '700',
                    cursor: submitting ? 'not-allowed' : 'pointer',
                    opacity: submitting ? 0.65 : 1,
                  }}
                >
                  {submitting ? 'Posting...' : 'Publish'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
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

const ROLE_POST_TYPES = {
  'Main Admin': ['Event', 'Achievement'],
  'Department Admin': ['Event', 'Achievement'],
  Alumni: ['Job', 'Internship', 'Achievement'],
  Student: ['Achievement'],
  Faculty: ['Achievement'],
};

const ALUMNI_OPPORTUNITY_TYPES = ['Job', 'Internship'];

const EMPTY_POST_FORM = {
  title: '',
  description: '',
  event_date: '',
  location: '',
  event_type: 'Achievement',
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
  padding: '10px 12px',
  borderRadius: '8px',
  border: '1px solid #cbd1dc',
  backgroundColor: '#ffffff',
  color: '#172033',
  fontSize: '16px',
  outline: 'none',
};

const labelStyle = {
  display: 'block',
  fontSize: '12px',
  fontWeight: '700',
  color: '#475569',
  marginBottom: '4px',
};

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const commaIdx = result.indexOf(',');
      resolve({
        mimeType: file.type || 'image/jpeg',
        base64: commaIdx >= 0 ? result.slice(commaIdx + 1) : result,
        previewUrl: result,
      });
    };
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}

export default function Events() {
  const [searchParams, setSearchParams] = useSearchParams();

  const currentUser = (() => {
    try {
      return JSON.parse(localStorage.getItem('user') || '{}');
    } catch {
      return {};
    }
  })();

  const role = currentUser.role || 'Student';
  const allowedPostTypes = ROLE_POST_TYPES[role] || ['Achievement'];
  const defaultPostType = allowedPostTypes[0];
  const canPost = Boolean(ROLE_POST_TYPES[role]);

  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [activeTab, setActiveTab] = useState('all');

  const [showModal, setShowModal] = useState(false);
  const [postForm, setPostForm] = useState({
    ...EMPTY_POST_FORM,
    event_type: defaultPostType,
  });
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  // Post Assistant multimodal state
  const [aiNotes, setAiNotes] = useState('');
  const [aiImage, setAiImage] = useState(null); // { name, mimeType, base64, previewUrl }
  const [aiDraft, setAiDraft] = useState(null);
  const [aiReasons, setAiReasons] = useState([]);
  const [aiLoading, setAiLoading] = useState(false);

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

  const openPostModal = useCallback(() => {
    setFormError('');
    setAiDraft(null);
    setAiReasons([]);
    setAiImage(null);
    setAiNotes('');
    setPostForm({
      ...EMPTY_POST_FORM,
      event_type: defaultPostType,
      target_role: role === 'Alumni' ? 'Student' : 'All',
      target_department: currentUser.department || '',
    });
    setShowModal(true);
  }, [defaultPostType, role, currentUser.department]);

  useEffect(() => {
    if (searchParams.get('new') === '1' && canPost) {
      openPostModal();
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, canPost, openPostModal, setSearchParams]);

  const handlePostChange = (e) => {
    const { name, value } = e.target;
    setPostForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleImageChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) {
      setAiImage(null);
      return;
    }
    setFormError('');
    if (file.size > 4 * 1024 * 1024) {
      setFormError('Image must be 4 MB or smaller.');
      return;
    }
    try {
      const parsed = await fileToBase64(file);
      setAiImage({ name: file.name, ...parsed });
    } catch (err) {
      setFormError(err.message);
    }
  };

  const handleGenerateDraft = async () => {
    setFormError('');
    setAiLoading(true);
    try {
      const res = await api.post('/ai/post-assistant/draft', {
        notes: aiNotes,
        title: postForm.title,
        event_date: postForm.event_date,
        location: postForm.location,
        event_type: postForm.event_type,
        apply_link: postForm.apply_link,
        target_role: postForm.target_role,
        target_department: postForm.target_department,
        target_year: postForm.target_year,
        target_location: postForm.target_location,
        target_job_field: postForm.target_job_field,
        image_base64: aiImage?.base64 || undefined,
        image_mime_type: aiImage?.mimeType || undefined,
      });

      const draft = res.data?.data?.draft || null;
      const serverAllowed = res.data?.data?.allowed_post_types || allowedPostTypes;
      setAiDraft(draft);
      setAiReasons(res.data?.reasons || []);

      if (draft) {
        const safeType = serverAllowed.includes(draft.event_type)
          ? draft.event_type
          : serverAllowed[0];
        setPostForm((prev) => ({
          ...prev,
          title: draft.title || prev.title,
          description: draft.description || prev.description,
          event_date: draft.event_date || prev.event_date,
          location: draft.location || prev.location,
          event_type: safeType,
          target_role: draft.target_role || prev.target_role,
          target_department: draft.target_department ?? prev.target_department,
        }));
      }
    } catch (err) {
      setFormError(
        err.response?.data?.reasons?.[0] ||
          err.response?.data?.error ||
          'Failed to generate AI draft.'
      );
    } finally {
      setAiLoading(false);
    }
  };

  const handleCreatePost = async (e) => {
    e.preventDefault();
    setFormError('');
    setStatusMessage('');
    setSubmitting(true);

    try {
      const payload = {
        ...postForm,
        event_type: allowedPostTypes.includes(postForm.event_type)
          ? postForm.event_type
          : defaultPostType,
      };
      const res = await api.post('/events', payload);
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
      setEvents((prev) => prev.filter((ev) => ev.event_id !== eventId));
      setTimeout(() => setStatusMessage(''), 3000);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to delete post.');
    }
  };

  const achievementItems = events.filter((ev) => ev.event_type === 'Achievement');
  const opportunityItems = events.filter((ev) => ALUMNI_OPPORTUNITY_TYPES.includes(ev.event_type));
  const eventItems = events.filter(
    (ev) => ev.event_type !== 'Achievement' && !ALUMNI_OPPORTUNITY_TYPES.includes(ev.event_type)
  );

  const visibleItems =
    activeTab === 'events'
      ? eventItems
      : activeTab === 'jobs'
      ? opportunityItems
      : activeTab === 'achievements'
      ? achievementItems
      : events;

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    const d = new Date(`${dateStr}T00:00:00`);
    if (Number.isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  };

  const formatAudience = (ev) => {
    const parts = [ev.target_role && ev.target_role !== 'All' ? ev.target_role : 'All Roles'];
    if (ev.target_department) parts.push(`Dept: ${ev.target_department}`);
    if (ev.target_year) parts.push(`Batch: ${ev.target_year}`);
    if (ev.target_location) parts.push(`City: ${ev.target_location}`);
    if (ev.target_job_field) parts.push(`Field: ${ev.target_job_field}`);
    return parts.join(' • ');
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 pb-6">
      <div className="max-w-3xl mx-auto px-3 pt-3">
        <div className="h-1 bg-[#f4c400] rounded-t-md" />
        <div className="bg-[#202f68] text-white px-4 py-4 rounded-b-lg flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="m-0 text-xl font-extrabold">Events &amp; Opportunities</h1>
            <p className="mt-1 text-xs text-blue-100">
              Role access ({role}): {allowedPostTypes.join(', ')}
            </p>
          </div>

          {canPost && (
            <button
              type="button"
              onClick={openPostModal}
              className="shrink-0 min-h-[44px] px-3.5 py-2 rounded-lg bg-[#f4c400] text-slate-900 text-xs font-extrabold"
            >
              + Post
            </button>
          )}
        </div>

        {statusMessage && (
          <div className="mt-3 px-3 py-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
            ✓ {statusMessage}
          </div>
        )}

        {error && (
          <div className="mt-3 px-3 py-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
            {error}
          </div>
        )}

        <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {[
            { id: 'all', label: `All (${events.length})` },
            { id: 'events', label: `Events (${eventItems.length})` },
            { id: 'jobs', label: `Jobs & Internships (${opportunityItems.length})` },
            { id: 'achievements', label: `Achievements (${achievementItems.length})` },
          ].map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`shrink-0 min-h-[40px] px-4 rounded-full text-xs font-bold border transition ${
                  active
                    ? 'bg-[#202f68] text-white border-[#202f68]'
                    : 'bg-white text-slate-600 border-slate-200'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="mt-3 flex flex-col gap-3">
          {loading ? (
            <div className="bg-white border border-slate-200 rounded-xl p-6 text-center text-sm text-slate-500">
              Loading posts...
            </div>
          ) : visibleItems.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-6 text-center text-sm text-slate-500">
              No posts in this category.
            </div>
          ) : (
            visibleItems.map((ev) => (
              <article
                key={ev.event_id}
                className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm"
              >
                <div className="flex items-start justify-between gap-2">
                  <h2 className="m-0 text-base font-bold text-[#202f68] leading-snug">{ev.title}</h2>
                  <span className="shrink-0 px-2.5 py-1 rounded-full bg-slate-100 border border-slate-200 text-[11px] font-bold text-slate-700">
                    {ev.event_type}
                  </span>
                </div>

                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
                  <span>📅 {formatDate(ev.event_date)}</span>
                  <span>📍 {ev.location}</span>
                </div>

                <div className="mt-1.5 text-[11px] font-bold text-blue-700">
                  Audience: {formatAudience(ev)}
                </div>

                {ev.description && (
                  <p className="mt-2 text-xs text-slate-700 leading-relaxed whitespace-pre-line">
                    {ev.description}
                  </p>
                )}

                {ev.apply_link && (
                  <a
                    href={ev.apply_link}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-block mt-2 text-xs font-bold text-blue-700"
                  >
                    Apply / View Link →
                  </a>
                )}

                <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-500 truncate">
                    By <strong className="text-slate-700">{ev.posted_by_name}</strong> · {ev.posted_by_role}
                  </span>

                  {ev.can_delete && (
                    <button
                      type="button"
                      onClick={() => handleDeleteEvent(ev.event_id)}
                      className="min-h-[36px] px-3 rounded-lg bg-red-50 text-red-700 border border-red-200 text-xs font-bold"
                    >
                      Delete
                    </button>
                  )}
                </div>
              </article>
            ))
          )}
        </div>
      </div>

      {showModal && (
        <div
          className="fixed inset-0 z-[1000] bg-slate-900/65 flex items-end sm:items-center justify-center"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowModal(false);
          }}
        >
          <div className="w-full sm:max-w-lg max-h-[92vh] overflow-y-auto bg-white rounded-t-2xl sm:rounded-xl border-t-4 border-[#f4c400] p-4 pb-8 shadow-2xl">
            <div className="flex items-center justify-between mb-3">
              <h2 className="m-0 text-base font-extrabold text-[#202f68]">
                Create Post ({role})
              </h2>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="w-10 h-10 rounded-full text-slate-500 font-bold"
              >
                ✕
              </button>
            </div>

            {/* Role-Gated Post Assistant */}
            <div className="mb-4 p-3 rounded-xl bg-blue-50/70 border border-blue-200">
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-xs font-extrabold text-[#202f68]">
                  ✨ Post Assistant (Poster + Caption)
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900">
                  Draft Only
                </span>
              </div>

              <label style={labelStyle}>Poster / Certificate / Flyer Image</label>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={handleImageChange}
                className="w-full text-xs text-slate-700 mb-2"
              />

              {aiImage?.previewUrl && (
                <div className="mb-2 flex items-center gap-2.5 bg-white p-2 rounded-lg border border-blue-100">
                  <img
                    src={aiImage.previewUrl}
                    alt={aiImage.name}
                    className="w-12 h-12 rounded object-cover shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-slate-800 truncate">{aiImage.name}</div>
                    <button
                      type="button"
                      onClick={() => setAiImage(null)}
                      className="text-[11px] font-bold text-red-600"
                    >
                      Remove image
                    </button>
                  </div>
                </div>
              )}

              <textarea
                rows={2}
                value={aiNotes}
                onChange={(e) => setAiNotes(e.target.value)}
                placeholder="Optional notes (role, batch, venue, prize, deadline)..."
                style={inputStyle}
              />

              <button
                type="button"
                disabled={aiLoading}
                onClick={handleGenerateDraft}
                className="mt-2 w-full min-h-[42px] rounded-lg bg-[#202f68] text-white text-xs font-bold disabled:opacity-60"
              >
                {aiLoading ? 'Generating Draft...' : 'Generate AI Caption & Fill Form'}
              </button>

              {aiDraft && aiReasons.length > 0 && (
                <div className="mt-2 text-[11px] text-slate-600">
                  {aiReasons.join(' ')}
                </div>
              )}
            </div>

            {formError && (
              <div className="mb-3 p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
                {formError}
              </div>
            )}

            <form onSubmit={handleCreatePost} className="flex flex-col gap-3">
              <div>
                <label style={labelStyle}>Section / Post Type ({role}) *</label>
                <select
                  name="event_type"
                  value={postForm.event_type}
                  onChange={handlePostChange}
                  style={inputStyle}
                >
                  {allowedPostTypes.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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

              <div>
                <label style={labelStyle}>Caption / Description</label>
                <textarea
                  name="description"
                  rows={4}
                  value={postForm.description}
                  onChange={handlePostChange}
                  style={inputStyle}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                    {DEPARTMENTS.map((d) => (
                      <option key={d.code} value={d.code}>
                        {d.code}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label style={labelStyle}>Batch</label>
                  <input
                    type="number"
                    name="target_year"
                    placeholder="2028"
                    value={postForm.target_year}
                    onChange={handlePostChange}
                    style={inputStyle}
                  />
                </div>
                <div>
                  <label style={labelStyle}>City</label>
                  <input
                    type="text"
                    name="target_location"
                    placeholder="Pune"
                    value={postForm.target_location}
                    onChange={handlePostChange}
                    style={inputStyle}
                  />
                </div>
                <div>
                  <label style={labelStyle}>Field</label>
                  <input
                    type="text"
                    name="target_job_field"
                    placeholder="IT"
                    value={postForm.target_job_field}
                    onChange={handlePostChange}
                    style={inputStyle}
                  />
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 min-h-[44px] rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 min-h-[44px] rounded-lg bg-[#202f68] text-white text-xs font-bold disabled:opacity-60"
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
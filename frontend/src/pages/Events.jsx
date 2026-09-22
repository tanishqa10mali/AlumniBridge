import React, { useState, useEffect } from 'react';

// TOGGLE THIS FLAG:
// 'true' = Standalone frontend using mock data
// 'false' = Live mode connected to your backend team's Express server
const USE_MOCK_DATA = true; 
const API_BASE_URL = 'http://localhost:5000/api/events';

export default function Events() {
  const [events, setEvents] = useState([
    {
      event_id: 1,
      title: 'Annual Alumni Meetup 2026',
      description: 'Connect with fellow alumni and network across industries.',
      event_date: '2026-09-15',
      location: 'Main Campus Auditorium',
      event_type: 'Reunion',
      posted_by_role: 'Admin',
      posted_by_name: 'System Administrator'
    },
    {
      event_id: 2,
      title: 'Web Development Workshop',
      description: 'Learn modern React and Node.js best practices.',
      event_date: '2026-10-05',
      location: 'Online - Zoom',
      event_type: 'Workshop',
      posted_by_role: 'Alumni',
      posted_by_name: 'Jane Doe'
    }
  ]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    event_date: '',
    location: '',
    event_type: 'General'
  });
  const [formSuccess, setFormSuccess] = useState('');
  const [formError, setFormError] = useState('');

  const currentUser = {
    role: localStorage.getItem('userRole') || 'Faculty', 
    id: localStorage.getItem('userId') || 1,
    name: localStorage.getItem('userName') || 'John Doe'
  };

  const canCreateEvent = currentUser.role === 'Admin' || currentUser.role === 'Alumni';

  useEffect(() => {
    if (!USE_MOCK_DATA) {
      fetchEventsFromBackend();
    }
  }, []);

  const fetchEventsFromBackend = async () => {
    setLoading(true);
    try {
      const response = await fetch(API_BASE_URL);
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Failed to fetch events');
      setEvents(result.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setFormSuccess('');
    setFormError('');

    if (!canCreateEvent) {
      setFormError('Unauthorized: Students and Faculty are not permitted to post events.');
      return;
    }

    const newEvent = {
      event_id: Date.now(),
      ...formData,
      description: formData.description || 'N/A',
      posted_by_role: currentUser.role,
      posted_by_name: currentUser.name
    };
    setEvents([newEvent, ...events]);
    setFormSuccess('Event posted successfully!');
    setFormData({ title: '', description: '', event_date: '', location: '', event_type: 'General' });
  };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f4f6f9', padding: '30px 20px', fontFamily: 'sans-serif' }}>
      <div style={{ maxWidth: '800px', margin: '0 auto' }}>
        
        {/* Simple Top Bar */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '25px', background: '#fff', padding: '15px 20px', borderRadius: '8px', border: '1px solid #ddd' }}>
          <h2 style={{ margin: 0, color: '#333' }}>Events Hub</h2>
          <span style={{ fontSize: '13px', background: '#e9ecef', padding: '6px 12px', borderRadius: '20px', color: '#495057' }}>
            Logged in as: <strong>{currentUser.role}</strong>
          </span>
        </div>

        {/* CREATE EVENT FORM */}
        {canCreateEvent ? (
          <div style={{ background: '#ffffff', border: '1px solid #ddd', padding: '25px', borderRadius: '8px', marginBottom: '30px', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
            <h3 style={{ marginTop: 0, marginBottom: '15px' }}>Post a New Event</h3>
            {formSuccess && <p style={{ color: 'green', fontWeight: 'bold' }}>{formSuccess}</p>}
            {formError && <p style={{ color: 'red', fontWeight: 'bold' }}>{formError}</p>}

            <form onSubmit={handleSubmit}>
              <div style={{ marginBottom: '15px' }}>
                <label style={{ display: 'block', fontWeight: '500', marginBottom: '5px' }}>Event Title*: </label>
                <input
                  type="text"
                  name="title"
                  value={formData.title}
                  onChange={handleChange}
                  required
                  style={{ width: '100%', padding: '10px', borderRadius: '4px', border: '1px solid #ccc', boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ marginBottom: '15px' }}>
                <label style={{ display: 'block', fontWeight: '500', marginBottom: '5px' }}>Description: </label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  rows="3"
                  style={{ width: '100%', padding: '10px', borderRadius: '4px', border: '1px solid #ccc', boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ marginBottom: '15px' }}>
                <label style={{ display: 'block', fontWeight: '500', marginBottom: '5px' }}>Event Date*: </label>
                <input
                  type="date"
                  name="event_date"
                  value={formData.event_date}
                  onChange={handleChange}
                  required
                  style={{ width: '100%', padding: '10px', borderRadius: '4px', border: '1px solid #ccc', boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ marginBottom: '15px' }}>
                <label style={{ display: 'block', fontWeight: '500', marginBottom: '5px' }}>Location*: </label>
                <input
                  type="text"
                  name="location"
                  value={formData.location}
                  onChange={handleChange}
                  required
                  style={{ width: '100%', padding: '10px', borderRadius: '4px', border: '1px solid #ccc', boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontWeight: '500', marginBottom: '5px' }}>Event Type: </label>
                <select
                  name="event_type"
                  value={formData.event_type}
                  onChange={handleChange}
                  style={{ width: '100%', padding: '10px', borderRadius: '4px', border: '1px solid #ccc', boxSizing: 'border-box', backgroundColor: '#fff' }}
                >
                  <option value="General">General</option>
                  <option value="Webinar">Webinar</option>
                  <option value="Reunion">Reunion</option>
                  <option value="Workshop">Workshop</option>
                  <option value="Networking">Networking</option>
                </select>
              </div>

              <button type="submit" style={{ padding: '10px 20px', backgroundColor: '#007bff', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}>
                Create Event
              </button>
            </form>
          </div>
        ) : (
          <div style={{ padding: '15px 20px', backgroundColor: '#e9ecef', borderRadius: '6px', marginBottom: '25px', border: '1px solid #ced4da' }}>
            <p style={{ margin: 0, color: '#495057', fontSize: '14px' }}>
              ℹ️ You are viewing as a <strong>{currentUser.role}</strong>. Event creation is reserved for Admins and Alumni.
            </p>
          </div>
        )}

        {/* EVENT LISTINGS */}
        <h3 style={{ marginBottom: '15px', color: '#333' }}>Upcoming Events</h3>
        {loading && <p>Loading events...</p>}
        {error && <p style={{ color: 'red' }}>{error}</p>}

        {events.length === 0 ? (
          <div style={{ background: '#fff', padding: '30px', textAlign: 'center', borderRadius: '8px', border: '1px solid #ddd' }}>
            <p style={{ color: '#666', margin: 0 }}>No upcoming events found.</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
            {events.map((event) => (
              <div
                key={event.event_id}
                style={{
                  border: '1px solid #ddd',
                  borderRadius: '8px',
                  padding: '20px',
                  backgroundColor: '#fff',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.05)'
                }}
              >
                <h4 style={{ margin: '0 0 10px 0', color: '#007bff', fontSize: '18px' }}>{event.title}</h4>
                <p style={{ margin: '4px 0', fontSize: '14px' }}><strong>Type:</strong> {event.event_type}</p>
                <p style={{ margin: '4px 0', fontSize: '14px' }}><strong>Date:</strong> {event.event_date}</p>
                <p style={{ margin: '4px 0', fontSize: '14px' }}><strong>Location:</strong> {event.location}</p>
                <p style={{ margin: '8px 0', fontSize: '14px', color: '#444' }}><strong>Description:</strong> {event.description}</p>
                <p style={{ margin: '12px 0 0 0', fontSize: '12px', color: '#666', borderTop: '1px solid #eee', paddingTop: '8px' }}>
                  Posted by: <strong>{event.posted_by_name}</strong> ({event.posted_by_role})
                </p>
              </div>
            ))}
          </div>
        )}

      </div>
    </div>
  );
}
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import api from '../api';
import CameraCapture from '../components/CameraCapture';
import MessageAttachment from '../components/MessageAttachment';

const ellipsis = { whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' };
const row = { display: 'flex', alignItems: 'center', gap: '9px' };
const between = { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' };
const center = { display: 'flex', alignItems: 'center', justifyContent: 'center' };
const note = { padding: '18px 12px', fontSize: '12px', color: '#64748b', textAlign: 'center' };
const outlineBtn = { padding: '5px 10px', borderRadius: '4px', border: '1px solid #cbd5e1', backgroundColor: '#fff', color: '#202f68', fontSize: '11.5px', fontWeight: 700, cursor: 'pointer', flexShrink: 0 };
const textInput = { boxSizing: 'border-box', padding: '8px 11px', borderRadius: '4px', border: '1px solid #cbd5e1', fontSize: '12.5px', color: '#172033' };

const avatar = (size, bg, color) => ({ ...center, width: size, height: size, minWidth: size, borderRadius: '50%', backgroundColor: bg, color, fontSize: '11px', fontWeight: 700 });

const same = (a, b) => String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase();

const formatDate = (value, options) => {
  const d = new Date(value);
  if (!value || Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('en-US', options);
};

const getInitials = (nameOrEmail) => {
  const clean = String(nameOrEmail || 'U').trim();
  const parts = clean.split(/\s+/);
  return (parts.length >= 2 ? parts[0][0] + parts[1][0] : clean.slice(0, 2)).toUpperCase();
};

export default function Messages() {
  const location = useLocation();
  const routeState = location.state || {};

  const currentUser = (() => {
    try {
      return JSON.parse(localStorage.getItem('user') || '{}');
    } catch {
      return {};
    }
  })();
  const myEmail = currentUser.email || '';

  const [inbox, setInbox] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loadingInbox, setLoadingInbox] = useState(true);
  const [activeEmail, setActiveEmail] = useState(
    routeState.contactEmail ? String(routeState.contactEmail).trim() : ''
  );
  const [activeName, setActiveName] = useState(routeState.contactName || '');
  const [mobileShowChat, setMobileShowChat] = useState(Boolean(routeState.contactEmail));
  const [messages, setMessages] = useState([]);
  const [loadingChat, setLoadingChat] = useState(false);
  const [draftText, setDraftText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [file, setFile] = useState(null);
  const [showCamera, setShowCamera] = useState(false);
  const [contactProfile, setContactProfile] = useState(null);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const bottomRef = useRef(null);

  // Clear a chosen file when switching chats, so it is not sent to the wrong person
  useEffect(() => {
    setFile(null);
    setShowCamera(false);
  }, [activeEmail]);

  const fetchInbox = useCallback(async () => {
    try {
      const res = await api.get('/messages/inbox');
      const rows = res.data.data || [];
      setInbox(rows);

      if (activeEmail && !activeName) {
        const found = rows.find((r) => same(r.other_email, activeEmail));
        if (found?.name) {
          setActiveName(found.name);
        } else {
          try {
            const lookup = await api.get(`/messages/lookup-name/${encodeURIComponent(activeEmail)}`);
            if (lookup.data?.name) setActiveName(lookup.data.name);
          } catch {
            setActiveName(activeEmail);
          }
        }
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load conversations.');
    } finally {
      setLoadingInbox(false);
    }
  }, [activeEmail, activeName]);

  const fetchConversation = useCallback(async (otherEmail) => {
    if (!otherEmail) return;
    setLoadingChat(true);
    setError('');
    try {
      const res = await api.get('/messages/conversation', { params: { with: otherEmail } });
      setMessages(res.data.data || []);
      setInbox((prev) =>
        prev.map((item) => (same(item.other_email, otherEmail) ? { ...item, unread_count: 0 } : item))
      );
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load conversation.');
    } finally {
      setLoadingChat(false);
    }
  }, []);

  useEffect(() => {
    fetchInbox();
  }, [fetchInbox]);

  useEffect(() => {
    if (activeEmail) fetchConversation(activeEmail);
    else setMessages([]);
  }, [activeEmail, fetchConversation]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSelectConversation = (item) => {
    setActiveEmail(item.other_email);
    setActiveName(item.name || item.other_email);
    setMobileShowChat(true);
    setError('');
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    const trimmed = draftText.trim();
    if ((!trimmed && !file) || !activeEmail) return;

    setSending(true);
    setError('');
    try {
      if (file) {
        const form = new FormData();
        form.append('receiver_email', activeEmail);
        form.append('message_text', trimmed);
        form.append('file', file);
        await api.post('/messages/attach', form, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        setFile(null);
      } else {
        await api.post('/messages/send', {
          receiver_email: activeEmail,
          message_text: trimmed,
        });
      }
      setDraftText('');
      await fetchConversation(activeEmail);
      await fetchInbox();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to send message.');
    } finally {
      setSending(false);
    }
  };

  const handleOpenContactProfile = async () => {
    if (!activeEmail) return;
    setShowProfileModal(true);
    setLoadingProfile(true);
    setContactProfile(null);
    try {
      const res = await api.get(`/profile/by-email/${encodeURIComponent(activeEmail)}`);
      setContactProfile(res.data.data || null);
    } catch {
      setContactProfile(null);
    } finally {
      setLoadingProfile(false);
    }
  };

  const query = searchQuery.trim().toLowerCase();
  const filteredInbox = inbox.filter((item) =>
    [item.name, item.other_email, item.last_message].some((v) => (v || '').toLowerCase().includes(query))
  );
  const totalUnread = inbox.reduce((sum, item) => sum + Number(item.unread_count || 0), 0);
  const cannotSend = sending || (!draftText.trim() && !file);

  const profileRows = contactProfile && [
    ['Name', contactProfile.full_name || activeName],
    ['Role', contactProfile.role],
    ['Department', contactProfile.department],
    ['Batch', contactProfile.batch_year],
    ['Graduation Year', contactProfile.graduation_year],
    ['Job Title', contactProfile.job_title],
    ['Company', contactProfile.current_company],
    ['Location', contactProfile.location],
    ['Email', contactProfile.email || activeEmail],
  ];

  return (
    <div style={{ minHeight: 'calc(100vh - 56px)', backgroundColor: '#f5f6f8', color: '#172033', padding: '12px 14px 20px', fontFamily: 'Arial, Helvetica, sans-serif' }}>
      <div style={{ maxWidth: '1180px', margin: '0 auto' }}>
        <div style={{ borderTop: '4px solid #f4c400', backgroundColor: '#202f68', color: '#fff', padding: '14px 18px' }}>
          <h1 style={{ margin: 0, fontSize: '22px', fontWeight: 800 }}>Messages</h1>
          <p style={{ margin: '2px 0 0', fontSize: '12px', color: '#dbe3f5' }}>
            Connect and communicate with students, faculty and alumni.
          </p>
        </div>

        {error && (
          <div role="alert" style={{ marginTop: '8px', padding: '8px 12px', backgroundColor: '#fff1f1', border: '1px solid #efcaca', color: '#b42318', borderRadius: '4px', fontSize: '12px', fontWeight: 600 }}>
            {error}
          </div>
        )}

        <div className="msg-workspace" style={{ marginTop: '10px', backgroundColor: '#fff', border: '1px solid #dfe3ea', borderRadius: '5px', display: 'grid', gridTemplateColumns: '300px 1fr', minHeight: '460px', height: 'calc(100vh - 185px)', maxHeight: '680px', overflow: 'hidden' }}>
          {/* CONVERSATION LIST */}
          <aside className={mobileShowChat ? 'msg-hidden-mobile' : ''} style={{ borderRight: '1px solid #e2e6ee', display: 'flex', flexDirection: 'column', minHeight: 0 }}>
            <div style={{ ...between, padding: '10px 12px', borderBottom: '1px solid #eceff4' }}>
              <span style={{ fontSize: '13.5px', fontWeight: 700 }}>Conversations</span>
              {totalUnread > 0 && (
                <span style={{ backgroundColor: '#f4c400', fontSize: '11px', fontWeight: 700, padding: '2px 7px', borderRadius: '999px' }}>{totalUnread}</span>
              )}
            </div>
            <div style={{ padding: '8px 12px', borderBottom: '1px solid #f1f3f7' }}>
              <input type="text" placeholder="Search conversations..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} style={{ ...textInput, width: '100%' }} />
            </div>

            <div style={{ flex: 1, overflowY: 'auto' }}>
              {loadingInbox ? (
                <div style={note}>Loading chats...</div>
              ) : filteredInbox.length === 0 ? (
                <div style={note}>No conversations found.</div>
              ) : (
                filteredInbox.map((item) => {
                  const unread = Number(item.unread_count || 0);
                  return (
                    <button
                      key={item.other_email}
                      type="button"
                      onClick={() => handleSelectConversation(item)}
                      style={{ ...row, width: '100%', border: 'none', borderBottom: '1px solid #f1f3f7', backgroundColor: same(item.other_email, activeEmail) ? '#eef2f9' : '#fff', padding: '9px 12px', textAlign: 'left', cursor: 'pointer' }}
                    >
                      <div style={avatar('34px', '#eef2f8', '#334155')}>{getInitials(item.name || item.other_email)}</div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={between}>
                          <span style={{ ...ellipsis, fontSize: '12.5px', fontWeight: 700, color: '#172033' }}>{item.name || item.other_email}</span>
                          <span style={{ fontSize: '10.5px', color: '#8490a2', flexShrink: 0 }}>{formatDate(item.last_message_at, { month: 'short', day: 'numeric' })}</span>
                        </div>
                        <div style={{ ...between, marginTop: '2px' }}>
                          <span style={{ ...ellipsis, fontSize: '11.5px', color: unread ? '#172033' : '#64748b', fontWeight: unread ? 700 : 400 }}>{item.last_message || 'Start a conversation'}</span>
                          {unread > 0 && (
                            <span style={{ backgroundColor: '#202f68', color: '#fff', fontSize: '10px', fontWeight: 700, padding: '1px 6px', borderRadius: '999px' }}>{unread}</span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </aside>

          {/* CHAT PANEL */}
          <section style={{ display: 'flex', flexDirection: 'column', backgroundColor: '#fafbfd', minHeight: 0, minWidth: 0 }}>
            {!activeEmail ? (
              <div style={{ ...note, ...center, flex: 1, flexDirection: 'column' }}>
                <div style={{ fontSize: '26px' }}>💬</div>
                <h2 style={{ margin: '6px 0 4px', fontSize: '16px', color: '#172033' }}>Your Messages</h2>
                <p style={{ margin: 0 }}>Select a conversation from the left to start messaging.</p>
              </div>
            ) : (
              <>
                <div style={{ ...between, padding: '9px 14px', backgroundColor: '#fff', borderBottom: '1px solid #e2e6ee' }}>
                  <div style={{ ...row, minWidth: 0 }}>
                    <button type="button" className="msg-back-btn" onClick={() => setMobileShowChat(false)} style={{ ...outlineBtn, display: 'none' }}>← Back</button>
                    <div style={avatar('32px', '#202f68', '#fff')}>{getInitials(activeName || activeEmail)}</div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ ...ellipsis, fontSize: '13px', fontWeight: 700 }}>{activeName || activeEmail}</div>
                      <div style={{ ...ellipsis, fontSize: '11px', color: '#64748b' }}>{activeEmail}</div>
                    </div>
                  </div>
                  <button type="button" onClick={handleOpenContactProfile} style={outlineBtn}>View Profile</button>
                </div>

                {/* MESSAGE HISTORY */}
                <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: '7px' }}>
                  {loadingChat ? (
                    <div style={note}>Loading messages...</div>
                  ) : messages.length === 0 ? (
                    <div style={note}>No messages yet. Say hello below!</div>
                  ) : (
                    messages.map((msg) => {
                      const isMine = same(msg.sender_email, myEmail);
                      return (
                        <div
                          key={msg.message_id}
                          style={{ alignSelf: isMine ? 'flex-end' : 'flex-start', maxWidth: '78%', backgroundColor: isMine ? '#202f68' : '#fff', color: isMine ? '#fff' : '#172033', border: isMine ? 'none' : '1px solid #e2e6ee', borderRadius: '6px', padding: '7px 11px' }}
                        >
                          <div style={{ fontSize: '12.5px', lineHeight: 1.4, wordBreak: 'break-word' }}>
                            {msg.attachment?.stored_name && (
                              <MessageAttachment id={msg.message_id} attachment={msg.attachment} />
                            )}
                            {msg.message_text}
                          </div>
                          <div style={{ marginTop: '3px', fontSize: '10px', color: isMine ? '#cbd5e1' : '#8490a2', textAlign: 'right' }}>
                            {formatDate(msg.created_at, { hour: '2-digit', minute: '2-digit' })}
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={bottomRef} />
                </div>

                {/* ATTACHMENT BAR */}
                <div style={{ padding: '6px 12px', backgroundColor: '#fff', borderTop: '1px solid #e2e6ee', fontSize: '12px' }}>
                  <div style={{ ...row, flexWrap: 'wrap' }}>
                    <label style={outlineBtn}>
                      🖼️ Image / Document
                      <input
                        type="file"
                        hidden
                        accept=".jpg,.jpeg,.png,.pdf,.doc,.docx"
                        onChange={(e) => {
                          setFile(e.target.files[0] || null);
                          e.target.value = '';
                        }}
                      />
                    </label>
                    <button type="button" onClick={() => setShowCamera(true)} style={outlineBtn}>📷 Camera</button>
                    {file && (
                      <span>
                        {file.name}{' '}
                        <button type="button" aria-label="Remove file" onClick={() => setFile(null)}>✕</button>
                      </span>
                    )}
                  </div>
                  {showCamera && (
                    <CameraCapture onCapture={setFile} onClose={() => setShowCamera(false)} />
                  )}
                </div>

                {/* COMPOSER */}
                <form onSubmit={handleSendMessage} style={{ ...row, padding: '8px 12px', backgroundColor: '#fff' }}>
                  <input type="text" placeholder="Type a message..." value={draftText} onChange={(e) => setDraftText(e.target.value)} style={{ ...textInput, flex: 1, minWidth: 0 }} />
                  <button
                    type="submit"
                    disabled={cannotSend}
                    style={{ padding: '8px 14px', borderRadius: '4px', border: 'none', backgroundColor: '#55b957', color: '#fff', fontSize: '12.5px', fontWeight: 700, cursor: cannotSend ? 'not-allowed' : 'pointer', opacity: cannotSend ? 0.6 : 1 }}
                  >
                    {sending ? 'Sending...' : 'Send'}
                  </button>
                </form>
              </>
            )}
          </section>
        </div>
      </div>

      {/* CONTACT PROFILE MODAL */}
      {showProfileModal && (
        <div
          onClick={(e) => e.target === e.currentTarget && setShowProfileModal(false)}
          style={{ ...center, position: 'fixed', inset: 0, backgroundColor: 'rgba(15,23,42,0.65)', zIndex: 1000, padding: '14px' }}
        >
          <div style={{ backgroundColor: '#fff', width: '100%', maxWidth: '420px', borderRadius: '6px', borderTop: '4px solid #f4c400', padding: '16px', fontSize: '12.5px' }}>
            <div style={{ ...between, marginBottom: '10px' }}>
              <h3 style={{ margin: 0, fontSize: '15px', color: '#202f68' }}>Contact Details</h3>
              <button type="button" aria-label="Close" onClick={() => setShowProfileModal(false)} style={outlineBtn}>✕</button>
            </div>
            {loadingProfile ? (
              <p>Loading profile...</p>
            ) : !profileRows ? (
              <p>{activeEmail}</p>
            ) : (
              profileRows.map(([label, value]) =>
                value ? <div key={label} style={{ marginBottom: '6px' }}><strong>{label}:</strong> {value}</div> : null
              )
            )}
          </div>
        </div>
      )}

      <style>
        {`
          @media (max-width: 768px) {
            .msg-workspace { grid-template-columns: 1fr !important; height: auto !important; max-height: none !important; }
            .msg-hidden-mobile { display: none !important; }
            .msg-back-btn { display: inline-block !important; }
          }
        `}
      </style>
    </div>
  );
}
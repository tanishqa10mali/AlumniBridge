import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import api from '../api';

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

  const myEmail = (currentUser.email || '').trim().toLowerCase();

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

  const [contactProfile, setContactProfile] = useState(null);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [loadingProfile, setLoadingProfile] = useState(false);

  const bottomRef = useRef(null);

  const fetchInbox = useCallback(async () => {
    try {
      const res = await api.get('/messages/inbox');
      const rows = res.data.data || [];
      setInbox(rows);

      if (activeEmail && !activeName) {
        const found = rows.find(
          r => String(r.other_email).toLowerCase() === String(activeEmail).toLowerCase()
        );
        if (found?.name) {
          setActiveName(found.name);
        } else {
          try {
            const lookupRes = await api.get(
              `/messages/lookup-name/${encodeURIComponent(activeEmail)}`
            );
            if (lookupRes.data?.name) setActiveName(lookupRes.data.name);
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
      const res = await api.get('/messages/conversation', {
        params: { with: otherEmail },
      });
      setMessages(res.data.data || []);
      setInbox(prev =>
        prev.map(item =>
          String(item.other_email).toLowerCase() === String(otherEmail).toLowerCase()
            ? { ...item, unread_count: 0 }
            : item
        )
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
    if (activeEmail) {
      fetchConversation(activeEmail);
    } else {
      setMessages([]);
    }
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
    if (!trimmed || !activeEmail) return;

    setSending(true);
    setError('');
    try {
      await api.post('/messages/send', {
        receiver_email: activeEmail,
        message_text: trimmed,
      });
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

  const filteredInbox = inbox.filter(item => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      (item.name || '').toLowerCase().includes(q) ||
      (item.other_email || '').toLowerCase().includes(q) ||
      (item.last_message || '').toLowerCase().includes(q)
    );
  });

  const totalUnread = inbox.reduce(
    (sum, item) => sum + Number(item.unread_count || 0),
    0
  );

  const formatShortDate = (dateValue) => {
    if (!dateValue) return '';
    const d = new Date(dateValue);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const formatTime = (dateValue) => {
    if (!dateValue) return '';
    const d = new Date(dateValue);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const getInitials = (nameOrEmail) => {
    const clean = String(nameOrEmail || 'U').trim();
    const parts = clean.split(/\s+/);
    if (parts.length >= 2) {
      return `${parts[0][0] || ''}${parts[1][0] || ''}`.toUpperCase();
    }
    return clean.slice(0, 2).toUpperCase();
  };

  return (
    <div
      style={{
        minHeight: 'calc(100vh - 56px)',
        backgroundColor: '#f5f6f8',
        color: '#172033',
        padding: '12px 14px 20px',
        fontFamily: 'Arial, Helvetica, sans-serif',
      }}
    >
      <div style={{ maxWidth: '1180px', margin: '0 auto' }}>
        {/* COMPACT HEADER */}
        <div style={{ height: '4px', backgroundColor: '#f4c400' }} />
        <div
          style={{
            backgroundColor: '#202f68',
            color: '#ffffff',
            padding: '14px 18px',
            boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
          }}
        >
          <h1 style={{ margin: 0, fontSize: '22px', fontWeight: '800' }}>
            Messages
          </h1>
          <p style={{ margin: '2px 0 0', fontSize: '12px', color: '#dbe3f5' }}>
            Connect and communicate with students, faculty and alumni.
          </p>
        </div>

        {error && (
          <div
            style={{
              marginTop: '8px',
              padding: '8px 12px',
              backgroundColor: '#fff1f1',
              border: '1px solid #efcaca',
              color: '#b42318',
              borderRadius: '4px',
              fontSize: '12px',
              fontWeight: '600',
            }}
          >
            {error}
          </div>
        )}

        {/* MESSAGING WORKSPACE */}
        <div
          className="msg-workspace"
          style={{
            marginTop: '10px',
            backgroundColor: '#ffffff',
            border: '1px solid #dfe3ea',
            borderRadius: '5px',
            display: 'grid',
            gridTemplateColumns: '300px 1fr',
            minHeight: '460px',
            height: 'calc(100vh - 185px)',
            maxHeight: '680px',
            overflow: 'hidden',
            boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
          }}
        >
          {/* LEFT CONVERSATIONS LIST */}
          <aside
            className={`msg-sidebar ${mobileShowChat ? 'msg-hidden-mobile' : ''}`}
            style={{
              borderRight: '1px solid #e2e6ee',
              display: 'flex',
              flexDirection: 'column',
              backgroundColor: '#ffffff',
              minHeight: 0,
            }}
          >
            <div
              style={{
                padding: '10px 12px',
                borderBottom: '1px solid #eceff4',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px',
              }}
            >
              <span style={{ fontSize: '13.5px', fontWeight: '700', color: '#172033' }}>
                Conversations
              </span>
              {totalUnread > 0 && (
                <span
                  style={{
                    backgroundColor: '#f4c400',
                    color: '#172033',
                    fontSize: '11px',
                    fontWeight: '700',
                    padding: '2px 7px',
                    borderRadius: '999px',
                  }}
                >
                  {totalUnread}
                </span>
              )}
            </div>

            <div style={{ padding: '8px 12px', borderBottom: '1px solid #f1f3f7' }}>
              <input
                type="text"
                placeholder="Search conversations..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{
                  width: '100%',
                  boxSizing: 'border-box',
                  padding: '7px 10px',
                  borderRadius: '4px',
                  border: '1px solid #d5dbe5',
                  fontSize: '12px',
                  color: '#172033',
                  outline: 'none',
                }}
              />
            </div>

            <div style={{ flex: 1, overflowY: 'auto' }}>
              {loadingInbox ? (
                <div style={{ padding: '18px 12px', fontSize: '12px', color: '#64748b', textAlign: 'center' }}>
                  Loading chats...
                </div>
              ) : filteredInbox.length === 0 ? (
                <div style={{ padding: '18px 12px', fontSize: '12px', color: '#64748b', textAlign: 'center' }}>
                  No conversations found.
                </div>
              ) : (
                filteredInbox.map(item => {
                  const isSelected =
                    activeEmail &&
                    String(item.other_email).toLowerCase() === String(activeEmail).toLowerCase();
                  const unread = Number(item.unread_count || 0);

                  return (
                    <button
                      key={item.other_email}
                      type="button"
                      onClick={() => handleSelectConversation(item)}
                      style={{
                        width: '100%',
                        border: 'none',
                        borderBottom: '1px solid #f1f3f7',
                        backgroundColor: isSelected ? '#eef2f9' : '#ffffff',
                        padding: '9px 12px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        textAlign: 'left',
                        cursor: 'pointer',
                      }}
                    >
                      <div
                        style={{
                          width: '34px',
                          height: '34px',
                          minWidth: '34px',
                          borderRadius: '50%',
                          backgroundColor: '#eef2f8',
                          color: '#334155',
                          fontSize: '11.5px',
                          fontWeight: '700',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        {getInitials(item.name || item.other_email)}
                      </div>

                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: '6px',
                          }}
                        >
                          <span
                            style={{
                              fontSize: '12.5px',
                              fontWeight: unread > 0 ? '800' : '700',
                              color: '#172033',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                          >
                            {item.name || item.other_email}
                          </span>
                          <span style={{ fontSize: '10.5px', color: '#8490a2', flexShrink: 0 }}>
                            {formatShortDate(item.last_message_at)}
                          </span>
                        </div>

                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: '6px',
                            marginTop: '2px',
                          }}
                        >
                          <span
                            style={{
                              fontSize: '11.5px',
                              color: unread > 0 ? '#172033' : '#64748b',
                              fontWeight: unread > 0 ? '700' : '400',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                          >
                            {item.last_message || 'Start a conversation'}
                          </span>

                          {unread > 0 && (
                            <span
                              style={{
                                backgroundColor: '#202f68',
                                color: '#ffffff',
                                fontSize: '10px',
                                fontWeight: '700',
                                padding: '1px 6px',
                                borderRadius: '999px',
                                flexShrink: 0,
                              }}
                            >
                              {unread}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </aside>

          {/* RIGHT THREAD PANEL */}
          <section
            className={`msg-thread ${!mobileShowChat && !activeEmail ? 'msg-thread-desktop-only' : ''}`}
            style={{
              display: 'flex',
              flexDirection: 'column',
              backgroundColor: '#fafbfd',
              minHeight: 0,
              minWidth: 0,
            }}
          >
            {!activeEmail ? (
              <div
                style={{
                  flex: 1,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '20px',
                  textAlign: 'center',
                }}
              >
                <div style={{ fontSize: '26px', marginBottom: '6px' }}>💬</div>
                <h2 style={{ margin: 0, fontSize: '16px', fontWeight: '700', color: '#172033' }}>
                  Your Messages
                </h2>
                <p style={{ margin: '4px 0 0', fontSize: '12px', color: '#64748b' }}>
                  Select a conversation from the left to start messaging.
                </p>
              </div>
            ) : (
              <>
                {/* THREAD HEADER */}
                <div
                  style={{
                    padding: '9px 14px',
                    backgroundColor: '#ffffff',
                    borderBottom: '1px solid #e2e6ee',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '10px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '9px', minWidth: 0 }}>
                    <button
                      type="button"
                      className="msg-back-btn"
                      onClick={() => setMobileShowChat(false)}
                      style={{
                        display: 'none',
                        padding: '5px 8px',
                        borderRadius: '4px',
                        border: '1px solid #cbd5e1',
                        backgroundColor: '#f8fafc',
                        color: '#202f68',
                        fontSize: '11.5px',
                        fontWeight: '700',
                        cursor: 'pointer',
                      }}
                    >
                      ← Back
                    </button>

                    <div
                      style={{
                        width: '32px',
                        height: '32px',
                        minWidth: '32px',
                        borderRadius: '50%',
                        backgroundColor: '#202f68',
                        color: '#ffffff',
                        fontSize: '11px',
                        fontWeight: '700',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {getInitials(activeName || activeEmail)}
                    </div>

                    <div style={{ minWidth: 0 }}>
                      <div
                        style={{
                          fontSize: '13px',
                          fontWeight: '700',
                          color: '#172033',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {activeName || activeEmail}
                      </div>
                      <div
                        style={{
                          fontSize: '11px',
                          color: '#64748b',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {activeEmail}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleOpenContactProfile}
                    style={{
                      padding: '5px 10px',
                      borderRadius: '4px',
                      border: '1px solid #cbd5e1',
                      backgroundColor: '#ffffff',
                      color: '#202f68',
                      fontSize: '11.5px',
                      fontWeight: '700',
                      cursor: 'pointer',
                      flexShrink: 0,
                    }}
                  >
                    View Profile
                  </button>
                </div>

                {/* MESSAGE HISTORY */}
                <div
                  style={{
                    flex: 1,
                    overflowY: 'auto',
                    padding: '12px 14px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '7px',
                  }}
                >
                  {loadingChat ? (
                    <div style={{ textAlign: 'center', fontSize: '12px', color: '#64748b', marginTop: '16px' }}>
                      Loading messages...
                    </div>
                  ) : messages.length === 0 ? (
                    <div style={{ textAlign: 'center', fontSize: '12px', color: '#64748b', marginTop: '16px' }}>
                      No messages yet. Say hello below!
                    </div>
                  ) : (
                    messages.map(msg => {
                      const isMine =
                        String(msg.sender_email || '').trim().toLowerCase() === myEmail;

                      return (
                        <div
                          key={msg.message_id}
                          style={{
                            alignSelf: isMine ? 'flex-end' : 'flex-start',
                            maxWidth: '78%',
                            backgroundColor: isMine ? '#202f68' : '#ffffff',
                            color: isMine ? '#ffffff' : '#172033',
                            border: isMine ? 'none' : '1px solid #e2e6ee',
                            borderRadius: '6px',
                            padding: '7px 11px',
                            boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
                          }}
                        >
                          <div style={{ fontSize: '12.5px', lineHeight: 1.4, wordBreak: 'break-word' }}>
                            {msg.message_text}
                          </div>
                          <div
                            style={{
                              marginTop: '3px',
                              fontSize: '10px',
                              color: isMine ? '#cbd5e1' : '#8490a2',
                              textAlign: 'right',
                            }}
                          >
                            {formatTime(msg.created_at)}
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={bottomRef} />
                </div>

                {/* COMPOSER */}
                <form
                  onSubmit={handleSendMessage}
                  style={{
                    padding: '8px 12px',
                    backgroundColor: '#ffffff',
                    borderTop: '1px solid #e2e6ee',
                    display: 'flex',
                    gap: '8px',
                    alignItems: 'center',
                  }}
                >
                  <input
                    type="text"
                    placeholder="Type a message..."
                    value={draftText}
                    onChange={(e) => setDraftText(e.target.value)}
                    style={{
                      flex: 1,
                      minWidth: 0,
                      padding: '8px 11px',
                      borderRadius: '4px',
                      border: '1px solid #cbd5e1',
                      fontSize: '12.5px',
                      color: '#172033',
                      outline: 'none',
                    }}
                  />
                  <button
                    type="submit"
                    disabled={sending || !draftText.trim()}
                    style={{
                      padding: '8px 14px',
                      borderRadius: '4px',
                      border: 'none',
                      backgroundColor: '#55b957',
                      color: '#ffffff',
                      fontSize: '12.5px',
                      fontWeight: '700',
                      cursor: sending || !draftText.trim() ? 'not-allowed' : 'pointer',
                      opacity: sending || !draftText.trim() ? 0.6 : 1,
                      flexShrink: 0,
                    }}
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
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '14px',
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowProfileModal(false);
          }}
        >
          <div
            style={{
              backgroundColor: '#ffffff',
              width: '100%',
              maxWidth: '420px',
              borderRadius: '6px',
              borderTop: '4px solid #f4c400',
              padding: '16px',
              boxShadow: '0 14px 32px rgba(0,0,0,0.22)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
              <h3 style={{ margin: 0, fontSize: '15px', color: '#202f68' }}>Contact Details</h3>
              <button
                type="button"
                onClick={() => setShowProfileModal(false)}
                style={{ background: 'none', border: 'none', fontSize: '15px', cursor: 'pointer', color: '#64748b' }}
              >
                ✕
              </button>
            </div>

            {loadingProfile ? (
              <p style={{ margin: 0, fontSize: '12.5px', color: '#64748b' }}>Loading profile...</p>
            ) : !contactProfile ? (
              <p style={{ margin: 0, fontSize: '12.5px', color: '#64748b' }}>
                {activeEmail}
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '12.5px' }}>
                <div><strong>Name:</strong> {contactProfile.full_name || activeName}</div>
                {contactProfile.role && <div><strong>Role:</strong> {contactProfile.role}</div>}
                {contactProfile.department && <div><strong>Department:</strong> {contactProfile.department}</div>}
                {contactProfile.batch_year && <div><strong>Batch:</strong> {contactProfile.batch_year}</div>}
                {contactProfile.graduation_year && <div><strong>Graduation Year:</strong> {contactProfile.graduation_year}</div>}
                {contactProfile.job_title && <div><strong>Job Title:</strong> {contactProfile.job_title}</div>}
                {contactProfile.current_company && <div><strong>Company:</strong> {contactProfile.current_company}</div>}
                {contactProfile.location && <div><strong>Location:</strong> {contactProfile.location}</div>}
                <div><strong>Email:</strong> {contactProfile.email || activeEmail}</div>
              </div>
            )}
          </div>
        </div>
      )}

      <style>
        {`
          @media (max-width: 768px) {
            .msg-workspace {
              grid-template-columns: 1fr !important;
              height: auto !important;
              min-height: 440px !important;
              max-height: none !important;
            }
            .msg-hidden-mobile {
              display: none !important;
            }
            .msg-thread-desktop-only {
              display: flex !important;
            }
            .msg-back-btn {
              display: inline-block !important;
            }
          }
        `}
      </style>
    </div>
  );
}
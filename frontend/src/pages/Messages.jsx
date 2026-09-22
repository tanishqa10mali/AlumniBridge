import React, { useState, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';

// MOCK DATA: Matching some alumni from your directory
const INITIAL_CONTACTS = [
  {
    id: 1,
    name: 'Priya Sharma',
    role: 'Software Engineer III @ Google',
    avatar: 'P',
    online: true,
    lastMessage: 'Sure, I can help you with that referral!',
    timestamp: '10:42 AM',
    unread: 2,
  },
  {
    id: 2,
    name: 'Rahul Patil',
    role: 'AI Engineer @ Microsoft',
    avatar: 'R',
    online: false,
    lastMessage: 'Let me check my schedule for this weekend.',
    timestamp: 'Yesterday',
    unread: 0,
  },
  {
    id: 3,
    name: 'Amit Deshmukh',
    role: 'Design Engineer @ Tata',
    avatar: 'A',
    online: true,
    lastMessage: 'Thanks for connecting!',
    timestamp: 'Monday',
    unread: 0,
  }
];

const INITIAL_MESSAGES = {
  1: [
    { id: 101, sender: 'Priya Sharma', text: 'Hi there! I saw you connected from the alumni portal.', time: '10:30 AM', isMine: false },
    { id: 102, sender: 'Me', text: 'Hello Priya! Yes, I wanted to ask about the culture at Google.', time: '10:35 AM', isMine: true },
    { id: 103, sender: 'Priya Sharma', text: 'It\'s fantastic. Lots of focus on open source and AI right now.', time: '10:40 AM', isMine: false },
    { id: 104, sender: 'Priya Sharma', text: 'Sure, I can help you with that referral!', time: '10:42 AM', isMine: false },
  ],
  2: [
    { id: 201, sender: 'Me', text: 'Hi Rahul, loved your recent post on LLMs.', time: 'Yesterday', isMine: true },
    { id: 202, sender: 'Rahul Patil', text: 'Thanks! Let me check my schedule for this weekend.', time: 'Yesterday', isMine: false },
  ],
  3: [
    { id: 301, sender: 'Amit Deshmukh', text: 'Thanks for connecting!', time: 'Monday', isMine: false },
  ]
};

export default function Messages() {
  const [contacts, setContacts] = useState(INITIAL_CONTACTS);
  const [chatHistory, setChatHistory] = useState(INITIAL_MESSAGES);
  const [activeContactId, setActiveContactId] = useState(null);
  const [inputText, setInputText] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  
  const messagesEndRef = useRef(null);
  const location = useLocation();

  // Handle incoming data from the Alumni Directory's "Direct Message" button
  useEffect(() => {
    if (location.state && location.state.newContact) {
      const incomingUser = location.state.newContact;
      const incomingId = incomingUser.alumni_id || incomingUser._id;

      // Check if this user is already in our contacts list
      const existingContact = contacts.find(c => c.id === incomingId);

      if (existingContact) {
        // If they exist, select them and clear unread count
        setActiveContactId(existingContact.id);
        setContacts(prev => prev.map(contact => 
          contact.id === existingContact.id ? { ...contact, unread: 0 } : contact
        ));
      } else {
        // If they are new, format their data to match our Messages state
        const newContactObj = {
          id: incomingId,
          name: incomingUser.fullName,
          role: `${incomingUser.currentRole} @ ${incomingUser.company}`,
          avatar: incomingUser.fullName.charAt(0),
          online: true, 
          lastMessage: 'Say hi to start networking!',
          timestamp: 'Just now',
          unread: 0
        };

        // Add them to the top of the contacts sidebar
        setContacts(prev => [newContactObj, ...prev]);
        
        // Initialize an empty message history for them
        setChatHistory(prev => ({ ...prev, [incomingId]: [] }));
        
        // Set them as the active chat
        setActiveContactId(incomingId);
      }

      // Clear the router state so refreshing the page doesn't re-trigger this
      window.history.replaceState({}, document.title);
    }
  }, [location.state, contacts]); 

  // Auto-scroll to the bottom of the chat
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [chatHistory, activeContactId]);

  // Handle sending a new message
  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!inputText.trim() || !activeContactId) return;

    const newMessage = {
      id: Date.now(),
      sender: 'Me',
      text: inputText,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isMine: true
    };

    // Update message history
    setChatHistory(prev => ({
      ...prev,
      [activeContactId]: [...(prev[activeContactId] || []), newMessage]
    }));

    // Update contact's last message snippet in the sidebar
    setContacts(prev => prev.map(contact => 
      contact.id === activeContactId 
        ? { ...contact, lastMessage: inputText, timestamp: 'Just now' } 
        : contact
    ));

    setInputText('');
  };

  // Select a contact from the sidebar manually
  const handleContactSelect = (id) => {
    setActiveContactId(id);
    setContacts(prev => prev.map(contact => 
      contact.id === id ? { ...contact, unread: 0 } : contact
    ));
  };

  const filteredContacts = contacts.filter(c => 
    c.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const activeContact = contacts.find(c => c.id === activeContactId);
  const currentMessages = activeContactId ? (chatHistory[activeContactId] || []) : [];

  return (
    <div style={{ display: 'flex', height: 'calc(100vh - 60px)', backgroundColor: '#090d16', color: '#f8fafc', fontFamily: 'sans-serif' }}>
      
      {/* ================= LEFT SIDEBAR ================= */}
      <div style={{ width: '350px', backgroundColor: '#1e293b', borderRight: '1px solid #334155', display: 'flex', flexDirection: 'column' }}>
        
        {/* Sidebar Header */}
        <div style={{ padding: '20px', borderBottom: '1px solid #334155' }}>
          <h2 style={{ margin: '0 0 15px 0', fontSize: '22px' }}>Messages</h2>
          <input 
            type="text" 
            placeholder="Search conversations..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #334155', backgroundColor: '#0f172a', color: '#fff', fontSize: '13px', outline: 'none', boxSizing: 'border-box' }}
          />
        </div>

        {/* Contact List */}
        <div style={{ flex: 1, overflowY: 'auto' }}>
          {filteredContacts.length === 0 ? (
            <p style={{ textAlign: 'center', color: '#64748b', marginTop: '20px', fontSize: '14px' }}>No conversations found.</p>
          ) : (
            filteredContacts.map(contact => (
              <div 
                key={contact.id}
                onClick={() => handleContactSelect(contact.id)}
                style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  padding: '15px 20px', 
                  borderBottom: '1px solid #334155',
                  backgroundColor: activeContactId === contact.id ? '#0f172a' : 'transparent',
                  cursor: 'pointer',
                  transition: 'background-color 0.2s'
                }}
                onMouseEnter={(e) => { if (activeContactId !== contact.id) e.currentTarget.style.backgroundColor = '#0f172a'; }}
                onMouseLeave={(e) => { if (activeContactId !== contact.id) e.currentTarget.style.backgroundColor = 'transparent'; }}
              >
                {/* Avatar with Online Indicator */}
                <div style={{ position: 'relative', marginRight: '15px' }}>
                  <div style={{ width: '45px', height: '45px', borderRadius: '50%', backgroundColor: 'rgba(59, 130, 246, 0.2)', color: '#60a5fa', border: '1px solid rgba(59, 130, 246, 0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', fontSize: '18px' }}>
                    {contact.avatar}
                  </div>
                  {contact.online && (
                    <div style={{ position: 'absolute', bottom: '2px', right: '2px', width: '12px', height: '12px', backgroundColor: '#22c55e', borderRadius: '50%', border: '2px solid #1e293b' }}></div>
                  )}
                </div>

                {/* Contact Info */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '4px' }}>
                    <h4 style={{ margin: 0, fontSize: '15px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{contact.name}</h4>
                    <span style={{ fontSize: '11px', color: '#64748b' }}>{contact.timestamp}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <p style={{ margin: 0, fontSize: '12px', color: contact.unread > 0 ? '#f8fafc' : '#94a3b8', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', fontWeight: contact.unread > 0 ? '600' : 'normal' }}>
                      {contact.lastMessage}
                    </p>
                    {contact.unread > 0 && (
                      <span style={{ backgroundColor: '#3b82f6', color: '#fff', fontSize: '10px', padding: '2px 6px', borderRadius: '10px', fontWeight: 'bold', marginLeft: '8px' }}>
                        {contact.unread}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* ================= RIGHT CHAT AREA ================= */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', backgroundColor: '#090d16' }}>
        
        {!activeContactId ? (
          // Empty State
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: '#64748b' }}>
            <div style={{ fontSize: '48px', marginBottom: '15px' }}>💬</div>
            <h3>Select a conversation</h3>
            <p style={{ fontSize: '14px' }}>Choose a contact from the left menu to start networking.</p>
          </div>
        ) : (
          // Active Chat Window
          <>
            {/* Chat Header */}
            <div style={{ padding: '15px 25px', backgroundColor: '#1e293b', borderBottom: '1px solid #334155', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center' }}>
                <div style={{ width: '40px', height: '40px', borderRadius: '50%', backgroundColor: 'rgba(59, 130, 246, 0.2)', color: '#60a5fa', border: '1px solid rgba(59, 130, 246, 0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', fontSize: '16px', marginRight: '15px' }}>
                  {activeContact.avatar}
                </div>
                <div>
                  <h3 style={{ margin: '0 0 2px 0', fontSize: '16px' }}>{activeContact.name}</h3>
                  <p style={{ margin: 0, fontSize: '12px', color: '#64748b' }}>{activeContact.role}</p>
                </div>
              </div>
              <div>
                <button style={{ background: 'none', border: 'none', color: '#64748b', fontSize: '20px', cursor: 'pointer', padding: '5px' }}>⋮</button>
              </div>
            </div>

            {/* Messages List */}
            <div style={{ flex: 1, padding: '25px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '15px' }}>
              {currentMessages.length === 0 ? (
                <p style={{ textAlign: 'center', color: '#64748b', marginTop: 'auto', marginBottom: 'auto' }}>Send a message to start the conversation.</p>
              ) : (
                currentMessages.map(msg => (
                  <div key={msg.id} style={{ display: 'flex', flexDirection: 'column', alignItems: msg.isMine ? 'flex-end' : 'flex-start' }}>
                    <div style={{ 
                      maxWidth: '70%', 
                      padding: '12px 16px', 
                      borderRadius: '16px', 
                      borderBottomRightRadius: msg.isMine ? '4px' : '16px',
                      borderBottomLeftRadius: !msg.isMine ? '4px' : '16px',
                      backgroundColor: msg.isMine ? '#3b82f6' : '#1e293b', 
                      color: '#fff',
                      fontSize: '14px',
                      lineHeight: '1.4'
                    }}>
                      {msg.text}
                    </div>
                    <span style={{ fontSize: '10px', color: '#64748b', marginTop: '4px', padding: '0 4px' }}>
                      {msg.time}
                    </span>
                  </div>
                ))
              )}
              {/* Invisible div to target for auto-scrolling */}
              <div ref={messagesEndRef} />
            </div>

            {/* Message Input Form */}
            <div style={{ padding: '20px 25px', backgroundColor: '#1e293b', borderTop: '1px solid #334155' }}>
              <form onSubmit={handleSendMessage} style={{ display: 'flex', gap: '10px' }}>
                <button type="button" style={{ background: 'none', border: 'none', color: '#94a3b8', fontSize: '20px', cursor: 'pointer', padding: '0 10px' }}>
                  📎
                </button>
                <input 
                  type="text" 
                  placeholder="Type a message..." 
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  style={{ flex: 1, padding: '12px 16px', borderRadius: '24px', border: '1px solid #334155', backgroundColor: '#0f172a', color: '#fff', fontSize: '14px', outline: 'none' }}
                />
                <button 
                  type="submit" 
                  disabled={!inputText.trim()}
                  style={{ 
                    backgroundColor: inputText.trim() ? '#3b82f6' : '#334155', 
                    color: '#fff', 
                    border: 'none', 
                    borderRadius: '24px', 
                    padding: '0 20px', 
                    cursor: inputText.trim() ? 'pointer' : 'not-allowed',
                    fontWeight: 'bold',
                    transition: 'background-color 0.2s'
                  }}
                >
                  Send
                </button>
              </form>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
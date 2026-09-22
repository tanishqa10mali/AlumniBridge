import { useState, useEffect } from 'react';
import api from '../api';
import Navbar from '../components/Navbar';

export default function AdminRequests() {
  const [requests, setRequests] = useState([]);

  useEffect(() => {
    // Fetch pending alumni registrations from backend
    api.get('/admin/pending-alumni')
      .then(res => setRequests(res.data))
      .catch(err => console.error("Error fetching requests", err));
  }, []);

  const handleAction = async (id, status) => {
    try {
      if (status === 'Approved') {
        await api.post(`/admin/approve-alumni/${id}`);
        alert('Alumni request approved! Credentials sent via email.');
      } else {
        await api.post(`/admin/reject-alumni/${id}`);
        alert('Alumni request rejected.');
      }
      setRequests(requests.filter(req => req.request_id !== id));
    } catch (err) {
      alert(err.response?.data?.error || "Failed to process request.");
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Navbar role="Admin" />
      <div className="mx-auto max-w-5xl p-8">
        <h1 className="mb-6 text-2xl font-bold">Pending Alumni Registration Requests</h1>
        
        {requests.length === 0 ? (
          <p className="text-slate-500">No pending requests found.</p>
        ) : (
          <div className="space-y-4">
            {requests.map((req) => (
              <div key={req.request_id} className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900 p-5">
                <div>
                  <h3 className="text-lg font-semibold text-white">{req.full_name}</h3>
                  <p className="text-sm text-slate-400">{req.email} • Batch: {req.batch_year} • Dept: {req.department}</p>
                </div>
                <div className="flex space-x-3">
                  <button 
                    onClick={() => handleAction(req.request_id, 'Approved')}
                    className="rounded-lg bg-green-600 px-4 py-2 text-xs font-semibold text-white hover:bg-green-500"
                  >
                    Approve
                  </button>
                  <button 
                    onClick={() => handleAction(req.request_id, 'Rejected')}
                    className="rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-500"
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
import { useState, useEffect } from 'react';
import api from '../api';

export default function AdminRequests() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reviewNotes, setReviewNotes] = useState({});

  useEffect(() => {
    api
      .get('/admin/pending-alumni')
      .then((res) => setRequests(res.data || []))
      .catch((err) => console.error('Error fetching requests', err))
      .finally(() => setLoading(false));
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
      setRequests((prev) => prev.filter((req) => req.request_id !== id));
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to process request.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 px-3 py-4 pb-8">
      <div className="max-w-3xl mx-auto">
        <header className="bg-white border border-slate-200 border-t-4 border-t-[#142b55] rounded-2xl p-4 mb-4 shadow-sm flex items-center justify-between gap-3">
          <div className="min-w-0">
            <span className="inline-block px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-[10px] font-extrabold text-[#142b55]">
              VERIFICATION QUEUE
            </span>
            <h1 className="mt-1 m-0 text-xl font-extrabold text-[#142b55]">Registration Requests</h1>
            <p className="mt-0.5 text-xs text-slate-500">Review pending alumni requests before approval.</p>
          </div>

          <div className="shrink-0 px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 border-b-4 border-b-[#eabf42] text-center">
            <div className="text-2xl font-extrabold text-[#142b55]" aria-live="polite">
              {requests.length}
            </div>
            <div className="text-[10px] font-extrabold text-slate-500">PENDING</div>
          </div>
        </header>

        {loading ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-500">
            Loading registration requests...
          </div>
        ) : requests.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center">
            <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-[#142b55] text-[#eabf42] flex items-center justify-center text-xl font-extrabold">
              ✓
            </div>
            <h2 className="m-0 text-lg font-extrabold text-[#142b55]">No Pending Requests</h2>
            <p className="mt-1 text-xs text-slate-500">
              New alumni registrations will appear here when submitted.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {requests.map((req) => (
              <article
                key={req.request_id}
                className="bg-white border border-slate-200 border-l-4 border-l-[#eabf42] rounded-2xl p-4 shadow-sm"
              >
                <div className="flex items-start gap-3">
                  <div className="w-11 h-11 rounded-full bg-[#142b55] text-[#eabf42] flex items-center justify-center font-extrabold shrink-0">
                    {req.full_name ? req.full_name.charAt(0).toUpperCase() : 'A'}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="m-0 text-base font-extrabold text-[#142b55] truncate">
                        {req.full_name}
                      </h3>
                      <span className="shrink-0 px-2 py-0.5 rounded-full bg-slate-100 text-[10px] font-bold text-slate-600">
                        AI Check: Pending
                      </span>
                    </div>
                    <p className="m-0 text-xs text-slate-500 break-all">{req.email}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-[11px] font-bold text-slate-700">
                        Batch {req.batch_year}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-blue-50 text-[11px] font-bold text-[#142b55]">
                        {req.department}
                      </span>
                    </div>
                  </div>
                </div>

                <input
                  type="text"
                  value={reviewNotes[req.request_id] || ''}
                  onChange={(e) =>
                    setReviewNotes((prev) => ({ ...prev, [req.request_id]: e.target.value }))
                  }
                  placeholder="Optional verifier note (UI shell)..."
                  className="mt-3 w-full px-3 py-2 rounded-lg border border-slate-200 text-[16px] outline-none"
                />

                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleAction(req.request_id, 'Approved')}
                    className="min-h-[44px] rounded-xl bg-[#142b55] text-white text-xs font-extrabold border-b-2 border-[#eabf42]"
                  >
                    ✓ Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAction(req.request_id, 'Rejected')}
                    className="min-h-[44px] rounded-xl bg-white text-red-700 border border-red-200 text-xs font-extrabold"
                  >
                    ✕ Reject
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
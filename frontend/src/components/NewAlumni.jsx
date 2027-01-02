import { useEffect, useState } from 'react';
import api from '../api';

export default function NewAlumni() {
  const [alumni, setAlumni] = useState([]);

  useEffect(() => {
    api.get('/alumni/new-this-week')
      .then((res) => setAlumni(res.data))
      .catch((err) => console.error('Unable to load new alumni:', err));
  }, []);

  if (!alumni.length) return null;

  return (
    <section className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
      <h2 className="m-0 mb-2 text-base font-bold text-[#17245f]">
        Newly registered alumni this week
      </h2>
      <ul className="m-0 p-0 list-none divide-y divide-slate-100">
        {alumni.map((a, i) => (
          <li key={i} className="py-2">
            <div className="text-sm font-bold text-slate-800">{a.full_name}</div>
            <div className="text-xs text-slate-500">
              {a.department}, batch {a.batch_year}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
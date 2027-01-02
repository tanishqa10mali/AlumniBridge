import { useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import api from '../api';
import { getUser } from '../lib/session';

const REQUIRED = ['job_title', 'current_company', 'job_field', 'location', 'phone_number'];

// Alumni stay on the Profile page until the compulsory fields are saved
export default function ProfileGate() {
  const { pathname } = useLocation();
  const user = getUser();
  const [missing, setMissing] = useState(false);
  const [checked, setChecked] = useState('');
  useEffect(() => {
    if (user?.role !== 'Alumni') return;
    api.get(`/alumni/profile/${user.id}`)
      .then((r) => {
        const p = r.data.data || r.data;
        setMissing(REQUIRED.some((k) => !String(p[k] || '').trim()));
        setChecked(pathname);
      })
      .catch(() => {});
  }, [pathname, user?.id, user?.role]);
  if (user?.role !== 'Alumni' || !missing) return null;
  if (pathname !== '/profile') return checked === pathname ? <Navigate to="/profile" replace /> : null;
  return <p role="alert" className="m-4 rounded-lg border border-line bg-white p-3 font-semibold">Fill in Job title, Company, Job field, Location and Phone number, then save, to continue.</p>;
}

const FIELDS = {
  phone_number: 'Phone number',
  location: 'Current location',
  native_place: 'Native place',
  current_company: 'Current company',
  job_title: 'Job title',
  job_field: 'Job field',
  experience_years: 'Years of experience',
  expertise: 'Areas of expertise',
  linkedin_url: 'LinkedIn URL',
  profile_picture_url: 'Profile picture',
};

export default function ProfileCompletion({ profile }) {
  if (!profile) return null;

  const missing = Object.keys(FIELDS).filter(
    (key) => String(profile[key] ?? '').trim() === ''
  );
  const total = Object.keys(FIELDS).length;
  const percent = Math.round(((total - missing.length) / total) * 100);

  return (
    <div style={{ margin: '16px 0' }}>
      <strong>Profile {percent}% complete</strong>
      <progress value={percent} max="100" style={{ width: '100%' }} />
      {missing.length > 0 && (
        <small>Add: {missing.map((key) => FIELDS[key]).join(', ')}</small>
      )}
    </div>
  );
}
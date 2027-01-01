import { useEffect, useState } from 'react';
import api from '../api';

export default function MessageAttachment({ id, attachment }) {
  const [url, setUrl] = useState('');

  useEffect(() => {
    let objectUrl;
    let closed = false;
    api.get(`/messages/file/${id}`, { responseType: 'blob' })
      .then((res) => {
        if (closed) return;
        objectUrl = URL.createObjectURL(res.data);
        setUrl(objectUrl);
      })
      .catch(() => {});
    return () => { closed = true; if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [id]);

  if (!url) return <div>Loading file...</div>;

  return (
    <a href={url} download={attachment.original_name} style={{ color: 'inherit' }}>
      {attachment.mime_type.startsWith('image/')
        ? <img src={url} alt={attachment.original_name} style={{ maxWidth: 220, display: 'block' }} />
        : `Download ${attachment.original_name}`}
    </a>
  );
}
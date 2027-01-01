import { useEffect, useRef, useState } from 'react';

export default function CameraCapture({ onCapture, onClose }) {
  const videoRef = useRef(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let stream;
    let closed = false;
    const stop = () => stream?.getTracks().forEach((t) => t.stop());

    async function start() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: true });
        if (closed) return stop();
        videoRef.current.srcObject = stream;
      } catch {
        setError('Camera not available or permission denied.');
      }
    }
    start();

    return () => { closed = true; stop(); };
  }, []);

  function capture() {
    const video = videoRef.current;
    if (!video.videoWidth) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d').drawImage(video, 0, 0);
    canvas.toBlob((blob) => {
      onCapture(new File([blob], 'photo.jpg', { type: 'image/jpeg' }));
      onClose();
    }, 'image/jpeg', 0.85);
  }

  return (
    <div>
      {error && <p>{error}</p>}
      <video ref={videoRef} autoPlay playsInline muted style={{ width: '100%', maxWidth: 360 }} />
      <div>
        <button type="button" onClick={capture} disabled={!!error}>Capture</button>
        <button type="button" onClick={onClose}>Cancel</button>
      </div>
    </div>
  );
}
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000';

export async function api(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    credentials: 'include',
    ...options,
    headers: {
      ...(options.body && !(options.body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
  });
  const result = response.status === 204 ? {} : await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || `Request failed (${response.status}).`);
  return result;
}

export function uploadFile(file, { folderId, encrypted, onProgress, onDone, onError, onStatus }) {
  let uploadId = '';
  let offset = 0;
  let paused = false;
  let cancelled = false;
  let resumeWaiter;
  let activeRequest;

  const waitUntilResumed = async () => {
    while (paused && !cancelled) {
      onStatus('paused');
      await new Promise((resolve) => { resumeWaiter = resolve; });
    }
  };
  const controls = {
    pause() { paused = true; onStatus('paused'); },
    resume() { paused = false; resumeWaiter?.(); onStatus('uploading'); },
    cancel() {
      cancelled = true;
      activeRequest?.abort();
      resumeWaiter?.();
      if (uploadId) api(`/api/uploads/${encodeURIComponent(uploadId)}`, { method: 'DELETE' }).catch(onError);
    },
  };

  (async () => {
    try {
      const session = await api('/api/uploads', {
        method: 'POST',
        body: JSON.stringify({ name: file.name, contentType: file.type, folderId: folderId || null, size: file.size, encrypted }),
      });
      uploadId = session.uploadId;
      if (cancelled) {
        await api(`/api/uploads/${encodeURIComponent(uploadId)}`, { method: 'DELETE' });
        return;
      }
      const chunkSize = session.chunkSize;
      onProgress(0);
      while (offset < file.size) {
        await waitUntilResumed();
        if (cancelled) return;
        const chunk = file.slice(offset, Math.min(offset + chunkSize, file.size));
        activeRequest = new AbortController();
        const response = await fetch(`${API_URL}/api/uploads/${encodeURIComponent(uploadId)}/chunk`, {
          method: 'POST',
          credentials: 'include',
          signal: activeRequest.signal,
          headers: { 'Content-Type': 'application/octet-stream', 'X-Upload-Offset': String(offset) },
          body: chunk,
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.error || 'Upload chunk failed.');
        offset = result.offset;
        onProgress(file.size ? Math.round((offset / file.size) * 100) : 100);
      }
      if (cancelled) return;
      const result = await api(`/api/uploads/${encodeURIComponent(uploadId)}/complete`, { method: 'POST' });
      onDone(result.file);
    } catch (error) {
      if (!cancelled) onError(error);
    }
  })();
  return controls;
}

export function downloadUrl(file) {
  return `${API_URL}/api/files/${encodeURIComponent(file.id)}/download`;
}

export { API_URL };
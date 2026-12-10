import { createContext, useContext, useEffect, useState } from 'react';
import { Navigate, Route, Routes, useParams } from 'react-router-dom';
import { api, API_URL } from './utils/api';
import AppShell from './components/AppShell';
import AuthPage from './pages/AuthPage';
import Dashboard from './pages/Dashboard';
import FilesPage from './pages/FilesPage';
import UploadPage from './pages/UploadPage';
import SecurityPage from './pages/SecurityPage';
import SharingPage from './pages/SharingPage';
import ActivityPage from './pages/ActivityPage';
import TrashPage from './pages/TrashPage';
import SettingsPage from './pages/SettingsPage';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

function ProtectedRoutes() {
  const { user, loading } = useAuth();
  if (loading) return <div className="loading-screen"><span className="spinner" /> Securing your workspace…</div>;
  if (!user) return <Navigate to="/login" replace />;
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<Dashboard />} />
        <Route path="files" element={<FilesPage />} />
        <Route path="upload" element={<UploadPage />} />
        <Route path="security" element={<SecurityPage />} />
        <Route path="sharing" element={<SharingPage />} />
        <Route path="activity" element={<ActivityPage />} />
        <Route path="trash" element={<TrashPage />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>
    </Routes>
  );
}

function SharedFilePreview({ file, token, accessToken, privateShare }) {
  const contentType = (file.contentType || '').split(';', 1)[0].toLowerCase();
  const previewUrl = `${API_URL}/api/share/${encodeURIComponent(token)}/preview`;
  const imageTypes = ['image/gif', 'image/jpeg', 'image/png', 'image/webp'];
  const audioTypes = ['audio/mpeg', 'audio/mp4', 'audio/ogg', 'audio/wav', 'audio/webm', 'audio/x-wav'];
  const videoTypes = ['video/mp4', 'video/ogg', 'video/webm'];
  const [source, setSource] = useState('');
  const [previewError, setPreviewError] = useState('');
  const [loading, setLoading] = useState(privateShare);

  useEffect(() => {
    let active = true;
    let objectUrl = '';
    setPreviewError('');
    if (!privateShare) {
      setSource(previewUrl);
      setLoading(false);
      return () => { active = false; };
    }

    setSource('');
    setLoading(true);
    fetch(previewUrl, {
      credentials: 'include',
      headers: { Authorization: `Bearer ${accessToken}` },
    })
      .then(async (response) => {
        if (!response.ok) {
          const result = await response.json().catch(() => ({}));
          throw new Error(result.error || `Preview request failed (${response.status}).`);
        }
        return response.blob();
      })
      .then((blob) => {
        objectUrl = URL.createObjectURL(blob);
        if (active) setSource(objectUrl);
        else URL.revokeObjectURL(objectUrl);
      })
      .catch((reason) => { if (active) setPreviewError(reason.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [accessToken, privateShare, previewUrl]);

  if (previewError) return <div className="notice error">{previewError}</div>;
  if (loading || !source) return <span className="spinner" />;

  if (imageTypes.includes(contentType)) return <img className="shared-preview-image" src={source} alt={file.name} draggable={false} onContextMenu={(event) => event.preventDefault()} />;
  if (contentType === 'application/pdf') {
    return <iframe className="shared-preview-frame" src={`${source}#toolbar=0&navpanes=0`} title={`Preview of ${file.name}`} />;
  }
  if (contentType === 'text/plain' || contentType === 'text/csv') {
    return <iframe className="shared-preview-frame" src={source} title={`Preview of ${file.name}`} />;
  }
  if (audioTypes.includes(contentType)) return <audio className="shared-preview-media" src={source} controls controlsList="nodownload" onContextMenu={(event) => event.preventDefault()} />;
  if (videoTypes.includes(contentType)) return <video className="shared-preview-media" src={source} controls controlsList="nodownload" disablePictureInPicture onContextMenu={(event) => event.preventDefault()} />;
  return <p className="muted shared-preview-unavailable">This file type cannot be previewed in the browser. The sender can create a link with download access if you need the original file.</p>;
}

function SharedFilePage() {
  const { token } = useParams();
  const [file, setFile] = useState(null);
  const [permission, setPermission] = useState('');
  const [shareAccess, setShareAccess] = useState('public');
  const [requiresPassword, setRequiresPassword] = useState(false);
  const [password, setPassword] = useState('');
  const [accessGrant, setAccessGrant] = useState(null);
  const [unlocking, setUnlocking] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [downloadError, setDownloadError] = useState('');
  const [downloading, setDownloading] = useState(false);
  const accessToken = accessGrant?.shareToken === token ? accessGrant.value : '';

  useEffect(() => {
    let active = true;
    setFile(null);
    setPermission('');
    setShareAccess('public');
    setRequiresPassword(false);
    setError('');
    setLoading(true);
    api(`/api/share/${encodeURIComponent(token)}`, {
      headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : {},
    })
      .then((result) => {
        if (!active) return;
        if (result.requiresPassword) {
          setRequiresPassword(true);
          return;
        }
        setFile(result.file);
        setPermission(result.permission);
        setShareAccess(result.access || 'public');
      })
      .catch((reason) => { if (active) setError(reason.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [accessToken, token]);

  useEffect(() => {
    function clearAccessOnRestore(event) {
      if (!event.persisted) return;
      setAccessGrant(null);
      setFile(null);
      setPermission('');
      setShareAccess('public');
      setRequiresPassword(false);
      setPassword('');
    }
    window.addEventListener('pageshow', clearAccessOnRestore);
    return () => window.removeEventListener('pageshow', clearAccessOnRestore);
  }, []);

  async function unlock(event) {
    event.preventDefault();
    setError('');
    setUnlocking(true);
    try {
      const result = await api(`/api/share/${encodeURIComponent(token)}/unlock`, {
        method: 'POST',
        body: JSON.stringify({ password }),
      });
      setPassword('');
      setAccessGrant({ shareToken: token, value: result.accessToken });
    } catch (reason) { setError(reason.message); }
    finally { setUnlocking(false); }
  }

  async function downloadSharedFile() {
    setDownloadError('');
    setDownloading(true);
    try {
      const response = await fetch(`${API_URL}/api/share/${encodeURIComponent(token)}/download`, {
        credentials: 'include',
        headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : {},
      });
      if (!response.ok) {
        const result = await response.json().catch(() => ({}));
        throw new Error(result.error || `Download request failed (${response.status}).`);
      }
      const objectUrl = URL.createObjectURL(await response.blob());
      const anchor = document.createElement('a');
      anchor.href = objectUrl;
      anchor.download = file.name;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    } catch (reason) { setDownloadError(reason.message); }
    finally { setDownloading(false); }
  }
  return (
    <main className="auth-page">
      <div className="auth-brand"><div className="brand-mark">F</div><h1>FileVault</h1><p>Private file sharing, made simple.</p></div>
      <section className="auth-card shared-file-card">
        <h2>Shared file</h2>
        {loading ? <span className="spinner" /> : requiresPassword ? <>
          <p className="muted">This private share is password protected. Enter the password provided by the sender.</p>
          {error && <div className="notice error">{error}</div>}
          <form onSubmit={unlock} className="form-stack">
            <label>Share password<input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required /></label>
            <button className="button primary full" type="submit" disabled={unlocking || !password}>{unlocking ? 'Checking…' : 'Unlock shared file'}</button>
          </form>
        </> : error ? <div className="notice error">{error}</div> : file ? <>
          <div className="shared-file-actions"><p className="muted">{file.name}</p>{permission === 'download' && (shareAccess === 'private'
            ? <button className="button primary" type="button" onClick={downloadSharedFile} disabled={downloading}>{downloading ? 'Preparing…' : 'Download file'}</button>
            : <a className="button primary" href={`${API_URL}/api/share/${encodeURIComponent(token)}/download`}>Download file</a>)}</div>
          {downloadError && <div className="notice error">{downloadError}</div>}
          <SharedFilePreview file={file} token={token} accessToken={accessToken} privateShare={shareAccess === 'private'} />
        </> : null}
      </section>
    </main>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    api('/api/auth/me').then((result) => setUser(result.user)).catch(() => setUser(null)).finally(() => setLoading(false));
  }, []);
  const value = { user, setUser, loading };
  return (
    <AuthContext.Provider value={value}>
      <Routes>
        <Route path="/login" element={<AuthPage mode="login" />} />
        <Route path="/register" element={<AuthPage mode="register" />} />
        <Route path="/share/:token" element={<SharedFilePage />} />
        <Route path="/*" element={<ProtectedRoutes />} />
      </Routes>
    </AuthContext.Provider>
  );
}
import { useEffect, useState } from 'react';
import { Check, Copy, Link2, Plus, Share2, ShieldCheck, Trash2 } from 'lucide-react';
import { api } from '../utils/api';
import { EmptyState, FileGlyph, formatDate, Notice, PageHeading } from '../components/Ui';

export default function SharingPage() {
  const [files, setFiles] = useState([]);
  const [shares, setShares] = useState([]);
  const [fileId, setFileId] = useState('');
  const [expiresIn, setExpiresIn] = useState('7d');
  const [permission, setPermission] = useState('download');
  const [access, setAccess] = useState('public');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  async function load() {
    try {
      const [fileResult, shareResult] = await Promise.all([api('/api/files'), api('/api/shares')]);
      setFiles(fileResult.files); setShares(shareResult.shares); setFileId((id) => id || fileResult.files[0]?.id || '');
    } catch (reason) { setError(reason.message); }
  }
  useEffect(() => { load(); }, []);
  async function createShare(event) {
    event.preventDefault(); setError(''); setNotice('');
    try {
      await api('/api/shares', {
        method: 'POST',
        body: JSON.stringify({ fileId, expiresIn, permission, access, ...(access === 'private' ? { password } : {}) }),
      });
      setPassword('');
      setNotice('A new secure sharing link is ready.');
      await load();
    } catch (reason) { setError(reason.message); }
  }
  async function revoke(share) {
    if (!window.confirm(`Revoke the link for “${share.fileName}”?`)) return;
    try { await api(`/api/shares/${encodeURIComponent(share.id)}`, { method: 'DELETE' }); setShares((existing) => existing.filter((item) => item.id !== share.id)); setNotice('Sharing link revoked.'); }
    catch (reason) { setError(reason.message); }
  }
  async function copy(url) {
    try { await navigator.clipboard.writeText(url); setNotice('Link copied to clipboard.'); }
    catch { setNotice(url); }
  }
  return (
    <>
      <PageHeading eyebrow="SHARE WITH CONTROL" title="File sharing" description="Create time-limited links and revoke access whenever you need to." />
      <Notice>{notice}</Notice><Notice type="error">{error}</Notice>
      <div className="sharing-grid">
        <section className="panel share-create"><div className="panel-heading"><div><h2>Create a secure link</h2><p>Choose a file and set how long the link should work.</p></div><div className="panel-icon"><Link2 size={17} /></div></div>
          <form onSubmit={createShare} className="form-stack">
            <label>File to share<select value={fileId} onChange={(event) => setFileId(event.target.value)} required><option value="" disabled>Select a file</option>{files.map((file) => <option key={file.id} value={file.id}>{file.name}</option>)}</select></label>
            <div className="form-three-col">
              <label>Link expires<select value={expiresIn} onChange={(event) => setExpiresIn(event.target.value)}><option value="1d">In 1 day</option><option value="7d">In 7 days</option><option value="30d">In 30 days</option></select></label>
              <label>Recipient access<select value={permission} onChange={(event) => setPermission(event.target.value)}><option value="download">View & download</option><option value="view">View only</option></select></label>
              <label>Link privacy<select value={access} onChange={(event) => { setAccess(event.target.value); if (event.target.value === 'public') setPassword(''); }}><option value="public">Public</option><option value="private">Private</option></select></label>
            </div>
            {access === 'private' && <label>Set a password<input type="password" autoComplete="new-password" minLength={8} maxLength={200} placeholder="At least 8 characters" value={password} onChange={(event) => setPassword(event.target.value)} required /></label>}
            <div className="share-safety"><ShieldCheck size={16} /><span>{access === 'private' ? 'Share the password separately from the link. ' : ''}Links expire automatically. You can revoke them at any time.</span></div>
            <button className="button primary" disabled={!files.length || !fileId}><Plus size={16} /> Generate sharing link</button>
          </form>
        </section>
        <section className="panel share-list"><div className="panel-heading"><div><h2>Active links</h2><p>{shares.length} active {shares.length === 1 ? 'link' : 'links'}</p></div><div className="panel-icon"><Share2 size={17} /></div></div>
          {shares.length ? <div className="share-items">{shares.map((share) => <div className="share-item" key={share.id}><FileGlyph name={share.fileName} /><div className="share-item-copy"><strong>{share.fileName}</strong><small>{share.access === 'private' ? 'Private · Password protected' : 'Public'} · Expires {formatDate(share.expiresAt)} · {share.permission === 'view' ? 'View only' : 'Download allowed'}</small><div className="share-url">{share.url}</div></div><div className="share-actions"><button className="icon-button" title="Copy link" onClick={() => copy(share.url)}><Copy size={15} /></button><button className="icon-button danger-hover" title="Revoke link" onClick={() => revoke(share)}><Trash2 size={15} /></button></div></div>)}</div> : <EmptyState icon={Link2} title="No active links" description="Create a secure link when you’re ready to share a file." />}
        </section>
      </div>
    </>
  );
}
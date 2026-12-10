import { useEffect, useState } from 'react';
import { BadgeCheck, Fingerprint, KeyRound, LockKeyhole, RefreshCw, Shield, ShieldCheck, UnlockKeyhole } from 'lucide-react';
import { api } from '../utils/api';
import { EmptyState, FileGlyph, formatBytes, Notice, PageHeading } from '../components/Ui';

export default function SecurityPage() {
  const [files, setFiles] = useState([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState('');
  async function load() {
    try { const result = await api('/api/files'); setFiles(result.files); }
    catch (reason) { setError(reason.message); }
  }
  useEffect(() => { load(); }, []);
  async function secure(file) {
    setBusy(file.id); setError(''); setNotice('');
    try {
      const action = file.encrypted ? 'decrypt' : 'encrypt';
      await api(`/api/files/${encodeURIComponent(file.id)}/${action}`, { method: 'POST' });
      setNotice(`${file.name} ${file.encrypted ? 'decrypted' : 'encrypted'} successfully.`);
      await load();
    } catch (reason) { setError(reason.message); }
    finally { setBusy(''); }
  }
  async function verify(file) {
    setBusy(file.id); setError(''); setNotice('');
    try {
      const result = await api(`/api/files/${encodeURIComponent(file.id)}/verify`, { method: 'POST' });
      setNotice(result.valid ? `${file.name} passed its SHA-256 integrity check.` : `Integrity mismatch detected for ${file.name}.`);
    } catch (reason) { setError(reason.message); }
    finally { setBusy(''); }
  }
  return (
    <>
      <PageHeading eyebrow="PROTECTION & PRIVACY" title="Security center" description="Review encryption, verify file integrity and keep your vault protected." />
      <Notice>{notice}</Notice><Notice type="error">{error}</Notice>
      <section className="security-banner"><div className="security-banner-icon"><ShieldCheck size={24} /></div><div><div className="eyebrow">YOUR VAULT IS PRIVATE</div><h2>Security that works quietly in the background.</h2><p>Passwords are securely hashed. Files can be encrypted with AES-256-GCM and verified using SHA-256.</p></div><div className="security-badge"><span /> ACTIVE</div></section>
      <section className="security-feature-grid">
        <article className="panel security-feature"><div className="feature-icon purple"><LockKeyhole size={19} /></div><h3>AES-256 encryption</h3><p>Encrypt files before they’re written to local storage. Keys are read from your environment configuration.</p><span className="feature-foot"><Shield size={14} /> Authenticated encryption</span></article>
        <article className="panel security-feature"><div className="feature-icon blue"><Fingerprint size={19} /></div><h3>SHA-256 integrity</h3><p>Verify your files against their original cryptographic hash to spot unexpected changes.</p><span className="feature-foot"><BadgeCheck size={14} /> On-demand verification</span></article>
        <article className="panel security-feature"><div className="feature-icon green"><KeyRound size={19} /></div><h3>Protected accounts</h3><p>Account passwords are hashed with scrypt and never stored as readable text.</p><span className="feature-foot"><ShieldCheck size={14} /> scrypt password hashing</span></article>
      </section>
      <section className="panel security-files">
        <div className="panel-heading"><div><h2>File protection</h2><p>Encrypt, decrypt or check the integrity of a file.</p></div><button className="icon-button" onClick={load} title="Refresh files"><RefreshCw size={16} /></button></div>
        {files.length ? <div className="security-file-list">{files.map((file) => <div className="security-file-row" key={file.id}><FileGlyph name={file.name} /><div className="security-file-copy"><strong>{file.name}</strong><small>{formatBytes(file.size)}</small></div><span className={`status-pill ${file.encrypted ? 'secure' : 'neutral'}`}>{file.encrypted ? <><LockKeyhole size={12} /> Encrypted</> : 'Not encrypted'}</span><button className="button secondary small-button" disabled={busy === file.id} onClick={() => secure(file)}>{busy === file.id ? 'Working…' : file.encrypted ? <><UnlockKeyhole size={14} /> Decrypt</> : <><LockKeyhole size={14} /> Encrypt</>}</button><button className="button ghost small-button" disabled={busy === file.id} onClick={() => verify(file)}><Fingerprint size={14} /> Verify</button></div>)}</div> : <EmptyState icon={LockKeyhole} title="No files to protect yet" description="Files you upload will appear here for encryption and integrity checks." />}
      </section>
    </>
  );
}
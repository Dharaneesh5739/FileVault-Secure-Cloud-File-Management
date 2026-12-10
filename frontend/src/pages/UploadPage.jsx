import { useEffect, useRef, useState } from 'react';
import { Check, CloudUpload, FileUp, LockKeyhole, Pause, Play, RotateCcw, ShieldCheck, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api, uploadFile } from '../utils/api';
import { FileGlyph, formatBytes, Notice, PageHeading } from '../components/Ui';

export default function UploadPage() {
  const picker = useRef(null);
  const requests = useRef(new Map());
  const [folders, setFolders] = useState([]);
  const [folderId, setFolderId] = useState('');
  const [encrypt, setEncrypt] = useState(true);
  const [items, setItems] = useState([]);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => { api('/api/folders').then((result) => setFolders(result.folders)).catch((reason) => setError(reason.message)); }, []);
  function enqueue(fileList) {
    const files = Array.from(fileList || []);
    if (!files.length) return;
    const batch = files.map((file) => ({ id: crypto.randomUUID(), file, folderId, encrypted: encrypt, progress: 0, status: 'pending' }));
    setItems((existing) => [...batch, ...existing]);
  }
  function approve(item) {
    setItems((existing) => existing.map((entry) => entry.id === item.id ? { ...entry, status: 'uploading' } : entry));
    const request = uploadFile(item.file, {
      folderId: item.folderId, encrypted: item.encrypted,
      onProgress: (progress) => setItems((existing) => existing.map((entry) => entry.id === item.id ? { ...entry, progress } : entry)),
      onStatus: (status) => setItems((existing) => existing.map((entry) => entry.id === item.id ? { ...entry, status } : entry)),
      onDone: () => { requests.current.delete(item.id); setItems((existing) => existing.map((entry) => entry.id === item.id ? { ...entry, progress: 100, status: 'complete' } : entry)); },
      onError: (reason) => { requests.current.delete(item.id); setItems((existing) => existing.map((entry) => entry.id === item.id ? { ...entry, status: 'error', error: reason.message } : entry)); },
    });
    requests.current.set(item.id, request);
  }
  function remove(item) {
    requests.current.get(item.id)?.cancel();
    requests.current.delete(item.id);
    setItems((existing) => existing.filter((entry) => entry.id !== item.id));
  }
  function retry(item) { setItems((existing) => existing.filter((entry) => entry.id !== item.id)); enqueue([item.file]); }
  return (
    <>
      <PageHeading eyebrow="ADD TO YOUR VAULT" title="Upload files" description="Drop in your files and keep them safe, organized and close at hand." />
      <Notice type="error">{error}</Notice>
      <div className="upload-layout">
        <section className="panel upload-main">
          <div className={`drop-zone ${dragging ? 'dragging' : ''}`} onDragOver={(event) => { event.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={(event) => { event.preventDefault(); setDragging(false); enqueue(event.dataTransfer.files); }} onClick={() => picker.current?.click()} role="button" tabIndex="0" onKeyDown={(event) => event.key === 'Enter' && picker.current?.click()}>
            <input ref={picker} type="file" multiple hidden onChange={(event) => { enqueue(event.target.files); event.target.value = ''; }} />
            <div className="drop-icon"><CloudUpload size={26} /></div><h2>Drop your files here</h2><p>or <span>browse your device</span> to choose files</p>            <div className="drop-limit">Size limit configured by your server <i /> All file types accepted</div>
          </div>
          <div className="upload-options"><div><div className="eyebrow">UPLOAD OPTIONS</div><p>Choose where your files should live.</p></div><label className="field-inline">Folder<select value={folderId} onChange={(event) => setFolderId(event.target.value)}><option value="">My files (root)</option>{folders.map((folder) => <option key={folder.id} value={folder.id}>{folder.name}</option>)}</select></label></div>
          <label className="encrypt-option"><span className="encrypt-icon"><LockKeyhole size={18} /></span><span className="encrypt-copy"><strong>Encrypt files on upload</strong><small>AES-256 encryption protects your file at rest.</small></span><input type="checkbox" checked={encrypt} onChange={(event) => setEncrypt(event.target.checked)} /><span className="toggle" /></label>
          {items.length > 0 && <div className="queue-heading"><strong>Upload queue</strong><span>{items.length} {items.length === 1 ? 'file' : 'files'}</span></div>}
          <div className="upload-queue">{items.map((item) => <div className="queue-row" key={item.id}><FileGlyph name={item.file.name} /><div className="queue-copy"><strong>{item.file.name}</strong><small>{formatBytes(item.file.size)}{item.error ? ` · ${item.error}` : ''}</small>{['uploading', 'paused'].includes(item.status) && <div className="progress-track mini"><div className="progress-fill" style={{ width: `${item.progress}%` }} /></div>}</div><span className={`queue-status ${item.status}`}>{item.status === 'complete' ? <Check size={16} /> : item.status === 'error' ? <button className="icon-button" onClick={() => retry(item)} aria-label="Retry upload"><RotateCcw size={15} /></button> : item.status === 'pending' ? 'Review' : `${item.progress}%`}</span>{item.status === 'pending' && <button className="icon-button" onClick={() => approve(item)} aria-label={`Approve upload of ${item.file.name}`}><Check size={15} /></button>}{['uploading', 'paused'].includes(item.status) && <button className="icon-button" onClick={() => item.status === 'paused' ? requests.current.get(item.id)?.resume() : requests.current.get(item.id)?.pause()} aria-label={item.status === 'paused' ? 'Resume upload' : 'Pause upload'}>{item.status === 'paused' ? <Play size={15} /> : <Pause size={15} />}</button>}<button className="icon-button" onClick={() => remove(item)} aria-label={item.status === 'pending' ? `Remove ${item.file.name} from queue` : 'Cancel upload'}><X size={15} /></button></div>)}</div>
        </section>
        <aside className="upload-aside">
          <section className="panel upload-info"><div className="panel-icon"><ShieldCheck size={18} /></div><h3>Private by default</h3><p>Your files are only visible to you. You decide if and when to share.</p><div className="info-check"><Check size={14} /> Secure account access</div><div className="info-check"><Check size={14} /> SHA-256 integrity checks</div><div className="info-check"><Check size={14} /> AES-256 at-rest encryption</div></section>
          <section className="panel upload-info"><div className="panel-icon blue"><FileUp size={18} /></div><h3>Need a hand?</h3><p>Files you upload show up in your library as soon as the transfer completes.</p><Link className="text-link" to="/files">Browse my files <span>→</span></Link></section>
        </aside>
      </div>
    </>
  );
}
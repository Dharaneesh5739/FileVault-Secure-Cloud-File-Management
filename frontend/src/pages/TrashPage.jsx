import { useEffect, useState } from 'react';
import { Clock3, RotateCcw, Trash2 } from 'lucide-react';
import { api } from '../utils/api';
import { EmptyState, FileGlyph, formatBytes, formatDate, Notice, PageHeading } from '../components/Ui';

export default function TrashPage() {
  const [files, setFiles] = useState([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  async function load() {
    try { const result = await api('/api/trash'); setFiles(result.files); }
    catch (reason) { setError(reason.message); }
  }
  useEffect(() => { load(); }, []);
  async function restore(file) {
    try { await api(`/api/files/${encodeURIComponent(file.id)}`, { method: 'PATCH' }); setFiles((existing) => existing.filter((item) => item.id !== file.id)); setNotice(`${file.name} restored to your files.`); }
    catch (reason) { setError(reason.message); }
  }
  async function remove(file) {
    if (!window.confirm(`Permanently delete “${file.name}”? This cannot be undone.`)) return;
    try { await api(`/api/files/${encodeURIComponent(file.id)}?permanent=true`, { method: 'POST' }); setFiles((existing) => existing.filter((item) => item.id !== file.id)); setNotice(`${file.name} permanently deleted.`); }
    catch (reason) { setError(reason.message); }
  }
  return (
    <>
      <PageHeading eyebrow="RECENTLY DELETED" title="Trash" description="Restore a file or permanently remove it from your vault." />
      <div className="trash-retention"><Clock3 size={15} /> Files stay here until you permanently delete them.</div>
      <Notice>{notice}</Notice><Notice type="error">{error}</Notice>
      <section className="panel files-panel">
        {files.length ? <div className="table-scroll"><table className="data-table"><thead><tr><th>Name</th><th>Deleted</th><th>Size</th><th aria-label="Actions" /></tr></thead><tbody>{files.map((file) => <tr key={file.id}><td><div className="table-file"><FileGlyph name={file.name} /><div><strong>{file.name}</strong><small>Moved to trash</small></div></div></td><td>{formatDate(file.deletedAt)}</td><td>{formatBytes(file.size)}</td><td><div className="row-actions"><button className="button secondary small-button" onClick={() => restore(file)}><RotateCcw size={14} /> Restore</button><button className="icon-button danger-hover" title="Permanently delete" onClick={() => remove(file)}><Trash2 size={16} /></button></div></td></tr>)}</tbody></table></div> : <EmptyState icon={Trash2} title="Trash is empty" description="When you remove a file, you’ll find it here." />}
      </section>
    </>
  );
}
import { useEffect, useMemo, useState } from 'react';
import { ArrowDownToLine, FolderPlus, LockKeyhole, Search, Trash2, Upload } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api, downloadUrl } from '../utils/api';
import { EmptyState, FileGlyph, formatBytes, formatDate, Notice, PageHeading } from '../components/Ui';

export default function FilesPage() {
  const [files, setFiles] = useState([]);
  const [folders, setFolders] = useState([]);
  const [query, setQuery] = useState('');
  const [folderId, setFolderId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  async function load() {
    try { const result = await api(`/api/files${folderId ? `?folderId=${encodeURIComponent(folderId)}` : ''}`); setFiles(result.files); setFolders(result.folders); }
    catch (reason) { setError(reason.message); }
  }
  useEffect(() => { load(); }, [folderId]);
  const filtered = useMemo(() => files.filter((file) => file.name.toLowerCase().includes(query.toLowerCase())), [files, query]);
  async function createFolder() {
    const name = window.prompt('Name your new folder');
    if (!name?.trim()) return;
    try { const result = await api('/api/folders', { method: 'POST', body: JSON.stringify({ name }) }); setFolders((existing) => [...existing, result.folder]); setNotice(`Folder “${result.folder.name}” created.`); }
    catch (reason) { setError(reason.message); }
  }
  async function trash(file) {
    if (!window.confirm(`Move “${file.name}” to trash?`)) return;
    try { await api(`/api/files/${encodeURIComponent(file.id)}`, { method: 'DELETE' }); setFiles((existing) => existing.filter((item) => item.id !== file.id)); setNotice('File moved to trash.'); }
    catch (reason) { setError(reason.message); }
  }
  return (
    <>
      <PageHeading eyebrow="YOUR LIBRARY" title="My files" description="Everything you’ve uploaded, neatly organized." actions={<><button className="button secondary" onClick={createFolder}><FolderPlus size={16} /> New folder</button><Link className="button primary" to="/upload"><Upload size={16} /> Upload files</Link></>} />
      <Notice>{notice}</Notice><Notice type="error">{error}</Notice>
      <section className="panel files-panel">
        <div className="files-toolbar"><div className="search-field"><Search size={16} /><input placeholder="Search your files…" value={query} onChange={(event) => setQuery(event.target.value)} /></div><select className="select-control" aria-label="Filter by folder" value={folderId} onChange={(event) => setFolderId(event.target.value)}><option value="">All folders</option>{folders.map((folder) => <option value={folder.id} key={folder.id}>{folder.name}</option>)}</select><span className="file-count">{filtered.length} {filtered.length === 1 ? 'file' : 'files'}</span></div>
        {filtered.length ? <div className="table-scroll"><table className="data-table"><thead><tr><th>Name</th><th>Security</th><th>Size</th><th>Added</th><th aria-label="Actions" /></tr></thead><tbody>{filtered.map((file) => <tr key={file.id}><td><div className="table-file"><FileGlyph name={file.name} /><div><strong>{file.name}</strong><small>{file.contentType || 'File'}</small></div></div></td><td>{file.encrypted ? <span className="status-pill secure"><LockKeyhole size={12} /> Encrypted</span> : <span className="status-pill neutral">Standard</span>}</td><td>{formatBytes(file.size)}</td><td>{formatDate(file.createdAt)}</td><td><div className="row-actions"><a className="icon-button" href={downloadUrl(file)} title="Download"><ArrowDownToLine size={16} /></a><button className="icon-button danger-hover" onClick={() => trash(file)} title="Move to trash"><Trash2 size={16} /></button></div></td></tr>)}</tbody></table></div> : <EmptyState icon={Search} title={query ? 'No matching files' : 'Your files will appear here'} description={query ? 'Try another search term.' : 'Upload a file or create a folder to get started.'} action={!query && <Link className="button secondary small-button" to="/upload"><Upload size={15} /> Upload your first file</Link>} />}
      </section>
    </>
  );
}
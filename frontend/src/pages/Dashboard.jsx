import { useEffect, useState } from 'react';
import { ArrowDownToLine, ArrowRight, ArrowUpRight, FilePlus2, Files, FolderPlus, HardDrive, LockKeyhole, ShieldCheck, Upload, UsersRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api, downloadUrl } from '../utils/api';
import { EmptyState, FileGlyph, formatBytes, formatDate, PageHeading, StatCard } from '../components/Ui';

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { api('/api/dashboard').then(setData).catch((reason) => setError(reason.message)); }, []);
  const usedPercent = data ? Math.min(100, Math.round((data.storageUsed / data.storageLimit) * 100)) : 0;
  return (
    <>
      <PageHeading eyebrow="YOUR WORKSPACE" title="Good to see you." description="A clear view of your files, storage and recent activity." actions={<Link className="button primary" to="/upload"><Upload size={16} /> Upload files</Link>} />
      {error && <div className="notice error">{error}</div>}
      <section className="stats-grid">
        <StatCard icon={Files} label="Total files" value={data?.totalFiles ?? '—'} note="Across your workspace" tone="blue" />
        <StatCard icon={HardDrive} label="Storage used" value={data ? formatBytes(data.storageUsed) : '—'} note={`${usedPercent}% of available space`} tone="violet" />
        <StatCard icon={LockKeyhole} label="Encrypted files" value={data?.encryptedFiles ?? '—'} note="Protected with AES-256" tone="green" />
        <StatCard icon={FolderPlus} label="Folders" value={data?.folders ?? '—'} note="Keeping things organized" tone="amber" />
      </section>
      <section className="dashboard-grid">
        <article className="panel storage-panel">
          <div className="panel-heading"><div><h2>Storage overview</h2><p>Keep an eye on your available space.</p></div><div className="panel-icon"><HardDrive size={17} /></div></div>
          <div className="storage-number"><strong>{data ? formatBytes(data.storageUsed) : '—'}</strong><span> of {data ? formatBytes(data.storageLimit) : '—'}</span></div>
          <div className="progress-track"><div className="progress-fill" style={{ width: `${usedPercent}%` }} /></div>
          <div className="storage-legend"><span><i className="legend-dot purple" /> Used space</span><strong>{usedPercent}%</strong></div>
          <div className="storage-legend"><span><i className="legend-dot muted-dot" /> Available</span><strong>{data ? formatBytes(data.storageLimit - data.storageUsed) : '—'}</strong></div>
          <Link className="text-link" to="/settings">Storage details <ArrowRight size={14} /></Link>
        </article>
        <article className="panel recent-panel">
          <div className="panel-heading"><div><h2>Recently added</h2><p>Your latest files, all in one place.</p></div><Link className="text-link" to="/files">View all <ArrowRight size={14} /></Link></div>
          {data?.recentFiles?.length ? <div className="recent-list">{data.recentFiles.map((file) => <div className="recent-file" key={file.id}><FileGlyph name={file.name} /><div className="recent-file-copy"><strong>{file.name}</strong><span>{formatBytes(file.size)} <i /> {formatDate(file.createdAt)}</span></div>{file.encrypted && <LockKeyhole size={14} className="subtle-lock" />}<a className="icon-button row-action" href={downloadUrl(file)} aria-label={`Download ${file.name}`}><ArrowDownToLine size={16} /></a></div>)}</div> : <EmptyState icon={Files} title="Nothing here yet" description="Upload your first file to get started." action={<Link className="button secondary small-button" to="/upload"><Upload size={15} /> Upload a file</Link>} />}
        </article>
      </section>
      <section className="panel activity-panel">
        <div className="panel-heading"><div><h2>Recent activity</h2><p>A secure record of what’s happening in your vault.</p></div><Link className="text-link" to="/activity">Activity history <ArrowRight size={14} /></Link></div>
        {data?.recentActivity?.length ? <div className="activity-list">{data.recentActivity.slice(0, 5).map((item) => <div className="activity-row" key={item.id}><span className="activity-pip"><ShieldCheck size={15} /></span><div><strong>{item.action}</strong><p>{item.detail}</p></div><time>{formatDate(item.createdAt)}</time><ArrowUpRight size={14} className="activity-arrow" /></div>)}</div> : <EmptyState icon={ShieldCheck} title="Your vault is ready" description="Your uploads and security activity will show up here." />}
      </section>
      <section className="quick-actions"><div><div className="eyebrow">QUICK ACTIONS</div><h2>What would you like to do?</h2></div><Link to="/files" className="quick-action"><Files size={18} /><span><strong>Browse files</strong><small>Find what you need</small></span><ArrowRight size={16} /></Link><Link to="/sharing" className="quick-action"><UsersRound size={18} /><span><strong>Share a file</strong><small>Send a secure link</small></span><ArrowRight size={16} /></Link><Link to="/security" className="quick-action"><ShieldCheck size={18} /><span><strong>Check security</strong><small>Verify your files</small></span><ArrowRight size={16} /></Link><Link to="/upload" className="quick-action"><FilePlus2 size={18} /><span><strong>Add files</strong><small>Upload to your vault</small></span><ArrowRight size={16} /></Link></section>
    </>
  );
}
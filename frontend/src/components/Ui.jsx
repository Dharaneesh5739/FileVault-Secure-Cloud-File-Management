import { FileText, FileImage, FileArchive, FileVideo, FileAudio, File as FileIcon } from 'lucide-react';

export function PageHeading({ eyebrow, title, description, actions }) {
  return (
    <div className="page-heading">
      <div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1>{description && <p>{description}</p>}</div>
      {actions && <div className="heading-actions">{actions}</div>}
    </div>
  );
}

export function StatCard({ icon: Icon, label, value, note, tone = 'violet' }) {
  return <article className="stat-card"><div className={`stat-icon ${tone}`}><Icon size={19} /></div><div className="stat-label">{label}</div><div className="stat-value">{value}</div><div className="stat-note">{note}</div></article>;
}

export function EmptyState({ icon: Icon = FileIcon, title, description, action }) {
  return <div className="empty-state"><div className="empty-icon"><Icon size={24} /></div><strong>{title}</strong><p>{description}</p>{action}</div>;
}

export function FileGlyph({ name }) {
  const ext = name.split('.').pop().toLowerCase();
  const Icon = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg'].includes(ext) ? FileImage
    : ['zip', 'rar', '7z', 'gz'].includes(ext) ? FileArchive
      : ['mp4', 'mov', 'avi', 'webm'].includes(ext) ? FileVideo
        : ['mp3', 'wav', 'ogg', 'm4a'].includes(ext) ? FileAudio
          : ['pdf', 'doc', 'docx', 'txt', 'csv', 'xls', 'xlsx', 'ppt', 'pptx'].includes(ext) ? FileText : FileIcon;
  return <span className={`file-glyph ext-${ext}`}><Icon size={18} /></span>;
}

export function formatBytes(bytes = 0) {
  if (bytes < 1024) return `${bytes} B`;
  const units = ['KB', 'MB', 'GB', 'TB'];
  let value = bytes / 1024;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) { value /= 1024; unit += 1; }
  return `${value.toFixed(value >= 10 ? 0 : 1)} ${units[unit]}`;
}

export function formatDate(date) {
  return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(date));
}

export function Notice({ children, type = 'success' }) {
  return children ? <div className={`notice ${type}`}>{children}</div> : null;
}
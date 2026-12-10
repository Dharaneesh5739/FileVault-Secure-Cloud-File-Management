import { useEffect, useState } from 'react';
import { Activity, ArrowDownToLine, FileUp, Fingerprint, LockKeyhole, ShieldCheck, Trash2, UserRound } from 'lucide-react';
import { api } from '../utils/api';
import { EmptyState, formatDate, Notice, PageHeading } from '../components/Ui';

const iconFor = (action) => {
  if (action.includes('upload')) return FileUp;
  if (action.includes('download')) return ArrowDownToLine;
  if (action.includes('encrypt') || action.includes('decrypt')) return LockKeyhole;
  if (action.includes('trash') || action.includes('deleted')) return Trash2;
  if (action.includes('Integrity')) return Fingerprint;
  if (action.includes('Account') || action.includes('Signed') || action.includes('Profile') || action.includes('Password')) return UserRound;
  return ShieldCheck;
};

export default function ActivityPage() {
  const [events, setEvents] = useState([]);
  const [error, setError] = useState('');
  useEffect(() => { api('/api/activity').then((result) => setEvents(result.activity)).catch((reason) => setError(reason.message)); }, []);
  return (
    <>
      <PageHeading eyebrow="ACCOUNT AUDIT" title="Activity history" description="A transparent timeline of actions across your personal vault." />
      <Notice type="error">{error}</Notice>
      <section className="panel activity-history"><div className="panel-heading"><div><h2>All activity</h2><p>Your most recent account and file events.</p></div><div className="history-count">{events.length} EVENTS</div></div>
        {events.length ? <div className="timeline">{events.map((event) => { const Icon = iconFor(event.action); return <article className="timeline-item" key={event.id}><div className="timeline-icon"><Icon size={16} /></div><div className="timeline-copy"><strong>{event.action}</strong><p>{event.detail}</p></div><time>{new Date(event.createdAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</time></article>; })}</div> : <EmptyState icon={Activity} title="No activity yet" description="Your account activity will be recorded here automatically." />}
      </section>
    </>
  );
}
import { useEffect, useState } from 'react';
import { Check, HardDrive, KeyRound, Save, ShieldCheck, UserRound } from 'lucide-react';
import { api } from '../utils/api';
import { useAuth } from '../App';
import { formatBytes, Notice, PageHeading } from '../components/Ui';

export default function SettingsPage() {
  const { user, setUser } = useAuth();
  const [profile, setProfile] = useState({ name: user?.name || '', email: user?.email || '' });
  const [password, setPassword] = useState({ currentPassword: '', newPassword: '' });
  const [usage, setUsage] = useState(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { api('/api/dashboard').then(setUsage).catch((reason) => setError(reason.message)); }, []);
  async function saveProfile(event) {
    event.preventDefault(); setError(''); setNotice(''); setBusy(true);
    try { const result = await api('/api/settings/profile', { method: 'PATCH', body: JSON.stringify(profile) }); setUser(result.user); setProfile({ name: result.user.name, email: result.user.email }); setNotice('Your profile has been updated.'); }
    catch (reason) { setError(reason.message); }
    finally { setBusy(false); }
  }
  async function changePassword(event) {
    event.preventDefault(); setError(''); setNotice(''); setBusy(true);
    try { await api('/api/settings/password', { method: 'POST', body: JSON.stringify(password) }); setPassword({ currentPassword: '', newPassword: '' }); setNotice('Your password has been updated.'); }
    catch (reason) { setError(reason.message); }
    finally { setBusy(false); }
  }
  const percent = usage ? Math.min(100, Math.round(usage.storageUsed / usage.storageLimit * 100)) : 0;
  return (
    <>
      <PageHeading eyebrow="YOUR ACCOUNT" title="Settings" description="Manage your profile, password and local storage details." />
      <Notice>{notice}</Notice><Notice type="error">{error}</Notice>
      <div className="settings-grid">
        <section className="panel settings-card"><div className="panel-heading"><div><h2>Profile information</h2><p>Update how your account appears in FileVault.</p></div><div className="panel-icon"><UserRound size={17} /></div></div>
          <form className="form-stack" onSubmit={saveProfile}><label>Full name<input value={profile.name} onChange={(event) => setProfile({ ...profile, name: event.target.value })} minLength="2" maxLength="80" required /></label><label>Email address<input type="email" value={profile.email} onChange={(event) => setProfile({ ...profile, email: event.target.value })} required /></label><button className="button primary align-self-start" disabled={busy}><Save size={15} /> Save profile</button></form>
        </section>
        <section className="panel settings-card"><div className="panel-heading"><div><h2>Change password</h2><p>Choose a strong password of at least 8 characters.</p></div><div className="panel-icon"><KeyRound size={17} /></div></div>
          <form className="form-stack" onSubmit={changePassword}><label>Current password<input type="password" autoComplete="current-password" value={password.currentPassword} onChange={(event) => setPassword({ ...password, currentPassword: event.target.value })} required /></label><label>New password<input type="password" autoComplete="new-password" minLength="8" value={password.newPassword} onChange={(event) => setPassword({ ...password, newPassword: event.target.value })} required /></label><button className="button secondary align-self-start" disabled={busy}><ShieldCheck size={15} /> Update password</button></form>
        </section>
        <section className="panel storage-settings"><div className="panel-heading"><div><h2>Storage usage</h2><p>Your files are stored locally on this server.</p></div><div className="panel-icon"><HardDrive size={17} /></div></div><div className="storage-number"><strong>{usage ? formatBytes(usage.storageUsed) : '—'}</strong><span> used of {usage ? formatBytes(usage.storageLimit) : '—'}</span></div><div className="progress-track"><div className="progress-fill" style={{ width: `${percent}%` }} /></div><div className="settings-storage-details"><span><i className="legend-dot purple" /> {percent}% used</span><strong>{usage?.totalFiles ?? 0} files</strong></div><div className="settings-local-note"><Check size={15} /> Local JSON metadata · local file storage</div></section>
      </div>
    </>
  );
}
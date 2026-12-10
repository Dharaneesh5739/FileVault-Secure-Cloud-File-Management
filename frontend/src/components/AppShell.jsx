import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Activity, ArrowLeftRight, Bell, ChevronDown, Cloud, Files, FolderOpen, Gauge, LockKeyhole, LogOut, Menu, Settings, Share2, ShieldCheck, Trash2, Upload, X } from 'lucide-react';
import { api } from '../utils/api';
import { useAuth } from '../App';

const navigation = [
  { label: 'Overview', path: '/', icon: Gauge },
  { label: 'My files', path: '/files', icon: Files },
  { label: 'Upload files', path: '/upload', icon: Upload },
];
const management = [
  { label: 'Security center', path: '/security', icon: ShieldCheck },
  { label: 'Shared with others', path: '/sharing', icon: Share2 },
  { label: 'Activity history', path: '/activity', icon: Activity },
  { label: 'Trash', path: '/trash', icon: Trash2 },
  { label: 'Settings', path: '/settings', icon: Settings },
];

export default function AppShell() {
  const { user, setUser } = useAuth();
  const [open, setOpen] = useState(false);
  const [activeMenu, setActiveMenu] = useState('');
  const [accountError, setAccountError] = useState('');
  const [notifications, setNotifications] = useState([]);
  const [notificationsLoading, setNotificationsLoading] = useState(false);
  const [notificationsError, setNotificationsError] = useState('');
  const shellRef = useRef(null);
  const navigate = useNavigate();
  useEffect(() => {
    function closeMenus(event) {
      if (event.type === 'keydown' && event.key !== 'Escape') return;
      if (event.type === 'pointerdown' && shellRef.current?.contains(event.target)) return;
      setActiveMenu('');
    }
    document.addEventListener('pointerdown', closeMenus);
    document.addEventListener('keydown', closeMenus);
    return () => {
      document.removeEventListener('pointerdown', closeMenus);
      document.removeEventListener('keydown', closeMenus);
    };
  }, []);
  async function endSession() {
    setAccountError('');
    try {
      await api('/api/auth/logout', { method: 'POST' });
      setUser(null);
      setActiveMenu('');
      navigate('/login', { replace: true });
    } catch (reason) {
      setAccountError(reason.message);
      setActiveMenu('account');
    }
  }
  async function toggleNotifications() {
    if (activeMenu === 'notifications') {
      setActiveMenu('');
      return;
    }
    setActiveMenu('notifications');
    setAccountError('');
    setNotificationsError('');
    setNotificationsLoading(true);
    try {
      const result = await api('/api/activity');
      setNotifications(result.activity.slice(0, 5));
    } catch (reason) {
      setNotificationsError(reason.message);
    } finally {
      setNotificationsLoading(false);
    }
  }
  const navItems = (items) => items.map(({ label, path, icon: Icon }) => (
    <NavLink key={path} to={path} end={path === '/'} onClick={() => setOpen(false)} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
      <Icon size={18} /><span>{label}</span>
    </NavLink>
  ));
  return (
    <div className="app-shell" ref={shellRef}>
      {open && <button className="mobile-backdrop" aria-label="Close navigation" onClick={() => setOpen(false)} />}
      <aside className={`sidebar ${open ? 'sidebar-open' : ''}`}>
        <div className="brand"><div className="brand-mark"><Cloud size={21} /></div><span>File<span className="brand-accent">Vault</span></span><button className="sidebar-close" onClick={() => setOpen(false)} aria-label="Close menu"><X size={18} /></button></div>
        <div className="workspace-label">WORKSPACE</div>
        <nav>{navItems(navigation)}<div className="nav-divider" /><div className="workspace-label nav-section-label">MANAGE</div>{navItems(management)}</nav>
        <div className="sidebar-bottom">
          <div className="secure-callout"><div className="callout-lock"><LockKeyhole size={17} /></div><strong>Your files, protected</strong><p>Private storage with encryption built in.</p><NavLink to="/security">View security <span>→</span></NavLink></div>
          <div className="profile-anchor">
            <button className="profile-button" aria-expanded={activeMenu === 'account'} aria-haspopup="menu" onClick={() => { setAccountError(''); setActiveMenu(activeMenu === 'account' ? '' : 'account'); }}><div className="avatar">{(user?.name || 'U').slice(0, 1).toUpperCase()}</div><span className="profile-copy"><strong>{user?.name || 'Your account'}</strong><small>{user?.email}</small></span><ChevronDown size={16} /></button>
            {activeMenu === 'account' && <div className="account-menu" role="menu" aria-label="Account options">
              <button type="button" role="menuitem" onClick={endSession}><ArrowLeftRight size={15} /> Change account</button>
              <button type="button" role="menuitem" onClick={endSession}><LogOut size={15} /> Log out</button>
              {accountError && <p className="popover-error" role="alert">{accountError}</p>}
            </div>}
          </div>
        </div>
      </aside>
      <div className="main-column">
        <header className="topbar"><button className="mobile-menu" onClick={() => setOpen(true)} aria-label="Open menu"><Menu size={20} /></button>
          <div className="topbar-context"><FolderOpen size={16} /><span>Personal workspace</span></div>
          <div className="topbar-right"><span className="secure-status"><span /> All systems secure</span>
            <div className="notification-anchor">
              <button className="icon-button notification-button" aria-label="Notifications" aria-expanded={activeMenu === 'notifications'} aria-haspopup="dialog" onClick={toggleNotifications}><Bell size={18} /></button>
              {activeMenu === 'notifications' && <section className="notifications-panel" role="dialog" aria-label="Recent notifications">
                <div className="popover-heading"><strong>Recent activity</strong><span>Latest 5</span></div>
                {notificationsLoading ? <p className="popover-message">Loading activity…</p>
                  : notificationsError ? <p className="popover-error" role="alert">{notificationsError}</p>
                    : notifications.length ? <div className="notification-list">{notifications.map((item) => <button className="notification-item" type="button" key={item.id} onClick={() => { setActiveMenu(''); navigate('/activity'); }}>
                      <span className="notification-dot" /><span className="notification-copy"><strong>{item.action}</strong><small>{item.detail}</small><time>{new Date(item.createdAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</time></span>
                    </button>)}</div>
                      : <p className="popover-message">No activity yet. Account and file updates will appear here.</p>}
                <button className="notification-history" type="button" onClick={() => { setActiveMenu(''); navigate('/activity'); }}>View activity history</button>
              </section>}
            </div>
            <button className="top-profile" onClick={endSession} title="Sign out"><div className="avatar small">{(user?.name || 'U').slice(0, 1).toUpperCase()}</div><span>{user?.name?.split(' ')[0]}</span><LogOut size={15} /></button>
          </div>
        </header>
        <main className="content"><Outlet /></main>
        <footer className="footer-note"><span>FileVault</span><span>Secure by design · Your files stay yours</span></footer>
      </div>
    </div>
  );
}
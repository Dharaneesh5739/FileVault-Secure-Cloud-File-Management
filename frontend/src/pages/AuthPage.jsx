import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowRight, Cloud, Eye, EyeOff, LockKeyhole, ShieldCheck } from 'lucide-react';
import { api } from '../utils/api';
import { useAuth } from '../App';
import { Notice } from '../components/Ui';

export default function AuthPage({ mode }) {
  const isRegister = mode === 'register';
  const { user, setUser, loading } = useAuth();
  const navigate = useNavigate();
  const [values, setValues] = useState({ name: '', email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  if (!loading && user) return <Navigate to="/" replace />;
  function change(event) { setValues({ ...values, [event.target.name]: event.target.value }); }
  async function submit(event) {
    event.preventDefault();
    setBusy(true); setError('');
    try {
      const { user: account } = await api(`/api/auth/${isRegister ? 'register' : 'login'}`, { method: 'POST', body: JSON.stringify(values) });
      setUser(account);
      navigate('/');
    } catch (reason) { setError(reason.message); }
    finally { setBusy(false); }
  }
  return (
    <main className="auth-page">
      <div className="auth-glow glow-one" /><div className="auth-glow glow-two" />
      <div className="auth-brand"><div className="brand-mark"><Cloud size={24} /></div><h1>File<span>Vault</span></h1><p>Your secure space for every file.</p></div>
      <section className="auth-card">
        <div className="auth-card-heading"><div><div className="eyebrow">WELCOME {isRegister ? 'ABOARD' : 'BACK'}</div><h2>{isRegister ? 'Create your account' : 'Sign in to FileVault'}</h2><p>{isRegister ? 'Start organizing your files securely.' : 'Your files are right where you left them.'}</p></div><div className="auth-shield"><ShieldCheck size={19} /></div></div>
        <div className="auth-switch"><Link className={!isRegister ? 'selected' : ''} to="/login">Sign in</Link><Link className={isRegister ? 'selected' : ''} to="/register">Create account</Link></div>
        <form onSubmit={submit} className="form-stack">
          {isRegister && <label>Full name<input name="name" autoComplete="name" placeholder="e.g. Alex Morgan" value={values.name} onChange={change} minLength="2" required /></label>}
          <label>Email address<input name="email" type="email" autoComplete="email" placeholder="name@example.com" value={values.email} onChange={change} required /></label>
          <label>Password<div className="password-input"><input name="password" type={showPassword ? 'text' : 'password'} autoComplete={isRegister ? 'new-password' : 'current-password'} placeholder={isRegister ? 'At least 8 characters' : 'Enter your password'} value={values.password} onChange={change} minLength="8" required /><button type="button" className="password-toggle" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></div></label>
          <Notice type="error">{error}</Notice>
          <button className="button primary full auth-submit" disabled={busy}>{busy ? 'Please wait…' : isRegister ? 'Create account' : 'Sign in'} <ArrowRight size={17} /></button>
        </form>
        <div className="auth-promise"><LockKeyhole size={14} /> Your account is protected with secure password hashing.</div>
      </section>
      <div className="auth-footer">PRIVATE BY DESIGN <span /> BUILT FOR YOUR FILES</div>
    </main>
  );
}
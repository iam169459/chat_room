'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/AuthProvider';

export default function RegisterPage() {
  const { user, loading, register } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState({ displayName: '', email: '', username: '', password: '', confirmPassword: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!loading && user) router.push('/');
  }, [user, loading, router]);

  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));

  const submit = async e => {
    e.preventDefault();
    setError('');
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    setBusy(true);
    try {
      await register(form.email, form.username, form.displayName, form.password);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-hero">
        <h1 className="auth-logo">Purple<span>Chat</span></h1>
        <p>Create an account to start chatting in real time.</p>
      </div>
      <form className="card auth-card" onSubmit={submit}>
        <input value={form.displayName} onChange={set('displayName')} placeholder="Full name" required />
        <input value={form.email} onChange={set('email')} placeholder="Email" type="email" required />
        <input value={form.username} onChange={set('username')} placeholder="Username (a-z, 0-9, _)" required />
        <input value={form.password} onChange={set('password')} placeholder="Password (min 6 chars)" type="password" required />
        <input value={form.confirmPassword} onChange={set('confirmPassword')} placeholder="Confirm password" type="password" required />
        {error && <div className="form-error">{error}</div>}
        <button className="btn btn-success btn-block" disabled={busy}>{busy ? 'Creating…' : 'Sign Up'}</button>
        <hr />
        <button type="button" className="btn btn-primary btn-block" onClick={() => router.push('/login')}>
          Already have an account? Log In
        </button>
      </form>
    </div>
  );
}

import { useState } from 'react';

// const API = 'http://localhost:5000';
const API = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function Auth({ onLogin }) {
  const [isNew, setIsNew] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [message, setMessage] = useState('');

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    const res = await fetch(API + (isNew ? '/register' : '/login'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (!res.ok) return setMessage(data.error);
    if (isNew) {
      setIsNew(false);
      setMessage('Registered. Now log in.');
    } else {
      onLogin(data.token);
    }
  }

  return (
    <form onSubmit={submit}>
      <h2>{isNew ? 'Register' : 'Log in'}</h2>
      {isNew && <input name="name" placeholder="Name" onChange={change} required />}
      <input name="email" type="email" placeholder="Email" onChange={change} required />
      <input name="password" type="password" placeholder="Password" onChange={change} required />
      <button type="submit">{isNew ? 'Register' : 'Log in'}</button>
      <button type="button" onClick={() => { setIsNew(!isNew); setMessage(''); }}>
        {isNew ? 'I have an account' : 'Create account'}
      </button>
      <p>{message}</p>
    </form>
  );
}

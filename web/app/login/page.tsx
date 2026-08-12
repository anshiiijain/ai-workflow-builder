'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { nhost } from '@/lib/nhost';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const router = useRouter();

  async function login() {
    const res = await nhost.auth.signInEmailPassword({ email, password });
    if (!res.body?.session) return setError('Login failed');
    router.push('/orgs');
  }

  return (
    <div className="max-w-sm mx-auto mt-20 space-y-3">
      <h1 className="text-xl font-semibold">Log in</h1>
      <input className="border p-2 w-full" placeholder="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      <input className="border p-2 w-full" placeholder="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
      {error && <div className="text-red-600 text-sm">{error}</div>}
      <button className="bg-black text-white px-4 py-2 rounded w-full" onClick={login}>Log in</button>
    </div>
  );
}

import React, { useState } from 'react';
import { ShieldCheck, User } from 'lucide-react';
import App from './App';
import UserPortal from './UserPortal';

export default function EntryPoint() {
  const [role, setRole] = useState(null); // 'admin' | 'user'

  if (role === 'user') {
    return <UserPortal />;
  }
  if (role === 'admin') {
    return <App />;
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-sm rounded-lg bg-white p-8 shadow-md">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-md bg-blue-700 text-white">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-xl font-semibold text-slate-900">GridFlex</h2>
            <p className="text-sm text-slate-500">Demand response simulator</p>
          </div>
        </div>
        <p className="mt-4 text-sm text-slate-600">Select a portal to continue.</p>
        <div className="mt-6 flex flex-col gap-3">
          <button
            onClick={() => setRole('admin')}
            className="flex items-center gap-3 rounded-md bg-blue-700 px-4 py-3 text-left text-white transition hover:bg-blue-800"
          >
            <ShieldCheck className="h-5 w-5 shrink-0" />
            <span>
              <span className="block font-medium">Admin Dashboard</span>
              <span className="block text-xs text-blue-100">Grid operations &amp; event control</span>
            </span>
          </button>
          <button
            onClick={() => setRole('user')}
            className="flex items-center gap-3 rounded-md border border-slate-300 bg-white px-4 py-3 text-left text-slate-700 transition hover:bg-slate-50"
          >
            <User className="h-5 w-5 shrink-0 text-emerald-700" />
            <span>
              <span className="block font-medium">User Dashboard</span>
              <span className="block text-xs text-slate-500">Register or sign in as a participant</span>
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}

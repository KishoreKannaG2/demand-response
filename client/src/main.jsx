import React, { useState, useEffect } from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import UserPortal from './UserPortal';
import './index.css';

// Simple hash-based router: #/ = home, #/admin = admin, #/user = user portal
function useHashRoute() {
  const [route, setRoute] = useState(window.location.hash || '#/');
  useEffect(() => {
    const onHashChange = () => setRoute(window.location.hash || '#/');
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);
  return route;
}

function navigate(hash) {
  window.location.hash = hash;
}

function HomePage({ onSelect }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-sm rounded-lg bg-white p-8 shadow-md">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-md bg-blue-700 text-white">
            <span className="text-lg font-bold">⚡</span>
          </div>
          <div>
            <h2 className="text-xl font-semibold text-slate-900">GridFlex</h2>
            <p className="text-sm text-slate-500">Demand response simulator</p>
          </div>
        </div>
        <p className="mt-4 text-sm text-slate-600">Select a portal to continue.</p>
        <div className="mt-6 flex flex-col gap-3">
          <button
            onClick={() => onSelect('admin')}
            className="flex items-center gap-3 rounded-md bg-blue-700 px-4 py-3 text-left text-white transition hover:bg-blue-800"
          >
            <span className="text-xl">🛠️</span>
            <span>
              <span className="block font-medium">Admin Dashboard</span>
              <span className="block text-xs text-blue-100">Grid operations &amp; event control</span>
            </span>
          </button>
          <button
            onClick={() => onSelect('user')}
            className="flex items-center gap-3 rounded-md border border-slate-300 bg-white px-4 py-3 text-left text-slate-700 transition hover:bg-slate-50"
          >
            <span className="text-xl">👤</span>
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

function AppWithRouter() {
  const route = useHashRoute();
  const baseRoute = route.split('?')[0];

  // Home page
  if (route === '#/' || route === '#' || route === '') {
    return <HomePage onSelect={(role) => navigate(`#/${role}`)} />;
  }

  // Admin page
  if (route === '#/admin') {
    return (
      <div>
        <nav className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3">
          <a href="#/" className="text-sm font-medium text-blue-700 hover:underline">
            ← Home
          </a>
          <span className="text-sm font-medium text-slate-700">Admin Dashboard</span>
        </nav>
        <App />
      </div>
    );
  }

  // User portal
  if (baseRoute === '#/user') {
    return (
      <div>
        <nav className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3">
          <a href="#/" className="text-sm font-medium text-emerald-700 hover:underline">
            ← Home
          </a>
          <span className="text-sm font-medium text-slate-700">User Portal</span>
        </nav>
        <UserPortal />
      </div>
    );
  }

  // Unknown route → home
  return <HomePage onSelect={(role) => navigate(`#/${role}`)} />;
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AppWithRouter />
  </React.StrictMode>
);
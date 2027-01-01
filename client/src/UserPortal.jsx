import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle,
  Clock,
  Cpu,
  LogIn,
  RefreshCw,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { io } from 'socket.io-client';
import Registration from './Registration';

const SERVER_URL = import.meta.env.VITE_SERVER_URL || 'http://127.0.0.1:3001';
const SESSION_KEY = 'gridflex_session_token';
const emailParam = new URLSearchParams(window.location.hash.split('?')[1] || '').get('email');
const linkEmail = emailParam?.trim().toLowerCase();

const STATUS_CONFIG = {
  NOT_NOTIFIED: { label: 'Not Notified', color: 'bg-slate-100 text-slate-600', icon: null },
  NOTIFIED: { label: 'Notified — Action Required', color: 'border border-blue-200 bg-blue-50 text-blue-700', icon: null },
  PENDING: { label: 'Pending Response', color: 'border border-amber-200 bg-amber-50 text-amber-700', icon: null },
  ACCEPTED: { label: 'Accepted', color: 'bg-emerald-100 text-emerald-700', icon: CheckCircle },
  ACTIVE: { label: 'Active — Reducing Load', color: 'bg-teal-100 text-teal-700', icon: Clock },
  REJECTED: { label: 'Rejected', color: 'bg-rose-100 text-rose-700', icon: AlertCircle },
  COMPLETED: { label: 'Completed', color: 'bg-slate-100 text-slate-700', icon: CheckCircle },
  WITHDRAWN: { label: 'Withdrawn', color: 'bg-slate-100 text-slate-600', icon: null },
  TIMED_OUT: { label: 'Timed Out', color: 'bg-orange-100 text-orange-700', icon: AlertCircle },
};

function AuthScreen({ onSignIn, onRegisterClick, connected, error }) {
  const [email, setEmail] = useState(emailParam || '');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const submitSignIn = (event) => {
    event.preventDefault();
    setSubmitting(true);
    onSignIn({ email, password }, () => setSubmitting(false));
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-8 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-md bg-emerald-700 text-white">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-slate-900">User Portal</h2>
            <p className="text-sm text-slate-500">Sign in as a participant</p>
          </div>
        </div>

        {!connected && (
          <div className="mt-6 flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            Backend offline — waiting for the server on port 3001.
          </div>
        )}

        <form onSubmit={submitSignIn} className="mt-6 space-y-4">
          <label className="block text-sm font-medium text-slate-700">Email
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" />
          </label>
          <label className="block text-sm font-medium text-slate-700">Password
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" />
          </label>
          {error && <div className="rounded-md bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}
          <button type="submit" disabled={submitting || !connected} className="flex w-full items-center justify-center gap-2 rounded-md bg-emerald-700 px-4 py-3 text-sm font-medium text-white disabled:opacity-50">
            <LogIn className="h-4 w-4" /> {submitting ? 'Signing in...' : 'Sign in'}
          </button>
        </form>
        <div className="my-5 flex items-center gap-3 text-xs text-slate-400"><span className="h-px flex-1 bg-slate-200" />or<span className="h-px flex-1 bg-slate-200" /></div>
        <button onClick={onRegisterClick} className="flex w-full items-center justify-center gap-2 rounded-md border border-blue-300 bg-white px-4 py-3 text-sm font-medium text-blue-700">
          <UserPlus className="h-4 w-4" /> Create a new account
        </button>
      </div>
    </div>
  );
}

export default function UserPortal() {
  const [initState, setInitState] = useState(null);
  const [loading, setLoading] = useState(true);
  const [socket, setSocket] = useState(null);
  const [activeUserId, setActiveUserId] = useState(null);
  const [showRegistration, setShowRegistration] = useState(false);
  const [registrationError, setRegistrationError] = useState(null);
  const [registrationSuccess, setRegistrationSuccess] = useState(null);
  const [signInError, setSignInError] = useState(null);
  const [responseAction, setResponseAction] = useState(null);

  useEffect(() => {
    const newSocket = io(SERVER_URL, { timeout: 5000 });
    setSocket(newSocket);

    newSocket.on('init-state', (data) => {
      setInitState(data);
      setLoading(false);
    });

    newSocket.on('grid-tick', (data) => {
      setInitState((prev) => prev ? ({
        ...prev,
        eventState: data.eventState,
        summary: data.summary,
        graphHistory: data.graphHistory,
        users: data.usersSample,
      }) : prev);
    });

    newSocket.on('participant-updated', ({ user, summary }) => {
      setInitState((prev) => {
        if (!prev) return prev;
        const exists = prev.users.some(u => u.id === user.id);
        return {
          ...prev,
          users: exists
            ? prev.users.map((participant) => participant.id === user.id ? user : participant)
            : [...prev.users, user],
          summary,
        };
      });
    });

    newSocket.on('participant-added', ({ user, summary }) => {
      setInitState((prev) => prev ? {
        ...prev,
        users: [...prev.users, user],
        summary,
      } : prev);
    });

    newSocket.on('participant-deleted', ({ userId }) => {
      setInitState((prev) => prev ? {
        ...prev,
        users: prev.users.filter((user) => user.id !== userId),
      } : prev);
      setActiveUserId((current) => current === userId ? null : current);
    });

    newSocket.on('event-state-changed', (data) => {
      setInitState((prev) => prev ? { ...prev, ...data } : prev);
    });

    newSocket.on('scenario-updated', (data) => {
      setInitState((prev) => prev ? { ...prev, ...data } : prev);
    });

    newSocket.on('sim-control-changed', (data) => {
      setInitState((prev) => prev ? { ...prev, ...data } : prev);
    });

    newSocket.on('connect_error', (error) => {
      console.error('Failed to connect to GridFlex server:', error);
      setLoading(false);
    });

    const sessionToken = window.localStorage.getItem(SESSION_KEY);
    if (sessionToken) {
      newSocket.emit('user:restore-session', { sessionToken }, (result) => {
        if (result?.user && (!linkEmail || result.user.email.toLowerCase() === linkEmail)) {
          setActiveUserId(result.user.id);
        } else if (!result?.user) {
          window.localStorage.removeItem(SESSION_KEY);
        }
      });
    }

    return () => newSocket.disconnect();
  }, []);

  const handleRegister = useCallback((userData) => {
    if (!socket) return;
    setRegistrationError(null);
    socket.emit('user:register', userData, (result) => {
      if (result?.error) {
        setRegistrationError(result.error);
      } else if (result?.user) {
        window.localStorage.setItem(SESSION_KEY, result.sessionToken);
        setRegistrationSuccess(result.user);
        setShowRegistration(false);
        setActiveUserId(result.user.id);
      }
    });
  }, [socket]);

  const handleSignIn = useCallback(({ email, password }, done) => {
    if (!socket) return;
    setSignInError(null);
    socket.emit('user:sign-in', { email, password }, (result) => {
      if (result?.error) setSignInError(result.error);
      else if (result?.user) {
        window.localStorage.setItem(SESSION_KEY, result.sessionToken);
        setActiveUserId(result.user.id);
      }
      done();
    });
  }, [socket]);

  const handleRespond = useCallback((action) => {
    if (socket && activeUserId) {
      socket.emit('user:respond', { userId: activeUserId, action });
      setResponseAction(action);
    }
  }, [socket, activeUserId]);

  const handleSignOut = useCallback(() => {
    const sessionToken = window.localStorage.getItem(SESSION_KEY);
    socket?.emit('user:sign-out', { sessionToken });
    window.localStorage.removeItem(SESSION_KEY);
    setActiveUserId(null);
    setResponseAction(null);
    setRegistrationSuccess(null);
    // Clear URL param when signing out
    const url = new URL(window.location.href);
    url.searchParams.delete('userId');
    window.history.pushState({}, '', url.pathname);
  }, [socket]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 text-slate-700">
        <div className="text-center">
          <div className="mx-auto mb-4 h-8 w-8 animate-spin rounded-full border-2 border-slate-300 border-t-blue-700" />
          <p className="font-medium">Connecting to GridFlex</p>
          <p className="mt-1 text-sm text-slate-500">Loading the user portal...</p>
        </div>
      </div>
    );
  }

  const allUsers = initState?.users || [];

  // Account selection / registration screen
  if (!activeUserId) {
    return (
      <>
        <AuthScreen
          connected={Boolean(initState)}
          onSignIn={handleSignIn}
          onRegisterClick={() => { setRegistrationError(null); setShowRegistration(true); }}
          error={signInError}
        />
        {showRegistration && (
          <Registration
            onRegister={handleRegister}
            onCancel={() => setShowRegistration(false)}
            error={registrationError}
          />
        )}
      </>
    );
  }

  const userDetails = allUsers.find(u => u.id === activeUserId);

  if (!userDetails) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 text-slate-700">
        <div className="text-center">
          <Cpu className="mx-auto mb-4 h-8 w-8 text-slate-400" />
          <h3 className="mt-3 font-medium text-slate-800">Account not found</h3>
          <p className="mt-1 text-sm text-slate-500">The server may have been reset. Please sign in again.</p>
          <button
            onClick={handleSignOut}
            className="mt-4 inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" /> Back to accounts
          </button>
        </div>
      </div>
    );
  }

  const config = STATUS_CONFIG[userDetails.responseStatus] || STATUS_CONFIG.NOT_NOTIFIED;
  const eventStatus = initState?.eventState?.status || 'IDLE';
  const isEventActive = eventStatus === 'ACTIVE' || eventStatus === 'PAUSED';
  // Card appears only when an event is running AND the user hasn't responded yet
  const canRespond = isEventActive && (userDetails.responseStatus === 'NOTIFIED' || userDetails.responseStatus === 'PENDING');

  let statusMessage = '';
  if (userDetails.responseStatus === 'NOTIFIED') {
    if (isEventActive) {
      statusMessage = 'A demand response event is active in your area — check your email and respond below.';
    } else {
      statusMessage = 'Awaiting the next demand response event.';
    }
  } else if (userDetails.responseStatus === 'ACCEPTED' || userDetails.responseStatus === 'ACTIVE') {
    statusMessage = 'Your asset is responding to the demand response event. Your load is being reduced and you are earning rewards.';
  } else if (userDetails.responseStatus === 'REJECTED') {
    statusMessage = 'You declined participation in this demand response event.';
  } else if (userDetails.responseStatus === 'COMPLETED') {
    statusMessage = 'The event has ended. Your final reward has been calculated below.';
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-emerald-700 text-white">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-semibold tracking-tight">GridFlex</h1>
              <p className="text-sm text-slate-500">Participant portal</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className={`flex items-center gap-2 text-sm ${initState ? 'text-emerald-700' : 'text-rose-700'}`}>
              {initState ? <CheckCircle className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
              <span>{initState ? 'Connected' : 'Offline'}</span>
            </div>
            <button
              onClick={handleSignOut}
              className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              Switch account
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {registrationSuccess && registrationSuccess.id === activeUserId && (
          <div className="flex items-start gap-2 rounded-md border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
            <CheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            <div>
              <strong>Welcome to GridFlex, {registrationSuccess.name}!</strong> Your account
              ({registrationSuccess.email}) is registered as participant {registrationSuccess.id}.
              You&apos;ll be notified by email when a demand response event starts.
            </div>
          </div>
        )}

        <section className="flex items-start gap-3">
          <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${config.color}`}>
            {config.icon ? <config.icon className="h-6 w-6" /> : <ShieldCheck className="h-6 w-6" />}
          </div>
          <div className="flex-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-lg font-semibold text-slate-900">{userDetails.name}</h3>
              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${config.color}`}>
                {config.label}
              </span>
            </div>
            <p className="text-sm text-slate-500">{userDetails.email}</p>
            {statusMessage && <p className="mt-2 text-sm text-slate-600">{statusMessage}</p>}
          </div>
        </section>

        {canRespond && (
          <section className="rounded-lg border-2 border-blue-300 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-semibold text-slate-900">Demand response request</h3>
              <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                Event {eventStatus.toLowerCase()}
              </span>
            </div>
            <p className="mt-1 text-sm text-slate-600">
              Would you reduce your {userDetails.connectedAsset} by approximately{' '}
              <strong>{userDetails.requestedReduction.toFixed(1)} kW</strong> for this event?
            </p>
            <div className="mt-4 flex gap-3">
              <button
                type="button"
                onClick={() => handleRespond('ACCEPT')}
                disabled={Boolean(responseAction)}
                className="inline-flex items-center gap-2 rounded-md bg-emerald-700 px-6 py-3 text-sm font-medium text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <CheckCircle className="h-4 w-4" />
                Accept
              </button>
              <button
                type="button"
                onClick={() => handleRespond('REJECT')}
                disabled={Boolean(responseAction)}
                className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-6 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <AlertCircle className="h-4 w-4" />
                Decline
              </button>
            </div>
          </section>
        )}

        <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="font-semibold text-slate-900">Your asset &amp; rewards</h3>
          <div className="mt-4 space-y-3">
            <div className="flex justify-between border-b border-slate-100 py-2">
              <span className="text-sm text-slate-600">User ID</span>
              <span className="text-sm font-mono text-blue-700">{userDetails.id}</span>
            </div>
            <div className="flex justify-between border-b border-slate-100 py-2">
              <span className="text-sm text-slate-600">Location</span>
              <span className="text-sm text-slate-900">{userDetails.location}</span>
            </div>
            <div className="flex justify-between border-b border-slate-100 py-2">
              <span className="text-sm text-slate-600">Connected Asset</span>
              <span className="text-sm font-medium text-slate-900">{userDetails.connectedAsset}</span>
            </div>
            <div className="grid grid-cols-2 gap-4 border-b border-slate-100 py-2">
              <div>
                <span className="block text-xs text-slate-500">Original Load</span>
                <span className="text-base font-semibold tabular-nums text-slate-900">{userDetails.originalLoad.toFixed(1)} kW</span>
              </div>
              <div>
                <span className="block text-xs text-slate-500">Current Load</span>
                <span className={`text-base font-semibold tabular-nums ${userDetails.currentLoad < userDetails.originalLoad ? 'text-emerald-700' : 'text-slate-900'}`}>
                  {userDetails.currentLoad.toFixed(1)} kW
                </span>
              </div>
            </div>
            <div className="flex justify-between border-b border-slate-100 py-2">
              <span className="text-sm text-slate-600">Requested Reduction</span>
              <span className="text-sm font-medium tabular-nums text-slate-900">{userDetails.requestedReduction.toFixed(1)} kW</span>
            </div>
            <div className="flex justify-between border-b border-slate-100 py-2">
              <span className="text-sm text-slate-600">Actual Reduction</span>
              <span className="text-sm font-semibold tabular-nums text-emerald-700">{userDetails.actualReduction.toFixed(2)} kW</span>
            </div>
            <div className="flex justify-between border-b border-slate-100 py-2">
              <span className="text-sm text-slate-600">Energy Reduced / Shifted</span>
              <span className="text-sm font-medium tabular-nums text-slate-900">{userDetails.energyShifted.toFixed(3)} kWh</span>
            </div>
            <div className="flex justify-between py-2">
              <span className="text-sm text-slate-600">Estimated Reward</span>
              <span className="text-lg font-bold tabular-nums text-slate-900">₹{userDetails.estimatedReward.toFixed(2)}</span>
            </div>
          </div>
        </section>

        {initState?.summary && (
          <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="font-semibold text-slate-900">Live grid metrics</h3>
            <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div className="rounded border border-slate-200 bg-slate-50 p-4">
                <div className="text-xs text-slate-500">Accepted</div>
                <div className="mt-1 text-2xl font-semibold tabular-nums text-slate-900">
                  {initState.summary.accepted || 0}
                </div>
              </div>
              <div className="rounded border border-slate-200 bg-slate-50 p-4">
                <div className="text-xs text-slate-500">Active</div>
                <div className="mt-1 text-2xl font-semibold tabular-nums text-slate-900">
                  {initState.summary.active || 0}
                </div>
              </div>
              <div className="rounded border border-slate-200 bg-slate-50 p-4">
                <div className="text-xs text-slate-500">Achieved reduction</div>
                <div className="mt-1 text-2xl font-semibold tabular-nums text-emerald-700">
                  {Number(initState.summary.actualAchievedReduction || 0).toFixed(1)}
                  <span className="ml-1 text-sm font-normal text-slate-500">kW</span>
                </div>
              </div>
              <div className="rounded border border-slate-200 bg-slate-50 p-4">
                <div className="text-xs text-slate-500">Remaining target</div>
                <div className="mt-1 text-2xl font-semibold tabular-nums text-slate-900">
                  {Number(initState.summary.remainingTarget || 0).toFixed(1)}
                  <span className="ml-1 text-sm font-normal text-slate-500">kW</span>
                </div>
              </div>
            </div>
          </section>
        )}

        {!initState && (
          <section className="rounded-md border border-slate-200 bg-white p-8 text-center">
            <Cpu className="mx-auto h-8 w-8 text-slate-400" />
            <h3 className="mt-3 font-medium text-slate-800">Live data waiting for backend</h3>
            <p className="mt-1 text-sm text-slate-500">Metrics will populate automatically after the backend connects.</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw className="h-4 w-4" /> Retry connection
            </button>
          </section>
        )}
      </main>

      <footer className="mt-10 border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-4xl justify-between px-4 py-4 text-xs text-slate-500 sm:px-6 lg:px-8">
          <span>GridFlex Participant Portal</span>
          <span>Event notifications sent by email</span>
        </div>
      </footer>
    </div>
  );
}

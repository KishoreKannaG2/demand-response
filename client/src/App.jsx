import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle,
  Cpu,
  Play,
  Power,
  RefreshCw,
  RotateCcw,
  Users,
  Zap,
} from 'lucide-react';
import { io } from 'socket.io-client';
import CounterSection from './components/CounterSection';
import DemandResponseSection from './components/DemandResponseSection';
import DemandSupplyGraph from './components/DemandSupplyGraph';
import GridDiagram from './components/GridDiagram';
import ParticipantTable from './components/ParticipantTable';
import ScenarioControls from './components/ScenarioControls';

const SERVER_URL = import.meta.env.VITE_SERVER_URL || 'http://127.0.0.1:3001';

const DEFAULT_SCENARIO = {
  gridDemand: 550,
  gridSupply: 500,
  solarGen: 85,
  evLoad: 45,
  batteryAvail: 30,
  userCount: 100,
  participationRate: 65,
  targetReduction: 150,
  eventDuration: 300,
  rewardRate: 15,
};

export default function App() {
  const [initState, setInitState] = useState(null);
  const [loading, setLoading] = useState(true);
  const [socket, setSocket] = useState(null);
  const [displayScenario, setDisplayScenario] = useState(DEFAULT_SCENARIO);

  useEffect(() => {
    const newSocket = io(SERVER_URL, { timeout: 5000 });
    setSocket(newSocket);

    newSocket.on('init-state', (data) => {
      setInitState(data);
      setDisplayScenario(data.scenario);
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
      setInitState((prev) => prev ? ({
        ...prev,
        users: prev.users.map((participant) => participant.id === user.id ? user : participant),
        summary,
      }) : prev);
    });

    newSocket.on('participant-deleted', ({ userId, summary }) => {
      setInitState((prev) => prev ? {
        ...prev,
        users: prev.users.filter((user) => user.id !== userId),
        summary,
      } : prev);
    });

    newSocket.on('event-state-changed', (data) => {
      setInitState((prev) => prev ? { ...prev, ...data } : prev);
    });

    newSocket.on('scenario-updated', (data) => {
      setDisplayScenario(data.scenario);
      setInitState((prev) => prev ? { ...prev, ...data } : prev);
    });

    newSocket.on('sim-control-changed', (data) => {
      setInitState((prev) => prev ? { ...prev, ...data } : prev);
    });

    newSocket.on('connect_error', (error) => {
      console.error('Failed to connect to GridFlex server:', error);
      setLoading(false);
    });

    return () => newSocket.disconnect();
  }, []);

  const handleLaunchDR = useCallback(() => {
    socket?.emit('admin:launch-dr');
  }, [socket]);

  const handleSimControl = useCallback((action) => {
    socket?.emit('admin:sim-control', { action });
  }, [socket]);

  const handleGenerateNew = useCallback(() => {
    socket?.emit('admin:generate-scenario');
  }, [socket]);

  const handleDeleteUser = useCallback((userId) => {
    socket?.emit('admin:delete-user', userId);
  }, [socket]);

  const handleUpdateScenario = useCallback((key, value) => {
    setDisplayScenario((prev) => ({ ...prev, [key]: value }));
    socket?.emit('admin:update-scenario', { [key]: value });
  }, [socket]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 text-slate-700">
        <div className="text-center">
          <div className="mx-auto mb-4 h-8 w-8 animate-spin rounded-full border-2 border-slate-300 border-t-blue-700" />
          <p className="font-medium">Connecting to GridFlex</p>
          <p className="mt-1 text-sm text-slate-500">Waiting for the local backend on port 3001</p>
        </div>
      </div>
    );
  }

  const connected = Boolean(initState);
  const eventStatus = initState?.eventState?.status || 'IDLE';
  const isSimulationRunning = eventStatus === 'ACTIVE' && Boolean(initState?.simulationControl?.isRunning);
  const canControl = connected && Boolean(socket?.connected);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-blue-700 text-white">
              <Zap className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-semibold tracking-tight">GridFlex</h1>
              <p className="text-sm text-slate-500">Demand response operations</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className={`flex items-center gap-2 text-sm ${connected ? 'text-emerald-700' : 'text-rose-700'}`}>
              {connected ? <CheckCircle className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
              <span>{connected ? 'Connected' : 'Backend offline'}</span>
            </div>
            <div className="hidden items-center gap-2 border-l border-slate-200 pl-4 text-sm text-slate-600 sm:flex">
              <Users className="h-4 w-4 text-slate-500" />
              <span>{initState?.users?.length || 0} participants</span>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-sm font-medium text-blue-700">CONTROL ROOM</p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">Operations overview</h2>
            <p className="mt-1 text-sm text-slate-600">Monitor grid conditions and manage demand response events.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-600">
              {connected ? `Event: ${eventStatus.toLowerCase()}` : 'Event status unavailable'}
            </span>
            {eventStatus === 'ACTIVE' && isSimulationRunning && (
              <button
                type="button"
                disabled={!canControl}
                onClick={() => handleSimControl('PAUSE')}
                className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Power className="h-4 w-4" /> Pause event
              </button>
            )}
            {(eventStatus === 'PAUSED' || (eventStatus === 'ACTIVE' && !isSimulationRunning)) && (
              <button
                type="button"
                disabled={!canControl}
                onClick={() => handleSimControl('PLAY')}
                className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Play className="h-4 w-4" /> Resume
              </button>
            )}
            {eventStatus === 'IDLE' && (
              <button
                type="button"
                disabled={!canControl}
                onClick={handleLaunchDR}
                className="inline-flex items-center gap-2 rounded-md bg-blue-700 px-3 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Power className="h-4 w-4" /> Start event
              </button>
            )}
            {['ACTIVE', 'PAUSED', 'COMPLETED'].includes(eventStatus) && (
              <button
                type="button"
                disabled={!canControl}
                onClick={() => handleSimControl('RESET')}
                className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <RotateCcw className="h-4 w-4" /> Reset
              </button>
            )}
          </div>
        </section>

        {!connected && (
          <section className="flex items-start gap-3 rounded-md border border-amber-300 bg-amber-50 p-4 text-amber-950">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
            <div>
              <h3 className="font-medium">Backend unavailable</h3>
              <p className="mt-1 text-sm text-amber-900">
                Start the server from the project’s <code className="rounded bg-amber-100 px-1">server</code> folder with <code className="rounded bg-amber-100 px-1">npm start</code>. Live metrics and controls will appear when it connects.
              </p>
            </div>
          </section>
        )}

        <ScenarioControls
          scenario={displayScenario}
          onScenarioChange={handleUpdateScenario}
          onGenerateNew={handleGenerateNew}
          disabled={!canControl}
        />

        {connected ? (
          <>
            <CounterSection summary={initState.summary} scenario={displayScenario} />
            <DemandSupplyGraph graphHistory={initState.graphHistory} />
            <GridDiagram
              users={initState.users || []}
              scenario={initState.scenario || displayScenario}
              isSimulationRunning={isSimulationRunning}
            />
            <DemandResponseSection users={initState.users || []} />
            <ParticipantTable users={initState.users || []} summary={initState.summary} onDeleteUser={handleDeleteUser} />
          </>
        ) : (
          <section className="rounded-md border border-slate-200 bg-white p-8 text-center">
            <Cpu className="mx-auto h-8 w-8 text-slate-400" />
            <h3 className="mt-3 font-medium text-slate-800">Live dashboard waiting for data</h3>
            <p className="mt-1 text-sm text-slate-500">The dashboard will populate automatically after the backend connects.</p>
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
        <div className="mx-auto flex max-w-7xl justify-between px-4 py-4 text-xs text-slate-500 sm:px-6 lg:px-8">
          <span>GridFlex Operations</span>
          <span>Demand response monitoring</span>
        </div>
      </footer>
    </div>
  );
}

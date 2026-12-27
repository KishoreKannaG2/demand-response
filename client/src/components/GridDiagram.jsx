import React, { useMemo } from 'react';
import {
  Background,
  Controls,
  Handle,
  MarkerType,
  MiniMap,
  Position,
  ReactFlow,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { Activity, Battery, Building2, Home, Sun, Truck, Zap } from 'lucide-react';

const ASSET_THEME = {
  battery: { icon: Battery, color: '#a16207', iconColor: 'text-amber-700', iconBg: 'bg-amber-50' },
  commercial: { icon: Building2, color: '#64748b', iconColor: 'text-slate-600', iconBg: 'bg-slate-100' },
  ev: { icon: Zap, color: '#2563eb', iconColor: 'text-blue-700', iconBg: 'bg-blue-50' },
  residential: { icon: Home, color: '#64748b', iconColor: 'text-slate-600', iconBg: 'bg-slate-100' },
  solar: { icon: Sun, color: '#c2410c', iconColor: 'text-orange-700', iconBg: 'bg-orange-50' },
  v2g: { icon: Truck, color: '#0f766e', iconColor: 'text-teal-700', iconBg: 'bg-teal-50' },
};

const GRID_THEME = {
  grid: { icon: Zap, iconColor: 'text-blue-700', iconBg: 'bg-blue-50' },
  aggregator: { icon: Activity, iconColor: 'text-indigo-700', iconBg: 'bg-indigo-50' },
};

function GridNode({ data = {} }) {
  const isInfrastructure = data.kind === 'grid' || data.kind === 'aggregator';
  const theme = isInfrastructure
    ? GRID_THEME[data.kind]
    : ASSET_THEME[data.assetType] || ASSET_THEME.residential;
  const Icon = theme.icon;
  const nodeHighlight = data.isExporting
    ? 'border-amber-500 ring-2 ring-amber-100'
    : data.isDemandResponseActive
      ? 'border-emerald-600 ring-2 ring-emerald-100'
      : 'border-slate-300';

  return (
    <div className={`relative min-w-[190px] rounded-md border bg-white px-3 py-3 shadow-sm ${nodeHighlight}`}>
      {data.kind === 'grid' && (
        <Handle id="grid-output" type="source" position={Position.Bottom} className="!border-slate-400 !bg-white" />
      )}
      {data.kind === 'aggregator' && (
        <>
          <Handle id="grid-input" type="target" position={Position.Top} className="!border-slate-400 !bg-white" />
          <Handle id="participant-export" type="target" position={Position.Left} style={{ top: '65%' }} className="!border-slate-400 !bg-white" />
          <Handle id="participant-output" type="source" position={Position.Bottom} className="!border-slate-400 !bg-white" />
        </>
      )}
      {data.kind === 'participant' && (
        <>
          <Handle id="participant-input" type="target" position={Position.Top} className="!border-0 !bg-transparent !opacity-0" />
          <Handle id="participant-output" type="source" position={Position.Top} className="!border-0 !bg-transparent !opacity-0" />
        </>
      )}

      <div className="flex items-start gap-2">
        <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded ${theme.iconBg}`}>
          <Icon className={`h-4 w-4 ${theme.iconColor}`} />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="truncate text-sm font-medium text-slate-900">{data.label}</span>
            {data.kind === 'participant' && (
              <span className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                data.isBot ? 'bg-violet-50 text-violet-700' : 'bg-sky-50 text-sky-700'
              }`}>
                {data.isBot ? 'Bot' : 'Real'}
              </span>
            )}
          </div>
          {data.kind === 'participant' ? (
            <>
              <div className="mt-0.5 truncate text-xs text-blue-600 font-medium">{data.connectedAsset}</div>
              <div className="mt-0.5 truncate text-[11px] text-slate-400">{data.email}</div>
              <div className="mt-1 truncate text-xs text-slate-600">
                {data.isExporting
                  ? `Sending ${Number(data.exportPower).toFixed(2)} kW to grid`
                  : data.isDemandResponseActive
                    ? `Load reduced by ${Number(data.actualReduction).toFixed(2)} kW`
                  : `${data.statusLabel} · ${Number(data.currentLoad || 0).toFixed(1)} kW`}
              </div>
            </>
          ) : data.kind === 'grid' ? (
            <div className="mt-0.5 text-xs text-slate-600">{data.value} MW available</div>
          ) : (
            <>
              <div className="mt-0.5 text-xs text-slate-600">{data.participantCount} participants</div>
              {data.exportingCount > 0 && (
                <div className="mt-1 text-xs font-medium text-teal-700">{data.exportingCount} exporting to grid</div>
              )}
            </>
          )}
        </div>
      </div>

      {data.kind === 'participant' && (
        <span className={`mt-2 inline-flex rounded px-2 py-0.5 text-[11px] font-medium ${
          data.isExporting
            ? 'bg-amber-50 text-amber-800'
            : data.isDemandResponseActive
              ? 'bg-emerald-50 text-emerald-800'
              : 'bg-slate-100 text-slate-600'
        }`}>
          {data.isExporting ? 'Exporting' : data.isDemandResponseActive ? 'Reducing load' : data.statusLabel}
        </span>
      )}
    </div>
  );
}

const nodeTypes = { grid: GridNode, aggregator: GridNode, participant: GridNode };
const defaultEdgeOptions = { type: 'smoothstep' };

function isGridExporter(user, isSimulationRunning) {
  return isSimulationRunning
    && user.canExportToGrid
    && user.responseStatus === 'ACTIVE'
    && Number(user.exportPower) > 0;
}

function isDemandResponseActive(user, isSimulationRunning) {
  return isSimulationRunning
    && !user.canExportToGrid
    && user.responseStatus === 'ACTIVE'
    && Number(user.actualReduction) > 0;
}

export default function GridDiagram({ users = [], scenario = {}, isSimulationRunning = false }) {
  const safeUsers = Array.isArray(users) ? users : [];
  const exporters = safeUsers.filter((user) => isGridExporter(user, isSimulationRunning));
  const demandResponseUsers = safeUsers.filter((user) => !user.canExportToGrid);

  const { nodes, edges, height, nodeColors } = useMemo(() => {
    const columns = Math.min(8, Math.max(1, Math.ceil(Math.sqrt(safeUsers.length))));
    const columnGap = 230;
    const rowGap = 135;
    const centerX = ((columns - 1) * columnGap) / 2 + 95;
    const rows = Math.ceil(safeUsers.length / columns);
    const usersY = 350;

    const participantNodes = safeUsers.map((user, index) => {
      const isExporting = isGridExporter(user, isSimulationRunning);

      return {
        id: user.id,
        type: 'participant',
        position: {
          x: (index % columns) * columnGap,
          y: usersY + Math.floor(index / columns) * rowGap,
        },
        data: {
          kind: 'participant',
          label: user.name,
          email: user.email,
          connectedAsset: user.connectedAsset,
          assetType: user.assetType,
          isBot: Boolean(user.isBot),
          statusLabel: String(user.responseStatus || 'unknown').replaceAll('_', ' ').toLowerCase(),
          currentLoad: user.currentLoad,
          actualReduction: user.actualReduction,
          exportPower: user.exportPower,
          isExporting,
          isDemandResponseActive: isDemandResponseActive(user, isSimulationRunning),
        },
      };
    });

    const infrastructureNodes = [
      {
        id: 'grid',
        type: 'grid',
        position: { x: centerX, y: 0 },
        data: { kind: 'grid', label: 'DISCOM supply', value: scenario.gridSupply ?? 0 },
      },
      {
        id: 'aggregator',
        type: 'aggregator',
        position: { x: centerX, y: 175 },
        data: {
          kind: 'aggregator',
          label: 'GridFlex aggregator',
          participantCount: safeUsers.length,
          exportingCount: exporters.length,
          demandResponseCount: demandResponseUsers.length,
        },
      },
    ];

    const participantEdges = safeUsers.map((user) => {
      const isExporting = isGridExporter(user, isSimulationRunning);
      const isDemandResponse = isDemandResponseActive(user, isSimulationRunning);
      const color = isExporting
        ? (user.assetType === 'v2g' ? ASSET_THEME.v2g.color : ASSET_THEME.battery.color)
        : isDemandResponse ? '#15803d' : '#64748b';

      return {
        id: `e-aggregator-${user.id}`,
        source: isExporting ? user.id : 'aggregator',
        target: isExporting ? 'aggregator' : user.id,
        sourceHandle: 'participant-output',
        targetHandle: isExporting ? 'participant-export' : 'participant-input',
        animated: isExporting,
        markerEnd: isExporting || isDemandResponse
          ? { type: MarkerType.ArrowClosed, color }
          : undefined,
        style: { stroke: color, strokeWidth: isExporting || isDemandResponse ? 2.5 : 1.75 },
      };
    });

    const gridEdge = {
      id: 'e-grid-aggregator',
      source: 'grid',
      target: 'aggregator',
      sourceHandle: 'grid-output',
      targetHandle: 'grid-input',
      markerEnd: { type: MarkerType.ArrowClosed, color: '#2563eb' },
      style: { stroke: '#2563eb', strokeWidth: 2 },
    };

    return {
      nodes: [...infrastructureNodes, ...participantNodes],
      edges: [gridEdge, ...participantEdges],
      height: Math.max(520, usersY + Math.max(rows, 1) * rowGap + 40),
      nodeColors: Object.fromEntries(
        Object.entries(ASSET_THEME).map(([assetType, theme]) => [assetType, theme.color]),
      ),
    };
  }, [safeUsers, scenario.gridSupply, isSimulationRunning, exporters.length]);

  return (
    <section className="overflow-hidden rounded-md border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-col justify-between gap-3 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center">
        <div>
          <h3 className="font-semibold text-slate-900">Grid topology</h3>
          <p className="mt-1 text-sm text-slate-500">
            Only battery/V2G exports animate to the grid. Active demand-response customers have a highlighted, non-animated load-control line.
          </p>
        </div>
        <span className={`inline-flex w-fit items-center gap-2 rounded border px-2.5 py-1 text-xs font-medium ${
          isSimulationRunning
            ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
            : 'border-slate-200 bg-slate-50 text-slate-600'
        }`}>
          <span className={`h-2 w-2 rounded-full ${isSimulationRunning ? 'bg-emerald-600' : 'bg-slate-400'}`} />
          {isSimulationRunning ? 'Simulation running' : 'Simulation paused or idle'}
        </span>
      </div>

      {safeUsers.length === 0 && (
        <div className="border-b border-slate-200 bg-slate-50 px-5 py-3 text-sm text-slate-600">
          No participants are currently in this scenario.
        </div>
      )}

      <div className="w-full" style={{ height }}>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          fitView
          fitViewOptions={{ padding: 0.18 }}
          nodesDraggable={false}
          nodesConnectable={false}
          elementsSelectable={false}
          onlyRenderVisibleElements={false}
          defaultEdgeOptions={defaultEdgeOptions}
        >
          <Background color="#e2e8f0" gap={20} size={1} />
          <Controls showInteractive={false} />
          <MiniMap
            nodeColor={(node) => node.data?.kind === 'grid'
              ? '#2563eb'
              : node.data?.kind === 'aggregator'
                ? '#4f46e5'
                : nodeColors[node.data?.assetType] || '#64748b'}
            style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0' }}
          />
        </ReactFlow>
      </div>

      <div className="flex flex-wrap gap-x-6 gap-y-2 border-t border-slate-200 px-5 py-3 text-xs text-slate-600">
        <span><span className="mr-2 inline-block h-0.5 w-5 align-middle bg-blue-600" />Grid connection</span>
        <span><span className="mr-2 inline-block h-0.5 w-5 align-middle bg-emerald-700" />Active demand response</span>
        <span><span className="mr-2 inline-block h-0.5 w-5 align-middle bg-amber-700" />Battery export</span>
        <span><span className="mr-2 inline-block h-0.5 w-5 align-middle bg-teal-700" />V2G export</span>
      </div>
    </section>
  );
}

import React, { useState } from 'react';
import { Search, Filter, CheckCircle, XCircle, Clock, AlertCircle, Sliders, RefreshCw, Trash2 } from 'lucide-react';

const STATUS_COLORS = {
  NOT_NOTIFIED: 'bg-slate-100 text-slate-600',
  NOTIFIED: 'border border-blue-200 bg-blue-50 text-blue-700',
  PENDING: 'border border-amber-200 bg-amber-50 text-amber-700',
  ACCEPTED: 'border border-emerald-200 bg-emerald-50 text-emerald-700',
  ACTIVE: 'border border-teal-200 bg-teal-50 text-teal-700',
  REJECTED: 'border border-rose-200 bg-rose-50 text-rose-700',
  COMPLETED: 'border border-slate-200 bg-slate-100 text-slate-700',
  WITHDRAWN: 'bg-slate-100 text-slate-600',
  TIMED_OUT: 'bg-orange-50 text-orange-700',
};

const STATUS_LABELS = {
  NOT_NOTIFIED: 'Not Notified',
  NOTIFIED: 'Notified',
  PENDING: 'Pending Response',
  ACCEPTED: 'Accepted',
  ACTIVE: 'Active',
  COMPLETED: 'Completed',
  REJECTED: 'Rejected',
  WITHDRAWN: 'Withdrawn',
  TIMED_OUT: 'Timed Out',
};

export default function ParticipantTable({ users = [], summary = {}, onDeleteUser }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [filterAsset, setFilterAsset] = useState('ALL');
  const sortBy = 'status';
  const sortOrder = 'asc';
  const [selectedUser, setSelectedUser] = useState(null);

  // Asset types mapping
  const ASSET_TYPES = [
    'Residential Smart AC',
    'EV Charger (7.4 kW)',
    'Stationary Battery (10 kWh)',
    'Commercial HVAC System',
    'V2G Fleet Charger',
    'Rooftop Solar Inverter',
  ];

  const filteredUsers = users.filter(user => {
    const matchesSearch = user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         user.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         String(user.email || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                         user.location.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = filterStatus === 'ALL' || user.responseStatus === filterStatus;
    const matchesAsset = filterAsset === 'ALL' || user.connectedAsset.includes(filterAsset);
    return matchesSearch && matchesStatus && matchesAsset;
  }).sort((a, b) => {
    let valA, valB;
    switch (sortBy) {
      case 'reduction':
        valA = a.actualReduction;
        valB = b.actualReduction;
        break;
      case 'reward':
        valA = a.estimatedReward;
        valB = b.estimatedReward;
        break;
      case 'name':
        valA = a.name.toLowerCase();
        valB = b.name.toLowerCase();
        break;
      default:
        valA = a.responseStatus;
        valB = b.responseStatus;
    }
    return sortOrder === 'asc' ? (valA > valB ? 1 : -1) : (valA < valB ? 1 : -1);
  });

  const getStatusIcon = (status) => {
    switch (status) {
      case 'ACCEPTED':
      case 'ACTIVE':
      case 'COMPLETED':
        return <CheckCircle className="h-3 w-3 text-emerald-700" />;
      case 'REJECTED':
        return <XCircle className="h-3 w-3 text-rose-700" />;
      case 'PENDING':
      case 'NOTIFIED':
        return <Clock className="h-3 w-3 text-amber-700" />;
      default:
        return <AlertCircle className="h-3 w-3 text-slate-500" />;
    }
  };

  return (
    <section className="space-y-4 rounded-md border border-slate-200 bg-white p-5 shadow-sm">
      <div>
        <h3 className="font-semibold text-slate-900">Participants</h3>
        <p className="mt-1 text-sm text-slate-500">Search and review individual response and energy data.</p>
      </div>
      {/* Filters and Search */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[250px]">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by ID, name, email or location..."
            className="w-full rounded-md border border-slate-300 bg-white py-2 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="relative">
          <Filter className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <select
            className="cursor-pointer appearance-none rounded-md border border-slate-300 bg-white py-2 pl-10 pr-8 text-sm text-slate-700 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
          >
            <option value="ALL">All Status</option>
            {Object.entries(STATUS_LABELS).map(([key, label]) => (
              <option key={key} value={key}>{label}</option>
            ))}
          </select>
        </div>

        <div className="relative">
          <Sliders className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <select
            className="cursor-pointer appearance-none rounded-md border border-slate-300 bg-white py-2 pl-10 pr-8 text-sm text-slate-700 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
            value={filterAsset}
            onChange={(e) => setFilterAsset(e.target.value)}
          >
            <option value="ALL">All Assets</option>
            {ASSET_TYPES.map(type => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
        </div>

        <button
          onClick={() => { setSearchTerm(''); setFilterStatus('ALL'); setFilterAsset('ALL'); }}
          className="rounded-md border border-slate-300 bg-white px-3 py-2 transition-colors hover:bg-slate-50"
          title="Reset Filters"
        >
          <RefreshCw className="h-4 w-4 text-slate-500" />
        </button>
      </div>

      {/* Summary Tags */}
      <div className="flex flex-wrap gap-2">
        {[
          { label: 'Total Eligible', value: summary.totalEligible || 0 },
          { label: 'Notified', value: summary.notified || 0 },
          { label: 'Accepted', value: summary.accepted || 0 },
          { label: 'Rejected', value: summary.rejected || 0 },
          { label: 'Pending', value: summary.pending || 0 },
          { label: 'Active', value: summary.active || 0 },
          { label: 'Completed', value: summary.completed || 0 },
        ].map(stat => (
          <div key={stat.label} className="flex items-center gap-2 rounded border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs">
            <span className="text-slate-600">{stat.label}</span>
            <span className="font-semibold tabular-nums text-slate-900">{stat.value}</span>
          </div>
        ))}
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-md border border-slate-200">
        <table className="w-full text-sm">
          <thead className="bg-slate-50">
            <tr>
              <th className="sticky left-0 z-10 bg-slate-50 px-4 py-3 text-left font-medium text-slate-600">
                User ID
              </th>
              <th className="px-4 py-3 text-left font-medium text-slate-600">
                Name
              </th>
              <th className="px-4 py-3 text-left font-medium text-slate-600">
                Email
              </th>
              <th className="px-4 py-3 text-left font-medium text-slate-600">
                Location
              </th>
              <th className="px-4 py-3 text-left font-medium text-slate-600">
                Asset
              </th>
              <th className="px-4 py-3 text-center font-medium text-slate-600">
                Requested<br />kW
              </th>
              <th className="px-4 py-3 text-center font-medium text-slate-600">
                Status
              </th>
              <th className="px-4 py-3 text-left font-medium text-slate-600">
                Accepted At
              </th>
              <th className="px-4 py-3 text-center font-medium text-slate-600">
                Original<br />Load
              </th>
              <th className="px-4 py-3 text-center font-medium text-slate-600">
                Current<br />Load
              </th>
              <th className="px-4 py-3 text-center font-medium text-slate-600">
                Actual load<br />reduction
              </th>
              <th className="px-4 py-3 text-center font-medium text-slate-600">
                Grid<br />export
              </th>
              <th className="px-4 py-3 text-center font-medium text-slate-600">
                Energy<br />Shifted<br />(kWh)
              </th>
              <th className="px-4 py-3 text-right font-medium text-slate-600">
                Reward<br />(₹)
              </th>
              <th className="px-4 py-3 text-center font-medium text-slate-600">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredUsers.length === 0 ? (
              <tr>
                <td colSpan="15" className="px-8 py-12 text-center text-slate-500">
                  No users match the current filters
                </td>
              </tr>
            ) : (
              filteredUsers.slice(0, 100).map((user) => (
                <tr
                  key={user.id}
                  className={`cursor-pointer transition-colors hover:bg-slate-50 ${user.responseStatus === 'ACCEPTED' || user.responseStatus === 'ACTIVE' ? 'bg-emerald-50/50' : ''}`}
                  onClick={() => setSelectedUser(user)}
                >
                  <td className="px-4 py-3 font-mono text-blue-700">
                    {user.id}
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-900">{user.name}</div>
                  </td>
                  <td className="px-3 py-3 text-slate-600">
                    <div className="truncate font-mono text-xs" title={user.email}>{user.email || '-'}</div>
                  </td>
                  <td className="px-3 py-3 text-slate-600">{user.location}</td>
                  <td className="px-3 py-3 text-slate-700">{user.connectedAsset}</td>
                  <td className="px-3 py-3 text-center tabular-nums text-slate-600">{user.requestedReduction.toFixed(1)}</td>
                  <td className="px-3 py-3">
                    <span className={`inline-flex items-center gap-1.5 rounded px-2 py-1 text-xs font-medium ${STATUS_COLORS[user.responseStatus] || 'bg-slate-100 text-slate-600'}`}>
                      {getStatusIcon(user.responseStatus)}
                      {STATUS_LABELS[user.responseStatus] || user.responseStatus}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-slate-600">{user.acceptedAt || '-'}</td>
                  <td className="px-3 py-3 text-center tabular-nums text-slate-600">{user.originalLoad.toFixed(1)}</td>
                  <td className="px-3 py-3 text-center tabular-nums text-slate-700">
                    {user.currentLoad.toFixed(1)}
                    {user.currentLoad < user.originalLoad && (
                      <span className="block text-xs text-emerald-700" dir="rtl">
                        ↓ {user.originalLoad - user.currentLoad} kW
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-3 text-center font-semibold text-emerald-700">
                    {user.actualReduction.toFixed(2)}
                  </td>
                  <td className="px-3 py-3 text-center font-semibold text-amber-800">
                    {Number(user.exportPower || 0).toFixed(2)}
                  </td>
                  <td className="px-3 py-3 text-center text-slate-700">
                    {user.energyShifted.toFixed(3)}
                  </td>
                  <td className="px-3 py-3 text-right font-semibold text-slate-800">
                    {user.estimatedReward.toFixed(2)}
                  </td>
                  <td className="px-3 py-3 text-center">
                    {!user.isBot && (
                      <button
                        type="button"
                        title={`Delete ${user.name}`}
                        onClick={(event) => {
                          event.stopPropagation();
                          if (window.confirm(`Delete ${user.name} (${user.email})? This cannot be undone.`)) {
                            onDeleteUser?.(user.id);
                          }
                        }}
                        className="rounded-md p-2 text-rose-700 hover:bg-rose-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination placeholder - only page 1 shown */}
      <div className="flex items-center justify-between text-sm text-slate-500">
        <span>{filteredUsers.length > 100 ? `${filteredUsers.length - 100} more users (showing first 100)` : `${filteredUsers.length} users shown`}</span>
      </div>

      {/* View Details Modal */}
      {selectedUser && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
          onClick={() => setSelectedUser(null)}
        >
          <div
            className="w-full max-w-md rounded-md border border-slate-200 bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-semibold text-slate-900">{selectedUser.name}</h3>
              <button
                onClick={() => setSelectedUser(null)}
                className="rounded-md p-2 transition-colors hover:bg-slate-100"
              >
                <XCircle className="h-5 w-5 text-slate-500" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="flex justify-between border-b border-slate-200 py-3">
                <span className="text-slate-500">User ID</span>
                <span className="font-mono text-blue-700">{selectedUser.id}</span>
              </div>
              <div className="flex justify-between border-b border-slate-200 py-3">
                <span className="text-slate-500">Location</span>
                <span className="text-slate-900">{selectedUser.location}</span>
              </div>
              <div className="flex justify-between border-b border-slate-200 py-3">
                <span className="text-slate-500">Connected Asset</span>
                <span className="text-slate-900">{selectedUser.connectedAsset}</span>
              </div>
              <div className="flex justify-between border-b border-slate-200 py-3">
                <span className="text-slate-500">Asset Type</span>
                <span className="capitalize text-slate-900">{selectedUser.assetType}</span>
              </div>
              <div className="grid grid-cols-2 gap-4 border-b border-slate-200 py-3">
                <div>
                  <span className="block text-sm text-slate-500">Original Load</span>
                  <span className="text-lg font-semibold text-slate-900">{selectedUser.originalLoad.toFixed(1)} kW</span>
                </div>
                <div>
                  <span className="block text-sm text-slate-500">Current Load</span>
                  <span className={`text-lg font-semibold ${selectedUser.currentLoad < selectedUser.originalLoad ? 'text-emerald-700' : 'text-slate-900'}`}>
                    {selectedUser.currentLoad.toFixed(1)} kW
                  </span>
                </div>
              </div>
              <div className="flex justify-between border-b border-slate-200 py-3">
                <span className="text-slate-500">Requested Reduction</span>
                <span className="font-mono text-slate-800">{selectedUser.requestedReduction.toFixed(1)} kW</span>
              </div>
              <div className="flex justify-between border-b border-slate-200 py-3">
                <span className="text-slate-500">Actual Load Reduction</span>
                <span className="font-mono text-emerald-700">{selectedUser.actualReduction.toFixed(2)} kW</span>
              </div>
              <div className="flex justify-between border-b border-slate-200 py-3">
                <span className="text-slate-500">Grid Export</span>
                <span className="font-mono text-amber-800">{Number(selectedUser.exportPower || 0).toFixed(2)} kW</span>
              </div>
              <div className="flex justify-between border-b border-slate-200 py-3">
                <span className="text-slate-500">Status</span>
                <span className={`rounded px-3 py-1 text-sm font-medium ${STATUS_COLORS[selectedUser.responseStatus] || 'bg-slate-100 text-slate-600'}`}>
                  {STATUS_LABELS[selectedUser.responseStatus] || selectedUser.responseStatus}
                </span>
              </div>
              <div className="flex justify-between py-3">
                <span className="text-slate-500">Estimated Reward</span>
                <span className="font-mono text-2xl font-bold text-slate-900">₹{selectedUser.estimatedReward.toFixed(2)}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
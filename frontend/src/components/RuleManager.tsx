import React, { useState } from 'react';
import { Plus, ShieldAlert, ShieldCheck, Trash2, Power, Filter, CheckCircle2 } from 'lucide-react';
import { FirewallRule } from '../types';

interface RuleManagerProps {
  rules: FirewallRule[];
  onAddRule: (rule: {
    name: string;
    action: string;
    ip_target?: string;
    port_target?: number;
    protocol_target?: string;
    app_target?: string;
  }) => void;
  onDeleteRule: (id: string) => void;
  onToggleRule: (id: string) => void;
}

export const RuleManager: React.FC<RuleManagerProps> = ({
  rules,
  onAddRule,
  onDeleteRule,
  onToggleRule,
}) => {
  const [isAdding, setIsAdding] = useState(false);
  const [name, setName] = useState('');
  const [action, setAction] = useState('Block');
  const [ipTarget, setIpTarget] = useState('');
  const [portTarget, setPortTarget] = useState('');
  const [protocolTarget, setProtocolTarget] = useState('');
  const [appTarget, setAppTarget] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    onAddRule({
      name,
      action,
      ip_target: ipTarget.trim() || undefined,
      port_target: portTarget ? parseInt(portTarget, 10) : undefined,
      protocol_target: protocolTarget ? protocolTarget.toUpperCase() : undefined,
      app_target: appTarget.trim() || undefined,
    });

    // Reset Form
    setName('');
    setIpTarget('');
    setPortTarget('');
    setProtocolTarget('');
    setAppTarget('');
    setIsAdding(false);
  };

  return (
    <div className="glass-card rounded-xl border border-slate-800 p-5 mb-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-sm font-semibold text-white tracking-wide flex items-center gap-2">
            <Filter className="w-4 h-4 text-cyan-400" />
            FIREWALL RULE ENFORCEMENT ENGINE
          </h2>
          <p className="text-xs text-slate-400">Dynamic Rule Table & Filter Constraints</p>
        </div>
        <button
          onClick={() => setIsAdding(!isAdding)}
          className="flex items-center space-x-1.5 px-3 py-1.5 bg-cyan-500 hover:bg-cyan-400 text-black font-semibold rounded-lg text-xs transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>{isAdding ? 'CANCEL' : 'ADD NEW RULE'}</span>
        </button>
      </div>

      {/* Add Rule Modal Form */}
      {isAdding && (
        <form onSubmit={handleSubmit} className="mb-6 p-4 bg-slate-950/90 border border-cyan-800 rounded-xl space-y-4 font-mono text-xs">
          <h3 className="text-cyan-400 font-bold border-b border-slate-800 pb-2">DEFINE CUSTOM FIREWALL RULE</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-400 mb-1">Rule Identifier Name *</label>
              <input
                type="text"
                required
                placeholder="e.g. Block Discord or Allow 8080"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-cyan-500"
              />
            </div>
            <div>
              <label className="block text-slate-400 mb-1">Action</label>
              <select
                value={action}
                onChange={(e) => setAction(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-cyan-500"
              >
                <option value="Block">BLOCK PACKETS</option>
                <option value="Allow">ALLOW PACKETS</option>
              </select>
            </div>
            <div>
              <label className="block text-slate-400 mb-1">Target IP / Host (Optional)</label>
              <input
                type="text"
                placeholder="e.g. 185.220.101.5"
                value={ipTarget}
                onChange={(e) => setIpTarget(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-cyan-500"
              />
            </div>
            <div>
              <label className="block text-slate-400 mb-1">Target Port (Optional)</label>
              <input
                type="number"
                placeholder="e.g. 80, 443, 23"
                value={portTarget}
                onChange={(e) => setPortTarget(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-cyan-500"
              />
            </div>
            <div>
              <label className="block text-slate-400 mb-1">Target Protocol (Optional)</label>
              <input
                type="text"
                placeholder="TCP, UDP, DNS, HTTP"
                value={protocolTarget}
                onChange={(e) => setProtocolTarget(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-cyan-500"
              />
            </div>
            <div>
              <label className="block text-slate-400 mb-1">Target Process Name (Optional)</label>
              <input
                type="text"
                placeholder="e.g. chrome.exe, Discord.exe"
                value={appTarget}
                onChange={(e) => setAppTarget(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-cyan-500"
              />
            </div>
          </div>
          <div className="flex justify-end space-x-2 pt-2">
            <button
              type="submit"
              className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-black font-bold rounded-lg transition-colors"
            >
              SAVE RULE
            </button>
          </div>
        </form>
      )}

      {/* Rules List Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left font-mono text-xs">
          <thead className="bg-slate-950 text-slate-400 uppercase border-b border-slate-800">
            <tr>
              <th className="py-2.5 px-4">Status</th>
              <th className="py-2.5 px-4">Rule Name</th>
              <th className="py-2.5 px-4">Action</th>
              <th className="py-2.5 px-4">Criteria Filters</th>
              <th className="py-2.5 px-4 text-center">Hit Count</th>
              <th className="py-2.5 px-4 text-right">Manage</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/50 text-slate-300">
            {rules.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-6 text-center text-slate-500">
                  No active firewall rules defined.
                </td>
              </tr>
            ) : (
              rules.map((rule) => (
                <tr key={rule.id} className={!rule.enabled ? 'opacity-40 bg-slate-950/40' : ''}>
                  <td className="py-3 px-4">
                    <button
                      onClick={() => onToggleRule(rule.id)}
                      className={`p-1 rounded transition-colors ${
                        rule.enabled ? 'text-emerald-400 hover:bg-emerald-500/20' : 'text-slate-600 hover:bg-slate-800'
                      }`}
                      title={rule.enabled ? 'Disable Rule' : 'Enable Rule'}
                    >
                      <Power className="w-4 h-4" />
                    </button>
                  </td>
                  <td className="py-3 px-4 font-bold text-white">{rule.name}</td>
                  <td className="py-3 px-4">
                    {rule.action === 'Block' ? (
                      <span className="px-2 py-0.5 rounded text-[10px] bg-rose-500/20 text-rose-400 border border-rose-500/30">
                        BLOCK
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded text-[10px] bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                        ALLOW
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-slate-400">
                    {rule.ip_target && <span className="mr-2 text-cyan-300">IP: {rule.ip_target}</span>}
                    {rule.port_target && <span className="mr-2 text-indigo-300">Port: {rule.port_target}</span>}
                    {rule.protocol_target && <span className="mr-2 text-purple-300">Proto: {rule.protocol_target}</span>}
                    {rule.app_target && <span className="mr-2 text-emerald-300">App: {rule.app_target}</span>}
                    {!rule.ip_target && !rule.port_target && !rule.protocol_target && !rule.app_target && (
                      <span className="italic text-slate-600">All Traffic</span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-center font-bold text-slate-200">
                    {rule.hit_count.toLocaleString()}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      onClick={() => onDeleteRule(rule.id)}
                      className="p-1 hover:bg-rose-500/20 text-rose-400 rounded transition-colors"
                      title="Delete Rule"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

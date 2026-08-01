import React from 'react';
import { Activity, ShieldCheck, ShieldAlert, ArrowDownLeft, ArrowUpRight, Cpu } from 'lucide-react';
import { SystemStats } from '../types';

interface StatsOverviewProps {
  stats: SystemStats | null;
}

export const StatsOverview: React.FC<StatsOverviewProps> = ({ stats }) => {
  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
      {/* Total Packets */}
      <div className="glass-card p-4 rounded-xl border border-slate-800 flex items-center justify-between">
        <div>
          <p className="text-xs font-mono uppercase tracking-wider text-slate-400">Total Packets</p>
          <p className="text-2xl font-bold text-white font-mono mt-1">
            {stats ? stats.total_packets.toLocaleString() : '0'}
          </p>
        </div>
        <div className="p-3 bg-cyan-500/10 text-cyan-400 rounded-xl">
          <Activity className="w-6 h-6" />
        </div>
      </div>

      {/* Inbound Traffic */}
      <div className="glass-card p-4 rounded-xl border border-slate-800 flex items-center justify-between">
        <div>
          <p className="text-xs font-mono uppercase tracking-wider text-slate-400">Bytes Received</p>
          <p className="text-2xl font-bold text-emerald-400 font-mono mt-1">
            {stats ? formatBytes(stats.total_bytes_in) : '0 B'}
          </p>
        </div>
        <div className="p-3 bg-emerald-500/10 text-emerald-400 rounded-xl">
          <ArrowDownLeft className="w-6 h-6" />
        </div>
      </div>

      {/* Outbound Traffic */}
      <div className="glass-card p-4 rounded-xl border border-slate-800 flex items-center justify-between">
        <div>
          <p className="text-xs font-mono uppercase tracking-wider text-slate-400">Bytes Sent</p>
          <p className="text-2xl font-bold text-indigo-400 font-mono mt-1">
            {stats ? formatBytes(stats.total_bytes_out) : '0 B'}
          </p>
        </div>
        <div className="p-3 bg-indigo-500/10 text-indigo-400 rounded-xl">
          <ArrowUpRight className="w-6 h-6" />
        </div>
      </div>

      {/* Blocked Packets */}
      <div className="glass-card p-4 rounded-xl border border-slate-800 flex items-center justify-between">
        <div>
          <p className="text-xs font-mono uppercase tracking-wider text-slate-400">Blocked Packets</p>
          <p className="text-2xl font-bold text-rose-400 font-mono mt-1">
            {stats ? stats.blocked_count.toLocaleString() : '0'}
          </p>
        </div>
        <div className="p-3 bg-rose-500/10 text-rose-400 rounded-xl">
          <ShieldAlert className="w-6 h-6" />
        </div>
      </div>

      {/* Allowed Packets */}
      <div className="glass-card p-4 rounded-xl border border-slate-800 flex items-center justify-between">
        <div>
          <p className="text-xs font-mono uppercase tracking-wider text-slate-400">Allowed Traffic</p>
          <p className="text-2xl font-bold text-emerald-400 font-mono mt-1">
            {stats ? stats.allowed_count.toLocaleString() : '0'}
          </p>
        </div>
        <div className="p-3 bg-emerald-500/10 text-emerald-400 rounded-xl">
          <ShieldCheck className="w-6 h-6" />
        </div>
      </div>
    </div>
  );
};

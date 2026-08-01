import React from 'react';
import { Cpu, ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import { AppUsage } from '../types';

interface AppUsageProps {
  apps: AppUsage[];
}

export const AppUsageComponent: React.FC<AppUsageProps> = ({ apps }) => {
  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  const maxBytes = apps.reduce((max, app) => Math.max(max, app.bytes_sent + app.bytes_recv), 1);

  return (
    <div className="glass-card rounded-xl border border-slate-800 p-5 mb-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-sm font-semibold text-white tracking-wide flex items-center gap-2">
            <Cpu className="w-4 h-4 text-cyan-400" />
            APPLICATION NETWORK CONSUMPTION
          </h2>
          <p className="text-xs text-slate-400">Bandwidth Usage & Packet Rate per OS Process</p>
        </div>
      </div>

      <div className="space-y-3 font-mono text-xs">
        {apps.length === 0 ? (
          <p className="text-slate-500 text-center py-4">No process activity recorded yet.</p>
        ) : (
          apps.map((app) => {
            const totalBytes = app.bytes_sent + app.bytes_recv;
            const percentage = Math.min(100, Math.round((totalBytes / maxBytes) * 100));

            return (
              <div key={app.name + app.pid} className="p-3 bg-slate-900/60 border border-slate-800 rounded-xl space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <span className="font-bold text-cyan-300">{app.name}</span>
                    <span className="text-slate-500 text-[11px]">PID: {app.pid}</span>
                  </div>
                  <div className="flex items-center space-x-4 text-[11px]">
                    <span className="text-emerald-400 flex items-center gap-1">
                      <ArrowDownLeft className="w-3 h-3" /> {formatBytes(app.bytes_recv)}
                    </span>
                    <span className="text-indigo-400 flex items-center gap-1">
                      <ArrowUpRight className="w-3 h-3" /> {formatBytes(app.bytes_sent)}
                    </span>
                    <span className="text-slate-400 font-bold">{app.packet_count} pkts</span>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="w-full h-1.5 bg-slate-950 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-cyan-500 to-indigo-500 rounded-full transition-all duration-300"
                    style={{ width: `${percentage}%` }}
                  />
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

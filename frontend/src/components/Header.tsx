import React from 'react';
import { Shield, ShieldAlert, ShieldCheck, Activity, Power } from 'lucide-react';
import { SystemStats } from '../types';

interface HeaderProps {
  connected: boolean;
  stats: SystemStats | null;
  onOpenKillSwitch: () => void;
}

export const Header: React.FC<HeaderProps> = ({ connected, stats, onOpenKillSwitch }) => {
  const isKillSwitch = stats?.kill_switch_active ?? false;

  return (
    <header className="sticky top-0 z-30 glass-card border-b border-slate-800 px-6 py-4 flex items-center justify-between">
      <div className="flex items-center space-x-3">
        <div className={`p-2.5 rounded-xl ${isKillSwitch ? 'bg-rose-500/20 text-rose-500 ring-1 ring-rose-500/50' : 'bg-cyan-500/20 text-cyan-400 ring-1 ring-cyan-500/50'}`}>
          {isKillSwitch ? <ShieldAlert className="w-7 h-7 animate-pulse" /> : <Shield className="w-7 h-7" />}
        </div>
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
              Rust Sentinel <span className="text-xs font-mono px-2 py-0.5 rounded bg-cyan-950 text-cyan-400 border border-cyan-800">L2-L7 FIREWALL</span>
            </h1>
          </div>
          <p className="text-xs text-slate-400">High-Performance Real-Time Network Packet Capture & Rule Enforcement</p>
        </div>
      </div>

      <div className="flex items-center space-x-4">
        {/* Connection Status Badge */}
        <div className="flex items-center space-x-2 px-3 py-1.5 rounded-full bg-slate-900/80 border border-slate-800 text-xs">
          <span className={`w-2.5 h-2.5 rounded-full ${connected ? 'bg-emerald-400 animate-ping' : 'bg-rose-500'}`} />
          <span className="font-mono text-slate-300">
            {connected ? 'LIVE CAPTURE (127.0.0.1:8080)' : 'DISCONNECTED'}
          </span>
        </div>

        {/* Emergency Kill Switch Button */}
        <button
          onClick={onOpenKillSwitch}
          className={`flex items-center space-x-2 px-4 py-2 rounded-xl font-semibold text-xs transition-all shadow-lg ${
            isKillSwitch
              ? 'bg-rose-600 hover:bg-rose-500 text-white shadow-rose-900/50 animate-pulse'
              : 'bg-slate-800 hover:bg-rose-950/80 text-rose-400 hover:text-rose-300 border border-rose-900/50 hover:border-rose-600'
          }`}
        >
          <Power className="w-4 h-4" />
          <span>{isKillSwitch ? 'KILL SWITCH ENGAGED' : 'EMERGENCY KILL SWITCH'}</span>
        </button>
      </div>
    </header>
  );
};

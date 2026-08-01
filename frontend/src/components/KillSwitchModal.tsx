import React from 'react';
import { AlertTriangle, Power, X } from 'lucide-react';

interface KillSwitchModalProps {
  isOpen: boolean;
  active: boolean;
  onClose: () => void;
  onConfirm: (active: boolean) => void;
}

export const KillSwitchModal: React.FC<KillSwitchModalProps> = ({
  isOpen,
  active,
  onClose,
  onConfirm,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
      <div className="glass-card max-w-md w-full rounded-2xl border border-rose-800 p-6 space-y-4 shadow-2xl">
        <div className="flex items-center space-x-3 text-rose-500">
          <AlertTriangle className="w-8 h-8 animate-pulse" />
          <h2 className="text-lg font-bold text-white uppercase tracking-wider">
            {active ? 'DISENGAGE KILL SWITCH' : 'EMERGENCY KILL SWITCH'}
          </h2>
        </div>

        <p className="text-xs text-slate-300 font-mono leading-relaxed">
          {active
            ? 'Disengaging the Kill Switch will resume normal internet traffic capture and restore default firewall rules evaluation.'
            : 'WARNING: Engaging the Emergency Kill Switch will instantly DROP and BLOCK all inbound and outbound network packets across all network adapters (excluding local IPC).'
          }
        </p>

        <div className="flex justify-end space-x-3 pt-2 font-mono text-xs">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl transition-colors"
          >
            CANCEL
          </button>
          <button
            onClick={() => {
              onConfirm(!active);
              onClose();
            }}
            className={`px-5 py-2 font-bold rounded-xl text-black transition-colors ${
              active ? 'bg-emerald-400 hover:bg-emerald-300' : 'bg-rose-500 hover:bg-rose-400'
            }`}
          >
            {active ? 'DISENGAGE NOW' : 'ENGAGE KILL SWITCH NOW'}
          </button>
        </div>
      </div>
    </div>
  );
};

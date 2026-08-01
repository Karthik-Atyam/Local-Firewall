import React from 'react';
import { X, Cpu, Layers, HardDrive, ShieldAlert, ShieldCheck, Terminal, User, FileCode } from 'lucide-react';
import { Packet } from '../types';

interface PacketInspectorModalProps {
  packet: Packet | null;
  onClose: () => void;
}

export const PacketInspectorModal: React.FC<PacketInspectorModalProps> = ({ packet, onClose }) => {
  if (!packet) return null;

  const isBlocked = packet.action === 'Block';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
      <div className="glass-card w-full max-w-4xl max-h-[90vh] rounded-2xl border border-slate-700 flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-slate-950/80">
          <div className="flex items-center space-x-3">
            <div className={`p-2 rounded-xl ${isBlocked ? 'bg-rose-500/20 text-rose-400' : 'bg-emerald-500/20 text-emerald-400'}`}>
              {isBlocked ? <ShieldAlert className="w-6 h-6" /> : <ShieldCheck className="w-6 h-6" />}
            </div>
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                DEEP PACKET INSPECTOR <span className="font-mono text-xs text-slate-400">[{packet.id}]</span>
              </h2>
              <p className="text-xs text-slate-400 font-mono">
                Captured at {new Date(packet.timestamp).toLocaleString()} • Payload: {packet.payload_size} bytes
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          {/* Rule Trigger Banner if Blocked */}
          {packet.rule_triggered && (
            <div className={`p-3 rounded-xl border text-xs font-mono flex items-center justify-between ${
              isBlocked ? 'bg-rose-950/40 border-rose-800 text-rose-300' : 'bg-emerald-950/40 border-emerald-800 text-emerald-300'
            }`}>
              <span>RULE EVALUATION MATCH:</span>
              <span className="font-bold">{packet.rule_triggered}</span>
            </div>
          )}

          {/* Grid Layout for Layers L2 through L7 */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 font-mono text-xs">
            {/* Layer 2 - Data Link */}
            <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 space-y-2">
              <div className="flex items-center space-x-2 text-cyan-400 font-bold border-b border-slate-800 pb-2">
                <Layers className="w-4 h-4" />
                <span>LAYER 2: DATA LINK (ETHERNET)</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-800/40">
                <span className="text-slate-400">Source MAC Address:</span>
                <span className="text-slate-200">{packet.l2.src_mac}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-800/40">
                <span className="text-slate-400">Destination MAC Address:</span>
                <span className="text-slate-200">{packet.l2.dst_mac}</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-400">EtherType:</span>
                <span className="text-cyan-300">{packet.l2.ethertype}</span>
              </div>
            </div>

            {/* Layer 3 - Network */}
            <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 space-y-2">
              <div className="flex items-center space-x-2 text-emerald-400 font-bold border-b border-slate-800 pb-2">
                <HardDrive className="w-4 h-4" />
                <span>LAYER 3: NETWORK (IP)</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-800/40">
                <span className="text-slate-400">Source IP Address:</span>
                <span className="text-emerald-300 font-bold">{packet.l3.src_ip}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-800/40">
                <span className="text-slate-400">Destination IP Address:</span>
                <span className="text-emerald-300 font-bold">{packet.l3.dst_ip}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-800/40">
                <span className="text-slate-400">IP Version / TTL:</span>
                <span className="text-slate-200">{packet.l3.version} (TTL: {packet.l3.ttl})</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-400">Header / Total Length:</span>
                <span className="text-slate-200">{packet.l3.header_length}B / {packet.l3.total_length}B</span>
              </div>
            </div>

            {/* Layer 4 - Transport */}
            <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 space-y-2">
              <div className="flex items-center space-x-2 text-indigo-400 font-bold border-b border-slate-800 pb-2">
                <Terminal className="w-4 h-4" />
                <span>LAYER 4: TRANSPORT ({packet.l4.protocol})</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-800/40">
                <span className="text-slate-400">Source Port:</span>
                <span className="text-indigo-300 font-bold">{packet.l4.src_port}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-800/40">
                <span className="text-slate-400">Destination Port:</span>
                <span className="text-indigo-300 font-bold">{packet.l4.dst_port}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-800/40">
                <span className="text-slate-400">TCP Control Flags:</span>
                <span className="text-indigo-300">
                  {packet.l4.flags ? packet.l4.flags.join(', ') : 'N/A'}
                </span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-400">Seq / Ack Numbers:</span>
                <span className="text-slate-300">
                  {packet.l4.seq_number ?? 'N/A'} / {packet.l4.ack_number ?? 'N/A'}
                </span>
              </div>
            </div>

            {/* Layer 7 - Application */}
            <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 space-y-2">
              <div className="flex items-center space-x-2 text-purple-400 font-bold border-b border-slate-800 pb-2">
                <FileCode className="w-4 h-4" />
                <span>LAYER 7: APPLICATION ({packet.l7.app_protocol})</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-800/40">
                <span className="text-slate-400">Application Host / SNI:</span>
                <span className="text-purple-300 font-bold">{packet.l7.host || 'N/A'}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-800/40">
                <span className="text-slate-400">URI / Query / Type:</span>
                <span className="text-slate-200 truncate max-w-[200px]" title={packet.l7.url_or_query || ''}>
                  {packet.l7.url_or_query || packet.l7.dns_qtype || 'N/A'}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-800/40">
                <span className="text-slate-400">HTTP Method:</span>
                <span className="text-slate-200">{packet.l7.http_method || 'N/A'}</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-400">User Agent:</span>
                <span className="text-slate-300 truncate max-w-[200px]" title={packet.l7.user_agent || ''}>
                  {packet.l7.user_agent || 'N/A'}
                </span>
              </div>
            </div>
          </div>

          {/* System Process Context Section */}
          <div className="p-4 rounded-xl bg-slate-900/80 border border-cyan-900/50 space-y-3 font-mono text-xs">
            <div className="flex items-center space-x-2 text-cyan-400 font-bold border-b border-slate-800 pb-2">
              <Cpu className="w-4 h-4" />
              <span>SYSTEM PROCESS CONTEXT (OS RESOLUTION)</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <span className="text-slate-400 block mb-1">Process Name & PID:</span>
                <span className="text-cyan-300 font-bold text-sm">
                  {packet.process.name} <span className="text-slate-400 font-normal">({packet.process.pid})</span>
                </span>
              </div>
              <div>
                <span className="text-slate-400 block mb-1">Owner Account:</span>
                <span className="text-slate-200 flex items-center gap-1">
                  <User className="w-3.5 h-3.5 text-slate-400" /> {packet.process.user}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block mb-1">Executable Path:</span>
                <span className="text-slate-300 text-[11px] truncate block" title={packet.process.path}>
                  {packet.process.path}
                </span>
              </div>
            </div>
          </div>

          {/* Raw Payload Inspector (Hex Dump & ASCII View) */}
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
            <h3 className="text-xs font-mono text-slate-400 font-bold">RAW PACKET PAYLOAD INSPECTOR</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 font-mono text-xs">
              <div>
                <span className="text-[10px] text-slate-500 block mb-1">HEXADECIMAL DUMP:</span>
                <div className="p-3 bg-slate-900 rounded-lg text-cyan-400 break-all leading-relaxed border border-slate-800 select-all">
                  {packet.hex_payload || '00 00 00 00'}
                </div>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 block mb-1">ASCII DECODE:</span>
                <div className="p-3 bg-slate-900 rounded-lg text-emerald-400 break-all leading-relaxed border border-slate-800 select-all">
                  {packet.ascii_payload || '....'}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/80 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl text-xs font-mono bg-slate-800 hover:bg-slate-700 text-white transition-colors"
          >
            CLOSE INSPECTOR
          </button>
        </div>
      </div>
    </div>
  );
};

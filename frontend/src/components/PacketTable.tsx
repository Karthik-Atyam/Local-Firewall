import React, { useState } from 'react';
import { Search, Play, Pause, Trash2, Download, Eye, ShieldCheck, ShieldAlert, ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import { Packet } from '../types';

interface PacketTableProps {
  packets: Packet[];
  onSelectPacket: (packet: Packet) => void;
  isPaused: boolean;
  onTogglePause: () => void;
  onClearPackets: () => void;
}

export const PacketTable: React.FC<PacketTableProps> = ({
  packets,
  onSelectPacket,
  isPaused,
  onTogglePause,
  onClearPackets,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [actionFilter, setActionFilter] = useState<'All' | 'Allow' | 'Block'>('All');
  const [protocolFilter, setProtocolFilter] = useState<string>('All');

  const filteredPackets = packets.filter((pkt) => {
    // Action filter
    if (actionFilter !== 'All' && pkt.action !== actionFilter) return false;
    
    // Protocol filter
    if (protocolFilter !== 'All' && pkt.l4.protocol !== protocolFilter && pkt.l7.app_protocol !== protocolFilter) {
      return false;
    }

    // Text search
    if (searchTerm.trim() === '') return true;
    const term = searchTerm.toLowerCase();

    return (
      pkt.l3.src_ip.toLowerCase().includes(term) ||
      pkt.l3.dst_ip.toLowerCase().includes(term) ||
      pkt.l4.src_port.toString().includes(term) ||
      pkt.l4.dst_port.toString().includes(term) ||
      pkt.process.name.toLowerCase().includes(term) ||
      pkt.l7.app_protocol.toLowerCase().includes(term) ||
      (pkt.l7.host && pkt.l7.host.toLowerCase().includes(term)) ||
      pkt.l2.src_mac.toLowerCase().includes(term)
    );
  });

  const handleExportJSON = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(packets, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `firewall_capture_${Date.now()}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  return (
    <div className="glass-card rounded-xl border border-slate-800 overflow-hidden mb-6">
      {/* Controls Bar */}
      <div className="p-4 border-b border-slate-800 flex flex-col md:flex-row items-center justify-between gap-4 bg-slate-900/60">
        <div className="flex items-center space-x-3 w-full md:w-auto">
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
            <input
              type="text"
              placeholder="Filter IP, Port, App, Host, MAC..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500 font-mono"
            />
          </div>

          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value as any)}
            className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-500 font-mono"
          >
            <option value="All">All Actions</option>
            <option value="Allow">Allowed Only</option>
            <option value="Block">Blocked Only</option>
          </select>

          <select
            value={protocolFilter}
            onChange={(e) => setProtocolFilter(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-500 font-mono"
          >
            <option value="All">All Protocols</option>
            <option value="TCP">TCP</option>
            <option value="UDP">UDP</option>
            <option value="DNS">DNS</option>
            <option value="HTTP">HTTP</option>
            <option value="HTTPS">HTTPS</option>
          </select>
        </div>

        <div className="flex items-center space-x-2 w-full md:w-auto justify-end">
          <button
            onClick={onTogglePause}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-mono border transition-colors ${
              isPaused
                ? 'bg-emerald-950/80 border-emerald-700 text-emerald-300 hover:bg-emerald-900'
                : 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700'
            }`}
          >
            {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            <span>{isPaused ? 'RESUME STREAM' : 'PAUSE FEED'}</span>
          </button>

          <button
            onClick={onClearPackets}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-mono bg-slate-800 border border-slate-700 text-slate-300 hover:bg-slate-700 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5 text-rose-400" />
            <span>CLEAR</span>
          </button>

          <button
            onClick={handleExportJSON}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-mono bg-cyan-950 border border-cyan-800 text-cyan-300 hover:bg-cyan-900 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>EXPORT CAPTURE</span>
          </button>
        </div>
      </div>

      {/* Packet Table */}
      <div className="overflow-x-auto max-h-[500px]">
        <table className="w-full text-left border-collapse">
          <thead className="bg-slate-950/90 text-slate-400 text-[11px] font-mono uppercase tracking-wider sticky top-0 z-10 border-b border-slate-800">
            <tr>
              <th className="py-3 px-4">Time</th>
              <th className="py-3 px-4">Action</th>
              <th className="py-3 px-4">Dir</th>
              <th className="py-3 px-4">Source IP : Port</th>
              <th className="py-3 px-4">Destination IP : Port</th>
              <th className="py-3 px-4">Proto</th>
              <th className="py-3 px-4">Application Host</th>
              <th className="py-3 px-4">Process (PID)</th>
              <th className="py-3 px-4 text-right">Inspect</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60 font-mono text-xs text-slate-300">
            {filteredPackets.length === 0 ? (
              <tr>
                <td colSpan={9} className="py-12 text-center text-slate-500 font-mono">
                  No packets captured matching filter criteria.
                </td>
              </tr>
            ) : (
              filteredPackets.map((pkt) => {
                const isBlocked = pkt.action === 'Block';
                const timeStr = new Date(pkt.timestamp).toLocaleTimeString();

                return (
                  <tr
                    key={pkt.id}
                    onClick={() => onSelectPacket(pkt)}
                    className={`cursor-pointer transition-colors ${
                      isBlocked ? 'bg-rose-950/20 hover:bg-rose-900/30' : 'hover:bg-slate-800/50'
                    }`}
                  >
                    <td className="py-2.5 px-4 text-slate-400 text-[11px]">{timeStr}</td>
                    <td className="py-2.5 px-4">
                      {isBlocked ? (
                        <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded text-[10px] bg-rose-500/20 text-rose-400 border border-rose-500/30">
                          <ShieldAlert className="w-3 h-3" />
                          <span>BLOCK</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded text-[10px] bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                          <ShieldCheck className="w-3 h-3" />
                          <span>ALLOW</span>
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-4">
                      {pkt.direction === 'Inbound' ? (
                        <span className="text-emerald-400 flex items-center gap-1 text-[11px]">
                          <ArrowDownLeft className="w-3 h-3" /> IN
                        </span>
                      ) : (
                        <span className="text-indigo-400 flex items-center gap-1 text-[11px]">
                          <ArrowUpRight className="w-3 h-3" /> OUT
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-4 text-slate-200">
                      {pkt.l3.src_ip} <span className="text-slate-500">:{pkt.l4.src_port}</span>
                    </td>
                    <td className="py-2.5 px-4 text-slate-200">
                      {pkt.l3.dst_ip} <span className="text-slate-500">:{pkt.l4.dst_port}</span>
                    </td>
                    <td className="py-2.5 px-4">
                      <span className="px-1.5 py-0.5 bg-slate-800 text-cyan-400 rounded text-[10px] border border-slate-700">
                        {pkt.l7.app_protocol || pkt.l4.protocol}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-slate-300 truncate max-w-[160px]" title={pkt.l7.host || 'N/A'}>
                      {pkt.l7.host || 'N/A'}
                    </td>
                    <td className="py-2.5 px-4 text-slate-300">
                      <span className="text-cyan-300 font-semibold">{pkt.process.name}</span>
                      <span className="text-slate-500 ml-1">({pkt.process.pid})</span>
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectPacket(pkt);
                        }}
                        className="p-1 hover:bg-cyan-500/20 text-cyan-400 rounded transition-colors"
                        title="Inspect Packet L2-L7"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

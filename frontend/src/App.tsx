import React, { useEffect, useState, useRef } from 'react';
import { Header } from './components/Header';
import { StatsOverview } from './components/StatsOverview';
import { TrafficChart } from './components/TrafficChart';
import { PacketTable } from './components/PacketTable';
import { PacketInspectorModal } from './components/PacketInspectorModal';
import { RuleManager } from './components/RuleManager';
import { AppUsageComponent } from './components/AppUsage';
import { KillSwitchModal } from './components/KillSwitchModal';
import { Packet, SystemStats, FirewallRule, AppUsage, WsMessage } from './types';

export function App() {
  const [connected, setConnected] = useState(false);
  const [packets, setPackets] = useState<Packet[]>([]);
  const [stats, setStats] = useState<SystemStats | null>(null);
  const [rules, setRules] = useState<FirewallRule[]>([]);
  const [apps, setApps] = useState<AppUsage[]>([]);
  const [selectedPacket, setSelectedPacket] = useState<Packet | null>(null);
  const [isPaused, setIsPaused] = useState(false);
  const [isKillSwitchModalOpen, setIsKillSwitchModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'traffic' | 'rules' | 'apps'>('traffic');

  // Chart throughput data state
  const [chartData, setChartData] = useState<{ time: string; inbound: number; outbound: number }[]>([]);

  const wsRef = useRef<WebSocket | null>(null);
  const isPausedRef = useRef(isPaused);
  isPausedRef.current = isPaused;

  // Connect to WebSocket Server on ws://127.0.0.1:8080/ws
  useEffect(() => {
    let ws: WebSocket | null = null;
    let reconnectTimeout: any = null;

    const connect = () => {
      const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsHost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
        ? '127.0.0.1:8080'
        : `${window.location.hostname}:8080`;

      ws = new WebSocket(`${wsProtocol}//${wsHost}/ws`);
      wsRef.current = ws;

      ws.onopen = () => {
        setConnected(true);
        console.log('[Firewall UI] WebSocket connected to backend engine.');
      };

      ws.onmessage = (event) => {
        try {
          const msg: WsMessage = JSON.parse(event.data);

          if (msg.type === 'PacketStream') {
            if (!isPausedRef.current) {
              setPackets((prev) => [msg.payload, ...prev].slice(0, 300));
            }
          } else if (msg.type === 'StatsUpdate') {
            setStats(msg.payload);
            
            // Add point to bandwidth chart (in KB/s)
            const now = new Date();
            const timeStr = now.toLocaleTimeString([], { hour12: false, minute: '2-digit', second: '2-digit' });
            const inKB = parseFloat((msg.payload.bytes_per_sec_in / 1024).toFixed(1));
            const outKB = parseFloat((msg.payload.bytes_per_sec_out / 1024).toFixed(1));

            setChartData((prev) => {
              const updated = [...prev, { time: timeStr, inbound: inKB, outbound: outKB }];
              return updated.slice(-25);
            });
          } else if (msg.type === 'RuleList') {
            setRules(msg.payload);
          } else if (msg.type === 'AppUsageList') {
            setApps(msg.payload);
          }
        } catch (err) {
          console.error('[Firewall UI] Error parsing WS payload:', err);
        }
      };

      ws.onclose = () => {
        setConnected(false);
        console.warn('[Firewall UI] WebSocket disconnected. Retrying in 2 seconds...');
        reconnectTimeout = setTimeout(connect, 2000);
      };

      ws.onerror = (err) => {
        console.error('[Firewall UI] WebSocket error:', err);
      };
    };

    connect();

    return () => {
      if (ws) ws.close();
      if (reconnectTimeout) clearTimeout(reconnectTimeout);
    };
  }, []);

  // Fetch initial REST data
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [rulesRes, statsRes, appsRes] = await Promise.all([
          fetch('/api/rules'),
          fetch('/api/stats'),
          fetch('/api/apps'),
        ]);

        if (rulesRes.ok) setRules(await rulesRes.json());
        if (statsRes.ok) setStats(await statsRes.json());
        if (appsRes.ok) setApps(await appsRes.json());
      } catch (e) {
        console.error('Failed REST sync:', e);
      }
    };

    fetchData();
    const interval = setInterval(fetchData, 3000);
    return () => clearInterval(interval);
  }, []);

  // Handlers
  const handleAddRule = async (rule: {
    name: string;
    action: string;
    ip_target?: string;
    port_target?: number;
    protocol_target?: string;
    app_target?: string;
  }) => {
    try {
      const res = await fetch('/api/rules/add', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(rule),
      });
      if (res.ok) {
        const rulesRes = await fetch('/api/rules');
        if (rulesRes.ok) setRules(await rulesRes.json());
      }
    } catch (err) {
      console.error('Error adding rule:', err);
    }
  };

  const handleDeleteRule = async (id: string) => {
    try {
      const res = await fetch(`/api/rules/delete/${id}`, { method: 'POST' });
      if (res.ok) {
        setRules((prev) => prev.filter((r) => r.id !== id));
      }
    } catch (err) {
      console.error('Error deleting rule:', err);
    }
  };

  const handleToggleRule = async (id: string) => {
    try {
      const res = await fetch(`/api/rules/toggle/${id}`, { method: 'POST' });
      if (res.ok) {
        setRules((prev) =>
          prev.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r))
        );
      }
    } catch (err) {
      console.error('Error toggling rule:', err);
    }
  };

  const handleToggleKillSwitch = async (active: boolean) => {
    try {
      const res = await fetch('/api/killswitch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active }),
      });
      if (res.ok) {
        setStats((prev) => (prev ? { ...prev, kill_switch_active: active } : null));
      }
    } catch (err) {
      console.error('Error toggling kill switch:', err);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-dark-900 text-slate-100">
      {/* Header Bar */}
      <Header
        connected={connected}
        stats={stats}
        onOpenKillSwitch={() => setIsKillSwitchModalOpen(true)}
      />

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-6">
        {/* Metric Summary Cards */}
        <StatsOverview stats={stats} />

        {/* Tab Navigation */}
        <div className="flex items-center space-x-2 border-b border-slate-800 mb-6 font-mono text-xs">
          <button
            onClick={() => setActiveTab('traffic')}
            className={`pb-3 px-4 font-bold transition-colors border-b-2 ${
              activeTab === 'traffic'
                ? 'border-cyan-400 text-cyan-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            LIVE TRAFFIC & PACKETS
          </button>
          <button
            onClick={() => setActiveTab('rules')}
            className={`pb-3 px-4 font-bold transition-colors border-b-2 ${
              activeTab === 'rules'
                ? 'border-cyan-400 text-cyan-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            FIREWALL RULES ({rules.length})
          </button>
          <button
            onClick={() => setActiveTab('apps')}
            className={`pb-3 px-4 font-bold transition-colors border-b-2 ${
              activeTab === 'apps'
                ? 'border-cyan-400 text-cyan-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            APP USAGE ({apps.length})
          </button>
        </div>

        {/* Tab Content */}
        {activeTab === 'traffic' && (
          <>
            <TrafficChart data={chartData} />
            <PacketTable
              packets={packets}
              onSelectPacket={(pkt) => setSelectedPacket(pkt)}
              isPaused={isPaused}
              onTogglePause={() => setIsPaused(!isPaused)}
              onClearPackets={() => setPackets([])}
            />
          </>
        )}

        {activeTab === 'rules' && (
          <RuleManager
            rules={rules}
            onAddRule={handleAddRule}
            onDeleteRule={handleDeleteRule}
            onToggleRule={handleToggleRule}
          />
        )}

        {activeTab === 'apps' && <AppUsageComponent apps={apps} />}
      </main>

      {/* Deep Packet Inspector Modal */}
      <PacketInspectorModal
        packet={selectedPacket}
        onClose={() => setSelectedPacket(null)}
      />

      {/* Kill Switch Modal */}
      <KillSwitchModal
        isOpen={isKillSwitchModalOpen}
        active={stats?.kill_switch_active ?? false}
        onClose={() => setIsKillSwitchModalOpen(false)}
        onConfirm={handleToggleKillSwitch}
      />
    </div>
  );
}

export default App;

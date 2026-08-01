export type Action = 'Allow' | 'Block';

export interface Layer2Info {
  src_mac: string;
  dst_mac: string;
  ethertype: string;
}

export interface Layer3Info {
  src_ip: string;
  dst_ip: string;
  version: string;
  ttl: number;
  header_length: number;
  total_length: number;
}

export interface Layer4Info {
  src_port: number;
  dst_port: number;
  protocol: string;
  flags?: string[];
  seq_number?: number;
  ack_number?: number;
  window_size?: number;
}

export interface Layer7Info {
  app_protocol: string;
  host?: string;
  url_or_query?: string;
  http_method?: string;
  user_agent?: string;
  dns_qtype?: string;
}

export interface ProcessInfo {
  pid: number;
  name: string;
  path: string;
  user: string;
}

export interface Packet {
  id: string;
  timestamp: string;
  direction: 'Inbound' | 'Outbound';
  action: Action;
  rule_triggered?: string;
  l2: Layer2Info;
  l3: Layer3Info;
  l4: Layer4Info;
  l7: Layer7Info;
  process: ProcessInfo;
  payload_size: number;
  hex_payload: string;
  ascii_payload: string;
}

export interface FirewallRule {
  id: string;
  name: string;
  action: Action;
  ip_target?: string;
  port_target?: number;
  protocol_target?: string;
  app_target?: string;
  direction?: 'Inbound' | 'Outbound';
  enabled: boolean;
  hit_count: number;
  created_at: string;
}

export interface SystemStats {
  total_packets: number;
  total_bytes_in: number;
  total_bytes_out: number;
  packets_per_sec: number;
  bytes_per_sec_in: number;
  bytes_per_sec_out: number;
  blocked_count: number;
  allowed_count: number;
  active_connections: number;
  kill_switch_active: boolean;
}

export interface AppUsage {
  name: string;
  pid: number;
  bytes_sent: number;
  bytes_recv: number;
  packet_count: number;
}

export type WsMessage =
  | { type: 'PacketStream'; payload: Packet }
  | { type: 'StatsUpdate'; payload: SystemStats }
  | { type: 'RuleList'; payload: FirewallRule[] }
  | { type: 'AppUsageList'; payload: AppUsage[] }
  | { type: 'Alert'; payload: string };

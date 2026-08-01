use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum Action {
    Allow,
    Block,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[allow(dead_code)]
pub enum Protocol {
    TCP,
    UDP,
    ICMP,
    DNS,
    HTTP,
    HTTPS,
    Other(String),
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum Direction {
    Inbound,
    Outbound,
}

// Layer 2 Data Link
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Layer2Info {
    pub src_mac: String,
    pub dst_mac: String,
    pub ethertype: String, // e.g. "IPv4 (0x0800)", "IPv6 (0x86DD)", "ARP (0x0806)"
}

// Layer 3 Network
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Layer3Info {
    pub src_ip: String,
    pub dst_ip: String,
    pub version: String, // IPv4 or IPv6
    pub ttl: u8,
    pub header_length: u8,
    pub total_length: u16,
}

// Layer 4 Transport
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Layer4Info {
    pub src_port: u16,
    pub dst_port: u16,
    pub protocol: String, // TCP, UDP, ICMP
    pub flags: Option<Vec<String>>, // SYN, ACK, FIN, RST, PSH, URG
    pub seq_number: Option<u32>,
    pub ack_number: Option<u32>,
    pub window_size: Option<u16>,
}

// Layer 7 Application
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Layer7Info {
    pub app_protocol: String, // HTTP, DNS, TLS/SSL, SSH, FTP, Unknown
    pub host: Option<String>,
    pub url_or_query: Option<String>,
    pub http_method: Option<String>,
    pub user_agent: Option<String>,
    pub dns_qtype: Option<String>,
}

// System Process Context
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ProcessInfo {
    pub pid: u32,
    pub name: String,
    pub path: String,
    pub user: String,
}

// Full Packet Data Structure (L2-L7)
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Packet {
    pub id: String,
    pub timestamp: String,
    pub direction: Direction,
    pub action: Action,
    pub rule_triggered: Option<String>,
    
    // Layers L2 - L7
    pub l2: Layer2Info,
    pub l3: Layer3Info,
    pub l4: Layer4Info,
    pub l7: Layer7Info,
    
    // Process & System info
    pub process: ProcessInfo,
    
    // Payload Details
    pub payload_size: usize,
    pub hex_payload: String,
    pub ascii_payload: String,
}

// Firewall Rule Structure
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FirewallRule {
    pub id: String,
    pub name: String,
    pub action: Action,
    pub ip_target: Option<String>,     // Target IP or CIDR (e.g. 192.168.1.1 or 10.0.0.0/8)
    pub port_target: Option<u16>,      // Target Port
    pub protocol_target: Option<String>, // TCP, UDP, ICMP, DNS, HTTP
    pub app_target: Option<String>,    // Process name (e.g., "chrome.exe")
    pub direction: Option<Direction>,
    pub enabled: bool,
    pub hit_count: u64,
    pub created_at: String,
}

// Bandwidth & Traffic Analytics
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SystemStats {
    pub total_packets: u64,
    pub total_bytes_in: u64,
    pub total_bytes_out: u64,
    pub packets_per_sec: u32,
    pub bytes_per_sec_in: u64,
    pub bytes_per_sec_out: u64,
    pub blocked_count: u64,
    pub allowed_count: u64,
    pub active_connections: usize,
    pub kill_switch_active: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AppUsage {
    pub name: String,
    pub pid: u32,
    pub bytes_sent: u64,
    pub bytes_recv: u64,
    pub packet_count: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "type", content = "payload")]
pub enum WsMessage {
    PacketStream(Packet),
    StatsUpdate(SystemStats),
    RuleList(Vec<FirewallRule>),
    AppUsageList(Vec<AppUsage>),
    Alert(String),
}

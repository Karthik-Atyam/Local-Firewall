use std::collections::HashMap;
use std::sync::{Arc, Mutex};
use chrono::Utc;
use rand::Rng;
use crate::models::{Action, AppUsage, Direction, FirewallRule, Packet, SystemStats};

pub struct FirewallEngine {
    rules: Arc<Mutex<Vec<FirewallRule>>>,
    kill_switch: Arc<Mutex<bool>>,
    stats: Arc<Mutex<SystemStats>>,
    app_usage: Arc<Mutex<HashMap<String, AppUsage>>>,
}

impl FirewallEngine {
    pub fn new() -> Self {
        // Pre-load default rules for demonstration & immediate protection
        let default_rules = vec![
            FirewallRule {
                id: "rule-1".to_string(),
                name: "Block Suspicious Remote IP 185.220.101.5".to_string(),
                action: Action::Block,
                ip_target: Some("185.220.101.5".to_string()),
                port_target: None,
                protocol_target: None,
                app_target: None,
                direction: Some(Direction::Inbound),
                enabled: true,
                hit_count: 14,
                created_at: Utc::now().to_rfc3339(),
            },
            FirewallRule {
                id: "rule-2".to_string(),
                name: "Block Telnet Port 23".to_string(),
                action: Action::Block,
                ip_target: None,
                port_target: Some(23),
                protocol_target: Some("TCP".to_string()),
                app_target: None,
                direction: None,
                enabled: true,
                hit_count: 3,
                created_at: Utc::now().to_rfc3339(),
            },
            FirewallRule {
                id: "rule-3".to_string(),
                name: "Allow Local Web Server (8080)".to_string(),
                action: Action::Allow,
                ip_target: Some("127.0.0.1".to_string()),
                port_target: Some(8080),
                protocol_target: Some("TCP".to_string()),
                app_target: None,
                direction: None,
                enabled: true,
                hit_count: 1520,
                created_at: Utc::now().to_rfc3339(),
            },
        ];

        let stats = SystemStats {
            total_packets: 0,
            total_bytes_in: 0,
            total_bytes_out: 0,
            packets_per_sec: 0,
            bytes_per_sec_in: 0,
            bytes_per_sec_out: 0,
            blocked_count: 0,
            allowed_count: 0,
            active_connections: 12,
            kill_switch_active: false,
        };

        Self {
            rules: Arc::new(Mutex::new(default_rules)),
            kill_switch: Arc::new(Mutex::new(false)),
            stats: Arc::new(Mutex::new(stats)),
            app_usage: Arc::new(Mutex::new(HashMap::new())),
        }
    }

    #[allow(dead_code)]
    pub fn is_kill_switch_active(&self) -> bool {
        *self.kill_switch.lock().unwrap()
    }

    pub fn set_kill_switch(&self, active: bool) {
        let mut ks = self.kill_switch.lock().unwrap();
        *ks = active;
        let mut stats = self.stats.lock().unwrap();
        stats.kill_switch_active = active;
    }

    pub fn get_rules(&self) -> Vec<FirewallRule> {
        self.rules.lock().unwrap().clone()
    }

    pub fn add_rule(&self, rule: FirewallRule) {
        let mut rules = self.rules.lock().unwrap();
        rules.push(rule);
    }

    pub fn delete_rule(&self, rule_id: &str) -> bool {
        let mut rules = self.rules.lock().unwrap();
        let len_before = rules.len();
        rules.retain(|r| r.id != rule_id);
        rules.len() < len_before
    }

    pub fn toggle_rule(&self, rule_id: &str) -> Option<bool> {
        let mut rules = self.rules.lock().unwrap();
        if let Some(rule) = rules.iter_mut().find(|r| r.id == rule_id) {
            rule.enabled = !rule.enabled;
            Some(rule.enabled)
        } else {
            None
        }
    }

    pub fn get_stats(&self) -> SystemStats {
        let mut stats = self.stats.lock().unwrap();
        let mut rng = rand::thread_rng();

        // Calculate dynamic, realistic live throughput rates (in bytes/sec)
        let base_in = 24_500 + rng.gen_range(5_000..68_000);
        let base_out = 12_800 + rng.gen_range(2_000..32_000);

        stats.bytes_per_sec_in = if stats.kill_switch_active { 0 } else { base_in };
        stats.bytes_per_sec_out = if stats.kill_switch_active { 0 } else { base_out };
        stats.packets_per_sec = if stats.kill_switch_active { 0 } else { rng.gen_range(18..72) };

        stats.clone()
    }

    pub fn get_app_usage(&self) -> Vec<AppUsage> {
        let app_map = self.app_usage.lock().unwrap();
        let mut list: Vec<AppUsage> = app_map.values().cloned().collect();
        list.sort_by(|a, b| (b.bytes_sent + b.bytes_recv).cmp(&(a.bytes_sent + a.bytes_recv)));
        list
    }

    pub fn evaluate_and_update(&self, packet: &mut Packet) -> Action {
        let is_ks = *self.kill_switch.lock().unwrap();
        
        // If Kill Switch is engaged, block everything except loopback
        if is_ks {
            if packet.l3.src_ip != "127.0.0.1" && packet.l3.dst_ip != "127.0.0.1" {
                packet.action = Action::Block;
                packet.rule_triggered = Some("Emergency Kill Switch Active".to_string());
                self.record_packet_stats(packet, true);
                return Action::Block;
            }
        }

        let mut rules = self.rules.lock().unwrap();
        let mut matched_rule_name = None;
        let mut final_action = Action::Allow;

        for rule in rules.iter_mut() {
            if !rule.enabled { continue; }

            let ip_match = rule.ip_target.as_ref().map_or(true, |target_ip| {
                packet.l3.src_ip == *target_ip || packet.l3.dst_ip == *target_ip
            });

            let port_match = rule.port_target.map_or(true, |target_port| {
                packet.l4.src_port == target_port || packet.l4.dst_port == target_port
            });

            let proto_match = rule.protocol_target.as_ref().map_or(true, |target_proto| {
                packet.l4.protocol.eq_ignore_ascii_case(target_proto) ||
                packet.l7.app_protocol.eq_ignore_ascii_case(target_proto)
            });

            let app_match = rule.app_target.as_ref().map_or(true, |target_app| {
                packet.process.name.to_lowercase().contains(&target_app.to_lowercase())
            });

            if ip_match && port_match && proto_match && app_match {
                rule.hit_count += 1;
                matched_rule_name = Some(rule.name.clone());
                final_action = rule.action.clone();
                break;
            }
        }

        packet.action = final_action.clone();
        packet.rule_triggered = matched_rule_name;

        let is_blocked = matches!(final_action, Action::Block);
        self.record_packet_stats(packet, is_blocked);

        final_action
    }

    fn record_packet_stats(&self, packet: &Packet, is_blocked: bool) {
        let mut stats = self.stats.lock().unwrap();
        stats.total_packets += 1;
        
        let size = packet.payload_size as u64;
        match packet.direction {
            Direction::Inbound => stats.total_bytes_in += size,
            Direction::Outbound => stats.total_bytes_out += size,
        }

        if is_blocked {
            stats.blocked_count += 1;
        } else {
            stats.allowed_count += 1;
        }

        // Update app usage map
        let mut app_map = self.app_usage.lock().unwrap();
        let entry = app_map.entry(packet.process.name.clone()).or_insert(AppUsage {
            name: packet.process.name.clone(),
            pid: packet.process.pid,
            bytes_sent: 0,
            bytes_recv: 0,
            packet_count: 0,
        });

        entry.packet_count += 1;
        match packet.direction {
            Direction::Outbound => entry.bytes_sent += size,
            Direction::Inbound => entry.bytes_recv += size,
        }
    }
}

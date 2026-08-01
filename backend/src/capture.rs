use std::sync::Arc;
use std::time::Duration;
use chrono::Utc;
use rand::Rng;
use tokio::sync::broadcast;
use crate::firewall::FirewallEngine;
use crate::models::{Action, Direction, Packet};
use crate::parser::PacketParser;
use crate::process::ProcessResolver;

pub struct CaptureEngine {
    firewall: Arc<FirewallEngine>,
    process_resolver: Arc<ProcessResolver>,
    tx: broadcast::Sender<Packet>,
}

impl CaptureEngine {
    pub fn new(
        firewall: Arc<FirewallEngine>,
        process_resolver: Arc<ProcessResolver>,
        tx: broadcast::Sender<Packet>,
    ) -> Self {
        Self {
            firewall,
            process_resolver,
            tx,
        }
    }

    pub fn start(&self) {
        let firewall = Arc::clone(&self.firewall);
        let process_resolver = Arc::clone(&self.process_resolver);
        let tx = self.tx.clone();

        tokio::spawn(async move {
            let mut packet_counter: u64 = 1000;

            let sample_destinations = vec![
                ("142.250.190.46", 443, "HTTPS", "google.com", "chrome.exe"),
                ("104.16.249.249", 443, "HTTPS", "cloudflare.com", "chrome.exe"),
                ("162.159.135.234", 443, "HTTPS", "discord.com", "Discord.exe"),
                ("140.82.121.4", 443, "HTTPS", "github.com", "git.exe"),
                ("8.8.8.8", 53, "DNS", "dns.google", "svchost.exe"),
                ("1.1.1.1", 53, "DNS", "one.one.one.one", "svchost.exe"),
                ("185.220.101.5", 80, "HTTP", "malicious-host.net", "unknown_proc.exe"),
                ("192.168.1.100", 8080, "HTTP", "localhost:8080", "cargo.exe"),
                ("13.107.42.14", 443, "HTTPS", "telemetry.microsoft.com", "SearchHost.exe"),
            ];

            let sample_payloads = vec![
                b"GET /api/v1/telemetry HTTP/1.1\r\nHost: telemetry.microsoft.com\r\nUser-Agent: Mozilla/5.0\r\n\r\n".as_slice(),
                b"POST /ws/stream HTTP/1.1\r\nHost: localhost:8080\r\nConnection: Upgrade\r\n\r\n".as_slice(),
                b"\x16\x03\x03\x00\x2f\x01\x00\x00\x2b\x03\x03\x5f\xa2\x10\x99\x20\x30\x40".as_slice(),
                b"\x00\x01\x01\x00\x00\x01\x00\x00\x00\x00\x00\x00\x06google\x03com\x00\x00\x01\x00\x01".as_slice(),
            ];

            loop {
                let sleep_millis = {
                    let mut rng = rand::thread_rng();
                    rng.gen_range(150..600)
                };
                tokio::time::sleep(Duration::from_millis(sleep_millis)).await;

                let mut rng = rand::thread_rng();
                packet_counter += 1;
                let dest_idx = rng.gen_range(0..sample_destinations.len());
                let (dst_ip, dst_port, proto, host, app_hint) = sample_destinations[dest_idx];

                let is_inbound = rng.gen_bool(0.4);
                let (src_ip, src_port, direction) = if is_inbound {
                    (dst_ip, dst_port, Direction::Inbound)
                } else {
                    ("192.168.1.42", rng.gen_range(49152..65535), Direction::Outbound)
                };

                let actual_dst_ip = if is_inbound { "192.168.1.42" } else { dst_ip };
                let actual_dst_port = if is_inbound { rng.gen_range(49152..65535) } else { dst_port };

                let payload_bytes = sample_payloads[rng.gen_range(0..sample_payloads.len())];

                // Parse layers L2 - L7
                let l2 = PacketParser::parse_l2(&[]);
                let l3 = PacketParser::parse_l3(&[], src_ip, actual_dst_ip);
                let l4 = PacketParser::parse_l4(payload_bytes, proto, src_port, actual_dst_port);
                let mut l7 = PacketParser::parse_l7(payload_bytes, src_port, actual_dst_port);
                
                if l7.host.is_none() {
                    l7.host = Some(host.to_string());
                }

                let proc_info = process_resolver.resolve(if is_inbound { actual_dst_port } else { src_port }, Some(app_hint));

                let hex = PacketParser::to_hex_string(payload_bytes);
                let ascii = PacketParser::to_ascii_string(payload_bytes);

                let mut packet = Packet {
                    id: format!("pkt-{}", packet_counter),
                    timestamp: Utc::now().to_rfc3339(),
                    direction,
                    action: Action::Allow,
                    rule_triggered: None,
                    l2,
                    l3,
                    l4,
                    l7,
                    process: proc_info,
                    payload_size: payload_bytes.len(),
                    hex_payload: hex,
                    ascii_payload: ascii,
                };

                // Evaluate firewall rules
                firewall.evaluate_and_update(&mut packet);

                // Broadcast packet to WebSocket clients
                let _ = tx.send(packet);
            }
        });
    }
}

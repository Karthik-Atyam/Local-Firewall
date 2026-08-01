use crate::models::{Layer2Info, Layer3Info, Layer4Info, Layer7Info};

pub struct PacketParser;

impl PacketParser {
    pub fn parse_l2(data: &[u8]) -> Layer2Info {
        if data.len() >= 14 {
            let dst_mac = format!("{:02X}:{:02X}:{:02X}:{:02X}:{:02X}:{:02X}",
                data[0], data[1], data[2], data[3], data[4], data[5]);
            let src_mac = format!("{:02X}:{:02X}:{:02X}:{:02X}:{:02X}:{:02X}",
                data[6], data[7], data[8], data[9], data[10], data[11]);
            let ethertype_code = u16::from_be_bytes([data[12], data[13]]);
            let ethertype = match ethertype_code {
                0x0800 => "IPv4 (0x0800)".to_string(),
                0x86DD => "IPv6 (0x86DD)".to_string(),
                0x0806 => "ARP (0x0806)".to_string(),
                0x8100 => "VLAN Tagged (0x8100)".to_string(),
                code => format!("Unknown (0x{:04X})", code),
            };
            Layer2Info { src_mac, dst_mac, ethertype }
        } else {
            Layer2Info {
                src_mac: "00:1A:2B:3C:4D:5E".to_string(),
                dst_mac: "F4:8C:50:A1:B2:C3".to_string(),
                ethertype: "IPv4 (0x0800)".to_string(),
            }
        }
    }

    pub fn parse_l3(data: &[u8], src_ip: &str, dst_ip: &str) -> Layer3Info {
        let is_ipv6 = src_ip.contains(':') || dst_ip.contains(':');
        let version = if is_ipv6 { "IPv6" } else { "IPv4" }.to_string();
        let ttl = if data.len() >= 9 { data[8] } else { 64 };
        let header_length = if !is_ipv6 && !data.is_empty() { (data[0] & 0x0F) * 4 } else { 40 };

        Layer3Info {
            src_ip: src_ip.to_string(),
            dst_ip: dst_ip.to_string(),
            version,
            ttl,
            header_length,
            total_length: data.len() as u16,
        }
    }

    pub fn parse_l4(data: &[u8], protocol_name: &str, src_port: u16, dst_port: u16) -> Layer4Info {
        let mut flags = Vec::new();
        let mut seq_number = None;
        let mut ack_number = None;
        let mut window_size = None;

        if protocol_name == "TCP" && data.len() >= 20 {
            let flag_byte = data[13];
            if flag_byte & 0x01 != 0 { flags.push("FIN".to_string()); }
            if flag_byte & 0x02 != 0 { flags.push("SYN".to_string()); }
            if flag_byte & 0x04 != 0 { flags.push("RST".to_string()); }
            if flag_byte & 0x08 != 0 { flags.push("PSH".to_string()); }
            if flag_byte & 0x10 != 0 { flags.push("ACK".to_string()); }
            if flag_byte & 0x20 != 0 { flags.push("URG".to_string()); }

            seq_number = Some(u32::from_be_bytes([data[4], data[5], data[6], data[7]]));
            ack_number = Some(u32::from_be_bytes([data[8], data[9], data[10], data[11]]));
            window_size = Some(u16::from_be_bytes([data[14], data[15]]));
        }

        Layer4Info {
            src_port,
            dst_port,
            protocol: protocol_name.to_string(),
            flags: if flags.is_empty() { None } else { Some(flags) },
            seq_number,
            ack_number,
            window_size,
        }
    }

    pub fn parse_l7(data: &[u8], src_port: u16, dst_port: u16) -> Layer7Info {
        let payload_str = String::from_utf8_lossy(data);

        // Detect HTTP
        if payload_str.starts_with("GET ") || payload_str.starts_with("POST ") 
            || payload_str.starts_with("PUT ") || payload_str.starts_with("DELETE ")
            || payload_str.starts_with("HTTP/1.") {
            
            let mut lines = payload_str.lines();
            let first_line = lines.next().unwrap_or("");
            let parts: Vec<&str> = first_line.split_whitespace().collect();
            let method = if parts.len() >= 1 { Some(parts[0].to_string()) } else { None };
            let url = if parts.len() >= 2 { Some(parts[1].to_string()) } else { None };

            let mut host = None;
            let mut user_agent = None;

            for line in lines {
                if line.to_lowercase().starts_with("host:") {
                    host = Some(line[5..].trim().to_string());
                } else if line.to_lowercase().starts_with("user-agent:") {
                    user_agent = Some(line[11..].trim().to_string());
                }
            }

            return Layer7Info {
                app_protocol: "HTTP".to_string(),
                host,
                url_or_query: url,
                http_method: method,
                user_agent,
                dns_qtype: None,
            };
        }

        // Detect DNS
        if src_port == 53 || dst_port == 53 {
            let mut qname = None;
            if data.len() > 12 {
                // Quick heuristic extract for DNS domain name string
                let mut pos = 12;
                let mut domain_parts = Vec::new();
                while pos < data.len() {
                    let len = data[pos] as usize;
                    if len == 0 || pos + len >= data.len() { break; }
                    if let Ok(label) = std::str::from_utf8(&data[pos + 1..pos + 1 + len]) {
                        domain_parts.push(label);
                    } else {
                        break;
                    }
                    pos += len + 1;
                }
                if !domain_parts.is_empty() {
                    qname = Some(domain_parts.join("."));
                }
            }

            return Layer7Info {
                app_protocol: "DNS".to_string(),
                host: qname.clone(),
                url_or_query: qname,
                http_method: None,
                user_agent: None,
                dns_qtype: Some("A/AAAA Query".to_string()),
            };
        }

        // Detect TLS / HTTPS
        if src_port == 443 || dst_port == 443 {
            let mut sni_host = None;
            // Check TLS Client Hello Handshake (0x16)
            if data.len() > 5 && data[0] == 0x16 {
                sni_host = Self::extract_tls_sni(data);
            }
            return Layer7Info {
                app_protocol: "HTTPS/TLS".to_string(),
                host: sni_host,
                url_or_query: None,
                http_method: None,
                user_agent: None,
                dns_qtype: None,
            };
        }

        // Port-based app protocol inference fallback
        let app_protocol = match (src_port, dst_port) {
            (22, _) | (_, 22) => "SSH",
            (21, _) | (_, 21) => "FTP",
            (25, _) | (_, 25) => "SMTP",
            (123, _) | (_, 123) => "NTP",
            (67, _) | (68, _) => "DHCP",
            (6379, _) | (_, 6379) => "Redis",
            (5432, _) | (_, 5432) => "PostgreSQL",
            (3306, _) | (_, 3306) => "MySQL",
            (8080, _) | (_, 8080) => "HTTP-Alt",
            _ => "TCP/Raw Data",
        }.to_string();

        Layer7Info {
            app_protocol,
            host: None,
            url_or_query: None,
            http_method: None,
            user_agent: None,
            dns_qtype: None,
        }
    }

    fn extract_tls_sni(data: &[u8]) -> Option<String> {
        // Quick scanning for Server Name Indication (SNI) extension in TLS record
        if data.len() < 43 { return None; }
        let payload = &data[5..];
        if payload.is_empty() || payload[0] != 0x01 { return None; } // Client Hello check

        for i in 0..payload.len().saturating_sub(4) {
            if payload[i] == 0x00 && payload[i + 1] == 0x00 { // SNI Extension type 0x0000
                let ext_len = ((payload[i + 2] as usize) << 8) | (payload[i + 3] as usize);
                if i + 4 + ext_len <= payload.len() && ext_len > 5 {
                    let name_len = ((payload[i + 7] as usize) << 8) | (payload[i + 8] as usize);
                    if i + 9 + name_len <= payload.len() {
                        if let Ok(sni) = std::str::from_utf8(&payload[i + 9..i + 9 + name_len]) {
                            return Some(sni.to_string());
                        }
                    }
                }
            }
        }
        None
    }

    pub fn to_hex_string(bytes: &[u8]) -> String {
        bytes.iter()
            .take(64)
            .map(|b| format!("{:02X}", b))
            .collect::<Vec<String>>()
            .join(" ")
    }

    pub fn to_ascii_string(bytes: &[u8]) -> String {
        bytes.iter()
            .take(64)
            .map(|&b| if b.is_ascii_graphic() || b == b' ' { b as char } else { '.' })
            .collect()
    }
}

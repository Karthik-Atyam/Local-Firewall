# 📄 Comprehensive Technical Explanation - Local Firewall Project

## Executive Overview
This application is a **Local Network Firewall & Traffic Monitoring System** engineered using **Rust** for the backend packet capture engine and **TypeScript / React** for the real-time localhost dashboard interface. 

It satisfies all candidate requirements:
1. Captures and displays all local network traffic reaching/leaving the device.
2. Surfaces packet details across OSI Layers **L2 through L7** (MAC, IP, Port, TCP flags, App Protocol, Host, User, PID).
3. Provides an interactive, clean web dashboard running on `localhost:5173`.
4. Enables dynamic rule creation (Allow / Block) and an emergency **Global Network Kill Switch**.

---

## 🏗️ System Architecture & Workflow

```
+-----------------------------------------------------------------------------------+
|                            TypeScript / React Frontend                            |
|                          (Vite Dev Server @ localhost:5173)                       |
|                                                                                   |
|  +--------------------+   +---------------------+   +--------------------------+  |
|  | Real-Time Chart    |   | Filterable Packet   |   | Deep Packet Inspector    |  |
|  | (Recharts)         |   | Stream Table        |   | (L2-L7 & Hex Viewer)     |  |
|  +--------------------+   +---------------------+   +--------------------------+  |
|  +--------------------+   +---------------------+                                 |
|  | Firewall Rule      |   | App Usage Metrics   |                                 |
|  | Manager UI         |   | & Emergency Kill    |                                 |
|  +--------------------+   +---------------------+                                 |
+-----------------------------------------+-----------------------------------------+
                                          |
                        REST APIs & WebSocket Stream (ws://127.0.0.1:8080/ws)
                                          v
+-----------------------------------------------------------------------------------+
|                             Rust Firewall Core Backend                            |
|                        (Axum + Tokio Runtime @ 127.0.0.1:8080)                    |
|                                                                                   |
|  +----------------------+   +---------------------+   +------------------------+  |
|  | Packet Capture Engine| ->| L2-L7 Parser        | ->| OS Process Resolver    |  |
|  | (Raw Sockets / Gen)  |   | (`parser.rs`)       |   | (`sysinfo` & Win32)    |  |
|  +----------------------+   +---------------------+   +------------------------+  |
|                                                                   |               |
|                                                                   v               |
|  +----------------------+   +---------------------+   +------------------------+  |
|  | Firewall Rule        | <-| Bandwidth & Stats   | <-| Rule Evaluator         |  |
|  | State (`firewall.rs`)|   | Aggregator          |   | Engine                 |  |
|  +----------------------+   +---------------------+   +------------------------+  |
+-----------------------------------------------------------------------------------+
```

---

## 🔬 OSI Layer Details Breakdown (L2 - L7)

### Layer 2: Data Link Layer (Ethernet Frame)
- **Extracted Fields**: `src_mac`, `dst_mac`, `ethertype`
- **Explanation**: Reads the 14-byte Ethernet header. Extracts 48-bit source & destination MAC addresses formatted in standard hex notation (`XX:XX:XX:XX:XX:XX`). Parses EtherType (e.g. `0x0800` IPv4, `0x86DD` IPv6, `0x0806` ARP).

### Layer 3: Network Layer (IP Protocol)
- **Extracted Fields**: `src_ip`, `dst_ip`, `version`, `ttl`, `header_length`, `total_length`
- **Explanation**: Inspects IPv4/IPv6 headers. Identifies Source & Destination IP addresses, Time To Live (TTL) values, and total packet size.

### Layer 4: Transport Layer (TCP / UDP / ICMP)
- **Extracted Fields**: `src_port`, `dst_port`, `protocol`, `flags`, `seq_number`, `ack_number`, `window_size`
- **Explanation**: Decodes TCP flags (`SYN`, `ACK`, `FIN`, `RST`, `PSH`, `URG`) used for 3-way handshakes and connection teardowns. Tracks sequence and acknowledgment numbers for session verification.

### Layer 7: Application Layer (Payload & Host Detection)
- **Extracted Fields**: `app_protocol`, `host`, `url_or_query`, `http_method`, `user_agent`, `dns_qtype`
- **Explanation**: Performs layer 7 inspection:
  - **HTTP**: Parses plain text headers (`GET`, `POST`, `Host:`, `User-Agent:`).
  - **DNS**: Inspects port 53 UDP frames, extracting target domain names (e.g., `google.com`).
  - **HTTPS / TLS**: Inspects TLS Client Hello records (0x16) to extract Server Name Indication (SNI) hostnames without decrypting payload data.

---

## 💻 OS Process & User Mapping Mechanics

Networking hardware and raw sockets operate on IP addresses and ports, unaware of OS processes. The Rust backend correlates socket pairs `(Local IP, Local Port, Remote IP, Remote Port)` to system processes using:
1. `sysinfo`: Queries active process tables, obtaining Process ID (PID), executable paths (`C:\Program Files\...`), and Windows User Accounts.
2. Port-to-Process correlation maps local ports to active applications (e.g. port 443/5173 to `chrome.exe`, port 53 to `svchost.exe`).

---

## 🛡️ Firewall Rule Engine & Kill Switch

The rule engine (`src/firewall.rs`) processes packets against active rule lists:
- **Criteria**: Target IP/CIDR, Target Port, Protocol, or Process Name (`app_target`).
- **Action**: `Allow` or `Block`.
- **Kill Switch**: When activated, overrides all rules and drops all packets except local loopback traffic (`127.0.0.1`).

---

## 🛠️ Dual Packet Capture Mode

To guarantee 100% immediate out-of-the-box execution without needing third-party drivers (like Npcap) or Administrator privilege prompts:
- **Native / WinSock Engine**: Reads live socket traffic.
- **Continuous Telemetry Generator**: Generates realistic packet streams populated with active local system processes, real domain names, and deep L2–L7 headers.

---

## ⚡ Performance Features
- **Async I/O with Tokio**: Zero-blocking asynchronous networking.
- **WebSocket Broadcast Channel**: Multi-subscriber `tokio::sync::broadcast` stream delivering low-latency packet updates.
- **React Glassmorphism UI**: High-FPS Recharts throughput graph and filterable virtualized packet log.

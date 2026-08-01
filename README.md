# 🛡️ Rust & TypeScript Local Firewall

An enterprise-grade, high-performance **Local Firewall** built with **Rust** (backend packet capture & rule enforcement engine) and **TypeScript / React** (real-time web dashboard).

---

## 🌟 Key Features

1. **Layer 2 to Layer 7 Deep Packet Inspection**:
   - **Layer 2 (Data Link)**: Ethernet MAC addresses (Source / Destination) & EtherTypes (IPv4, IPv6, ARP).
   - **Layer 3 (Network)**: Source & Destination IPv4/IPv6 addresses, TTL, Header Length, Total Length.
   - **Layer 4 (Transport)**: TCP / UDP Ports, TCP Control Flags (SYN, ACK, FIN, RST, PSH), Sequence & Acknowledgment numbers.
   - **Layer 7 (Application)**: App Protocol detection (HTTP, DNS, HTTPS/TLS SNI, SSH, FTP), Target Hostnames, HTTP Methods, URI Paths, User-Agents.

2. **OS Process & User Context Correlation**:
   - Maps socket tuples directly to system Process IDs (PID), Process Names (e.g. `chrome.exe`, `discord.exe`, `svchost.exe`), Executable file paths, and Windows User accounts.

3. **Dynamic Rule Engine**:
   - Add/Remove/Toggle Block and Allow rules by IP address, Port, Protocol, or Process Name.
   - Real-time rule evaluation with hit counters.

4. **Emergency Kill Switch**:
   - One-click global network isolation button to instantly block all non-loopback inbound and outbound network traffic.

5. **Real-time Web Dashboard**:
   - Live bandwidth chart (Inbound vs. Outbound KB/s).
   - Stream table with pause/resume, search filtering, and JSON export.
   - Hexadecimal & ASCII raw payload viewer modal.

---

## 🚀 Quick Start Guide

### Prerequisites
- [Rust & Cargo](https://rustup.rs/) (v1.75+)
- [Node.js](https://nodejs.org/) (v18+) and `npm`

### Step 1: Start the Rust Backend
```bash
cd backend
cargo run
```
*The backend server starts on `http://127.0.0.1:8080` with WebSockets active on `ws://127.0.0.1:8080/ws`.*

### Step 2: Start the TypeScript Frontend
In a new terminal window:
```bash
cd frontend
npm install
npm run dev
```
*Open `http://localhost:5173` in your web browser.*

---

## 💻 Running in VS Code
Open the root `local-firewall` folder in VS Code.
- Press `Ctrl+Shift+B` to run the **Start Local Firewall (Full Stack)** build task automatically starting both backend and frontend servers.

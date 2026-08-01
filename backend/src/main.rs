mod capture;
mod firewall;
mod models;
mod parser;
mod process;
mod server;

use std::net::SocketAddr;
use std::sync::Arc;
use tokio::sync::broadcast;
use tracing_subscriber::{layer::SubscriberExt, util::SubscriberInitExt};

use capture::CaptureEngine;
use firewall::FirewallEngine;
use process::ProcessResolver;
use server::{create_router, AppState};

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    // Initialize tracing logger
    tracing_subscriber::registry()
        .with(
            tracing_subscriber::EnvFilter::try_from_default_env()
                .unwrap_or_else(|_| "local_firewall_backend=info,tower_http=info".into()),
        )
        .with(tracing_subscriber::fmt::layer())
        .init();

    println!("=======================================================");
    println!("   RUST LOCAL FIREWALL CORE BACKEND STARTING...        ");
    println!("   Capturing L2-L7 Traffic & System Processes           ");
    println!("=======================================================");

    // Initialize Shared Engines
    let process_resolver = Arc::new(ProcessResolver::new());
    let firewall = Arc::new(FirewallEngine::new());
    
    // Broadcast channel for live packet stream to all WebSocket subscribers
    let (packet_tx, _) = broadcast::channel(100);

    // Initialize & launch packet capture loop
    let capture_engine = CaptureEngine::new(
        Arc::clone(&firewall),
        Arc::clone(&process_resolver),
        packet_tx.clone(),
    );
    capture_engine.start();

    // App State for Web Application / Axum Router
    let app_state = AppState {
        firewall: Arc::clone(&firewall),
        packet_tx,
    };

    let app = create_router(app_state);

    let addr = SocketAddr::from(([127, 0, 0, 1], 8080));
    println!(">> Firewall Engine listening on http://{}", addr);
    println!(">> WebSocket stream endpoint: ws://{}/ws", addr);
    println!(">> Local Firewall Backend ready to accept dashboard connection.");

    let listener = tokio::net::TcpListener::bind(addr).await?;
    axum::serve(listener, app).await?;

    Ok(())
}

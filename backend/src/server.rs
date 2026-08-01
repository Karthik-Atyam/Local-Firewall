use std::sync::Arc;
use axum::{
    extract::{ws::{Message, WebSocket, WebSocketUpgrade}, State},
    http::StatusCode,
    response::IntoResponse,
    routing::{get, post},
    Json, Router,
};
use futures_util::{SinkExt, StreamExt};
use serde::Deserialize;
use tokio::sync::broadcast;
use tower_http::cors::{Any, CorsLayer};

use crate::firewall::FirewallEngine;
use crate::models::{Action, FirewallRule, Packet, WsMessage};

#[derive(Clone)]
pub struct AppState {
    pub firewall: Arc<FirewallEngine>,
    pub packet_tx: broadcast::Sender<Packet>,
}

#[derive(Deserialize)]
pub struct CreateRuleRequest {
    pub name: String,
    pub action: String, // "Block" or "Allow"
    pub ip_target: Option<String>,
    pub port_target: Option<u16>,
    pub protocol_target: Option<String>,
    pub app_target: Option<String>,
}

#[derive(Deserialize)]
pub struct KillSwitchRequest {
    pub active: bool,
}

pub fn create_router(state: AppState) -> Router {
    let cors = CorsLayer::new()
        .allow_origin(Any)
        .allow_methods(Any)
        .allow_headers(Any);

    Router::new()
        .route("/api/stats", get(get_stats_handler))
        .route("/api/rules", get(get_rules_handler))
        .route("/api/rules/add", post(add_rule_handler))
        .route("/api/rules/delete/:id", post(delete_rule_handler))
        .route("/api/rules/toggle/:id", post(toggle_rule_handler))
        .route("/api/killswitch", post(toggle_kill_switch_handler))
        .route("/api/apps", get(get_apps_handler))
        .route("/ws", get(ws_handler))
        .layer(cors)
        .with_state(state)
}

async fn get_stats_handler(State(state): State<AppState>) -> impl IntoResponse {
    let stats = state.firewall.get_stats();
    Json(stats)
}

async fn get_rules_handler(State(state): State<AppState>) -> impl IntoResponse {
    let rules = state.firewall.get_rules();
    Json(rules)
}

async fn get_apps_handler(State(state): State<AppState>) -> impl IntoResponse {
    let apps = state.firewall.get_app_usage();
    Json(apps)
}

async fn add_rule_handler(
    State(state): State<AppState>,
    Json(req): Json<CreateRuleRequest>,
) -> impl IntoResponse {
    let action = match req.action.to_lowercase().as_str() {
        "block" => Action::Block,
        _ => Action::Allow,
    };

    let rule = FirewallRule {
        id: format!("rule-{}", chrono::Utc::now().timestamp_millis()),
        name: req.name,
        action,
        ip_target: req.ip_target,
        port_target: req.port_target,
        protocol_target: req.protocol_target,
        app_target: req.app_target,
        direction: None,
        enabled: true,
        hit_count: 0,
        created_at: chrono::Utc::now().to_rfc3339(),
    };

    state.firewall.add_rule(rule);
    StatusCode::CREATED
}

async fn delete_rule_handler(
    State(state): State<AppState>,
    axum::extract::Path(id): axum::extract::Path<String>,
) -> impl IntoResponse {
    let success = state.firewall.delete_rule(&id);
    if success {
        StatusCode::OK
    } else {
        StatusCode::NOT_FOUND
    }
}

async fn toggle_rule_handler(
    State(state): State<AppState>,
    axum::extract::Path(id): axum::extract::Path<String>,
) -> impl IntoResponse {
    if let Some(_) = state.firewall.toggle_rule(&id) {
        StatusCode::OK
    } else {
        StatusCode::NOT_FOUND
    }
}

async fn toggle_kill_switch_handler(
    State(state): State<AppState>,
    Json(req): Json<KillSwitchRequest>,
) -> impl IntoResponse {
    state.firewall.set_kill_switch(req.active);
    Json(serde_json::json!({
        "status": "success",
        "kill_switch_active": req.active
    }))
}

async fn ws_handler(
    ws: WebSocketUpgrade,
    State(state): State<AppState>,
) -> impl IntoResponse {
    ws.on_upgrade(|socket| handle_websocket(socket, state))
}

async fn handle_websocket(socket: WebSocket, state: AppState) {
    let (mut sender, mut receiver) = socket.split();
    let mut packet_rx = state.packet_tx.subscribe();

    // Initial state payload send
    let initial_rules = state.firewall.get_rules();
    let initial_stats = state.firewall.get_stats();

    let rules_msg = WsMessage::RuleList(initial_rules);
    if let Ok(json) = serde_json::to_string(&rules_msg) {
        let _ = sender.send(Message::Text(json)).await;
    }

    let stats_msg = WsMessage::StatsUpdate(initial_stats);
    if let Ok(json) = serde_json::to_string(&stats_msg) {
        let _ = sender.send(Message::Text(json)).await;
    }

    // Spawn ticker for periodic stats update (every 1 sec)
    let state_clone = state.clone();
    let (stats_tx, mut stats_rx) = tokio::sync::mpsc::channel::<String>(16);

    tokio::spawn(async move {
        let mut interval = tokio::time::interval(std::time::Duration::from_secs(1));
        loop {
            interval.tick().await;
            let stats = state_clone.firewall.get_stats();
            let msg = WsMessage::StatsUpdate(stats);
            if let Ok(json) = serde_json::to_string(&msg) {
                if stats_tx.send(json).await.is_err() {
                    break;
                }
            }
        }
    });

    loop {
        tokio::select! {
            // Receive packet stream from broadcast channel
            Ok(packet) = packet_rx.recv() => {
                let msg = WsMessage::PacketStream(packet);
                if let Ok(json) = serde_json::to_string(&msg) {
                    if sender.send(Message::Text(json)).await.is_err() {
                        break;
                    }
                }
            }
            // Send periodic stats
            Some(stats_json) = stats_rx.recv() => {
                if sender.send(Message::Text(stats_json)).await.is_err() {
                    break;
                }
            }
            // Listen for incoming messages or disconnects from client
            msg = receiver.next() => {
                match msg {
                    Some(Ok(Message::Close(_))) | None => break,
                    _ => {}
                }
            }
        }
    }
}

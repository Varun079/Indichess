import { Client } from '@stomp/stompjs';

class WebSocketService {
    constructor() {
        this.client = null;
        this.connectedCallbacks = [];
    }

    connect(onConnectCallback, onDisconnectCallback) {
        // If already connected, trigger callback immediately
        if (this.client && this.client.connected) {
            if (onConnectCallback) onConnectCallback();
            return;
        }

        // If connection is in progress, just queue the callback
        if (this.client && this.client.active) {
            if (onConnectCallback) this.connectedCallbacks.push(onConnectCallback);
            return;
        }

        if (onConnectCallback) this.connectedCallbacks.push(onConnectCallback);

        const token = localStorage.getItem("token");
        const brokerURL = token
            ? `ws://localhost:9090/ws/websocket?token=${token}`
            : 'ws://localhost:9090/ws/websocket';

        this.client = new Client({
            brokerURL: brokerURL,
            connectHeaders: {
                Authorization: `Bearer ${token}`
            },
            reconnectDelay: 5000, // Enable auto-reconnect
            onConnect: () => {
                console.log('Connected to WebSocket');

                // Execute all queued callbacks
                while (this.connectedCallbacks.length > 0) {
                    const cb = this.connectedCallbacks.shift();
                    try { cb(); } catch (e) { console.error(e); }
                }

                this.client.subscribe('/topic/matches', (message) => {
                    // Handle general matches if needed
                });
            },
            onStompError: (frame) => {
                console.error('Broker reported error: ' + frame.headers['message']);
                console.error('Additional details: ' + frame.body);
                if (onDisconnectCallback) onDisconnectCallback();
            },
            onWebSocketError: (event) => {
                console.error('WebSocket error detected:', event);
                if (onDisconnectCallback) onDisconnectCallback();
            },
            onWebSocketClose: () => {
                console.log("WebSocket connection closed");
                if (onDisconnectCallback) onDisconnectCallback();
            }
        });

        this.client.activate();
    }

    isConnected() {
        return this.client && this.client.connected;
    }

    joinLobby(username) {
        if (this.client && this.client.connected) {
            this.client.publish({
                destination: '/app/lobby/join',
                body: JSON.stringify({ username: username })
            });
        } else {
            throw new Error("WebSocket is not connected.");
        }
    }

    leaveLobby(username) {
        if (this.client && this.client.connected) {
            this.client.publish({
                destination: '/app/lobby/leave',
                body: JSON.stringify({ username: username })
            });
        }
    }

    subscribeToGameStart(username, onGameStarted) {
        if (this.client) {
            // Check connection status
            if (this.client.connected) {
                console.log(`Subscribing to /topic/game/${username}`);
                return this.client.subscribe(`/topic/game/${username}`, (message) => {
                    if (message.body) {
                        onGameStarted(JSON.parse(message.body));
                    }
                });
            } else {
                console.warn("Client not connected, cannot subscribe to game start");
                // Retry logic could go here, or handled by caller
            }
        }
        return null; // Return null if not connected or client doesn't exist
    }

    subscribeToAllMatches(onMatchUpdated) {
        if (this.client && this.client.connected) {
            this.client.subscribe('/topic/matches', (message) => {
                if (message.body) {
                    onMatchUpdated(JSON.parse(message.body));
                }
            });
        }
    }

    subscribeToGameMoves(matchId, onMoveReceived) {
        if (this.client && this.client.connected) {
            console.log(`Subscribing to /topic/game/${matchId}`);
            return this.client.subscribe(`/topic/game/${matchId}`, (message) => {
                if (message.body) {
                    onMoveReceived(JSON.parse(message.body));
                }
            });
        }
        return null;
    }

    makeMove(matchId, moveData) {
        if (this.client && this.client.connected) {
            // Convert moveFrom/moveTo to UCI format for backend
            const moveUci = moveData.moveFrom + moveData.moveTo;

            // Send with both UCI format (for backend) and original data (for reference)
            const payload = {
                matchId: matchId,
                moveUci: moveUci,
                playerId: moveData.playerId || null,
                // Keep original for potential debugging
                moveFrom: moveData.moveFrom,
                moveTo: moveData.moveTo
            };

            console.log("Sending move to backend:", payload);

            this.client.publish({
                destination: `/app/game/${matchId}/move`,
                body: JSON.stringify(payload)
            });
        }
    }

    offerDraw(matchId, username) {
        if (this.client && this.client.connected) {
            this.client.publish({
                destination: `/app/game/draw/${matchId}`,
                body: JSON.stringify({ action: 'OFFER_DRAW', sender: username })
            });
        }
    }

    acceptDraw(matchId, username) {
        if (this.client && this.client.connected) {
            this.client.publish({
                destination: `/app/game/draw/${matchId}`,
                body: JSON.stringify({ action: 'ACCEPT_DRAW', sender: username })
            });
        }
    }

    resign(matchId, username) {
        if (this.client && this.client.connected) {
            this.client.publish({
                destination: `/app/game/resign/${matchId}`,
                body: JSON.stringify({ action: 'RESIGN', sender: username })
            });
        }
    }

    subscribeToDrawEvents(matchId, onDrawEvent) {
        if (this.client && this.client.connected) {
            return this.client.subscribe(`/topic/game/draw/${matchId}`, (message) => {
                if (message.body) {
                    onDrawEvent(JSON.parse(message.body));
                }
            });
        }
        return null;
    }

    // Chat functionality
    sendChatMessage(matchId, sender, text) {
        if (this.client && this.client.connected) {
            this.client.publish({
                destination: `/app/game/chat/${matchId}`,
                body: JSON.stringify({ sender, text, timestamp: new Date().toISOString() })
            });
        }
    }

    subscribeToChat(matchId, onChatMessage) {
        if (this.client && this.client.connected) {
            console.log(`Subscribing to /topic/game/chat/${matchId}`);
            return this.client.subscribe(`/topic/game/chat/${matchId}`, (message) => {
                if (message.body) {
                    onChatMessage(JSON.parse(message.body));
                }
            });
        }
        return null;
    }

    // Fetch existing moves (HTTP)
    async fetchGameMoves(matchId) {
        try {
            let token = localStorage.getItem("token");
            if (!token || token === "undefined") {
                console.warn("No valid authentication token found. Cannot fetch game moves.");
                if (token === "undefined") localStorage.removeItem("token");
                return [];
            }
            const response = await fetch(`http://localhost:9090/api/matches/${matchId}/moves`, {
                headers: {
                    "Authorization": `Bearer ${token}`,
                    "Content-Type": "application/json"
                }
            });
            if (response.status === 401 || response.status === 403) {
                console.error("Unauthorized to fetch moves. Please relogin.");
                return [];
            }
            if (response.ok) {
                return await response.json();
            }
            return [];
        } catch (error) {
            console.error("Failed to fetch game moves:", error);
            return [];
        }
    }

    async fetchChatHistory(matchId) {
        try {
            let token = localStorage.getItem("token");
            if (!token || token === "undefined") return [];

            const response = await fetch(`http://localhost:9090/api/matches/${matchId}/chat`, {
                headers: {
                    "Authorization": `Bearer ${token}`,
                    "Content-Type": "application/json"
                }
            });
            if (response.ok) {
                return await response.json();
            }
            return [];
        } catch (error) {
            console.error("Failed to fetch chat history:", error);
            return [];
        }
    }

    disconnect() {
        if (this.client) {
            this.client.deactivate();
        }
    }
}

const webSocketService = new WebSocketService();
export default webSocketService;

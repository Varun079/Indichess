const { Client } = require('@stomp/stompjs');
const WebSocket = require('ws');
const axios = require('axios');

Object.assign(global, { WebSocket });

const API_GATEWAY_WS = 'ws://localhost:9090/ws/websocket';
const AUTH_BASE = 'http://localhost:8082/api/auth';

async function getAuthToken(username, password) {
    try {
        console.log(`Attempting login for ${username}...`);
        const loginRes = await axios.post(`${AUTH_BASE}/login`, { username, password });
        return loginRes.data.token || loginRes.data.accessToken;
    } catch (e) {
        if (e.response && e.response.status === 401) {
            console.log(`Login failed. Attempting register for ${username}...`);
            await axios.post(`${AUTH_BASE}/register`, {
                username,
                password,
                email: `${username}@example.com`,
                roles: ["user"]
            });
            const loginRes = await axios.post(`${AUTH_BASE}/login`, { username, password });
            return loginRes.data.token || loginRes.data.accessToken;
        }
        throw e;
    }
}

function createClient(username, token) {
    return new Promise((resolve, reject) => {
        const client = new Client({
            brokerURL: `${API_GATEWAY_WS}?token=${token}`,
            connectHeaders: { Authorization: `Bearer ${token}` },
            onConnect: () => {
                console.log(`[${username}] Connected`);
                resolve(client);
            },
            onStompError: (frame) => reject(frame)
        });
        client.activate();
    });
}

(async () => {
    try {
        const token1 = await getAuthToken('verify_p1', 'password');
        const token2 = await getAuthToken('verify_p2', 'password');

        const client1 = await createClient('verify_p1', token1);
        const client2 = await createClient('verify_p2', token2);

        let matchId = null;

        // Subscribe to Game Events
        // Subscribe to Game Events
        console.log(`[verify_p1] Subscribing to /topic/game/verify_p1`);
        client1.subscribe('/topic/game/verify_p1', (msg) => {
            console.log(`[verify_p1] Received Game Start Message:`, msg.body);
            const data = JSON.parse(msg.body);
            if (data.status === 'IN_PROGRESS') {
                console.log("[verify_p1] Match Started!", data);
                matchId = data.id || data.matchId; // Robust extraction

                // Subscribe to moves
                console.log(`[verify_p1] Subscribing to move topic: /topic/game/${matchId}`);
                client1.subscribe(`/topic/game/${matchId}`, (moveMsg) => {
                    console.log(`[verify_p1] Received Message on Game Topic:`, moveMsg.body);
                });

                // Send a move (e2e4)
                console.log(`[verify_p1] Sending e2e4 to /app/game/${matchId}/move...`);
                // Wait a bit for subscriptions to sync
                setTimeout(() => {
                    const movePayload = JSON.stringify({
                        matchId: matchId,
                        moveUci: 'e2e4',
                        playerId: 'verify_p1'
                    });
                    console.log("[verify_p1] Payload:", movePayload);
                    client1.publish({
                        destination: `/app/game/${matchId}/move`,
                        body: movePayload
                    });
                }, 1000);
            }
        });

        console.log(`[verify_p2] Subscribing to /topic/game/verify_p2`);
        client2.subscribe('/topic/game/verify_p2', (msg) => {
            console.log(`[verify_p2] Received Game Start Message:`, msg.body);
            const data = JSON.parse(msg.body);
            if (data.status === 'IN_PROGRESS') {
                matchId = data.id || data.matchId;
                console.log("[verify_p2] Match Started!");
                client2.subscribe(`/topic/game/${matchId}`, (moveMsg) => {
                    console.log(`[verify_p2] Received Message on Game Topic:`, moveMsg.body);
                    const move = JSON.parse(moveMsg.body);
                    if (move.lastMove === 'e2e4') {
                        console.log("SUCCESS: Move e2e4 verified!");
                        process.exit(0);
                    }
                });
            }
        });

        // Join Lobby
        client1.publish({ destination: '/app/lobby/join', body: JSON.stringify({ username: 'verify_p1' }) });
        client2.publish({ destination: '/app/lobby/join', body: JSON.stringify({ username: 'verify_p2' }) });

        setTimeout(() => {
            console.log("Test Timeout.");
            process.exit(1);
        }, 15000);

    } catch (e) {
        console.error(e);
        process.exit(1);
    }
})();

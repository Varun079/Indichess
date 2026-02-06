const { Client } = require('@stomp/stompjs');
const WebSocket = require('ws');
const axios = require('axios');

Object.assign(global, { WebSocket });

const API_GATEWAY_WS = 'ws://localhost:9090/ws/websocket';
const AUTH_BASE = 'http://localhost:8082/api/auth';

// Hardcoded token for 'temp' (from user logs)
const TOKEN_USER_1 = 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ0ZW1wIiwiaWF0IjoxNzcwMTk5MzY1LCJleHAiOjE3NzAyODU3NjV9.X6Sie_lQaUaqOoMfUnptynznsSRXyC3bWChljuSRT8Q';

console.log("Starting Matchmaking Verification...");

async function getAuthToken(username, password) {
    try {
        console.log(`Attempting login for ${username}...`);
        const loginRes = await axios.post(`${AUTH_BASE}/login`, { username, password });
        return loginRes.data.token || loginRes.data.accessToken;
    } catch (e) {
        if (e.response && e.response.status === 401) {
            console.log(`Login failed. Attempting register for ${username}...`);
            try {
                await axios.post(`${AUTH_BASE}/register`, {
                    username,
                    password,
                    email: `${username}@example.com`,
                    roles: ["user"] // Using "user" or "ROLE_USER" depending on backend
                });
                console.log("Register successful. Logging in...");
                const loginRes = await axios.post(`${AUTH_BASE}/login`, { username, password });
                return loginRes.data.token || loginRes.data.accessToken;
            } catch (signupErr) {
                console.error("Register failed:", signupErr.message);
                if (signupErr.response) console.error(signupErr.response.data);
                throw signupErr;
            }
        }
        throw e; // Rethrow other errors
    }
}

function createClient(username, token) {
    return new Promise((resolve, reject) => {
        const client = new Client({
            brokerURL: `${API_GATEWAY_WS}?token=${token}`,
            connectHeaders: {
                Authorization: `Bearer ${token}`
            },
            onConnect: () => {
                console.log(`[${username}] Connected`);
                resolve(client);
            },
            onStompError: (frame) => {
                console.error(`[${username}] Broker error: ` + frame.headers['message']);
                reject(frame);
            }
        });
        client.activate();
    });
}

(async () => {
    try {
        // 1. Connect User 1 (temp_test_1)
        const token1 = await getAuthToken('temp_test_1', 'password');
        console.log("Connecting User 1 (temp_test_1)...");
        const client1 = await createClient('temp_test_1', token1);

        client1.subscribe('/topic/game/temp_test_1', (msg) => {
            console.log("!!! MATCH STARTED FOR USER 1 !!!");
            console.log(msg.body);
            process.exit(0);
        });

        // 2. Login & Connect User 2 (temp_test_2)
        const token2 = await getAuthToken('temp_test_2', 'password');
        console.log("Connecting User 2 (temp_test_2)...");
        const client2 = await createClient('temp_test_2', token2);

        client2.subscribe('/topic/game/temp_test_2', (msg) => {
            console.log("!!! MATCH STARTED FOR USER 2 !!!");
        });

        // 3. User 1 Joins
        console.log("[temp_test_1] Joining Lobby...");
        client1.publish({
            destination: '/app/lobby/join',
            body: JSON.stringify({ username: 'temp_test_1' })
        });

        // 4. User 2 Joins
        console.log("[temp_test_2] Joining Lobby...");
        client2.publish({
            destination: '/app/lobby/join',
            body: JSON.stringify({ username: 'temp_test_2' })
        });

        // Keep alive for 10s
        setTimeout(() => {
            console.log("Timeout waiting for match. FAILED.");
            process.exit(1);
        }, 10000);

    } catch (e) {
        console.error("Verification Error:", e);
        process.exit(1);
    }
})();

// Quick test script to verify matchmaking WebSocket connection
// Run with: node test_websocket.js

const SockJS = require('sockjs-client');
const Stomp = require('stompjs');

console.log('🧪 Testing WebSocket Matchmaking Connection...\n');

// Test 1: Verify backend is running
console.log('Test 1: Checking if match-service is running on port 8081...');
const http = require('http');

http.get('http://localhost:8081/actuator/health', (res) => {
    console.log('✅ Match-service is running\n');

    // Test 2: Connect to WebSocket
    console.log('Test 2: Connecting to WebSocket at ws://localhost:8081/ws...');

    const socket = new SockJS('http://localhost:8081/ws');
    const stompClient = Stomp.over(socket);

    stompClient.connect({}, function (frame) {
        console.log('✅ WebSocket connected!\n');

        // Test 3: Subscribe to match-found queue
        console.log('Test 3: Subscribing to /user/testuser/queue/match-found...');

        stompClient.subscribe('/user/testuser/queue/match-found', function (message) {
            console.log('✅ MATCH NOTIFICATION RECEIVED:');
            console.log(JSON.parse(message.body));
            console.log('\n🎉 MATCHMAKING IS WORKING!');
            stompClient.disconnect();
            process.exit(0);
        });

        console.log('✅ Subscription created\n');

        // Test 4: Join lobby
        console.log('Test 4: Sending join lobby message...');
        stompClient.send('/app/lobby/join', {}, JSON.stringify({
            username: 'testuser',
            gameType: 'rapid'
        }));

        console.log('✅ Join message sent');
        console.log('\n⏳ Waiting for match (need 2nd player to test full flow)...');
        console.log('   Waiting 10 seconds then will timeout...\n');

        setTimeout(() => {
            console.log('⚠️  No match found (need 2nd player)');
            console.log('   But WebSocket connection is WORKING!');
            stompClient.disconnect();
            process.exit(0);
        }, 10000);
    }, function (error) {
        console.log('❌ WebSocket connection failed:', error);
        process.exit(1);
    });

}).on('error', (e) => {
    console.log('❌ Match-service not running:', e.message);
    process.exit(1);
});

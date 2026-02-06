package com.indichess.match.controller;

import com.indichess.match.clients.UserServiceClient;
import com.indichess.match.model.GameType;
import com.indichess.match.model.Match;
import com.indichess.match.model.MatchStatus;
import com.indichess.match.repo.MatchRepo;
import lombok.RequiredArgsConstructor;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Controller;

import java.security.Principal;
import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Controller
@RequiredArgsConstructor
public class LobbyController {

    private final SimpMessagingTemplate messagingTemplate;
    private final UserServiceClient userServiceClient;
    private final MatchRepo matchRepo;

    // Store waiting players: key = username, value = game type
    private static final Map<String, String> waitingPlayers = new ConcurrentHashMap<>();

    @MessageMapping("/lobby/join")
    public void handleLobbyJoin(@Payload Map<String, String> payload, Principal principal) {
        try {
            String username = principal != null ? principal.getName() : payload.get("username");
            String gameType = payload.getOrDefault("gameType", "rapid");

            System.out.println("🎮 User " + username + " joining " + gameType + " lobby via WebSocket");

            // Check if there's a waiting player for this game type
            String matchedOpponent = null;
            synchronized (waitingPlayers) {
                for (Map.Entry<String, String> entry : waitingPlayers.entrySet()) {
                    String waitingUsername = entry.getKey();
                    String waitingGameType = entry.getValue();

                    if (!waitingUsername.equals(username) && waitingGameType.equals(gameType)) {
                        matchedOpponent = waitingUsername;
                        waitingPlayers.remove(waitingUsername);
                        break;
                    }
                }

                if (matchedOpponent == null) {
                    // No match found, add to waiting queue
                    waitingPlayers.put(username, gameType);
                    System.out.println("✋ User " + username + " added to " + gameType + " queue");

                    messagingTemplate.convertAndSendToUser(
                            username,
                            "/queue/lobby-status",
                            Map.of(
                                    "type", "LOBBY_JOINED",
                                    "gameType", gameType,
                                    "message", "Searching for opponent...",
                                    "queueSize", waitingPlayers.size()));
                    return;
                }
            }

            // Match found! Create the match
            System.out.println("✅ Match found: " + username + " vs " + matchedOpponent);

            try {
                // Try to get user IDs, but continue with fallback if service unavailable
                Long userId1 = null;
                Long userId2 = null;

                try {
                    userId1 = userServiceClient.getUserByUsername(username).getUserId();
                    userId2 = userServiceClient.getUserByUsername(matchedOpponent).getUserId();
                } catch (Exception e) {
                    System.err.println("❌ Error fetching user IDs: " + e.getMessage());
                    throw e; // Fail match creation if users not found
                }

                Match newMatch = new Match(userId1, userId2, MatchStatus.IN_PROGRESS, 1);
                newMatch.setGameType(GameType.valueOf(gameType.toUpperCase()));

                if ("rapid".equalsIgnoreCase(gameType)) {
                    newMatch.setTimeControlMinutes(10);
                    newMatch.setTimeIncrementSeconds(0);
                } else if ("classical".equalsIgnoreCase(gameType)) {
                    newMatch.setTimeControlMinutes(0);
                    newMatch.setTimeIncrementSeconds(0);
                }

                newMatch.setFenCurrent("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1");
                newMatch = matchRepo.save(newMatch);
                Long matchId = newMatch.getId();

                System.out.println("🎉 Match created with ID: " + matchId);

                // Notify both players via WebSocket
                HashMap<String, Object> matchNotification = new HashMap<>();
                matchNotification.put("type", "MATCH_FOUND");
                matchNotification.put("matchId", matchId);
                matchNotification.put("opponent", matchedOpponent);
                matchNotification.put("gameType", gameType);
                matchNotification.put("whiteUsername", username); // Player 1 is white
                matchNotification.put("blackUsername", matchedOpponent); // Player 2 is black

                HashMap<String, Object> opponentNotification = new HashMap<>();
                opponentNotification.put("type", "MATCH_FOUND");
                opponentNotification.put("matchId", matchId);
                opponentNotification.put("opponent", username);
                opponentNotification.put("gameType", gameType);
                opponentNotification.put("whiteUsername", username); // Player 1 is white
                opponentNotification.put("blackUsername", matchedOpponent); // Player 2 is black

                messagingTemplate.convertAndSend("/topic/game/" + username, (Object) matchNotification);
                System.out.println("📤 Sent match notification to /topic/game/" + username);

                messagingTemplate.convertAndSend("/topic/game/" + matchedOpponent, (Object) opponentNotification);
                System.out.println("📤 Sent match notification to /topic/game/" + matchedOpponent);

            } catch (Exception e) {
                System.err.println("❌ Error creating match: " + e.getMessage());
                e.printStackTrace();

                // Advanced Failure Handling: Identify who failed
                boolean user1Found = false;
                boolean user2Found = false;
                try {
                    userServiceClient.getUserByUsername(username);
                    user1Found = true;
                } catch (Exception ex) {
                }

                try {
                    userServiceClient.getUserByUsername(matchedOpponent);
                    user2Found = true;
                } catch (Exception ex) {
                }

                if (!user1Found) {
                    System.out.println("❌ User " + username + " is invalid. Removing from queue.");
                    messagingTemplate.convertAndSendToUser(username, "/queue/errors",
                            Map.of("error", "Account sync error. Please Logout and Login again."));
                } else {
                    waitingPlayers.put(username, gameType); // Requeue innocent user
                }

                if (!user2Found) {
                    System.out.println("❌ User " + matchedOpponent + " is invalid. Removing from queue.");
                    messagingTemplate.convertAndSendToUser(matchedOpponent, "/queue/errors",
                            Map.of("error", "Account sync error. Please Logout and Login again."));
                } else {
                    waitingPlayers.put(matchedOpponent, gameType); // Requeue innocent user
                }
            }

        } catch (Exception e) {
            System.err.println("❌ Error handling lobby join: " + e.getMessage());
            e.printStackTrace();
        }
    }

    @MessageMapping("/lobby/leave")
    public void handleLobbyLeave(@Payload Map<String, String> payload, Principal principal) {
        try {
            String username = principal != null ? principal.getName() : payload.get("username");

            System.out.println("👋 User " + username + " leaving lobby via WebSocket");

            waitingPlayers.remove(username);

            messagingTemplate.convertAndSendToUser(
                    username,
                    "/queue/lobby-status",
                    Map.of(
                            "type", "LOBBY_LEFT",
                            "message", "You have left the matchmaking queue"));

        } catch (Exception e) {
            System.err.println("❌ Error handling lobby leave: " + e.getMessage());
            e.printStackTrace();
        }
    }
}

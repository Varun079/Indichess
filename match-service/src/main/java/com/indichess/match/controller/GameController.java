package com.indichess.match.controller;

import com.indichess.match.model.DTO.*;
import com.indichess.match.service.GameService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.handler.annotation.SendTo;
import org.springframework.messaging.simp.annotation.SendToUser;
import org.springframework.web.bind.annotation.*;

import jakarta.servlet.http.HttpServletRequest;
import java.security.Principal;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("")
@RequiredArgsConstructor
public class GameController {

    private final GameService gameService;

    // REST endpoint to get game details (for initial load)
    @GetMapping("/game/{matchId}/")
    public ResponseEntity<GameDTO> getGame(@PathVariable Long matchId,
            HttpServletRequest request) {
        try {
            GameDTO game = gameService.getGameDetails(matchId, request);
            return ResponseEntity.ok(game);
        } catch (Exception e) {
            return ResponseEntity.notFound().build();
        }
    }

    // WebSocket endpoint for making moves
    @MessageMapping("/{matchId}/move")
    @SendTo("/topic/moves/{matchId}")
    public MoveDTO handleMove(@DestinationVariable Long matchId,
            @Payload MoveRequestDTO moveRequest) {
        try {
            String username = moveRequest.getPlayerUsername();
            System.out.println("🎮 Received move for game " + matchId + " from " + username);
            Principal principal = () -> username;
            return gameService.processMove(matchId, moveRequest, principal);
        } catch (Exception e) {
            System.err.println("❌ Error processing move: " + e.getMessage());
            MoveDTO errorMove = new MoveDTO();
            errorMove.setMatchId(matchId);
            errorMove.setMoveNotation("ERROR: " + e.getMessage());
            errorMove.setPlayerUsername(moveRequest.getPlayerUsername());
            errorMove.setTimestamp(java.time.LocalDateTime.now());
            return errorMove;
        }
    }

    // WebSocket endpoint for player joining
    @MessageMapping("/{matchId}/join")
    @SendTo("/topic/{matchId}")
    public GameStatusDTO handlePlayerJoin(@DestinationVariable Long matchId,
            @Payload JoinRequest joinRequest,
            Principal principal) {
        try {
            String username = joinRequest.getUsername();
            if (username == null && principal != null) {
                username = principal.getName();
            }
            if (username == null) {
                throw new RuntimeException("User identifier missing");
            }

            // Create a temporary principal if needed for service layer compatibility
            final String finalUsername = username;
            Principal effectivePrincipal = () -> finalUsername;

            System.out.println("👤 Player " + username + " joining game " + matchId);
            return gameService.handlePlayerJoin(matchId, joinRequest, effectivePrincipal);
        } catch (Exception e) {
            System.err.println("❌ Error handling player join: " + e.getMessage());
            GameStatusDTO errorStatus = new GameStatusDTO();
            errorStatus.setMatchId(matchId);
            errorStatus.setStatus("ERROR: " + e.getMessage());
            return errorStatus;
        }
    }

    // WebSocket endpoint for resigning
    @MessageMapping("/{matchId}/resign")
    public void handleResign(@DestinationVariable Long matchId,
            @Payload Map<String, String> payload) {
        try {
            String username = payload.get("sender");
            System.out.println("🏳️ Player " + username + " resigning from game " + matchId);
            gameService.handleResignation(matchId, username);
        } catch (Exception e) {
            System.err.println("❌ Error handling resignation: " + e.getMessage());
        }
    }

    // WebSocket endpoint for draw offer
    @MessageMapping("/{matchId}/draw")
    public void handleDrawOffer(@DestinationVariable Long matchId,
            @Payload Map<String, String> payload) {
        try {
            String username = payload.get("sender");
            System.out.println("🤝 Player " + username + " offering draw in game " + matchId);
            gameService.handleDrawOffer(matchId, username);
        } catch (Exception e) {
            System.err.println("❌ Error handling draw offer: " + e.getMessage());
        }
    }

    // WebSocket endpoint for accepting draw
    @MessageMapping("/{matchId}/draw/accept")
    public void handleDrawAccept(@DestinationVariable Long matchId,
            @Payload Map<String, String> payload) {
        try {
            String username = payload.get("sender");
            System.out.println("✅ Player " + username + " accepting draw in game " + matchId);
            gameService.handleDrawAccept(matchId, username);
        } catch (Exception e) {
            System.err.println("❌ Error handling draw accept: " + e.getMessage());
        }
    }

    // WebSocket endpoint for declining draw
    @MessageMapping("/{matchId}/draw/decline")
    public void handleDrawDecline(@DestinationVariable Long matchId,
            @Payload Map<String, String> payload) {
        try {
            String username = payload.get("sender");
            System.out.println("❌ Player " + username + " declining draw in game " + matchId);
            gameService.handleDrawDecline(matchId, username);
        } catch (Exception e) {
            System.err.println("❌ Error handling draw decline: " + e.getMessage());
        }
    }

    // WebSocket endpoint for chat messages
    @MessageMapping("/{matchId}/chat")
    @SendTo("/topic/chat/{matchId}")
    public Map<String, Object> handleChatMessage(@DestinationVariable Long matchId,
            @Payload Map<String, String> chatMessage) {
        try {
            String username = chatMessage.get("sender");
            String text = chatMessage.get("text");
            System.out.println("💬 Chat message from " + username + " in game " + matchId);

            Map<String, Object> response = new HashMap<>();
            response.put("type", "CHAT_MESSAGE");
            response.put("sender", username);
            response.put("message", text);
            response.put("timestamp", System.currentTimeMillis());
            return response;
        } catch (Exception e) {
            System.err.println("❌ Error handling chat message: " + e.getMessage());
            return null;
        }
    }

    // REST endpoint to get chat history
    @GetMapping("/{matchId}/chat")
    public ResponseEntity<List<Map<String, Object>>> getChatHistory(@PathVariable Long matchId) {
        // For V1, return empty list or mock.
        // TODO: Implement persistence for chat
        return ResponseEntity.ok(new ArrayList<>());
    }

    // REST endpoint to check game status
    @GetMapping("/{matchId}/status")
    public ResponseEntity<Map<String, Object>> getGameStatus(@PathVariable Long matchId) {
        try {
            Map<String, Object> status = new HashMap<>();
            status.put("matchId", matchId);
            status.put("isActive", true);
            status.put("timestamp", System.currentTimeMillis());
            return ResponseEntity.ok(status);
        } catch (Exception e) {
            return ResponseEntity.notFound().build();
        }
    }

    // REST endpoint to get move history
    @GetMapping("/{matchId}/moves")
    public ResponseEntity<Map<String, Object>> getMoveHistory(@PathVariable Long matchId) {
        try {
            Map<String, Object> response = new HashMap<>();
            response.put("matchId", matchId);
            response.put("moves", new ArrayList<>());
            response.put("count", 0);
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            return ResponseEntity.notFound().build();
        }
    }
}

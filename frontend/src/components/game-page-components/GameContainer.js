import React, { useState, useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import webSocketService from "../../services/WebSocketService";
import BoardLayout from "./BoardLayout";
import Analysis from "./Analysis";
import PlayerInfoBar from "./PlayerInfoBar";
import { Chess } from "chess.js";
import GameModal from "./GameModal";


const GameContainer = () => {
  const { state } = useLocation();
  const navigate = useNavigate();

  const [matchData, setMatchData] = useState(() => {
    const storedMatchData = localStorage.getItem('matchData');
    return state?.matchData || (storedMatchData ? JSON.parse(storedMatchData) : null);
  });
  const [currentUser, setCurrentUser] = useState(() => {
    const storedCurrentUser = localStorage.getItem('currentUser');
    try {
      return state?.currentUser || (storedCurrentUser ? JSON.parse(storedCurrentUser) : null);
    } catch (e) {
      return state?.currentUser || storedCurrentUser || null;
    }
  });

  useEffect(() => {
    if (matchData) localStorage.setItem('matchData', JSON.stringify(matchData));
    if (currentUser) localStorage.setItem('currentUser', currentUser);
  }, [matchData, currentUser]);

  const matchId = state?.mode === 'offline' ? null : (state?.matchId || matchData?.id || matchData?.matchId);
  // Default to 'bot' if no matchId, unless explicitly 'offline' (pass & play)
  const gameMode = state?.mode || (matchId ? 'online' : 'bot');
  const botDifficulty = state?.difficulty || 'medium';

  const [game, setGame] = useState(new Chess());
  const gameRef = useRef(game); // Track game instance for async callbacks

  useEffect(() => {
    gameRef.current = game;
  }, [game]);

  const [fen, setFen] = useState("start");
  const [moves, setMoves] = useState([]);
  const [gameStatus, setGameStatus] = useState("");
  const [isConnected, setIsConnected] = useState(false);
  // Modal State: { type: string, title: string, message: string, onConfirm: fn, onDecline: fn, confirmText: string, declineText: string, showDecline: bool }
  const [activeModal, setActiveModal] = useState(null);

  // Determine colors
  // MatchStartedMessage sends whiteUsername/blackUsername
  const isWhite = matchData && currentUser ? matchData.whiteUsername === currentUser : true;
  const myName = currentUser || "You";
  const opponentName = matchData ? (isWhite ? matchData.blackUsername : matchData.whiteUsername) : "Opponent";
  const isWhiteTurn = game.turn() === "w";

  // 1. Connection Effect
  useEffect(() => {
    let isMounted = true;
    if (matchId && gameMode === 'online') {
      console.log("GameContainer: Initiating connection...");
      webSocketService.connect(
        () => {
          if (isMounted) {
            setIsConnected(true);
            // Explicitly join the game to identify user (since auth interceptor is disabled)
            const myColor = isWhite ? 'white' : 'black';
            webSocketService.joinGame(matchId, myName, myColor);
          }
        },
        () => {
          if (isMounted) setIsConnected(false);
        }
      );
    }
    return () => { isMounted = false; };
  }, [matchId, gameMode]);

  // 2. Subscription Effect (Dependent on isConnected)
  useEffect(() => {
    if (matchId && gameMode === 'online' && isConnected) {
      console.log("GameContainer: Connected, setting up subscriptions for Match:", matchId);

      // Subscribe to Moves
      const moveSub = webSocketService.subscribeToGameMoves(matchId, (gameStateMessage) => {
        const currentGame = gameRef.current;
        console.log("Game State Update:", gameStateMessage);

        const uciMove = gameStateMessage.moveNotation; // e.g., "e2e4"
        const remoteFen = gameStateMessage.fen;

        if (!uciMove) {
          // Just a state update (like timeout?), apply FEN if needed
          if (remoteFen && remoteFen !== currentGame.fen()) {
            const newGame = new Chess(remoteFen);
            setGame(newGame);
            setFen(remoteFen);
          }
          return;
        }

        const from = uciMove.substring(0, 2);
        const to = uciMove.substring(2, 4);
        const promotion = uciMove.length > 4 ? uciMove.substring(4, 5) : 'q'; // default promotion

        // Anti-duplicate check: Compare with last move in history
        const history = currentGame.history({ verbose: true });
        const lastMove = history[history.length - 1];
        if (lastMove && lastMove.from === from && lastMove.to === to) {
          console.log("Duplicate move received - ignoring:", uciMove);
          return;
        }

        // Apply move
        try {
          const tempGame = new Chess(currentGame.fen());
          const result = tempGame.move({
            from: from,
            to: to,
            promotion: promotion
          });

          if (result) {
            setGame(tempGame);
            setFen(tempGame.fen());
            setMoves((prevMoves) => {
              // Verify duplication in list
              const lastM = prevMoves[prevMoves.length - 1];
              if (lastM && lastM.moveFrom === from && lastM.moveTo === to) return prevMoves;
              // Store in local structure
              return [...prevMoves, { moveFrom: from, moveTo: to, piece: result.piece, san: result.san }];
            });
          }
        } catch (e) {
          console.warn("Received invalid/out-of-sync move:", uciMove, e);
          // Fallback: Sync with server FEN
          if (remoteFen) {
            const syncedGame = new Chess(remoteFen);
            setGame(syncedGame);
            setFen(remoteFen);
          }
        }

        // Handle Server Status (Checkmate, Timeout, etc.)
        if (gameStateMessage.status) {
          handleServerStatus(gameStateMessage.status, gameStateMessage.winnerId);
        }
      });

      // Subscribe to Draw Events
      const drawSub = webSocketService.subscribeToDrawEvents(matchId, (event) => {
        console.log("Draw Event Received:", event);
        if (event.type === 'DRAW_OFFER') {
          // Frontend might send "from" or "player" or "sender" depending on logic.
          // GameService sends: 'from' for offer.
          const sender = event.from || event.player || event.sender;
          if (sender && sender !== myName) {
            setActiveModal({
              type: 'DRAW_OFFER_RECEIVED',
              title: 'Draw Offered',
              message: `${sender} has offered a draw.`,
              confirmText: 'Accept',
              declineText: 'Decline',
              onConfirm: () => {
                webSocketService.acceptDraw(matchId, myName);
                setActiveModal(null);
              },
              onDecline: () => setActiveModal(null)
            });
          }
        } else if (event.type === 'DRAW_ACCEPTED') {
          setGameStatus("Draw Agreed!");
          showGameOverModal("Game Over", "The game ended in a draw.");
        } else if (event.type === 'DRAW_DECLINED') {
          // Optional: Show notification "Draw Declined"
          console.log("Draw declined");
        }
      });

      // Subscribe to Game State (Resignation, etc.)
      const stateSub = webSocketService.subscribeToGameState(matchId, (stateEvent) => {
        console.log("Game State Event:", stateEvent);
        if (stateEvent.status === 'RESIGNED') {
          // GameService sends: statusDTO.setPlayerColor(getPlayerColor(matchId, username));
          // It doesn't send "sender" directly??
          // It sends "playerColor" of the RESIGNER.
          // wait, handleResignation sends GameStatusDTO.
          // GameStatusDTO has: matchId, status, playerColor, winnerColor?
          // Let's assume if status is RESIGNED, the game is over.
          // We need to know who resigned to show "You Win" msg.
          // GameService sends: status='RESIGNED', playerColor='white' (e.g.)

          // Logic: if resigning color is NOT my color, I win.
          const resigningColor = stateEvent.playerColor;
          const myColor = isWhite ? 'white' : 'black';

          if (resigningColor && resigningColor !== myColor) {
            setGameStatus("Opponent Resigned! You Win!");
            showGameOverModal("You Win!", "Opponent has resigned.");
          } else if (resigningColor === myColor) {
            // I resigned (should be handled by UI immediately, but good callback)
            setGameStatus("You Resigned. Game Over.");
            showGameOverModal("Game Over", "You resigned.");
          }
        }
      });

      // Subscribe to Chat Messages
      const chatSub = webSocketService.subscribeToChat(matchId, (chatMessage) => {
        console.log("Chat Message Received:", chatMessage);
        setMessages(prev => {
          // Anti-duplicate: if we just sent this (sender is me), careful not to double add
          // 1. Check if we have a message with same text/timestamp
          if (prev.some(m => m.text === chatMessage.text && (m.sender === 'You' || m.sender === myName) && chatMessage.sender === myName)) {
            return prev;
          }
          if (prev.some(m => m.text === chatMessage.text && m.sender === chatMessage.sender)) {
            return prev;
          }
          return [...prev, { sender: chatMessage.sender, text: chatMessage.text, timestamp: chatMessage.timestamp }];
        });
      });

      // Restore History (only fetch once per connection/match load)
      webSocketService.fetchGameMoves(matchId).then((existingMoves) => {
        if (existingMoves && existingMoves.length > 0) {
          // Apply all moves from scratch to ensure consistency
          const newGame = new Chess();
          let validMoves = [];
          existingMoves.forEach((m) => {
            try {
              const moveConfig = { from: m.moveFrom, to: m.moveTo, promotion: 'q' };
              const res = newGame.move(moveConfig);
              if (res) validMoves.push(m);
            } catch (e) { console.error("Replay error for move", m, e); }
          });

          // Batch update
          setGame(newGame);
          setFen(newGame.fen());
          setMoves(validMoves);
        }
      });

      webSocketService.fetchChatHistory(matchId).then((history) => {
        if (history && history.length > 0) {
          setMessages(history);
        }
      });

      return () => {
        console.log("Cleaning up subscriptions for match:", matchId);
        if (moveSub) moveSub.unsubscribe();
        if (drawSub) drawSub.unsubscribe();
        if (chatSub) chatSub.unsubscribe();
        if (stateSub) stateSub.unsubscribe();
      };
    }
  }, [matchId, gameMode, isConnected, myName]);
  // removed `game` dep to avoid re-subscribing, used ref instead!

  const showGameOverModal = (title, message) => {
    setActiveModal({
      type: 'GAME_OVER',
      title,
      message,
      confirmText: 'Return Home',
      showDecline: false,
      onConfirm: () => {
        setActiveModal(null);
        navigate("/home");
      }
    });
  };

  const handleServerStatus = (status, winnerId) => {
    let message = "";
    if (status === 'CHECKMATE') {
      const winner = winnerId === matchData?.whitePlayerId ? "White" : "Black"; // Or use usernames if ID logic complex
      message = `Checkmate! ${winner} Wins!`;
      showGameOverModal("Checkmate!", message);
    } else if (status === 'DRAW' || status === 'STALEMATE') {
      message = "Game Over! Draw.";
      showGameOverModal("Game Over", message);
    } else if (status === 'TIMEOUT_WHITE') {
      message = "White Timed Out! Black Wins!";
      showGameOverModal("Time Out!", message);
    } else if (status === 'TIMEOUT_BLACK') {
      message = "Black Timed Out! White Wins!";
      showGameOverModal("Time Out!", message);
    } else if (status === 'RESIGNATION') {
      // Handled by event usually, but consistent state check good
      message = "Opponent Resigned.";
    }

    if (message) setGameStatus(message);
  };

  useEffect(() => {
    if (game.isCheckmate()) {
      // Local check is good, but server authority preferred for end game modal to avoid race conditions
      // keeping local status update for responsiveness
      const winner = game.turn() === 'w' ? 'Black' : 'White';
      setGameStatus(`Checkmate! ${winner} Wins!`);
    }
    else if (game.isDraw()) {
      setGameStatus("Draw!");
    }
    else if (game.isCheck()) setGameStatus("Check!");
    else setGameStatus("");
  }, [game]);

  const handleBoardMove = (moveData) => {
    if (gameMode === 'online' && matchId) {
      webSocketService.makeMove(matchId, {
        ...moveData,
        playerUsername: myName,
        playerColor: isWhite ? 'white' : 'black'
      });
    } else {
      // Offline / Bot Mode Logic
      const newGame = new Chess(game.fen());
      try {
        const result = newGame.move({
          from: moveData.moveFrom,
          to: moveData.moveTo,
          promotion: 'q' // Always promote to queen for simplicity in v1
        });

        if (result) {
          setGame(newGame);
          setFen(newGame.fen());
          setMoves(prev => [...prev, moveData]);

          // Check game over conditions locally
          if (newGame.isCheckmate()) {
            const winner = newGame.turn() === 'w' ? 'Black' : 'White';
            setGameStatus(`Checkmate! ${winner} Wins!`);
            showGameOverModal("Checkmate!", `${winner} Wins!`);
          } else if (newGame.isDraw()) {
            setGameStatus("Draw!");
            showGameOverModal("Game Over", "It's a Draw.");
          }

          if (gameMode === 'bot' && newGame.turn() !== 'w') { // Assuming user is white
            setTimeout(() => makeBotMove(newGame), 500);
          }
        }
      } catch (e) {
        console.error("Invalid local move:", e);
      }
    }
  };

  // Chat / Message State
  const [messages, setMessages] = useState([]);

  const handleSendMessage = (text) => {
    // Always show local message optimistically
    const optimisiticMsg = { sender: 'You', text, timestamp: new Date().toISOString() };
    setMessages(prev => [...prev, optimisiticMsg]);

    if (gameMode === 'online' && matchId) {
      // Send via WebSocket for online games - server will broadcast back
      webSocketService.sendChatMessage(matchId, myName, text);
    } else {
      // Bot can respond in bot mode
      if (gameMode === 'bot' && Math.random() > 0.7) {
        setTimeout(() => {
          setMessages(prev => [...prev, { sender: 'Bot', text: generateBotResponse() }]);
        }, 1000);
      }
    }
  };

  const generateBotResponse = () => {
    const phrases = [
      "Interesting move...",
      "I was expecting that.",
      "You sure about that?",
      "Thinking...",
      "Nice try!",
      "I see a weakness.",
      "Checkmate is close.",
      "Is that all you got?",
      "My processing power is superior."
    ];
    return phrases[Math.floor(Math.random() * phrases.length)];
  };

  const makeBotMove = (currentGame) => {
    if (currentGame.isGameOver()) return;
    const possibleMoves = currentGame.moves({ verbose: true });
    if (possibleMoves.length === 0) return;
    const randomMove = possibleMoves[Math.floor(Math.random() * possibleMoves.length)];

    const botGame = new Chess(currentGame.fen());
    botGame.move(randomMove);

    setGame(botGame);
    setFen(botGame.fen());
    setMoves(prev => [...prev, { moveFrom: randomMove.from, moveTo: randomMove.to, piece: randomMove.piece }]);

    // Bot Chat Message (Chance to trigger)
    if (Math.random() > 0.5) { // 50% chance to talk
      setTimeout(() => {
        setMessages(prev => [...prev, { sender: 'Bot', text: generateBotResponse() }]);
      }, 1000);
    }

    if (botGame.isCheckmate()) {
      setGameStatus("Checkmate! Computer Wins!");
      showGameOverModal("Game Over", "Computer Wins!");
    }
  };

  const handleResign = () => {
    setActiveModal({
      type: 'RESIGN_CONFIRM',
      title: 'Resign Game',
      message: 'Are you sure you want to resign?',
      confirmText: 'Resign',
      declineText: 'Cancel',
      isDanger: true,
      onConfirm: () => {
        setGameStatus("You resigned. Game Over.");
        if (gameMode === 'online') {
          webSocketService.resign(matchId, myName);
        }
        setActiveModal(null);
        navigate("/home"); // Or show a purely info modal saying "You Resigned"
      },
      onDecline: () => setActiveModal(null)
    });
  };

  const handleOfferDraw = () => {
    if (gameMode === 'online') {
      setActiveModal({
        type: 'DRAW_OFFER_CONFIRM',
        title: 'Offer Draw',
        message: 'Offer a draw to your opponent?',
        confirmText: 'Offer Draw',
        declineText: 'Cancel',
        onConfirm: () => {
          webSocketService.offerDraw(matchId, myName);
          setGameStatus("Draw Offer Sent...");
          setActiveModal(null);
        },
        onDecline: () => setActiveModal(null)
      });
    } else {
      alert("Playing offline/bot - Draw functionality simulated.");
    }
  };

  return (
    <div className="game-container">
      {gameStatus && <div className="game-status-notification">{gameStatus}</div>}
      <div className="game-layout">
        <div className="board-column">
          <PlayerInfoBar
            playerName={opponentName}
            rating={1200}
            activeTurn={isWhite ? !isWhiteTurn : isWhiteTurn}
            isOpponent={true}
            isConnected={isConnected}
          />
          <div className="chessboard-container">
            <BoardLayout board={game.board()} isWhite={isWhite} addMove={handleBoardMove} moves={moves} gameMode={gameMode} validateMove={(f, t) => {
              try { return game.moves({ verbose: true }).some(m => m.from === f && m.to === t); } catch { return false; }
            }} />
          </div>
          <PlayerInfoBar
            playerName={myName}
            rating={1200}
            activeTurn={isWhite ? isWhiteTurn : !isWhiteTurn}
            isOpponent={false}
            isConnected={isConnected}
          />
        </div>
        <div className="sidebar-column">
          <Analysis
            moves={moves}
            gameStatus={gameStatus}
            onResign={handleResign}
            onOfferDraw={handleOfferDraw}
            messages={messages}
            onSendMessage={handleSendMessage}
            gameMode={gameMode}
            currentUserName={myName}
          />
          <div className="connection-status" style={{ textAlign: 'center', marginTop: '10px', color: '#aaa', fontSize: '12px' }}>
            {isConnected ? "🟢 Connected" : "🔴 Disconnected"}
          </div>
        </div>
      </div>

      {/* Centralized Game Modal */}
      <GameModal
        isOpen={!!activeModal}
        title={activeModal?.title}
        message={activeModal?.message}
        onConfirm={activeModal?.onConfirm}
        onDecline={activeModal?.onDecline}
        confirmText={activeModal?.confirmText}
        declineText={activeModal?.declineText}
        showDecline={activeModal?.showDecline}
        isDanger={activeModal?.isDanger}
      />
    </div>
  );
};

export default GameContainer;

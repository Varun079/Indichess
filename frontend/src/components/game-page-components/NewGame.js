import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import webSocketService from "../../services/WebSocketService";
import "../../component-styles/NewGame.css";

import axios from "axios";

// ... previous imports

const NewGame = () => {
  const navigate = useNavigate();
  const [waiting, setWaiting] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);

  useEffect(() => {
    const initializeUser = async () => {
      let username = null;
      const userStr = localStorage.getItem("user");

      // Try parsing local storage
      if (userStr && userStr !== "undefined") {
        try {
          username = JSON.parse(userStr);
        } catch (e) {
          username = userStr;
        }
      }

      // If not found in local storage, fetch from backend (e.g. OAuth session)
      if (!username) {
        try {
          const response = await axios.get("http://localhost:9090/api/users/me", { withCredentials: true });
          if (response.data && response.data.username) {
            username = response.data.username;
            console.log("Fetched user in NewGame:", username);
            localStorage.setItem("user", JSON.stringify(username));
          }
        } catch (err) {
          console.error("Could not fetch user in NewGame:", err);
        }
      }

      setCurrentUser(username);

      // Connect WebSocket once we (hopefully) have a username or at least allow connection
      webSocketService.connect(() => {
        setIsConnected(true);
        if (username) {
          // Subscribe to match found notifications (WebSocket matchmaking)
          webSocketService.subscribeToMatchFound(username, (matchData) => {
            console.log("Match found!", matchData);
            const matchId = matchData.matchId;

            localStorage.setItem('matchData', JSON.stringify({ ...matchData, matchId }));
            localStorage.setItem('currentUser', JSON.stringify(username));

            setWaiting(false);
            navigate("/game", {
              state: {
                matchId: matchId,
                matchData: { ...matchData, matchId },
                currentUser: username
              }
            });
          });

          // Keep legacy subscription for compatibility
          webSocketService.subscribeToGameStart(username, (matchData) => {
            if (matchData) {
              const matchId = matchData.id || matchData.matchId;
              const fullMatchData = { ...matchData, matchId: matchId };

              localStorage.setItem('matchData', JSON.stringify(fullMatchData));
              localStorage.setItem('currentUser', JSON.stringify(username));

              console.log("Match started! Navigating...", { matchId: matchId, currentUser: username });

              setWaiting(false);
              navigate("/game", {
                state: {
                  matchId: matchId,
                  matchData: fullMatchData,
                  currentUser: username
                }
              });
            }
          });
        }
      });
    };

    initializeUser();
  }, [navigate]);

  // Auto-start if requested via navigation state
  const { state } = useLocation(); // Need to import useLocation
  useEffect(() => {
    if (state?.autoStart && isConnected && currentUser && !waiting) {
      handleFindMatch();
    }
  }, [state, isConnected, currentUser, waiting]);

  const handleFindMatch = () => {
    // Use the state we resolved in useEffect
    if (!currentUser) {
      alert("Please login first to play online");
      return;
    }
    setWaiting(true);
    // Clear old match data to prevent stale UI
    localStorage.removeItem("matchData");
    webSocketService.joinLobby(currentUser);
  };

  return (
    <div>
      <h2>New Game</h2>

      {waiting ? (
        <div className="waiting-indicator">
          <h3>Waiting for opponent...</h3>
          <div className="pulsing-circle"></div>
        </div>
      ) : (
        <>
          {localStorage.getItem("matchData") && (
            <button onClick={() => navigate("/game")}>Resume Previous Game</button>
          )}
          <button onClick={handleFindMatch} disabled={!isConnected}>
            {isConnected ? "Find Match" : "Connecting..."}
          </button>
          <button onClick={() => {
            localStorage.removeItem("matchData");
            navigate("/game", { state: { mode: 'pass_play' } });
          }}>Local Game</button>
        </>
      )}

      <button onClick={() => alert("Play a Friend feature coming soon!")}>Play a Friend</button>
      <button onClick={() => alert("Custom Challenge feature coming soon!")}>Custom Challenge</button>
      <button onClick={() => alert("Tournaments feature coming soon!")}>Tournaments</button>
    </div>
  );
};

export default NewGame;

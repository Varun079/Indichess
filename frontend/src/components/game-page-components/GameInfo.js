import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaClock, FaChessKnight, FaRobot, FaUserFriends, FaFire, FaTimes, FaChessPawn } from 'react-icons/fa';
import webSocketService from "../../services/WebSocketService";
import "../../component-styles/NewGame.css";
import axios from "axios";

function GameInfo({ streak }) {
  const navigate = useNavigate();
  const [showBotDifficulty, setShowBotDifficulty] = useState(false);
  const getStoredUser = () => {
    const item = localStorage.getItem('user');
    try {
      return item ? JSON.parse(item) : 'Player';
    } catch {
      return item || 'Player';
    }
  };
  const [username, setUsername] = useState(getStoredUser());
  const [waiting, setWaiting] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const subscriptionRef = React.useRef(null);

  // Main effect for authentication + connection + subscription
  useEffect(() => {
    let isMounted = true;

    // 1. Ensure user is loaded
    const ensureUser = async () => {
      let currentUsername = username;
      if (!currentUsername || currentUsername === 'Player') {
        try {
          const response = await axios.get("http://localhost:9090/api/users/me", { withCredentials: true });
          if (response.data && response.data.username) {
            currentUsername = response.data.username;
            console.log("Fetched user in GameInfo:", currentUsername);
            localStorage.setItem("user", JSON.stringify(currentUsername));
            if (isMounted) setUsername(currentUsername);
          }
        } catch (err) {
          console.error("Could not fetch user in GameInfo:", err);
        }
      }
      return currentUsername;
    };

    // 2. Connect and Set State
    const connectAndSubscribe = async () => {
      const currentUsername = await ensureUser();

      if (!isMounted) return;

      webSocketService.connect(
        () => {
          if (isMounted) setIsConnected(true);
        },
        () => {
          if (isMounted) setIsConnected(false);
        }
      );
    };

    connectAndSubscribe();

    return () => { isMounted = false; };
  }, []);

  // Separate effect for subscription to avoid race conditions
  useEffect(() => {
    if (isConnected && username && username !== 'Player') {
      console.log("Connected and User ready. Ensuring subscription for:", username);

      // Unsubscribe previous if any (though username shouldn't change often)
      if (subscriptionRef.current) {
        subscriptionRef.current.unsubscribe();
      }

      const sub = webSocketService.subscribeToGameStart(username, (matchData) => {
        if (matchData) {
          const matchId = matchData.id || matchData.matchId;
          const fullMatchData = { ...matchData, matchId: matchId };

          console.log("Match started! Navigating...", { matchId: matchId, currentUser: username });

          localStorage.setItem('matchData', JSON.stringify(fullMatchData));
          localStorage.setItem('currentUser', JSON.stringify(username));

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
      subscriptionRef.current = sub;
    }

    return () => {
      if (subscriptionRef.current) {
        subscriptionRef.current.unsubscribe();
        subscriptionRef.current = null;
      }
    };
  }, [isConnected, username, navigate]);

  const handleFindMatch = () => {
    if (!username || username === 'Player') {
      alert("Please login first to play online");
      return;
    }

    // Check live connection status from service
    if (!webSocketService.isConnected()) {
      alert("Not connected to server. Attempting to reconnect...");
      // Optionally trigger reconnect here if service supports it, 
      // but service auto-reconnects (set to 5000ms).
      // Just update local state to reflect reality
      setIsConnected(false);
      return;
    }

    setWaiting(true);
    localStorage.removeItem("matchData");
    try {
      webSocketService.joinLobby(username);
    } catch (e) {
      console.error("Failed to join lobby", e);
      setWaiting(false);
      alert("Failed to join matching queue.");
    }
  };

  const handleClearData = () => {
    if (window.confirm('Clear all game data? This will fix any loading errors.')) {
      localStorage.removeItem('matchData');
      localStorage.removeItem('currentUser');
      localStorage.removeItem('moves');
      alert('Game data cleared! Refresh the page to start fresh.');
    }
  };

  const handleOfflineGame = () => {
    localStorage.removeItem('matchData');
    navigate('/game', { state: { mode: 'offline' } });
  };

  const handleBotGameStart = (difficulty) => {
    localStorage.removeItem('matchData');
    setShowBotDifficulty(false);
    navigate('/game', { state: { mode: 'bot', difficulty } });
  };

  return (
    <div className="w-full">
      {showBotDifficulty ? (
        <div className="p-6 rounded-lg shadow-lg" style={{ backgroundColor: 'var(--panel-bg)', color: 'var(--text-color)' }}>
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold" style={{ color: 'var(--text-color)' }}>Select Bot Difficulty</h3>
            <button
              onClick={() => setShowBotDifficulty(false)}
              className="hover:opacity-80 transition-colors"
              style={{ color: 'var(--text-color)' }}
            >
              <FaTimes size={24} />
            </button>
          </div>
          <div className="grid grid-cols-1 gap-3">
            <button onClick={() => handleBotGameStart('easy')} className="py-4 px-6 bg-green-600 hover:bg-green-500 text-white rounded-lg font-bold text-lg transition-colors flex items-center gap-3">
              <span className="text-2xl">🟢</span> Easy
            </button>
            <button onClick={() => handleBotGameStart('medium')} className="py-4 px-6 bg-yellow-600 hover:bg-yellow-500 text-white rounded-lg font-bold text-lg transition-colors flex items-center gap-3">
              <span className="text-2xl">🟡</span> Medium
            </button>
            <button onClick={() => handleBotGameStart('hard')} className="py-4 px-6 bg-orange-600 hover:bg-orange-500 text-white rounded-lg font-bold text-lg transition-colors flex items-center gap-3">
              <span className="text-2xl">🟠</span> Hard
            </button>
            <button onClick={() => handleBotGameStart('very-hard')} className="py-4 px-6 bg-red-600 hover:bg-red-500 text-white rounded-lg font-bold text-lg transition-colors flex items-center gap-3">
              <span className="text-2xl">🔴</span> Very Hard
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* User Profile Card */}
          <div className="flex items-center gap-4 p-4 rounded-lg" style={{ backgroundColor: 'var(--panel-bg)', color: 'var(--text-color)' }}>
            <div className="w-16 h-16 rounded-md overflow-hidden border-2" style={{ borderColor: 'var(--bg-color)' }}>
              <img
                src={`https://ui-avatars.com/api/?name=${username}&background=random&size=64`}
                alt={username}
                className="w-full h-full object-cover"
              />
            </div>
            <div>
              <h2 className="text-2xl font-bold m-0 leading-tight" style={{ color: 'var(--text-color)' }}>{username}</h2>
              <div className="flex items-center gap-2 mt-1">
                <div className="w-5 h-3 bg-gradient-to-r from-orange-400 via-white to-green-500 rounded-sm"></div>
                <span className="text-sm opacity-70">International</span>
              </div>
            </div>
          </div>

          {/* Streak Banner */}
          <div className="flex items-center justify-between p-4 rounded-lg border-l-4 border-orange-500" style={{ backgroundColor: 'var(--panel-bg)', color: 'var(--text-color)' }}>
            <div className="flex items-center gap-3">
              <FaFire className="text-3xl text-orange-500" />
              <div>
                <div className="text-xs uppercase font-bold tracking-wider opacity-70">Streak</div>
                <div className="text-xl font-bold" style={{ color: 'var(--text-color)' }}>{streak || 1} Day</div>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-3">
            {waiting ? (
              <div className="p-4 border border-chess-green rounded-lg flex flex-col items-center justify-center gap-3" style={{ backgroundColor: 'var(--panel-bg)' }}>
                <div className="pulsing-circle"></div>
                <div className="font-bold text-lg animate-pulse" style={{ color: 'var(--text-color)' }}>Waiting for opponent...</div>
                <button
                  onClick={() => {
                    setWaiting(false);
                    try {
                      webSocketService.leaveLobby(username);
                    } catch (e) { console.error(e); }
                  }}
                  className="text-sm hover:opacity-80 underline" style={{ color: 'var(--text-color)' }}
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                onClick={handleFindMatch}
                disabled={!isConnected}
                className={`group relative flex items-center gap-4 p-4 border border-transparent hover:border-chess-green rounded-lg transition-all duration-200 overflow-hidden shadow-lg ${!isConnected ? 'opacity-50 cursor-not-allowed' : ''}`}
                style={{ backgroundColor: 'var(--panel-bg)' }}
              >
                <div className="absolute left-0 top-0 bottom-0 w-1 bg-chess-green opacity-0 group-hover:opacity-100 transition-opacity"></div>
                <div className="w-12 h-12 bg-gray-700 rounded-md flex items-center justify-center group-hover:bg-chess-green group-hover:text-white transition-colors">
                  <FaClock className="text-2xl text-chess-green group-hover:text-white" />
                </div>
                <div className="text-left">
                  <div className="font-bold text-lg" style={{ color: 'var(--text-color)' }}>{isConnected ? "Play 10 min" : "Connecting..."}</div>
                  <div className="text-sm group-hover:opacity-80" style={{ color: 'var(--text-color)', opacity: 0.7 }}>Rapid Online</div>
                </div>
              </button>
            )}

            <button
              onClick={handleOfflineGame}
              className="group relative flex items-center gap-4 p-4 border border-transparent hover:border-blue-500 rounded-lg transition-all duration-200 overflow-hidden shadow-lg"
              style={{ backgroundColor: 'var(--panel-bg)' }}
            >
              <div className="absolute left-0 top-0 bottom-0 w-1 bg-blue-500 opacity-0 group-hover:opacity-100 transition-opacity"></div>
              <div className="w-12 h-12 bg-gray-700 rounded-md flex items-center justify-center group-hover:bg-blue-500 group-hover:text-white transition-colors">
                <FaChessPawn className="text-2xl text-blue-500 group-hover:text-white" />
              </div>
              <div className="text-left">
                <div className="font-bold text-lg" style={{ color: 'var(--text-color)' }}>New Game</div>
                <div className="text-sm group-hover:opacity-80" style={{ color: 'var(--text-color)', opacity: 0.7 }}>Pass & Play</div>
              </div>
            </button>

            <button
              onClick={() => setShowBotDifficulty(true)}
              className="group relative flex items-center gap-4 p-4 border border-transparent hover:border-yellow-500 rounded-lg transition-all duration-200 overflow-hidden shadow-lg"
              style={{ backgroundColor: 'var(--panel-bg)' }}
            >
              <div className="absolute left-0 top-0 bottom-0 w-1 bg-yellow-500 opacity-0 group-hover:opacity-100 transition-opacity"></div>
              <div className="w-12 h-12 bg-gray-700 rounded-md flex items-center justify-center group-hover:bg-yellow-500 group-hover:text-white transition-colors">
                <FaRobot className="text-2xl text-yellow-500 group-hover:text-white" />
              </div>
              <div className="text-left">
                <div className="font-bold text-lg" style={{ color: 'var(--text-color)' }}>Play Bots</div>
                <div className="text-sm group-hover:opacity-80" style={{ color: 'var(--text-color)', opacity: 0.7 }}>Computer Opponent</div>
              </div>
            </button>

            <button
              className="group relative flex items-center gap-4 p-4 border border-transparent hover:border-purple-500 rounded-lg transition-all duration-200 overflow-hidden shadow-lg opacity-70 cursor-not-allowed"
              style={{ backgroundColor: 'var(--panel-bg)' }}
            >
              <div className="w-12 h-12 bg-gray-700 rounded-md flex items-center justify-center">
                <FaUserFriends className="text-2xl text-purple-400" />
              </div>
              <div className="text-left">
                <div className="font-bold text-lg" style={{ color: 'var(--text-color)' }}>Play a Friend</div>
                <div className="text-sm" style={{ color: 'var(--text-color)', opacity: 0.7 }}>Coming Soon</div>
              </div>
            </button>
          </div>

          {/* Debug Clear Button */}
          <button
            onClick={handleClearData}
            className="w-full text-xs text-red-500 hover:text-red-400 mt-4 underline text-center"
          >
            Clear Local Data
          </button>
        </div>
      )}
    </div>
  );
}

export default GameInfo;

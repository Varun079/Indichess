import React from "react";
import Timer from "./Timer";
import "../component-styles/PlayerInfoBar.css";

const PlayerInfoBar = ({ playerName, rating, activeTurn, isOpponent, isConnected }) => {
    return (
        <div className="player-info-bar">
            <div className="player-info-left">
                <div className="player-avatar">
                    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
                        <img
                            src={`https://ui-avatars.com/api/?name=${playerName}&background=random`}
                            alt={playerName}
                            style={{ width: '100%', height: '100%', borderRadius: '4px' }}
                        />
                        {/* Status Dot */}
                        <div style={{
                            position: 'absolute',
                            bottom: '-4px',
                            right: '-4px',
                            width: '14px',
                            height: '14px',
                            backgroundColor: isConnected ? '#4caf50' : '#888', // Green if connected, Grey if not
                            border: '2px solid var(--bg-color)',
                            borderRadius: '50%'
                        }} title={isConnected ? 'Online' : 'Offline'}></div>
                    </div>
                </div>
                <div className="player-details">
                    <span className="player-name">{playerName}</span>

                    {activeTurn && !isOpponent && <span style={{ color: '#7fa650', fontSize: '0.8rem', fontWeight: 'bold', display: 'block' }}>YOUR TURN</span>}
                    {activeTurn && isOpponent && <span style={{ color: '#aaa', fontSize: '0.8rem', fontStyle: 'italic', display: 'block' }}>Thinking...</span>}
                </div>
            </div>

            <div className={`player-timer ${activeTurn ? 'active-turn' : ''}`}>
                <Timer initialTime={600} isActive={activeTurn} onTimeout={() => alert(`${playerName} ran out of time!`)} />
            </div>
        </div>
    );
};

export default PlayerInfoBar;

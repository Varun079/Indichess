import React from 'react';
import ChatPanel from './ChatPanel';

const Analysis = ({ moves, gameStatus, onResign, onOfferDraw, messages, onSendMessage, gameMode, currentUserName }) => {
  const handleResign = () => {
    onResign?.();
  };

  const handleOfferDraw = () => {
    onOfferDraw?.();
  };

  const isGameOver = gameStatus?.includes('Checkmate') || gameStatus?.includes('Draw');

  // Group moves into pairs (white move, black move)
  const movePairs = [];
  for (let i = 0; i < moves.length; i += 2) {
    movePairs.push({
      moveNumber: Math.floor(i / 2) + 1,
      whiteMove: moves[i],
      blackMove: moves[i + 1] || null
    });
  }

  return (
    <div className="analysis-container" style={{
      flex: 1,
      height: '100%',
      display: 'flex',
      flexDirection: 'column',
      padding: '15px',
      color: 'var(--text-color)',
      width: '100%',
      boxSizing: 'border-box',
      overflow: 'hidden'
    }}>
      {/* Game Status Display */}
      {gameStatus && (
        <div className="game-status-display" style={{
          padding: '8px 12px',
          background: gameStatus.includes('Checkmate') ? '#ff4444' : gameStatus.includes('Draw') ? '#ffaa00' : '#7fa650',
          borderRadius: '6px',
          marginBottom: '12px',
          textAlign: 'center',
          fontWeight: 'bold',
          color: '#fff',
          fontSize: '14px'
        }}>
          {gameStatus}
        </div>
      )}

      {/* Move History Section */}
      <div style={{ 
        flex: '0 0 auto',
        marginBottom: '15px'
      }}>
        <h3 style={{
          margin: '0 0 8px 0',
          fontSize: '16px',
          fontWeight: '600',
          color: 'var(--text-color)',
          paddingBottom: '8px',
          borderBottom: '2px solid var(--border-color)'
        }}>Move History</h3>
        <div className="moves-list" style={{
          height: '200px',
          overflowY: 'auto',
          padding: '8px',
          background: 'var(--bg-color)',
          borderRadius: '6px',
          border: '1px solid var(--border-color)',
          marginTop: '8px'
        }}>
          {movePairs && movePairs.length > 0 ? (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px' }}>
              {movePairs.map((pair) => (
                <div key={pair.moveNumber} className="move-pair" style={{
                  display: 'flex',
                  padding: '6px 8px',
                  background: 'var(--panel-bg)',
                  borderRadius: '4px',
                  fontSize: '13px',
                  alignItems: 'center',
                  gap: '8px'
                }}>
                  <span style={{
                    color: 'var(--text-color)',
                    opacity: 0.7,
                    minWidth: '30px',
                    fontWeight: '600',
                    fontSize: '12px'
                  }}>
                    {pair.moveNumber}.
                  </span>
                  <span style={{
                    color: '#fff',
                    background: '#f0d9b5',
                    padding: '2px 6px',
                    borderRadius: '3px',
                    fontSize: '12px',
                    fontWeight: '500',
                    minWidth: '60px',
                    textAlign: 'center'
                  }}>
                    {pair.whiteMove ? `${pair.whiteMove.moveFrom}-${pair.whiteMove.moveTo}` : '...'}
                  </span>
                  <span style={{
                    color: '#fff',
                    background: '#b58863',
                    padding: '2px 6px',
                    borderRadius: '3px',
                    fontSize: '12px',
                    fontWeight: '500',
                    minWidth: '60px',
                    textAlign: 'center'
                  }}>
                    {pair.blackMove ? `${pair.blackMove.moveFrom}-${pair.blackMove.moveTo}` : '...'}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ color: '#777', fontStyle: 'italic', textAlign: 'center', marginTop: '40px', fontSize: '0.9rem' }}>
              No moves yet
            </div>
          )}
        </div>
      </div>

      {/* Game Controls */}
      <div className="game-controls" style={{
        display: 'flex',
        flexDirection: 'row',
        gap: '8px',
        marginBottom: '15px'
      }}>
        {!isGameOver && (
          <>
            <button
              onClick={handleResign}
              disabled={isGameOver}
              style={{
                flex: 1,
                padding: '10px',
                background: isGameOver ? '#555' : '#d32f2f',
                color: 'white',
                border: 'none',
                borderRadius: '6px',
                cursor: isGameOver ? 'not-allowed' : 'pointer',
                fontSize: '13px',
                fontWeight: 'bold',
                transition: 'background 0.2s'
              }}
            >
              Resign
            </button>
            <button
              onClick={handleOfferDraw}
              disabled={isGameOver}
              style={{
                flex: 1,
                padding: '10px',
                background: isGameOver ? '#555' : '#1976d2',
                color: 'white',
                border: 'none',
                borderRadius: '6px',
                cursor: isGameOver ? 'not-allowed' : 'pointer',
                fontSize: '13px',
                fontWeight: 'bold',
                transition: 'background 0.2s'
              }}
            >
              Offer Draw
            </button>
          </>
        )}
      </div>

      {/* Chat Panel */}
      <div style={{ 
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        minHeight: 0,
        borderTop: '2px solid var(--border-color)',
        paddingTop: '12px'
      }}>
        <h3 style={{
          margin: '0 0 8px 0',
          fontSize: '16px',
          fontWeight: '600',
          color: 'var(--text-color)'
        }}>Chat</h3>
        <ChatPanel
          messages={messages}
          onSendMessage={onSendMessage}
          isBotMode={gameMode === 'bot'}
          currentUserName={currentUserName}
        />
      </div>
    </div>
  );
};

export default Analysis;

import React, { useState, useEffect, useRef } from 'react';

const ChatPanel = ({ messages, onSendMessage, isBotMode, currentUserName }) => {
    const [inputText, setInputText] = useState("");
    const messagesEndRef = useRef(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const handleSend = () => {
        if (inputText.trim()) {
            onSendMessage(inputText);
            setInputText("");
        }
    };

    const handleKeyPress = (e) => {
        if (e.key === 'Enter') {
            handleSend();
        }
    };

    return (
        <div className="chat-panel" style={{
            display: 'flex',
            flexDirection: 'column',
            flex: 1,
            minHeight: 0,
            overflow: 'hidden'
        }}>
            <div className="chat-messages" style={{
                flex: 1,
                overflowY: 'auto',
                marginBottom: '10px',
                padding: '8px',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
                background: 'var(--bg-color)',
                borderRadius: '6px',
                border: '1px solid var(--border-color)'
            }}>
                {messages.length === 0 && (
                    <div style={{ 
                        color: '#777', 
                        fontStyle: 'italic', 
                        fontSize: '0.85rem', 
                        textAlign: 'center', 
                        marginTop: '20px',
                        padding: '10px'
                    }}>
                        {isBotMode ? "Game started. Good luck!" : "Start chatting..."}
                    </div>
                )}
                {messages.map((msg, index) => {
                    const isMyMessage = msg.sender === 'You' || msg.sender === currentUserName || (typeof msg.sender === 'string' && msg.sender.toLowerCase() === 'you');
                    return (
                    <div 
                        key={index} 
                        className={`chat-message ${isMyMessage ? 'my-message' : 'opponent-message'}`} 
                        style={{
                            alignSelf: isMyMessage ? 'flex-end' : 'flex-start',
                            maxWidth: '80%',
                            padding: '8px 12px',
                            borderRadius: '8px',
                            backgroundColor: isMyMessage ? '#7fa650' : '#4a5568',
                            color: '#fff',
                            fontSize: '0.9rem',
                            wordWrap: 'break-word',
                            boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                        }}
                    >
                        <span style={{ 
                            fontWeight: '600', 
                            fontSize: '0.75rem', 
                            display: 'block', 
                            opacity: 0.9, 
                            marginBottom: '4px',
                            textTransform: 'capitalize'
                        }}>
                            {msg.sender}
                        </span>
                        <span style={{ fontSize: '0.9rem', lineHeight: '1.4' }}>
                            {msg.text}
                        </span>
                    </div>
                    );
                })}
                <div ref={messagesEndRef} />
            </div>

            <div className="chat-input-area" style={{ 
                display: 'flex', 
                gap: '8px',
                paddingTop: '8px',
                borderTop: '1px solid var(--border-color)'
            }}>
                <input
                    type="text"
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    onKeyPress={handleKeyPress}
                    placeholder="Type a message..."
                    style={{
                        flex: 1,
                        padding: '10px 12px',
                        borderRadius: '6px',
                        border: '1px solid var(--border-color)',
                        backgroundColor: 'var(--bg-color)',
                        color: 'var(--text-color)',
                        fontSize: '0.9rem',
                        outline: 'none',
                        transition: 'border-color 0.2s'
                    }}
                    onFocus={(e) => e.target.style.borderColor = '#7fa650'}
                    onBlur={(e) => e.target.style.borderColor = 'var(--border-color)'}
                />
                <button 
                    onClick={handleSend}
                    disabled={!inputText.trim()}
                    style={{
                        padding: '10px 20px',
                        borderRadius: '6px',
                        border: 'none',
                        backgroundColor: inputText.trim() ? '#7fa650' : '#555',
                        color: '#fff',
                        cursor: inputText.trim() ? 'pointer' : 'not-allowed',
                        fontWeight: '600',
                        fontSize: '0.9rem',
                        transition: 'background-color 0.2s',
                        minWidth: '70px'
                    }}
                >
                    Send
                </button>
            </div>
        </div>
    );
};

export default ChatPanel;

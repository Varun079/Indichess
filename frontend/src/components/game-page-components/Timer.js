import React, { useState, useEffect } from "react";

const Timer = ({ initialTime = 600, isActive, onTimeout }) => {
    const [timeLeft, setTimeLeft] = useState(initialTime);

    useEffect(() => {
        let interval = null;
        if (isActive && timeLeft > 0) {
            interval = setInterval(() => {
                setTimeLeft((time) => time - 1);
            }, 1000);
        } else if (timeLeft === 0) {
            if (onTimeout) onTimeout();
            clearInterval(interval);
        }
        return () => clearInterval(interval);
    }, [isActive, timeLeft, onTimeout]);

    const formatTime = (seconds) => {
        const minutes = Math.floor(seconds / 60);
        const specs = seconds % 60;
        return `${minutes}:${specs < 10 ? '0' : ''}${specs}`;
    };

    return (
        <div className={`player-timer ${isActive ? 'active-turn' : ''}`} style={{
            padding: '5px 10px',
            borderRadius: '4px',
            minWidth: '60px',
            textAlign: 'center',
            fontSize: '1.5rem',
            fontFamily: 'monospace',
            transition: 'all 0.3s ease',
        }}>
            {formatTime(timeLeft)}
        </div>
    );
};

export default Timer;

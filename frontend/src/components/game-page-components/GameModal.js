import React from 'react';
import '../component-styles/GameModal.css';

const GameModal = ({ isOpen, title, message, onConfirm, onDecline, confirmText = "OK", declineText = "Cancel", showDecline = true, isDanger = false }) => {
    if (!isOpen) return null;

    return (
        <div className="modal-overlay">
            <div className="modal-content">
                <h3>{title}</h3>
                <p>{message}</p>
                <div className="modal-actions">
                    <button className={`confirm-btn ${isDanger ? 'danger' : ''}`} onClick={onConfirm}>
                        {confirmText}
                    </button>
                    {showDecline && (
                        <button className="decline-btn" onClick={onDecline}>
                            {declineText}
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};

export default GameModal;

import React, { useEffect, useState } from 'react';
import axios from 'axios';
import webSocketService from '../services/WebSocketService';
import '../component-styles/MatchList.css'; // Assume we will create this or use existing styles

const MatchList = () => {
    const [matches, setMatches] = useState([]);

    useEffect(() => {
        // Fetch initial matches
        axios.get('http://localhost:9090/api/matches/active')
            .then(response => {
                setMatches(response.data);
            })
            .catch(error => {
                console.error('Error fetching matches:', error);
            });

        // Connect to WebSocket
        webSocketService.connect(() => {
            webSocketService.subscribeToAllMatches((updatedMatch) => {
                setMatches(prevMatches => {
                    const index = prevMatches.findIndex(m => m.id === updatedMatch.id);
                    if (index !== -1) {
                        const newMatches = [...prevMatches];
                        newMatches[index] = updatedMatch;
                        return newMatches;
                    } else {
                        return [...prevMatches, updatedMatch];
                    }
                });
            });
        });

        return () => {
            webSocketService.disconnect();
        };
    }, []);

    return (
        <div className="match-list-container">
            <h2>Other Matches</h2>
            <ul>
                {matches.map(match => (
                    <li key={match.id} className="match-item">
                        <span>{match.player1Name} vs {match.player2Name}</span>
                        <span className={`status ${match.status ? match.status.toLowerCase() : ''}`}>
                            {match.status || 'IN_PROGRESS'}
                        </span>
                    </li>
                ))}
            </ul>
        </div>
    );
};

export default MatchList;

import React from 'react';
import SideNav from '../components/SideNav';
import MatchList from '../components/MatchList';
import '../App.css';

const MatchesPage = () => {
    return (
        <div style={{ padding: '20px', overflowY: 'auto', height: '100%' }}>
            <MatchList />
        </div>
    );
};

export default MatchesPage;

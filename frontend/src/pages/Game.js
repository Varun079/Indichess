import GameContainer from "../components/game-page-components/GameContainer";
import SideNav from "../components/SideNav";

import { useLocation } from "react-router-dom";

const Game = () => {
  const location = useLocation();

  // Try to recover from location state, then local storage
  const getStored = (key) => {
    const item = localStorage.getItem(key);
    try { return item ? JSON.parse(item) : null; } catch { return item; }
  };

  const matchData = location.state?.matchData || getStored('matchData');
  // For matchId, handle object structure differences
  const matchId = location.state?.matchId || location.state?.matchData?.id || matchData?.id || matchData?.matchId;
  const currentUser = location.state?.currentUser || localStorage.getItem('currentUser');

  // Only warn if we're expecting a matchId (online mode)
  if (!matchId && location.state?.mode !== 'offline' && location.state?.mode !== 'bot') {
    console.warn('No matchId found in Game page state for online game');
  }
  return (
    <GameContainer matchId={matchId} matchData={matchData} currentUser={currentUser} />
  );
};

export default Game;

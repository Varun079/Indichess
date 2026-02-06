import React, { useEffect } from "react";
import SideNav from "../components/SideNav";
import Header from "../components/Header";
import GameInfo from "../components/game-page-components/GameInfo";
import axios from "axios";

function HomePage() {
  useEffect(() => {
    const fetchUser = async () => {
      // Check if user is already in localStorage. If so, we might not need to fetch, 
      // but fetching ensures validity. For optimization, we can skip if present.
      // However, to fix the specific "undefined" bug, we definitely need to fetch 
      // if it's missing or "undefined".
      const userStr = localStorage.getItem("user");
      if (!userStr || userStr === "undefined") {
        try {
          // We assume the cookie is set (httpOnly)
          const response = await axios.get("http://localhost:9090/api/users/me", { withCredentials: true });
          if (response.data && response.data.username) {
            console.log("Fetched user info:", response.data.username);
            localStorage.setItem("user", JSON.stringify(response.data.username));
            // Force reload or state update if needed, but localStorage is global.
          }
        } catch (error) {
          console.error("Failed to fetch user info:", error);
          // If 401, maybe redirect to login? 
          // PrivateRoute handles basic checks, but effective logout might happen here.
        }
      }
    };
    fetchUser();

    // Clear corrupted matchData if present
    const matchDataStr = localStorage.getItem('matchData');
    if (matchDataStr) {
      try {
        const data = JSON.parse(matchDataStr);
        // If matchData is from a very old session or corrupted, clear it
        // We can add more sophisticated checks here
        console.log('Found matchData in localStorage, consider clearing if experiencing issues');
      } catch (e) {
        console.warn('Corrupted matchData found, clearing...', e);
        localStorage.removeItem('matchData');
        localStorage.removeItem('currentUser');
      }
    }
  }, []);

  return (
    <div className="flex w-screen h-screen overflow-hidden" style={{ backgroundColor: 'var(--bg-color)', color: 'var(--text-color)' }}>
      {/* Main Content Area */}
      <div className="flex-1 flex justify-center items-start pt-10 overflow-y-auto" style={{ backgroundColor: 'var(--bg-color)' }}>
        <div className="w-full max-w-5xl px-8">
          {/* Welcome / Header Section inside dashboard */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold mb-2" style={{ color: 'var(--text-color)' }}>Welcome Home</h1>
            <p className="text-xl" style={{ color: 'var(--text-color)', opacity: 0.7 }}>Play, learn and have fun!</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
            {/* Left Column: Dashboard Actions */}
            <div className="w-full">
              <GameInfo streak={localStorage.getItem("streak") || 0} />
            </div>

            {/* Right Column: Placeholder for future content (or empty to match "no boards") 
                  User said "dont add boards", so we can leave this empty or put something subtle 
                  Actually, user image shows dashboard centered/left-aligned. 
                  Let's make the GameInfo take more space or be central.
                  For now, let's keep it simple with just the GameInfo centered if we want.
                  But a 2-col grid looks better. Let's make GameInfo spanning full width if needed?
                  No, reference shows a column of buttons. Let's stick to the column.
               */}
            <div className="hidden md:block">
              {/* Empty right column as user requested "no boards" */}
              {/* Use this space for a nice illustration or just empty to balance layout */}
              <div className="bg-chess-panel bg-opacity-20 rounded-lg p-8 text-center border-2 border-dashed border-gray-700 h-96 flex flex-col items-center justify-center">
                <p className="text-gray-500 text-lg">Your Daily Puzzle</p>
                <p className="text-gray-600 text-sm mt-2">(Disabled as requested)</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default HomePage;

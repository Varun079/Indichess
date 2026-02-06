import React from "react";
// import { useState } from "react";
import Player from "./Player";
import Board from "./Board";
import "../component-styles/BoardLayout.css";

const BoardLayout = ({ addMove, moves, isWhite, validateMove, gameMode }) => {



  return (
    <div className="board-layout">
      {/* <div className="timer-top"><Timer /></div> */}
      <div className="board-wrapper">
        <Board
          isWhite={isWhite}
          addMove={addMove}
          moves={moves} // Pass moves history to Board
          validateMove={validateMove} // Pass validation function
          gameMode={gameMode}
        // isWhiteTurn={isWhiteTurn} // Pass turn state if needed by Board (or it uses chess.js internally?)
        />
      </div>
      {/* <div className="timer-bottom"><Timer /></div> */}
    </div>
  );
};

export default BoardLayout;

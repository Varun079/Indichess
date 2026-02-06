
import React, { useState, useEffect, useRef } from "react";
import "../component-styles/Board.css";  // Importing CSS file
import PromotionModal from "../game-page-components/PromotionModal"

const Board = ({ isWhite, addMove, moves, validateMove, gameMode }) => {
  const [boardSize, setBoardSize] = useState(500); // Initial size of the board
  const [board, setBoard] = useState([
    ["r", "n", "b", "q", "k", "b", "n", "r"],
    ["p", "p", "p", "p", "p", "p", "p", "p"],
    ["", "", "", "", "", "", "", ""],
    ["", "", "", "", "", "", "", ""],
    ["", "", "", "", "", "", "", ""],
    ["", "", "", "", "", "", "", ""],
    ["P", "P", "P", "P", "P", "P", "P", "P"],
    ["R", "N", "B", "Q", "K", "B", "N", "R"]
  ]);  // Initial position of pieces
  const [selectedSquare, setSelectedSquare] = useState(null);
  const [isSquareSelected, setIsSquareSelected] = useState(false);
  const [validMoves, setValidMoves] = useState([]);
  const [isWhiteTurn, setIsWhiteTurn] = useState(true);

  // piece, prow, pcol, arow, acol
  const [allMoves, setAllMoves] = useState([]);
  const [prevAllMoves, setPrevAllMoves] = useState([]);

  const [blackKingCoordinates, setBlackKingCoordinates] = useState([0, 4]);
  const [whiteKingCoordinates, setWhiteKingCoordinates] = useState([7, 4]);
  const boardRef = useRef(null);
  const [prevMove, setPrevMove] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [promotingPawn, setPromotingPawn] = useState(null);
  // isKingInCheckHook[0] --> white king's check state
  // isKingInCheckHook[1] --> black king's check state
  const [isKingInCheckHook, setIsKingInCheckHook] = useState([false, false]);
  // castling hooks
  // kingsMoved[0] --> signifies white's king movement
  // kingsMoved[1] --> signifies black's king movement
  const [kingsMoved, setKingsMoved] = useState([false, false]);

  // rooksMoved[0] --> signifies white's king side rook's movement
  // rooksMoved[1] --> signifies white's Queen side rook's movement
  // rooksMoved[2] --> signifies black's king side rook's movement
  // rooksMoved[3] --> signifies black's queen side rook's movement
  const [rooksMoved, setRooksMoved] = useState([false, false, false, false]);
  // Note: We use isWhite prop now instead of local isWhiteTurn for orientation? 
  // No, isWhiteTurn tracks GAME turn. isWhite prop tracks PLAYER side.

  // Board orientation logic: 
  // If I am Black (!isWhite), I should see row 0 at the bottom. 
  // Standard board array: row 0 is top (Black pieces). Row 7 is bottom (White pieces).
  // React renders rows 0..7.
  // So for White: Row 0 (Black) at top. Row 7 (White) at bottom. Correct.
  // For Black: Row 7 (White) at top. Row 0 (Black) at bottom.
  // So we need to reverse the rows when rendering if !isWhite.

  // Handle window resize
  const updateBoardSize = () => {
    const size = Math.min(window.innerWidth, window.innerHeight) * 0.6;  // 60% of the viewport size
    setBoardSize(size);
  };

  useEffect(() => {
    updateBoardSize();  // Set initial size
    window.addEventListener("resize", updateBoardSize);

    return () => {
      window.removeEventListener("resize", updateBoardSize);
    };
  }, []);

  // Effect to handle incoming moves from WebSocket (via props)
  useEffect(() => {
    if (moves && moves.length > 0) {
      const lastMove = moves[moves.length - 1];

      // Reconstruct indices from move data
      // We need to robustly handle both our moves and opponent moves.

      console.log("Processing move in Board:", lastMove);
      if (!lastMove) {
        console.warn("lastMove is undefined, skipping board update");
        return;
      }
      const { moveFrom, moveTo, piece, tc, tr, sqnumfrom, sqnumto } = lastMove;

      if (moveFrom && moveTo) {
        // Parsing logic
        // moveFrom: "e2" -> col 'e', row '2'
        const fromColChar = moveFrom.charAt(0);
        const fromRowChar = moveFrom.substring(1);
        const fCol = fromColChar.charCodeAt(0) - 'a'.charCodeAt(0);
        const fRow = 8 - parseInt(fromRowChar); // "2" -> 8-2 = 6. Correct for array index.

        // moveTo: can be simple algebraic or contain capture info.
        // We assume tr/tc are valid from the move object.
        let tRow = tr;
        let tCol = tc;

        if (tRow == null || tCol == null ||
          tRow < 0 || tRow > 7 || tCol < 0 || tCol > 7) {
          // Fallback: Parse moveTo if numeric coordinates missing
          if (moveTo && moveTo.length >= 2) {
            const tColChar = moveTo.charAt(0);
            const tRowChar = moveTo.substring(1);
            tCol = tColChar.charCodeAt(0) - 'a'.charCodeAt(0);
            tRow = 8 - parseInt(tRowChar);
          }
        }

        if (tRow == null || tCol == null ||
          fRow < 0 || fRow > 7 || fCol < 0 || fCol > 7) {
          console.warn("Invalid coordinates after fallback parse:", { fRow, fCol, tRow, tCol, lastMove });
          return;
        }

        // Critical fix: Ensure we don't re-apply our OWN move if it's already done.
        // Check if board state already matches the move result.
        // Or if the source square is already empty (and we are not moving a piece ONTO it - implied).

        const currentPieceAtSource = board[fRow][fCol];
        const currentPieceAtDest = board[tRow][tCol];

        // If the piece at source IS the piece moved, then we haven't applied it yet.
        // If the piece at source is EMPTY, we probably applied it.
        // Note: checking `=== piece` is tricky if case differs (P vs p).
        // Let's be lenient.

        if (currentPieceAtSource !== "") {
          console.log("Applying external move on board...");
          const newBoard = board.map(row => [...row]); // Deep copy 2D array

          // Handle Capture (basic)
          newBoard[tRow][tCol] = newBoard[fRow][fCol];
          newBoard[fRow][fCol] = "";

          // Special checks (Castling, En Passant) - TODO
          // For now, basic move.

          setBoard(newBoard);

          // Update Turn State based on moves length
          // If 1 move (White), next is Black (false). 
          // If 2 moves (White, Black), next is White (true).
          // moves.length is the count of COMPLETED moves.

          // Update Turn State based on moves length
          setIsWhiteTurn(moves.length % 2 === 0);

          setPrevMove(lastMove);
        } else {
          console.log("Move already applied or invalid state");
        }
      }
    }
  }, [moves]);

  // ... (rest of component) ...

  useEffect(() => {
    getMovesOfPlayer();
  }, [isWhiteTurn, board]);




  const getPieceIcon = (piece) => {
    switch (piece) {
      case 'r': return '♜';
      case 'n': return '♞';
      case 'b': return '♝';
      case 'q': return '♛';
      case 'k': return '♚';
      case 'p': return '♟';
      case 'R': return '♖';
      case 'N': return '♘';
      case 'B': return '♗';
      case 'Q': return '♕';
      case 'K': return '♔';
      case 'P': return '♙';
      default: return '';
    }
  };

  function isUpperCase(str) {
    return str === str.toUpperCase();
  }


  const canCastleGeneral = () => {
    // console.log("is it white ture : " + isWhiteTurn + " is the king in check " + isKingInCheckHook[0] + " " + (isWhiteTurn && isKingInCheckHook[0]));
    if ((isWhiteTurn && isKingInCheckHook[0]) || (!isWhiteTurn && isKingInCheckHook[1])
      ||
      (isWhiteTurn && kingsMoved[0]) || (!isWhiteTurn && kingsMoved[1])) return false;
    return true;
  };

  const canCastleLong = () => {
    let ind = -1;
    if (isWhiteTurn) ind = 1;
    else if (!isWhiteTurn) ind = 3;

    if (isWhiteTurn) {
      if (rooksMoved[ind]) return false;
    } else {
      if (rooksMoved[ind]) return false;
    }
    return true;
  }

  const canCastleShort = () => {
    let ind = -1;
    if (isWhiteTurn) ind = 0;
    else if (!isWhiteTurn) ind = 2;

    if (isWhiteTurn) {
      if (rooksMoved[ind]) return false;
    } else {
      if (rooksMoved[ind]) return false;
    }
    return true;
  }

  const isSquareUnderAttack = (row, col) => {
    // Iterate over all moves to check if any of them attack the given square
    for (let i = 0; i < allMoves.length; i++) {
      const [piece, prow, pcol, arow, acol] = allMoves[i];

      // Check if this move ends at the given square (arow, acol)
      if (arow === row && acol === col) {
        // If the target square matches, the square is under attack
        return true;
      }
    }

    // If no move targets the square, it is not under attack
    return false;
  };



  const getValidMoves = (piece, row, col) => {
    const moves = [];
    // if king is in check only king moves or capture is available
    switch (piece.toLowerCase()) {
      case "p":
        // Pawn movement: moves one square forward (two squares on first move)
        const direction = piece === "p" ? 1 : -1;  // Black pawn moves down, white moves up
        if (board[row + direction]) {
          if (board[row + direction][col] == "")
            moves.push([piece, row, col, row + direction, col]);
          if (col - 1 >= 0) {
            if (piece === "p" && board[row + direction][col - 1] != "" && isUpperCase(board[row + direction][col - 1])) {
              moves.push([piece, row, col, row + direction, col - 1]);
            }
            else if (piece === "P" && board[row + direction][col - 1] != "" && !isUpperCase(board[row + direction][col - 1])) {
              moves.push([piece, row, col, row + direction, col - 1]);
            }
          }
          if (col + 1 < 8) {
            if (piece === "p" && board[row + direction][col + 1] != "" && isUpperCase(board[row + direction][col + 1])) {
              moves.push([piece, row, col, row + direction, col + 1]);
            }
            else if (piece === "P" && board[row + direction][col + 1] != "" && !isUpperCase(board[row + direction][col + 1])) {
              moves.push([piece, row, col, row + direction, col + 1]);
            }
          }
        }
        if ((row == 1 && piece === "p" && board[row + 2 * direction][col] == "" && board[row + direction][col] == "")
          || (row == 6 && piece === "P" && board[row + 2 * direction][col] == "" && board[row + direction][col] == ""))
          moves.push([piece, row, col, row + 2 * direction, col]);

        if ((row === 3 && piece === "P" && prevMove.piece === "p" &&
          Math.abs(prevMove.sqnumfrom - prevMove.sqnumto) === 2 && Math.abs(col - prevMove.tc) === 1)
          ||
          (row === 4 && piece === "p" && prevMove.piece === "P" &&
            Math.abs(prevMove.sqnumfrom - prevMove.sqnumto) === 2 && Math.abs(col - prevMove.tc) === 1)
        )
          moves.push([piece, row, col, row + direction, prevMove.tc]);

        break;

      case "r":
        // Rook movement: horizontal and vertical
        // all sorted
        let forwardMotion = true, backwardMotion = true, leftMotion = true, rightMotion = true;
        for (let i = 1; i < 8; i++) {
          if (forwardMotion && row + i < 8 && board[row + i][col] == "") moves.push([piece, row, col, row + i, col]);
          else if (forwardMotion && row + i < 8 && board[row + i][col] != "") {
            // check if it is attacking a piece
            let rook = board[row][col];
            let attackPoint = board[row + i][col];
            // ch lowercase, b[row+i][col] uppercase
            // ch uppercase, b[row+i][col] lowercase
            if ((isUpperCase(rook) && !isUpperCase(attackPoint)) ||
              (!isUpperCase(rook) && isUpperCase(attackPoint)))
              moves.push([piece, row, col, row + i, col]);
            forwardMotion = false;
          }
          if (backwardMotion && row - i >= 0 && board[row - i][col] == "") moves.push([piece, row, col, row - i, col]);
          else if (backwardMotion && row - i >= 0 && board[row - i][col] != "") {
            // check if it is attacking a piece
            let rook = board[row][col];
            let attackPoint = board[row - i][col];
            // ch lowercase, b[row-i][col] uppercase
            // ch uppercase, b[row-i][col] lowercase
            if ((isUpperCase(rook) && !isUpperCase(attackPoint)) ||
              (!isUpperCase(rook) && isUpperCase(attackPoint)))
              moves.push([piece, row, col, row - i, col]);
            backwardMotion = false;
          }
          if (rightMotion && col + i < 8 && !board[row][col + i]) moves.push([piece, row, col, row, col + i]);
          else if (rightMotion && col + i < 8 && board[row][col + i] != "") {
            // check if it is attacking a piece
            let rook = board[row][col];
            let attackPoint = board[row][col + i];
            // ch lowercase, b[row-i][col] uppercase
            // ch uppercase, b[row-i][col] lowercase
            if ((isUpperCase(rook) && !isUpperCase(attackPoint)) ||
              (!isUpperCase(rook) && isUpperCase(attackPoint)))
              moves.push([piece, row, col, row, col + i]);
            rightMotion = false;
          }
          if (leftMotion && col - i >= 0 && !board[row][col - i]) moves.push([piece, row, col, row, col - i]);
          else if (leftMotion && col - i >= 0 && board[row][col - i] != "") {
            // check if it is attacking a piece
            let rook = board[row][col];
            let attackPoint = board[row][col - i];
            // ch lowercase, b[row-i][col] uppercase
            // ch uppercase, b[row-i][col] lowercase
            if ((isUpperCase(rook) && !isUpperCase(attackPoint)) ||
              (!isUpperCase(rook) && isUpperCase(attackPoint)))
              moves.push([piece, row, col, row, col - i]);
            leftMotion = false;
          }
          if (!forwardMotion && !backwardMotion && !leftMotion && !rightMotion) break;
        }
        break;

      case "n":
        // sorted
        // Knight movement: L-shape (two squares in one direction, then one square perpendicular)
        const knightMoves = [
          [-2, -1], [-2, 1], [2, -1], [2, 1],
          [-1, -2], [1, -2], [-1, 2], [1, 2]
        ];
        knightMoves.forEach(([r, c]) => {
          if (row + r >= 0 && row + r < 8 && col + c >= 0 && col + c < 8) {
            // attack points
            let knight = board[row][col];
            let attackPoint = board[row + r][col + c];
            if (attackPoint == "" ||
              (isUpperCase(knight) && !isUpperCase(attackPoint)) ||
              (!isUpperCase(knight) && isUpperCase(attackPoint)))
              moves.push([piece, row, col, row + r, col + c]);
          }
        });
        break;

      case "k":
        // King movement: one square in any direction
        const kingMoves = [
          [-1, -1], [-1, 0], [-1, 1],
          [0, -1], [0, 1],
          [1, -1], [1, 0], [1, 1]
        ];
        kingMoves.forEach(([r, c]) => {
          if (row + r >= 0 && row + r < 8 && col + c >= 0 && col + c < 8) {
            let king = board[row][col];
            let attackPoint = board[row + r][col + c];
            // king cannot move inside check
            if (attackPoint === "" ||
              (isUpperCase(king) && !isUpperCase(attackPoint)) ||
              (!isUpperCase(king) && isUpperCase(attackPoint)))
              if (!isSquareUnderAttack(row + r, col + c))
                moves.push([piece, row, col, row + r, col + c]);
          }
        });
        // castling logic incomplete with isSquareUnderAttack
        if (canCastleGeneral()) {
          //check short side castle
          // squares must be empty and squares must not be in attack
          if (canCastleShort() && board[row][5] === "" && board[row][6] === ""
            && !isSquareUnderAttack(row, 5) && !isSquareUnderAttack(row, 6)
          )
            moves.push([piece, row, col, row, 6]);
          // check long side castle
          if (canCastleLong() && board[row][3] === "" && board[row][2] === "" && board[row][1] === ""
            && !isSquareUnderAttack(row, 3) && !isSquareUnderAttack(row, 2)
          ) {
            moves.push([piece, row, col, row, 2]);
          }
        }
        break;

      case "b":
        // sorted
        // Bishop movement: diagonal in any direction
        let tleftdiag = true, trightdiag = true,
          bleftdiag = true, brightdiag = true;

        for (let i = 1; i < 8; i++) {
          // Top-left diagonal
          if (tleftdiag && row - i >= 0 && col - i >= 0 && !board[row - i][col - i]) moves.push([piece, row, col, row - i, col - i]);
          else if (tleftdiag && row - i >= 0 && col - i >= 0 && board[row - i][col - i] != "") {
            let bishop = board[row][col];
            let attackPoint = board[row - i][col - i];
            // ch lowercase, b[row+i][col] uppercase
            // ch uppercase, b[row+i][col] lowercase
            if ((isUpperCase(bishop) && !isUpperCase(attackPoint)) ||
              (!isUpperCase(bishop) && isUpperCase(attackPoint)))
              moves.push([piece, row, col, row - i, col - i]);
            tleftdiag = false;
          }
          // Top-right diagonal
          if (trightdiag && row - i >= 0 && col + i < 8 && !board[row - i][col + i]) moves.push([piece, row, col, row - i, col + i]);
          else if (trightdiag && row - i >= 0 && col + i < 8 && board[row - i][col + i] != "") {
            let bishop = board[row][col];
            let attackPoint = board[row - i][col + i];
            // ch lowercase, b[row+i][col] uppercase
            // ch uppercase, b[row+i][col] lowercase
            if ((isUpperCase(bishop) && !isUpperCase(attackPoint)) ||
              (!isUpperCase(bishop) && isUpperCase(attackPoint)))
              moves.push([piece, row, col, row - i, col + i]);
            trightdiag = false;
          }
          // Bottom-left diagonal
          if (bleftdiag && row + i < 8 && col - i >= 0 && !board[row + i][col - i]) moves.push([piece, row, col, row + i, col - i]);
          else if (bleftdiag && row + i < 8 && col - i >= 0 && board[row + i][col - i] != "") {
            let bishop = board[row][col];
            let attackPoint = board[row + i][col - i];
            // ch lowercase, b[row+i][col] uppercase
            // ch uppercase, b[row+i][col] lowercase
            if ((isUpperCase(bishop) && !isUpperCase(attackPoint)) ||
              (!isUpperCase(bishop) && isUpperCase(attackPoint)))
              moves.push([piece, row, col, row + i, col - i]);
            bleftdiag = false;
          }
          // Bottom-right diagonal
          if (brightdiag && row + i < 8 && col + i < 8 && !board[row + i][col + i]) moves.push([piece, row, col, row + i, col + i]);
          else if (brightdiag && row + i < 8 && col + i < 8 && board[row + i][col + i] != "") {
            let bishop = board[row][col];
            let attackPoint = board[row + i][col + i];
            // ch lowercase, b[row+i][col] uppercase
            // ch uppercase, b[row+i][col] lowercase
            if ((isUpperCase(bishop) && !isUpperCase(attackPoint)) ||
              (!isUpperCase(bishop) && isUpperCase(attackPoint)))
              moves.push([piece, row, col, row + i, col + i]);
            brightdiag = false;
          }
        }
        break;

      case "q":
        let qforwardMotion = true, qbackwardMotion = true, qleftMotion = true, qrightMotion = true;
        for (let i = 1; i < 8; i++) {
          if (qforwardMotion && row + i < 8 && board[row + i][col] == "") moves.push([piece, row, col, row + i, col]);
          else if (qforwardMotion && row + i < 8 && board[row + i][col] != "") {
            // check if it is attacking a piece
            let rook = board[row][col];
            let attackPoint = board[row + i][col];
            // ch lowercase, b[row+i][col] uppercase
            // ch uppercase, b[row+i][col] lowercase
            if ((isUpperCase(rook) && !isUpperCase(attackPoint)) ||
              (!isUpperCase(rook) && isUpperCase(attackPoint)))
              moves.push([piece, row, col, row + i, col]);
            qforwardMotion = false;
          }
          if (qbackwardMotion && row - i >= 0 && board[row - i][col] == "") moves.push([piece, row, col, row - i, col]);
          else if (qbackwardMotion && row - i >= 0 && board[row - i][col] != "") {
            // check if it is attacking a piece
            let rook = board[row][col];
            let attackPoint = board[row - i][col];
            // ch lowercase, b[row-i][col] uppercase
            // ch uppercase, b[row-i][col] lowercase
            if ((isUpperCase(rook) && !isUpperCase(attackPoint)) ||
              (!isUpperCase(rook) && isUpperCase(attackPoint)))
              moves.push([piece, row, col, row - i, col]);
            qbackwardMotion = false;
          }
          if (qrightMotion && col + i < 8 && !board[row][col + i]) moves.push([piece, row, col, row, col + i]);
          else if (qrightMotion && col + i < 8 && board[row][col + i] != "") {
            // check if it is attacking a piece
            let rook = board[row][col];
            let attackPoint = board[row][col + i];
            // ch lowercase, b[row-i][col] uppercase
            // ch uppercase, b[row-i][col] lowercase
            if ((isUpperCase(rook) && !isUpperCase(attackPoint)) ||
              (!isUpperCase(rook) && isUpperCase(attackPoint)))
              moves.push([piece, row, col, row, col + i]);
            qrightMotion = false;
          }
          if (qleftMotion && col - i >= 0 && !board[row][col - i]) moves.push([piece, row, col, row, col - i]);
          else if (qleftMotion && col - i >= 0 && board[row][col - i] != "") {
            // check if it is attacking a piece
            let rook = board[row][col];
            let attackPoint = board[row][col - i];
            // ch lowercase, b[row-i][col] uppercase
            // ch uppercase, b[row-i][col] lowercase
            if ((isUpperCase(rook) && !isUpperCase(attackPoint)) ||
              (!isUpperCase(rook) && isUpperCase(attackPoint)))
              moves.push([piece, row, col, row, col - i]);
            qleftMotion = false;
          }
          if (!qforwardMotion && !qbackwardMotion && !qleftMotion && !qrightMotion) break;
        }
        // Bishop-like moves (diagonal)
        let qtleftdiag = true, qtrightdiag = true,
          qbleftdiag = true, qbrightdiag = true;

        for (let i = 1; i < 8; i++) {
          // Top-left diagonal
          if (qtleftdiag && row - i >= 0 && col - i >= 0 && !board[row - i][col - i]) moves.push([piece, row, col, row - i, col - i]);
          else if (qtleftdiag && row - i >= 0 && col - i >= 0 && board[row - i][col - i] != "") {
            let bishop = board[row][col];
            let attackPoint = board[row - i][col - i];
            // ch lowercase, b[row+i][col] uppercase
            // ch uppercase, b[row+i][col] lowercase
            if ((isUpperCase(bishop) && !isUpperCase(attackPoint)) ||
              (!isUpperCase(bishop) && isUpperCase(attackPoint)))
              moves.push([piece, row, col, row - i, col - i]);
            qtleftdiag = false;
          }
          // Top-right diagonal
          if (qtrightdiag && row - i >= 0 && col + i < 8 && !board[row - i][col + i]) moves.push([piece, row, col, row - i, col + i]);
          else if (qtrightdiag && row - i >= 0 && col + i < 8 && board[row - i][col + i] != "") {
            let bishop = board[row][col];
            let attackPoint = board[row - i][col + i];
            // ch lowercase, b[row+i][col] uppercase
            // ch uppercase, b[row+i][col] lowercase
            if ((isUpperCase(bishop) && !isUpperCase(attackPoint)) ||
              (!isUpperCase(bishop) && isUpperCase(attackPoint)))
              moves.push([piece, row, col, row - i, col + i]);
            qtrightdiag = false;
          }
          // Bottom-left diagonal
          if (qbleftdiag && row + i < 8 && col - i >= 0 && !board[row + i][col - i]) moves.push([piece, row, col, row + i, col - i]);
          else if (qbleftdiag && row + i < 8 && col - i >= 0 && board[row + i][col - i] != "") {
            let bishop = board[row][col];
            let attackPoint = board[row + i][col - i];
            // ch lowercase, b[row+i][col] uppercase
            // ch uppercase, b[row+i][col] lowercase
            if ((isUpperCase(bishop) && !isUpperCase(attackPoint)) ||
              (!isUpperCase(bishop) && isUpperCase(attackPoint)))
              moves.push([piece, row, col, row + i, col - i]);
            qbleftdiag = false;
          }
          // Bottom-right diagonal
          if (qbrightdiag && row + i < 8 && col + i < 8 && !board[row + i][col + i]) moves.push([piece, row, col, row + i, col + i]);
          else if (qbrightdiag && row + i < 8 && col + i < 8 && board[row + i][col + i] != "") {
            let bishop = board[row][col];
            let attackPoint = board[row + i][col + i];
            // ch lowercase, b[row+i][col] uppercase
            // ch uppercase, b[row+i][col] lowercase
            if ((isUpperCase(bishop) && !isUpperCase(attackPoint)) ||
              (!isUpperCase(bishop) && isUpperCase(attackPoint)))
              moves.push([piece, row, col, row + i, col + i]);
            qbrightdiag = false;
          }
        }
        break;

      default:
        break;
    }

    return moves;
  };

  const filterFromAllMoves = (piece, row, col) => {
    const filteredMovesOfPiece = [];
    for (let i = 0; i < allMoves.length; i++) {
      const [movePiece, movePieceRow, movePieceCol,
        movePieceAttackRow, movePieceAttackCol] = allMoves[i];

      // If the piece, row, and column match, add the attack position to filteredMoves
      if (movePiece === piece && movePieceRow === row && movePieceCol === col) {
        filteredMovesOfPiece.push([movePieceAttackRow, movePieceAttackCol]);
      }
    }

    return filteredMovesOfPiece;

  }

  const handleSquareClick = (row, col) => {
    const piece = board[row][col];
    if (isSquareSelected && selectedSquare[0] === row && selectedSquare[1] === col) {
      setSelectedSquare([]);
      setIsSquareSelected(false);
      setValidMoves([]);
      return;
    }
    if (!piece || (isWhiteTurn && !isUpperCase(piece)) || (!isWhiteTurn && isUpperCase(piece))) return;
    setIsSquareSelected(true);
    setSelectedSquare([row, col]);
    setValidMoves(filterFromAllMoves(piece, row, col));
  };

  // Handle Promotion Finalization
  const handlePromotion = (promotedPiece, row, col, fromRow, fromCol, capturedPiece) => {
    // Apply the move to the board
    const newBoard = [...board];
    // Ensure deep copy of rows involved? 
    // For safety:
    // newBoard[row] = [...board[row]];
    // newBoard[fromRow] = [...board[fromRow]]; // if diff

    // Remove pawn from old square
    newBoard[fromRow][fromCol] = "";

    // Place promoted piece on new square
    // Note: promotedPiece should be "Q", "R", etc.
    // Match case to player color? 
    // If pawn was "P" (White), promoted piece should be Uppercase.
    // If pawn was "p" (Black), promoted piece should be Lowercase.

    // The modal usually helps select, but let's ensure case.
    const isWhitePiece = newBoard[row][col] === "P" || isWhite; // Assuming isWhite prop is reliable or context
    // Actually, we passed 'oldP' (original pawn) in promotingPawn array.
    // But simpler:
    // If row is 0, it's White promoting (P). If row 7, Black (p)? 
    // Wait, standard view: White starts at 6, moves to 0? No, indices 6->0 is UP?
    // Board: 0 is Top (Black side normally). 
    // White Pieces at 6,7 ("P"). Black at 0,1 ("p", "r").
    // So White moves 6 -> 0. Black moves 1 -> 7.

    const finalPiece = (row === 0) ? promotedPiece.toUpperCase() : promotedPiece.toLowerCase();

    newBoard[row][col] = finalPiece;

    setBoard(newBoard);
    setShowModal(false);
    setPromotingPawn(null); // Clear

    // Finalize in GameContainer / History
    // We pass the finalPiece so the board state is accurate.

    updatePrevMove(fromRow, fromCol, row, col, finalPiece, capturedPiece, false, "rnbqkbnr...");
  };

  // Placeholder/Legacy function if checks needed
  const isCheckMate = () => {
    return false;
  };

  const handleDragStart = (e, row, col) => {
    const piece = board[row][col];
    if (!piece) {
      e.preventDefault();
      return;
    }

    // Determine piece color
    const isPieceWhite = isUpperCase(piece); // Use isUpperCase for piece color

    console.log("Drag Start: gameMode=", gameMode, "isWhite=", isWhite, "Piece=", piece);

    // 1. Enforce Player Role (You can only move YOUR pieces)
    // If we are in 'pass_play' or 'bot' mode (user is white vs bot), we might want to allow moving based on turn only.
    // For 'pass_play', anyone can move for the current turn.
    // We treat any mode that is NOT 'online' as a local/bot game where we might need flexibility.
    const isLocalGame = gameMode !== 'online';

    // In local game, you can move if it's your turn (logic handled by 2. Enforce Turn below)
    // So we skip the "Player Identity" check for local games.

    if (!isLocalGame) {
      // Enforce online identity
      if (isWhite && !isPieceWhite) {
        e.preventDefault();
        return;
      }
      if (!isWhite && isPieceWhite) {
        e.preventDefault();
        return;
      }
    }

    // 2. Enforce Turn (You can only move on YOUR turn)
    // isWhiteTurn tells us if it's White's turn.
    // If it's White's turn (isWhiteTurn === true) and the piece is black (!isPieceWhite)
    if (isWhiteTurn && !isPieceWhite) {
      // It's White's turn, but trying to move Black
      e.preventDefault();
      return;
    }
    // If it's Black's turn (isWhiteTurn === false) and the piece is white (isPieceWhite)
    if (!isWhiteTurn && isPieceWhite) {
      // It's Black's turn, but trying to move White
      e.preventDefault();
      return;
    }

    // Allow drag
    setIsSquareSelected(true);
    setSelectedSquare([row, col]);
    e.dataTransfer.setData("piece", piece);
    e.dataTransfer.setData("fromRow", row);
    e.dataTransfer.setData("fromCol", col);

    // Calculate valid moves for highlighting
    const moves = filterFromAllMoves(piece, row, col); // Changed to filterFromAllMoves as per original logic
    setValidMoves(moves);
  };

  const isKingInCheck = () => {
    for (let i = 0; i < 8; i++) {
      for (let j = 0; j < 8; j++) {
        const piece = board[i][j];
        if ((isWhiteTurn && isUpperCase(piece)) || (!isWhiteTurn && !isUpperCase(piece))) {
          const kingRow = isWhiteTurn ? blackKingCoordinates[0] : whiteKingCoordinates[0];
          const kingCol = isWhiteTurn ? blackKingCoordinates[1] : whiteKingCoordinates[1];
          const moves = getValidMoves(piece, i, j);
          if (moves.some(([alpha, beta, gamma, r, c]) => r === kingRow && c === kingCol)) {
            // console.log("check");
            if (isWhiteTurn) {
              setIsKingInCheckHook(prevState => [prevState[0], true]); // Set the black king in check
            } else {
              setIsKingInCheckHook(prevState => [true, prevState[1]]); // Set the white king in check
            }

            console.log(isKingInCheckHook[0]);

            return true;
          }
        }
      }
    }
    return false;
  }


  const convertBoardToFEN = (board) => {
    const rows = [];
    for (let row of board) {
      let rowStr = '';
      let emptyCount = 0;

      for (let square of row) {
        if (square === '') {
          emptyCount++;
        } else {
          if (emptyCount > 0) {
            rowStr += emptyCount;
            emptyCount = 0;
          }
          rowStr += square;
        }
      }

      if (emptyCount > 0) {
        rowStr += emptyCount;
      }

      rows.push(rowStr);
    }

    const boardFEN = rows.join('/');

    // FEN Structure: 
    // <board> <active color> <castling rights> <en passant target> <halfmove clock> <fullmove number>
    // For the sake of simplicity, let's assume default values for castling, en passant, and move counters:
    const activeColor = 'w'; // white starts
    const castlingRights = 'KQkq'; // Assuming all castling rights are available
    const enPassant = '-'; // No en passant initially
    const halfMoveClock = 0; // No half moves yet
    const fullMoveNumber = 1; // The game starts with move number 1

    // Combine the parts into a full FEN string
    const fen = boardFEN + " " + activeColor + " " + castlingRights + " " + enPassant + " " + halfMoveClock + " " + fullMoveNumber;

    return fen;
  };


  // piece(non-pawn) + capture(x) + squareTo + check(+)/checkmate(#)
  // for castling --> O-O, O-O-O
  // for checkmate --> qg7#
  const updatePrevMove = (fr, fc, tr, tc, piece, capturedPiece, castled, fenBefore) => {
    // Construct proper algebraic notation for moveFrom and moveTo
    // draggedPiece.row, draggedPiece.col are the SOURCE indices.
    // r, c are the DESTINATION indices.

    // a8 = (0,0), h1 = (7,7)
    // rank = 8 - row
    // file = char(97 + col)

    // Source:
    const fromFile = String.fromCharCode(97 + fc);
    const fromRank = 8 - fr;
    const moveFromStr = fromFile + fromRank; // e.g. "e2"

    // Dest:
    const toFile = String.fromCharCode(97 + tc);
    const toRank = 8 - tr;
    const moveToStr = toFile + toRank; // e.g. "e4"

    // Legacy support variables
    const sqnumfrom = 8 - fr;
    const sqnumto = 8 - tr;

    let moveFrom = moveFromStr;
    let moveTo = moveToStr;

    if (castled) {
      if (tc === 2) {
        // long castle
        moveTo = "O-O-O";
        if (fr === 0) {
          setRooksMoved([rooksMoved[0], rooksMoved[1], rooksMoved[2], true]);
          setKingsMoved([kingsMoved[0], true]);
        }
        else if (fr === 7) {
          setRooksMoved([rooksMoved[0], true, rooksMoved[2], rooksMoved[3]]);
          setKingsMoved([true, kingsMoved[1]]);
        }
      }
      else {
        moveTo = "O-O";
        if (fr === 0) {
          setRooksMoved([rooksMoved[0], rooksMoved[1], rooksMoved[2], true]);
          setKingsMoved([kingsMoved[0], true]);
        }
        else if (fr === 7) {
          setRooksMoved([rooksMoved[0], rooksMoved[1], true, rooksMoved[3]]);
          // I need to see the render loop first.
        }
      }
    } else {
      // Standard move or capture
      // Do NOT modify moveFrom/moveTo strings with integers. 
      // Keep them as "e2", "e4" for chess.js validation.

      // If we really need legacy "e22" format for backend, we should use a separate field 
      // OR ensure backend accepts standard algebraic.
      // Based on error "Invalid move: {from: g22}", the frontend chess.js validation is failing.
      // So variables passed to addMove MUST be clean.

      if (capturedPiece !== "") {
        // Standard algebraic for capture: "exd5" or "Qxd5"
        // For now, let's keep it simple: "e2-e4" or "e4xd5" in a display friendly format 
        // BUT moveFrom/moveTo should stay "e2", "e4".

        // If we want to construct a "notation" string for display, let's do that separate.
        // But the `addMove` function expects an object that might be used for validation.
      }
    }


    if (isKingInCheck()) {
      // moveTo += "+"; // This might also break things if used for validation
      // Let's decide: are moveFrom/moveTo used for LOGIC or DISPLAY?
      // The error comes from GameContainer: invalid move {from: "g22"...}
      // This means updatePrevMove calls addMove -> GameContainer handleBoardMove -> game.move({from: move.moveFrom...})

      // CONCLUSION: moveFrom and moveTo MUST be pure algebraic "e2", "e4".
    }
    else {
      setIsKingInCheckHook([false, false]);
    }

    // Valid for logic:
    const finalMoveFrom = moveFromStr; // "e2"
    const finalMoveTo = moveToStr;     // "e4"

    // For display (SAN), we can let chess.js handle it or construct it.
    // Let's just pass the raw algebraic coordinates.

    const fenAfter = convertBoardToFEN(board);
    const createdAt = new Date().toISOString();

    setPrevMove({ piece, moveFrom: finalMoveFrom, moveTo: finalMoveTo, sqnumfrom, sqnumto, tc, tr });

    addMove({
      piece,
      moveFrom: finalMoveFrom,
      moveTo: finalMoveTo,
      fromRow: fr,
      fromCol: fc,
      toRow: tr,
      toCol: tc,
      sqnumfrom,
      sqnumto,
      tc,
      tr,
      fenBefore,
      fenAfter,
      createdAt
    });

    // after effects
    if (piece === "R" && fc === 0) {
      // queen side rook moved white
      setRooksMoved([rooksMoved[0], true, rooksMoved[2], rooksMoved[3]]);
    }
    else if (piece === "R" && fc === 7) {
      // king side rook white
      setRooksMoved([true, rooksMoved[1], rooksMoved[2], rooksMoved[3]]);
    }
    else if (piece === "r" && fc === 0) {
      setRooksMoved([rooksMoved[0], rooksMoved[1], rooksMoved[2], true]);
    }
    else if (piece === "r" && fc === 7) {
      // king side rook black
      setRooksMoved([rooksMoved[0], rooksMoved[1], true, rooksMoved[3]]);
    }

    if (piece === "K") {
      setKingsMoved([true, kingsMoved[1]]);
      setWhiteKingCoordinates([tr, tc]);
    }
    else if (piece === "k") {
      setKingsMoved([kingsMoved[0], true]);
      setBlackKingCoordinates([tr, tc]);
    }

  }




  const getMovesOfPlayer = () => {
    setPrevAllMoves(allMoves);
    setAllMoves([]);
    for (let i = 0; i < 8; i++) {
      for (let j = 0; j < 8; j++) {
        const piece = board[i][j];
        if (piece && ((isUpperCase(piece) && isWhiteTurn) || (!isUpperCase(piece) && !isWhiteTurn))) {
          const newMoves = getValidMoves(piece, i, j);
          setAllMoves((moves) => [...moves, ...newMoves]);
        }
      }
    }

  }

  const handleDrop = (e, row, col) => {
    e.preventDefault();
    const piece = e.dataTransfer.getData("piece");
    const fromRow = parseInt(e.dataTransfer.getData("fromRow"));
    const fromCol = parseInt(e.dataTransfer.getData("fromCol"));

    // Basic prevents
    if (fromRow === row && fromCol === col) return;

    // Strict Validation
    const toAlgebraic = (r, c) => {
      const file = String.fromCharCode(97 + c);
      const rank = 8 - r;
      return `${file}${rank}`;
    };
    const fromAlg = toAlgebraic(fromRow, fromCol);
    const toAlg = toAlgebraic(row, col);

    if (validateMove && !validateMove(fromAlg, toAlg)) {
      console.log("Illegal move rejected:", fromAlg, "->", toAlg);
      return;
    }

    const newBoard = board.map(r => [...r]);
    let capturedPiece = newBoard[row][col];

    // Check Promotion FIRST
    // If it is a pawn reaching the last rank
    if ((piece === "p" && row === 7) || (piece === "P" && row === 0)) {
      // Store context and show modal. DO NOT update board yet.
      setPromotingPawn([row, col, piece, fromRow, fromCol, capturedPiece]);
      setShowModal(true);
      return;
    }

    // Normal Move Logic (Non-Promotion)
    const fenBefore = convertBoardToFEN(board);

    // En Passant Logic
    // If moving pawn to empty square diagonally
    if (piece.toLowerCase() === "p" && capturedPiece === "" && Math.abs(col - fromCol) === 1) {
      // It's en passant. Remove the pawn behind.
      if (piece === "P") { // White moving up
        capturedPiece = newBoard[row + 1][col];
        newBoard[row + 1][col] = "";
      } else { // Black moving down
        capturedPiece = newBoard[row - 1][col];
        newBoard[row - 1][col] = "";
      }
    }

    // Castling Logic
    let castled = false;
    if (piece.toLowerCase() === "k" && Math.abs(col - fromCol) === 2) {
      // castling
      castled = true;

      // white short
      if (piece === "K" && col === 6) {
        const rook = newBoard[row][7];
        newBoard[row][7] = "";
        newBoard[row][5] = rook;
      }
      // white long
      if (piece === "K" && col === 2) {
        const rook = newBoard[row][0];
        newBoard[row][0] = "";
        newBoard[row][3] = rook;
      }
      // black short
      if (piece === "k" && col === 6) {
        const rook = newBoard[row][7];
        newBoard[row][7] = "";
        newBoard[row][5] = rook;
      }
      // black long
      if (piece === "k" && col === 2) {
        const rook = newBoard[row][0];
        newBoard[row][0] = "";
        newBoard[row][3] = rook;
      }
    }

    // Move the piece
    newBoard[row][col] = piece;
    newBoard[fromRow][fromCol] = "";

    setBoard(newBoard);

    // Update State
    updatePrevMove(fromRow, fromCol, row, col, piece, capturedPiece, castled, fenBefore);
    setIsWhiteTurn(!isWhiteTurn);

    setIsSquareSelected(false);
    setSelectedSquare([]);
    setValidMoves([]);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  // Determine rows to render based on player color
  const renderedRows = isWhite ? board : [...board].reverse();

  return (
    <div className="board" ref={boardRef} style={{ width: boardSize, height: boardSize }}>
      {renderedRows.map((row, rowIndex) => {
        // If flipped, the visual rowIndex 0 corresponds to data rowIndex 7.
        const actualRowIndex = isWhite ? rowIndex : 7 - rowIndex;

        return (
          <React.Fragment key={actualRowIndex}>
            <div className="board-row">
              {(isWhite ? row : [...row].reverse()).map((square, colIndex) => {
                const actualColIndex = isWhite ? colIndex : 7 - colIndex;

                // Calculate derived values for this square
                const isDark = (actualRowIndex + actualColIndex) % 2 === 1;
                const isSelected = isSquareSelected && selectedSquare[0] === actualRowIndex && selectedSquare[1] === actualColIndex;
                const isValidMove = validMoves.some(([r, c]) => r === actualRowIndex && c === actualColIndex);

                // Fix isPrevMove check to safe access properties
                const isPrevMove = prevMove && (
                  (prevMove.sqnumfrom === 8 - actualRowIndex && prevMove.moveFrom && prevMove.moveFrom.includes(String.fromCharCode(97 + actualColIndex))) ||
                  (prevMove.tr === actualRowIndex && prevMove.tc === actualColIndex)
                );

                const sqName = String.fromCharCode(97 + actualColIndex) + (8 - actualRowIndex);

                return (
                  <div
                    key={`${actualRowIndex} -${actualColIndex} `}
                    className={`square ${isDark ? "dark" : "light"} ${isSelected ? "selected" : ""} ${isValidMove ? "valid" : ""} ${isPrevMove ? "highlight" : ""} `}
                    onClick={() => handleSquareClick(actualRowIndex, actualColIndex)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => handleDrop(e, actualRowIndex, actualColIndex)}
                    draggable={square !== ""}
                    onDragStart={(e) => handleDragStart(e, actualRowIndex, actualColIndex)}
                    data-square={sqName}
                  >
                    <span style={{
                      color: isUpperCase(square) ? '#ffffff' : '#000000', // Solid Black for max contrast
                      // Thicker, multi-layered shadows for "Bold" outline effect
                      textShadow: isUpperCase(square)
                        ? '-1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000, 1px 1px 0 #000, 0 0 2px #000, 0 2px 4px rgba(0,0,0,0.4)' // Very bold black outline for White
                        : '-1px -1px 0 #fff, 1px -1px 0 #fff, -1px 1px 0 #fff, 1px 1px 0 #fff, 0 0 2px #fff, 0 2px 4px rgba(0,0,0,0.4)', // Very bold white outline for Black
                      fontWeight: '900', // Max boldness
                      fontSize: '3rem', // Decreased from 4rem as requested
                      cursor: 'grab',
                      lineHeight: '1',
                      display: 'block' // Ensure transforms work smoothly
                    }}>
                      {getPieceIcon(square)}
                    </span>
                  </div>
                );
              })}
            </div>
          </React.Fragment>
        );
      })}

      {/* Promotion Modal */}
      {showModal && (
        <div className="modal-overlay">
          <PromotionModal
            onPromote={(promotedPiece) => {
              // promotingPawn contains: [targetRow, targetCol, originalPawnChar, fromRow, fromCol, capturedPiece]
              // Check if promotingPawn has all 6 args. If not (legacy), handle carefully.
              // I updated setPromotingPawn to store 6 args in handleDrop.

              const [r, c, oldP, fr, fc, cap] = promotingPawn;
              handlePromotion(promotedPiece, r, c, fr, fc, cap);
            }}
          />
        </div>
      )}
    </div>
  );
};

export default Board;

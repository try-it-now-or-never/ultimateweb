/* ============================================================
   ultimateweb — chess.js
   Šachy s plnými pravidly, bot s minimaxem a alfa-beta ořezem.
   Veřejné rozhraní: window.UltimateChessGame
   Připraveno pro budoucí online režim: stav hry je oddělený od UI,
   tahy jdou přes playMove(), takže lze doplnit přijímání tahů ze sítě.
   ============================================================ */
'use strict';

(function () {
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const FILES = 'abcdefgh';
  const GLYPH = { K: '♚', Q: '♛', R: '♜', B: '♝', N: '♞', P: '♟' };
  const SAN_LETTER = { K: 'K', Q: 'D', R: 'V', B: 'S', N: 'J' };
  const VALUES = { P: 100, N: 320, B: 330, R: 500, Q: 900, K: 0 };
  const MATE = 100000;

  const KNIGHT_STEPS = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];
  const KING_STEPS = [[0, 1], [1, 1], [1, 0], [1, -1], [0, -1], [-1, -1], [-1, 0], [-1, 1]];
  const ROOK_DIRS = [[0, 1], [1, 0], [0, -1], [-1, 0]];
  const BISHOP_DIRS = [[1, 1], [1, -1], [-1, -1], [-1, 1]];

  /* ---------------- stav hry ---------------- */
  let state = null;
  let mode = 'bot';          // 'bot' | 'hotseat' | (budoucnost: 'online')
  let botLevel = 2;
  let history = [];
  let selected = null;
  let selectedMoves = [];
  let lastMove = null;
  let legalForPosition = [];
  let over = false;
  let resultText = '';
  let thinking = false;
  let pendingPromotion = null;
  let botTimer = null;
  let built = false;
  let cells = [];
  let positionCounts = new Map();

  function colorOf(piece) {
    if (!piece) return null;
    return piece === piece.toUpperCase() ? 'w' : 'b';
  }

  function otherColor(color) {
    return color === 'w' ? 'b' : 'w';
  }

  function squareName(index) {
    return FILES[index % 8] + (8 - Math.floor(index / 8));
  }

  function initialState() {
    const board = new Array(64).fill('');
    const back = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'];
    for (let file = 0; file < 8; file++) {
      board[file] = back[file];
      board[8 + file] = 'p';
      board[48 + file] = 'P';
      board[56 + file] = back[file].toUpperCase();
    }
    return {
      board,
      turn: 'w',
      castling: { wK: true, wQ: true, bK: true, bQ: true },
      ep: null,
      halfmove: 0
    };
  }

  function positionKey() {
    return state.board.join('') + state.turn +
      (state.castling.wK ? 'K' : '') + (state.castling.wQ ? 'Q' : '') +
      (state.castling.bK ? 'k' : '') + (state.castling.bQ ? 'q' : '') +
      (state.ep === null ? '-' : state.ep);
  }

  /* ---------------- útoky a šach ---------------- */
  function isAttacked(board, square, byColor) {
    const file = square % 8;
    const rank = Math.floor(square / 8);

    // pěšci
    const pawnRow = rank + (byColor === 'w' ? 1 : -1);
    if (pawnRow >= 0 && pawnRow < 8) {
      for (const df of [-1, 1]) {
        const f = file + df;
        if (f < 0 || f > 7) continue;
        const piece = board[pawnRow * 8 + f];
        if (piece && colorOf(piece) === byColor && piece.toUpperCase() === 'P') return true;
      }
    }

    // koně
    for (const [df, dr] of KNIGHT_STEPS) {
      const f = file + df;
      const r = rank + dr;
      if (f < 0 || f > 7 || r < 0 || r > 7) continue;
      const piece = board[r * 8 + f];
      if (piece && colorOf(piece) === byColor && piece.toUpperCase() === 'N') return true;
    }

    // král
    for (const [df, dr] of KING_STEPS) {
      const f = file + df;
      const r = rank + dr;
      if (f < 0 || f > 7 || r < 0 || r > 7) continue;
      const piece = board[r * 8 + f];
      if (piece && colorOf(piece) === byColor && piece.toUpperCase() === 'K') return true;
    }

    // věže a dámy
    for (const [df, dr] of ROOK_DIRS) {
      let f = file + df;
      let r = rank + dr;
      while (f >= 0 && f < 8 && r >= 0 && r < 8) {
        const piece = board[r * 8 + f];
        if (piece) {
          const type = piece.toUpperCase();
          if (colorOf(piece) === byColor && (type === 'R' || type === 'Q')) return true;
          break;
        }
        f += df;
        r += dr;
      }
    }

    // střelci a dámy
    for (const [df, dr] of BISHOP_DIRS) {
      let f = file + df;
      let r = rank + dr;
      while (f >= 0 && f < 8 && r >= 0 && r < 8) {
        const piece = board[r * 8 + f];
        if (piece) {
          const type = piece.toUpperCase();
          if (colorOf(piece) === byColor && (type === 'B' || type === 'Q')) return true;
          break;
        }
        f += df;
        r += dr;
      }
    }

    return false;
  }

  function findKing(board, color) {
    const target = color === 'w' ? 'K' : 'k';
    return board.indexOf(target);
  }

  function isInCheck(position, color) {
    const king = findKing(position.board, color);
    if (king < 0) return false;
    return isAttacked(position.board, king, otherColor(color));
  }

  /* ---------------- generování tahů ---------------- */
  function addPawnMove(moves, from, to, piece, capture, promoRank, extra) {
    const rank = Math.floor(to / 8);
    if (rank === promoRank) {
      for (const promo of ['Q', 'R', 'B', 'N']) {
        moves.push({ from, to, piece, capture, promo, ...extra });
      }
    } else {
      moves.push({ from, to, piece, capture, promo: null, ...extra });
    }
  }

  function pseudoMoves(position) {
    const moves = [];
    const color = position.turn;
    const board = position.board;

    for (let from = 0; from < 64; from++) {
      const piece = board[from];
      if (!piece || colorOf(piece) !== color) continue;
      const type = piece.toUpperCase();
      const file = from % 8;
      const rank = Math.floor(from / 8);

      if (type === 'P') {
        const dir = color === 'w' ? -1 : 1;
        const startRank = color === 'w' ? 6 : 1;
        const promoRank = color === 'w' ? 0 : 7;
        const oneRow = rank + dir;

        if (oneRow >= 0 && oneRow < 8) {
          const one = oneRow * 8 + file;
          if (!board[one]) {
            addPawnMove(moves, from, one, piece, null, promoRank, {});
            const twoRow = rank + dir * 2;
            if (rank === startRank) {
              const two = twoRow * 8 + file;
              if (!board[two]) moves.push({ from, to: two, piece, capture: null, promo: null, double: true });
            }
          }
          for (const df of [-1, 1]) {
            const f = file + df;
            if (f < 0 || f > 7) continue;
            const to = oneRow * 8 + f;
            const target = board[to];
            if (target && colorOf(target) !== color) {
              addPawnMove(moves, from, to, piece, target, promoRank, {});
            } else if (!target && position.ep === to) {
              moves.push({ from, to, piece, capture: color === 'w' ? 'p' : 'P', promo: null, ep: true });
            }
          }
        }
        continue;
      }

      if (type === 'N' || type === 'K') {
        const steps = type === 'N' ? KNIGHT_STEPS : KING_STEPS;
        for (const [df, dr] of steps) {
          const f = file + df;
          const r = rank + dr;
          if (f < 0 || f > 7 || r < 0 || r > 7) continue;
          const to = r * 8 + f;
          const target = board[to];
          if (!target || colorOf(target) !== color) {
            moves.push({ from, to, piece, capture: target || null, promo: null });
          }
        }
        continue;
      }

      const dirs = type === 'R' ? ROOK_DIRS : type === 'B' ? BISHOP_DIRS : ROOK_DIRS.concat(BISHOP_DIRS);
      for (const [df, dr] of dirs) {
        let f = file + df;
        let r = rank + dr;
        while (f >= 0 && f < 8 && r >= 0 && r < 8) {
          const to = r * 8 + f;
          const target = board[to];
          if (target) {
            if (colorOf(target) !== color) moves.push({ from, to, piece, capture: target, promo: null });
            break;
          }
          moves.push({ from, to, piece, capture: null, promo: null });
          f += df;
          r += dr;
        }
      }
    }

    // rošáda
    const kingSquare = color === 'w' ? 60 : 4;
    if (board[kingSquare] && board[kingSquare].toUpperCase() === 'K' && colorOf(board[kingSquare]) === color) {
      const enemy = otherColor(color);
      const kingSide = position.castling[color + 'K'];
      const queenSide = position.castling[color + 'Q'];
      if (kingSide && !board[kingSquare + 1] && !board[kingSquare + 2] &&
          !isAttacked(board, kingSquare, enemy) &&
          !isAttacked(board, kingSquare + 1, enemy) &&
          !isAttacked(board, kingSquare + 2, enemy)) {
        moves.push({
          from: kingSquare, to: kingSquare + 2, piece: board[kingSquare], capture: null, promo: null,
          castle: 'K', rookFrom: kingSquare + 3, rookTo: kingSquare + 1
        });
      }
      if (queenSide && !board[kingSquare - 1] && !board[kingSquare - 2] && !board[kingSquare - 3] &&
          !isAttacked(board, kingSquare, enemy) &&
          !isAttacked(board, kingSquare - 1, enemy) &&
          !isAttacked(board, kingSquare - 2, enemy)) {
        moves.push({
          from: kingSquare, to: kingSquare - 2, piece: board[kingSquare], capture: null, promo: null,
          castle: 'Q', rookFrom: kingSquare - 4, rookTo: kingSquare - 1
        });
      }
    }

    return moves;
  }

  function applyMove(position, move) {
    const board = position.board.slice();
    const color = colorOf(move.piece);
    const type = move.piece.toUpperCase();

    board[move.from] = '';
    if (move.ep) board[move.to + (color === 'w' ? 8 : -8)] = '';
    board[move.to] = move.promo
      ? (color === 'w' ? move.promo : move.promo.toLowerCase())
      : move.piece;

    if (move.castle) {
      board[move.rookTo] = board[move.rookFrom];
      board[move.rookFrom] = '';
    }

    const castling = { ...position.castling };
    if (type === 'K') {
      castling[color + 'K'] = false;
      castling[color + 'Q'] = false;
    }
    if (type === 'R') {
      if (move.from === 63) castling.wK = false;
      if (move.from === 56) castling.wQ = false;
      if (move.from === 7) castling.bK = false;
      if (move.from === 0) castling.bQ = false;
    }
    if (move.to === 63) castling.wK = false;
    if (move.to === 56) castling.wQ = false;
    if (move.to === 7) castling.bK = false;
    if (move.to === 0) castling.bQ = false;

    let ep = null;
    if (type === 'P' && move.double) ep = move.from + (color === 'w' ? -8 : 8);

    return {
      board,
      turn: otherColor(color),
      castling,
      ep,
      halfmove: type === 'P' || move.capture ? 0 : (position.halfmove || 0) + 1
    };
  }

  function generateLegalMoves(position) {
    const color = position.turn;
    return pseudoMoves(position).filter(move => {
      const next = applyMove(position, move);
      return !isInCheck(next, color);
    });
  }

  /* ---------------- notace ---------------- */
  function moveToSan(position, move) {
    if (move.castle === 'K') return withCheck('0-0', position, move);
    if (move.castle === 'Q') return withCheck('0-0-0', position, move);

    const type = move.piece.toUpperCase();
    const capture = Boolean(move.capture);
    let san = '';

    if (type !== 'P') {
      san += SAN_LETTER[type];
      const sameTarget = generateLegalMoves(position).filter(candidate =>
        candidate.to === move.to && candidate.from !== move.from &&
        candidate.piece.toUpperCase() === type && !candidate.castle);
      if (sameTarget.length) {
        const sameFile = sameTarget.some(candidate => candidate.from % 8 === move.from % 8);
        san += sameFile ? String(8 - Math.floor(move.from / 8)) : FILES[move.from % 8];
      }
    } else if (capture) {
      san += FILES[move.from % 8];
    }

    if (capture) san += 'x';
    san += squareName(move.to);
    if (move.promo) san += '=' + SAN_LETTER[move.promo];
    return withCheck(san, position, move);
  }

  function withCheck(san, position, move) {
    const next = applyMove(position, move);
    if (!isInCheck(next, next.turn)) return san;
    return generateLegalMoves(next).length === 0 ? `${san}#` : `${san}+`;
  }

  /* ---------------- vyhodnocení a bot ---------------- */
  function evaluateFor(position, color) {
    let score = 0;
    for (let i = 0; i < 64; i++) {
      const piece = position.board[i];
      if (!piece) continue;
      const type = piece.toUpperCase();
      const value = VALUES[type];
      const file = i % 8;
      const rank = Math.floor(i / 8);
      const center = 14 - (Math.abs(file - 3.5) + Math.abs(rank - 3.5)) * 4;
      let positional = 0;
      if (type === 'N') positional = center * 1.4;
      else if (type === 'B') positional = center * 0.9;
      else if (type === 'Q') positional = center * 0.3;
      else if (type === 'R') positional = center * 0.15;
      else if (type === 'P') {
        const advance = colorOf(piece) === 'w' ? 6 - rank : rank - 1;
        positional = advance * 8 + center * 0.4;
      }
      const signed = colorOf(piece) === 'w' ? value + positional : -(value + positional);
      score += signed;
    }
    return color === 'w' ? score : -score;
  }

  let nodes = 0;
  let deadline = 0;

  function orderMoves(moves) {
    return moves.sort((a, b) => scoreMove(b) - scoreMove(a));
  }

  function scoreMove(move) {
    let score = 0;
    if (move.capture) score += VALUES[move.capture.toUpperCase()] * 2 - VALUES[move.piece.toUpperCase()];
    if (move.promo) score += VALUES[move.promo];
    if (move.castle) score += 40;
    return score;
  }

  function negamax(position, depth, alpha, beta, ply) {
    nodes += 1;
    if (nodes > 200000 || (deadline && Date.now() > deadline)) {
      return evaluateFor(position, position.turn);
    }
    if (depth === 0) return evaluateFor(position, position.turn);

    const moves = orderMoves(generateLegalMoves(position));
    if (!moves.length) {
      return isInCheck(position, position.turn) ? -MATE + ply : 0;
    }

    let best = -Infinity;
    for (const move of moves) {
      const next = applyMove(position, move);
      const score = -negamax(next, depth - 1, -beta, -alpha, ply + 1);
      if (score > best) best = score;
      if (best > alpha) alpha = best;
      if (alpha >= beta) break;
    }
    return best;
  }

  function chooseMove(depth) {
    let moves = generateLegalMoves(state);
    if (!moves.length) return null;

    // podpora proměny: bot bere dámu, pokud není důvod jinak
    const queenMoves = moves.filter(move => !move.promo || move.promo === 'Q');
    if (queenMoves.length) moves = queenMoves;

    if (depth === 1 && Math.random() < 0.25) {
      return moves[Math.floor(Math.random() * moves.length)];
    }

    nodes = 0;
    deadline = Date.now() + 1800;
    orderMoves(moves);

    let bestScore = -Infinity;
    const bestMoves = [];

    for (const move of moves) {
      const next = applyMove(state, move);
      const score = -negamax(next, depth - 1, -Infinity, -bestScore, 1);
      if (score > bestScore) {
        bestScore = score;
        bestMoves.length = 0;
        bestMoves.push(move);
      } else if (score === bestScore) {
        bestMoves.push(move);
      }
      if (deadline && Date.now() > deadline) break;
    }

    if (!bestMoves.length) return moves[0];
    return bestMoves[Math.floor(Math.random() * bestMoves.length)];
  }

  /* ---------------- UI ---------------- */
  function build() {
    if (built) return;
    built = true;

    const boardEl = $('#chess-board');
    boardEl.innerHTML = '';
    cells = [];
    for (let i = 0; i < 64; i++) {
      const cell = document.createElement('button');
      cell.type = 'button';
      cell.className = `chess-cell ${((i % 8) + Math.floor(i / 8)) % 2 === 0 ? 'light' : 'dark'}`;
      cell.dataset.index = String(i);
      cell.setAttribute('role', 'gridcell');
      cell.setAttribute('aria-label', squareName(i));
      boardEl.appendChild(cell);
      cells.push(cell);
    }

    boardEl.addEventListener('click', event => {
      const cell = event.target.closest('.chess-cell');
      if (!cell) return;
      onSquareClick(Number(cell.dataset.index));
    });

    $('#chess-new').addEventListener('click', () => newGame());
    $('#chess-resign').addEventListener('click', resign);
    $('#chess-mode').addEventListener('change', event => {
      mode = event.target.value;
      $('#chess-level-wrap').hidden = mode !== 'bot';
      newGame();
    });
    $('#chess-level').addEventListener('change', event => {
      botLevel = Number(event.target.value) || 2;
    });

    const promoButtons = $('#chess-promo-buttons');
    promoButtons.innerHTML = '';
    for (const promo of ['Q', 'R', 'B', 'N']) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'promo-btn';
      button.textContent = GLYPH[promo];
      button.setAttribute('aria-label', { Q: 'Dáma', R: 'Věž', B: 'Střelec', N: 'Jezdec' }[promo]);
      button.addEventListener('click', () => finishPromotion(promo));
      promoButtons.appendChild(button);
    }
  }

  function newGame() {
    clearTimeout(botTimer);
    botTimer = null;
    thinking = false;
    pendingPromotion = null;
    state = initialState();
    history = [];
    selected = null;
    selectedMoves = [];
    lastMove = null;
    over = false;
    resultText = '';
    legalForPosition = generateLegalMoves(state);
    positionCounts = new Map();
    positionCounts.set(positionKey(), 1);
    $('#chess-promo').hidden = true;
    render();
  }

  function onSquareClick(index) {
    if (!state || over || thinking || pendingPromotion) return;
    if (mode === 'bot' && state.turn === 'b') return;

    if (selected !== null) {
      const candidates = selectedMoves.filter(move => move.to === index);
      if (candidates.length) {
        if (candidates.length > 1 && candidates[0].promo) {
          askPromotion(candidates);
          return;
        }
        playMove(candidates[0]);
        return;
      }
    }

    const piece = state.board[index];
    if (piece && colorOf(piece) === state.turn) {
      selected = index;
      selectedMoves = legalForPosition.filter(move => move.from === index);
    } else {
      selected = null;
      selectedMoves = [];
    }
    render();
  }

  function askPromotion(candidates) {
    pendingPromotion = candidates;
    $('#chess-promo').hidden = false;
    render();
  }

  function finishPromotion(promo) {
    if (!pendingPromotion) return;
    const move = pendingPromotion.find(candidate => candidate.promo === promo);
    pendingPromotion = null;
    $('#chess-promo').hidden = true;
    if (move) playMove(move);
  }

  function playMove(move) {
    if (!state || over) return;

    const san = moveToSan(state, move);
    history.push(san);
    lastMove = { from: move.from, to: move.to };
    state = applyMove(state, move);
    selected = null;
    selectedMoves = [];
    legalForPosition = generateLegalMoves(state);

    const key = positionKey();
    positionCounts.set(key, (positionCounts.get(key) || 0) + 1);

    const finished = checkGameEnd();
    render();
    if (!finished && mode === 'bot' && state.turn === 'b' && !over) {
      scheduleBot();
    }
  }

  function checkGameEnd() {
    if (legalForPosition.length === 0) {
      if (isInCheck(state, state.turn)) {
        over = true;
        resultText = state.turn === 'w' ? 'Mat! Vyhrál černý.' : 'Mat! Vyhrál bílý.';
      } else {
        over = true;
        resultText = 'Pat – remíza.';
      }
      return true;
    }

    if (isInsufficientMaterial()) {
      over = true;
      resultText = 'Remíza – nedostatek materiálu.';
      return true;
    }

    if ((positionCounts.get(positionKey()) || 0) >= 3) {
      over = true;
      resultText = 'Remíza – trojí opakování pozice.';
      return true;
    }

    if (state.halfmove >= 100) {
      over = true;
      resultText = 'Remíza – pravidlo 50 tahů.';
      return true;
    }
    return false;
  }

  function isInsufficientMaterial() {
    const pieces = state.board.filter(Boolean);
    if (pieces.length > 4) return false;
    if (pieces.some(piece => ['P', 'R', 'Q'].includes(piece.toUpperCase()))) return false;
    return pieces.length <= 3;
  }

  function scheduleBot() {
    clearTimeout(botTimer);
    thinking = true;
    updateStatus();
    botTimer = setTimeout(() => {
      botTimer = null;
      if (over || mode !== 'bot' || state.turn !== 'b') {
        thinking = false;
        updateStatus();
        return;
      }
      const depth = Math.max(1, Math.min(3, Number(botLevel) || 2));
      const move = chooseMove(depth);
      thinking = false;
      if (move) playMove(move);
      else updateStatus();
    }, 120);
  }

  function resign() {
    if (over) return;
    if (mode === 'bot') {
      over = true;
      resultText = 'Vzdali jste se. Vyhrál počítač.';
    } else {
      const loser = state.turn === 'w' ? 'bílý' : 'černý';
      const winner = state.turn === 'w' ? 'černý' : 'bílý';
      over = true;
      resultText = `${loser.charAt(0).toUpperCase() + loser.slice(1)} se vzdal. Vyhrál ${winner}.`;
    }
    clearTimeout(botTimer);
    thinking = false;
    updateStatus();
    render();
  }

  function updateStatus() {
    const el = $('#chess-status');
    if (!el) return;

    if (over) {
      el.textContent = resultText;
      return;
    }
    if (thinking) {
      el.textContent = 'Počítač přemýšlí…';
      return;
    }
    const side = state.turn === 'w' ? 'bílý' : 'černý';
    el.textContent = `Na tahu ${side}` + (isInCheck(state, state.turn) ? ' – šach!' : '');
  }

  function render() {
    if (!state) return;

    const checkSquare = isInCheck(state, state.turn) ? findKing(state.board, state.turn) : -1;
    const moveTargets = new Map();
    selectedMoves.forEach(move => {
      if (!moveTargets.has(move.to) || move.capture) moveTargets.set(move.to, move);
    });

    for (let i = 0; i < 64; i++) {
      const cell = cells[i];
      const piece = state.board[i];
      let className = `chess-cell ${(i % 8 + Math.floor(i / 8)) % 2 === 0 ? 'light' : 'dark'}`;

      if (piece) {
        className += colorOf(piece) === 'w' ? ' w' : ' b';
        cell.textContent = GLYPH[piece.toUpperCase()];
      } else {
        cell.textContent = '';
      }
      if (lastMove && (lastMove.from === i || lastMove.to === i)) className += ' last';
      if (selected === i) className += ' selected';
      if (moveTargets.has(i)) className += moveTargets.get(i).capture ? ' capture' : ' move';
      if (checkSquare === i) className += ' check';

      cell.className = className;
      cell.setAttribute('aria-label',
        `${squareName(i)}${piece ? `, ${pieceColorName(piece)} ${pieceName(piece)}` : ''}`);
    }

    renderHistory();
    updateStatus();
  }

  function pieceColorName(piece) {
    return colorOf(piece) === 'w' ? 'bílý' : 'černý';
  }

  function pieceName(piece) {
    return { K: 'král', Q: 'dáma', R: 'věž', B: 'střelec', N: 'jezdec', P: 'pěšec' }[piece.toUpperCase()];
  }

  function renderHistory() {
    const host = $('#chess-moves');
    if (!host) return;
    if (!history.length) {
      host.innerHTML = '<p class="muted small">Zatím žádné tahy.</p>';
      return;
    }
    host.innerHTML = '';
    for (let i = 0; i < history.length; i += 2) {
      const row = document.createElement('div');
      row.className = 'move-row';

      const number = document.createElement('span');
      number.className = 'move-number';
      number.textContent = `${i / 2 + 1}.`;

      const white = document.createElement('span');
      white.className = 'move-san';
      white.textContent = history[i] || '';

      const black = document.createElement('span');
      black.className = 'move-san';
      black.textContent = history[i + 1] || '';

      row.append(number, white, black);
      host.appendChild(row);
    }
    host.scrollTop = host.scrollHeight;
  }

  /* ---------------- veřejné rozhraní ---------------- */
  const chessGame = {
    start() {
      build();
      $('#chess-level-wrap').hidden = mode !== 'bot';
      if (!state) {
        newGame();
      } else {
        render();
        if (!over && mode === 'bot' && state.turn === 'b' && !thinking && !botTimer) {
          scheduleBot();
        }
      }
    },
    stop() {
      clearTimeout(botTimer);
      botTimer = null;
      if (thinking) {
        thinking = false;
        updateStatus();
      }
    },
    reset() {
      newGame();
    },
    // připraveno pro online režim: stačí přijímat tahy ze sítě a volat playMove
    getState() {
      if (!state) return null;
      return {
        board: state.board.slice(),
        turn: state.turn,
        castling: { ...state.castling },
        ep: state.ep,
        history: history.slice(),
        halfmove: state.halfmove,
        over,
        result: resultText,
        mode,
        thinking
      };
    },
    playMove(move) {
      // pro budoucí online režim (stejný formát tahu jako interní)
      if (state && move && typeof move.from === 'number') playMove(move);
    }
  };

  window.UltimateChessGame = chessGame;
})();

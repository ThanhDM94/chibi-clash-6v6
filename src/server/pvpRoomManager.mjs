// Server-Authoritative Realtime PvP Room Manager (Anti-Cheat Fog-of-War, Room Codes, Quick Match, Reconnect & Rematch)

import {
  createMatch,
  startNextTurn,
  resolveTurn,
  getEffectiveStats,
  validateCoreIds,
} from '../engine/gameEngine.js';

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const PLANNING_MS = 50_000;
const SUDDEN_DEATH_MS = 5_000;

export class PvpRoomManager {
  constructor() {
    this.rooms = new Map(); // roomCode -> Room
    this.quickMatchCode = null;
  }

  generateRoomCode() {
    for (let attempt = 0; attempt < 20; attempt++) {
      let code = '';
      for (let i = 0; i < 6; i++) {
        code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
      }
      if (!this.rooms.has(code)) return code;
    }
    return `R${Date.now().toString(36).slice(-5).toUpperCase()}`;
  }

  getStats() {
    let activeMatches = 0;
    let waitingRooms = 0;
    for (const r of this.rooms.values()) {
      if (r.status === 'IN_MATCH') activeMatches++;
      else if (r.status === 'WAITING') waitingRooms++;
    }
    return {
      totalRooms: this.rooms.size,
      activeMatches,
      waitingRooms,
      quickMatchWaiting: Boolean(this.quickMatchCode && this.rooms.has(this.quickMatchCode)),
    };
  }

  // Strictly strip hidden information (opponent's hand & both players' remaining deck order)
  sanitizeStateForSeat(state, viewerSeat) {
    const sanitizePlayer = (p, isViewer) => ({
      id: p.id,
      name: p.name,
      hp: p.hp,
      maxHp: p.maxHp,
      resonance: p.resonance,
      deckCount: p.deck.length,
      discardCount: p.discard.length,
      handCount: p.hand.length,
      // Anti-cheat Fog of War: ONLY the owner sees their 5-card Support Hand!
      hand: isViewer ? p.hand.map(c => ({ ...c })) : [],
      deck: [],
      discard: [],
      board: p.board.map(c => ({
        uid: c.uid,
        ownerId: c.ownerId,
        slotIndex: c.slotIndex,
        cardId: c.cardId,
        name: c.name,
        title: c.title,
        role: c.role,
        element: c.element,
        maxHp: c.maxHp,
        currentHp: c.currentHp,
        baseAtk: c.baseAtk,
        baseDef: c.baseDef,
        baseSpd: c.baseSpd,
        shield: c.shield,
        energy: c.energy,
        maxEnergy: c.maxEnergy,
        isKO: c.isKO,
        koCooldown: c.koCooldown,
        statusEffects: c.statusEffects.map(e => ({ ...e })),
        stats: getEffectiveStats(c),
      })),
    });

    return {
      turn: state.turn,
      maxTurns: state.maxTurns,
      phase: state.phase,
      initiative: state.initiative,
      winner: state.winner,
      winReason: state.winReason,
      stats: { ...state.stats },
      players: {
        P1: sanitizePlayer(state.players.P1, viewerSeat === 'P1'),
        P2: sanitizePlayer(state.players.P2, viewerSeat === 'P2'),
      },
    };
  }

  handleMessage(client, msg) {
    if (!msg || typeof msg.type !== 'string') return;

    switch (msg.type) {
      case 'CREATE_ROOM':
        this.createRoom(client, msg, false);
        break;
      case 'QUICK_MATCH':
        this.quickMatch(client, msg);
        break;
      case 'JOIN_ROOM':
        this.joinRoom(client, msg);
        break;
      case 'SUBMIT_TURN':
        this.submitTurn(client, msg);
        break;
      case 'EMOTE':
        this.broadcastEmote(client, msg);
        break;
      case 'REQUEST_REMATCH':
        this.requestRematch(client, msg);
        break;
      case 'LEAVE_ROOM':
        this.leaveCurrentRoom(client);
        break;
      default:
        break;
    }
  }

  createRoom(client, msg, isQuickMatch = false) {
    this.leaveCurrentRoom(client);

    if (!validateCoreIds(msg.coreIds)) {
      client.send({ type: 'PVP_ERROR', message: 'Đội hình Core không hợp lệ (chọn 1–6 Core không trùng tên).' });
      return null;
    }

    const code = this.generateRoomCode();
    const room = {
      code,
      isQuickMatch,
      status: 'WAITING', // 'WAITING' | 'IN_MATCH' | 'FINISHED'
      createdAt: Date.now(),
      state: null,
      turnTimer: null,
      clientDeadlineMs: PLANNING_MS,
      turnDeadlineAt: 0,
      submittedPlays: { P1: null, P2: null },
      rematchVotes: { P1: null, P2: null },
      seats: {
        P1: {
          seat: 'P1',
          client,
          token: String(msg.token || client.id),
          name: String(msg.playerName || 'Người chơi 1').slice(0, 18),
          coreIds: [...msg.coreIds],
          deckIds: Array.isArray(msg.deckIds) ? [...msg.deckIds] : null,
        },
        P2: null,
      },
    };

    this.rooms.set(code, room);
    client.meta.roomCode = code;
    client.meta.seat = 'P1';

    client.send({
      type: 'ROOM_WAITING',
      roomCode: code,
      isQuickMatch,
      message: isQuickMatch
        ? 'Đang tìm đối thủ trực tuyến... Bạn cũng có thể gửi mã phòng này cho bạn bè!'
        : 'Gửi Mã Phòng hoặc Link Mời cho bạn bè để vào trận ngay!',
    });
    return room;
  }

  quickMatch(client, msg) {
    if (this.quickMatchCode && this.rooms.has(this.quickMatchCode)) {
      const waitingRoom = this.rooms.get(this.quickMatchCode);
      if (
        waitingRoom.status === 'WAITING' &&
        waitingRoom.seats.P1 &&
        waitingRoom.seats.P1.client !== client &&
        waitingRoom.seats.P1.client?.isOpen
      ) {
        this.quickMatchCode = null;
        this.joinRoom(client, { ...msg, roomCode: waitingRoom.code });
        return;
      }
      this.quickMatchCode = null;
    }

    const created = this.createRoom(client, msg, true);
    if (created) this.quickMatchCode = created.code;
  }

  joinRoom(client, msg) {
    const code = String(msg.roomCode || '').trim().toUpperCase();
    const room = this.rooms.get(code);
    if (!room) {
      client.send({ type: 'PVP_ERROR', message: `Không tìm thấy phòng "${code}" hoặc phòng đã đóng.` });
      return;
    }

    // Check Reconnect to an active match if a seat's socket dropped and token matches
    if (room.status === 'IN_MATCH' && msg.token) {
      for (const seatKey of ['P1', 'P2']) {
        const seatObj = room.seats[seatKey];
        if (seatObj && seatObj.token === msg.token && (!seatObj.client || !seatObj.client.isOpen)) {
          seatObj.client = client;
          client.meta.roomCode = code;
          client.meta.seat = seatKey;
          const remaining = Math.max(4000, room.turnDeadlineAt - Date.now());
          client.send({
            type: 'MATCH_START',
            roomCode: code,
            seat: seatKey,
            reconnected: true,
            state: this.sanitizeStateForSeat(room.state, seatKey),
            events: [{ type: 'TURN_START', text: `🔄 Đã kết nối lại vào phòng ${code} (Turn ${room.state.turn}/10)!` }],
            deadlineMs: Math.min(PLANNING_MS, remaining),
          });
          return;
        }
      }
    }

    if (room.status !== 'WAITING' || room.seats.P2) {
      client.send({ type: 'PVP_ERROR', message: `Phòng "${code}" đã đủ 2 người chơi.` });
      return;
    }

    if (room.seats.P1.client === client) {
      client.send({ type: 'PVP_ERROR', message: 'Bạn đang là Chủ phòng này. Hãy mở tab mới để đóng vai Người chơi 2!' });
      return;
    }

    if (!validateCoreIds(msg.coreIds)) {
      client.send({ type: 'PVP_ERROR', message: 'Đội hình Core không hợp lệ.' });
      return;
    }

    this.leaveCurrentRoom(client);
    if (this.quickMatchCode === code) this.quickMatchCode = null;

    room.seats.P2 = {
      seat: 'P2',
      client,
      token: String(msg.token || client.id),
      name: String(msg.playerName || 'Người chơi 2').slice(0, 18),
      coreIds: [...msg.coreIds],
      deckIds: Array.isArray(msg.deckIds) ? [...msg.deckIds] : null,
    };
    client.meta.roomCode = code;
    client.meta.seat = 'P2';

    this.startMatchInRoom(room);
  }

  startMatchInRoom(room) {
    this.clearRoomTimer(room);
    room.status = 'IN_MATCH';
    room.submittedPlays = { P1: null, P2: null };
    room.rematchVotes = { P1: null, P2: null };

    const s1 = room.seats.P1;
    const s2 = room.seats.P2;

    room.state = createMatch(s1.coreIds, s2.coreIds, {
      p1Name: s1.name,
      p2Name: s2.name,
      p1Deck: s1.deckIds,
      p2Deck: s2.deckIds,
    });

    const startEvents = startNextTurn(room.state);
    const planMs = this.getPlanningMsForCurrentTurn(room.state);
    this.armTurnTimer(room, planMs, 0);

    for (const seatKey of ['P1', 'P2']) {
      const seatObj = room.seats[seatKey];
      if (seatObj?.client?.isOpen) {
        seatObj.client.send({
          type: 'MATCH_START',
          roomCode: room.code,
          seat: seatKey,
          state: this.sanitizeStateForSeat(room.state, seatKey),
          events: startEvents,
          deadlineMs: planMs,
        });
      }
    }
  }

  getPlanningMsForCurrentTurn(state) {
    const bothHandsEmpty = state.players.P1.hand.length === 0 && state.players.P2.hand.length === 0;
    return bothHandsEmpty ? SUDDEN_DEATH_MS : PLANNING_MS;
  }

  armTurnTimer(room, planMs, animBufferMs = 0) {
    this.clearRoomTimer(room);
    const totalWait = planMs + animBufferMs + 2500;
    room.clientDeadlineMs = planMs;
    room.turnDeadlineAt = Date.now() + totalWait;
    room.turnTimer = setTimeout(() => {
      if (room.status === 'IN_MATCH' && room.state && room.state.phase === 'PLANNING_PHASE') {
        this.executeTurnResolution(room);
      }
    }, totalWait);
  }

  clearRoomTimer(room) {
    if (room.turnTimer) {
      clearTimeout(room.turnTimer);
      room.turnTimer = null;
    }
  }

  submitTurn(client, msg) {
    const room = this.rooms.get(client.meta.roomCode);
    const seat = client.meta.seat;
    if (!room || room.status !== 'IN_MATCH' || !seat) return;
    if (room.state.phase !== 'PLANNING_PHASE') return;
    if (room.submittedPlays[seat] !== null) return; // Already locked in

    const rawPlays = Array.isArray(msg.plays) ? msg.plays.slice(0, 5) : [];
    room.submittedPlays[seat] = rawPlays;

    const otherSeat = seat === 'P1' ? 'P2' : 'P1';
    const otherClient = room.seats[otherSeat]?.client;
    if (otherClient?.isOpen && room.submittedPlays[otherSeat] === null) {
      // Strictly send ONLY lock-in signal, zero info about cards or targets!
      otherClient.send({ type: 'OPPONENT_LOCKED' });
    }

    if (room.submittedPlays.P1 !== null && room.submittedPlays.P2 !== null) {
      this.executeTurnResolution(room);
    }
  }

  executeTurnResolution(room) {
    this.clearRoomTimer(room);
    const p1Plays = room.submittedPlays.P1 || [];
    const p2Plays = room.submittedPlays.P2 || [];
    room.submittedPlays = { P1: null, P2: null };

    const resolutionEvents = resolveTurn(room.state, p1Plays, p2Plays);
    let nextTurnEvents = [];
    let planMs = PLANNING_MS;

    if (room.state.phase === 'GAME_OVER') {
      room.status = 'FINISHED';
    } else {
      nextTurnEvents = startNextTurn(room.state);
      planMs = this.getPlanningMsForCurrentTurn(room.state);
      const animBufferMs = Math.min(24_000, resolutionEvents.length * 1350);
      this.armTurnTimer(room, planMs, animBufferMs);
    }

    for (const seatKey of ['P1', 'P2']) {
      const seatObj = room.seats[seatKey];
      if (seatObj?.client?.isOpen) {
        seatObj.client.send({
          type: 'TURN_RESOLVED',
          resolutionEvents,
          nextTurnEvents,
          nextState: this.sanitizeStateForSeat(room.state, seatKey),
          deadlineMs: planMs,
        });
      }
    }
  }

  broadcastEmote(client, msg) {
    const room = this.rooms.get(client.meta.roomCode);
    const seat = client.meta.seat;
    if (!room || !seat) return;
    const senderName = room.seats[seat]?.name || seat;
    const emote = String(msg.emote || '🔥').slice(0, 28);

    for (const seatKey of ['P1', 'P2']) {
      const c = room.seats[seatKey]?.client;
      if (c?.isOpen) {
        c.send({ type: 'EMOTE', senderSeat: seat, senderName, emote });
      }
    }
  }

  requestRematch(client, msg) {
    const room = this.rooms.get(client.meta.roomCode);
    const seat = client.meta.seat;
    if (!room || !seat || !room.seats.P1 || !room.seats.P2) return;

    if (validateCoreIds(msg.coreIds)) {
      room.seats[seat].coreIds = [...msg.coreIds];
    }
    if (Array.isArray(msg.deckIds)) {
      room.seats[seat].deckIds = [...msg.deckIds];
    }
    room.rematchVotes[seat] = true;

    if (room.rematchVotes.P1 && room.rematchVotes.P2) {
      this.startMatchInRoom(room);
    } else {
      client.send({ type: 'REMATCH_WAITING' });
      const otherSeat = seat === 'P1' ? 'P2' : 'P1';
      const otherClient = room.seats[otherSeat]?.client;
      if (otherClient?.isOpen) {
        otherClient.send({ type: 'EMOTE', senderSeat: seat, senderName: room.seats[seat].name, emote: '🔄 Muốn đấu lại!' });
      }
    }
  }

  leaveCurrentRoom(client) {
    const code = client.meta.roomCode;
    const seat = client.meta.seat;
    client.meta.roomCode = null;
    client.meta.seat = null;
    if (!code) return;

    const room = this.rooms.get(code);
    if (!room) return;
    if (this.quickMatchCode === code) this.quickMatchCode = null;

    this.clearRoomTimer(room);
    const otherSeat = seat === 'P1' ? 'P2' : 'P1';
    const otherClient = room.seats[otherSeat]?.client;
    if (otherClient?.isOpen) {
      otherClient.meta.roomCode = null;
      otherClient.meta.seat = null;
      otherClient.send({
        type: 'OPPONENT_LEFT',
        message: `${room.seats[seat]?.name || 'Đối thủ'} đã rời khỏi phòng đấu.`,
      });
    }
    this.rooms.delete(code);
  }

  handleDisconnect(client) {
    const code = client.meta.roomCode;
    const seat = client.meta.seat;
    if (!code) return;
    const room = this.rooms.get(code);
    if (!room) return;

    // If waiting in lobby, destroy room right away
    if (room.status === 'WAITING') {
      if (this.quickMatchCode === code) this.quickMatchCode = null;
      this.rooms.delete(code);
      return;
    }

    // If in active match, keep seat open for 45s reconnect window!
    if (room.seats[seat] && room.seats[seat].client === client) {
      room.seats[seat].client = null;
    }

    const p1Gone = !room.seats.P1?.client?.isOpen;
    const p2Gone = !room.seats.P2?.client?.isOpen;
    if (p1Gone && p2Gone) {
      setTimeout(() => {
        const stillP1Gone = !room.seats.P1?.client?.isOpen;
        const stillP2Gone = !room.seats.P2?.client?.isOpen;
        if (stillP1Gone && stillP2Gone) {
          this.clearRoomTimer(room);
          this.rooms.delete(code);
        }
      }, 45_000);
    }
  }
}

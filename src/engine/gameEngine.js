// Core Game Engine — Ver 1.6 (24 Cores, 53 Support Cards, Simultaneous Turns, Compact Resonance, Dual Counter, PvP-Ready)

import { CORE_CARDS, ELEMENTS, ROLES, instantiateSupportDeck } from '../data/cards.js';

export const MAX_TURNS = 10;
export const MAX_PLAYER_HP = 50;
export const KO_BONUS = 4;
export const MAX_OVERKILL = 6;
export const KO_COOLDOWN = 2;
export const MAX_ENERGY = 3;

const DEBUFF_IDS = new Set(['ATK_DOWN', 'DEF_DOWN', 'SPD_DOWN', 'BURN', 'POISON', 'STUN']);

export function getCompactResonance(coreCount) {
  const emptySlots = Math.max(0, 6 - coreCount);
  return {
    emptySlots,
    hpMult: 1 + 0.15 * emptySlots,
    atkMult: 1 + 0.135 * emptySlots,
    defMult: 1 + 0.09 * emptySlots,
    spdBonus: Math.round(1.6 * emptySlots),
    hpPct: 15 * emptySlots,
    atkPct: Math.round(13.5 * emptySlots),
    defPct: 9 * emptySlots,
  };
}

function createCoreInstance(cardDef, ownerId, slotIndex, resonance) {
  const maxHp = Math.round(cardDef.baseHp * resonance.hpMult);
  const baseAtk = Math.round(cardDef.baseAtk * resonance.atkMult);
  const baseDef = Math.round(cardDef.baseDef * resonance.defMult);
  const baseSpd = cardDef.baseSpd + resonance.spdBonus;

  return {
    uid: `${ownerId}_${cardDef.id}`,
    ownerId,
    slotIndex,
    cardId: cardDef.id,
    name: cardDef.name,
    title: cardDef.title,
    role: cardDef.role,
    element: cardDef.element,
    maxHp,
    currentHp: maxHp,
    baseAtk,
    baseDef,
    baseSpd,
    shield: 0,
    energy: 0,
    maxEnergy: MAX_ENERGY,
    isKO: false,
    koCooldown: 0,
    actedThisTurn: false,
    gainedHitEnergyThisTurn: false,
    statusEffects: [],
    turnFlags: {},
    def: cardDef,
  };
}

export function validateCoreIds(coreIds) {
  if (!Array.isArray(coreIds) || coreIds.length < 1 || coreIds.length > 6) return false;
  const seen = new Set();
  for (const id of coreIds) {
    if (seen.has(id)) return false;
    if (!CORE_CARDS.some(c => c.id === id)) return false;
    seen.add(id);
  }
  return true;
}

export function createMatch(p1CoreIds, p2CoreIds, options = {}) {
  const safeP1 = validateCoreIds(p1CoreIds) ? p1CoreIds : ['core_fire_tank', 'core_fire_striker', 'core_water_tactician'];
  const safeP2 = validateCoreIds(p2CoreIds) ? p2CoreIds : ['core_earth_tank', 'core_wind_striker', 'core_wind_tactician'];

  const p1Res = getCompactResonance(safeP1.length);
  const p2Res = getCompactResonance(safeP2.length);

  const buildBoard = (ids, owner, res) =>
    ids.map((id, idx) => {
      const def = CORE_CARDS.find(c => c.id === id);
      return createCoreInstance(def, owner, idx + 1, res);
    });

  return {
    turn: 0,
    maxTurns: MAX_TURNS,
    phase: 'MATCH_INIT',
    initiative: 'P1',
    winner: null,
    winReason: '',
    stats: { p1TotalOverkill: 0, p2TotalOverkill: 0, p1KOs: 0, p2KOs: 0 },
    players: {
      P1: {
        id: 'P1',
        name: options.p1Name || 'Bạn',
        hp: MAX_PLAYER_HP,
        maxHp: MAX_PLAYER_HP,
        resonance: p1Res,
        board: buildBoard(safeP1, 'P1', p1Res),
        deck: instantiateSupportDeck(safeP1, options.p1Deck || null),
        hand: [],
        discard: [],
      },
      P2: {
        id: 'P2',
        name: options.p2Name || 'Bot AI',
        hp: MAX_PLAYER_HP,
        maxHp: MAX_PLAYER_HP,
        resonance: p2Res,
        board: buildBoard(safeP2, 'P2', p2Res),
        deck: instantiateSupportDeck(safeP2, options.p2Deck || null),
        hand: [],
        discard: [],
      },
    },
  };
}

export function getEffectiveStats(core) {
  let atk = core.baseAtk;
  let def = core.baseDef;
  let spd = core.baseSpd;

  for (const ef of core.statusEffects) {
    if (ef.id === 'ATK_UP') atk += ef.value;
    if (ef.id === 'ATK_DOWN') atk -= ef.value;
    if (ef.id === 'DEF_UP') def += ef.value;
    if (ef.id === 'DEF_DOWN') def -= ef.value;
    if (ef.id === 'SPD_UP') spd += ef.value;
    if (ef.id === 'SPD_DOWN') spd -= ef.value;
  }

  return {
    atk: Math.max(1, Math.round(atk)),
    def: Math.max(0, Math.round(def)),
    spd: Math.max(1, Math.round(spd)),
  };
}

export function getCounterInfo(attacker, defender) {
  const elemCounter = ELEMENTS[attacker.element]?.beats === defender.element;
  const roleCounter = ROLES[attacker.role]?.beats === defender.role;
  let mult = 1.0;
  let label = '';
  if (elemCounter && roleCounter) {
    mult = 1.5;
    label = 'SUPER COUNTER! +50%';
  } else if (elemCounter) {
    mult = 1.25;
    label = 'KHẮC HỆ! +25%';
  } else if (roleCounter) {
    mult = 1.25;
    label = 'KHẮC VAI TRÒ! +25%';
  }
  return { mult, label, elemCounter, roleCounter };
}

export function checkSupportSynergy(card, ownerPlayer, targetCore, prevPlayTargetUid, playIndex = 0) {
  const sc = card.synergyCheck;
  if (!sc || sc.type === 'NONE') return false;
  if (sc.type === 'TARGET_ELEMENT') return Boolean(targetCore && targetCore.element === sc.value);
  if (sc.type === 'TARGET_ROLE') return Boolean(targetCore && targetCore.role === sc.value);
  if (sc.type === 'TEAM_ELEMENT_COUNT') {
    const aliveMatch = ownerPlayer.board.filter(c => !c.isKO && c.element === sc.value).length;
    return aliveMatch >= sc.count;
  }
  if (sc.type === 'ALL_ELEMENT') {
    return ownerPlayer.board.some(c => !c.isKO && c.element === sc.value);
  }
  if (sc.type === 'TEAM_ROLE_ALIVE') {
    return ownerPlayer.board.some(c => !c.isKO && c.role === sc.value);
  }
  if (sc.type === 'TEAM_HAS_KO') {
    return ownerPlayer.board.some(c => c.isKO);
  }
  if (sc.type === 'TARGET_HAS_STATUS') {
    return Boolean(targetCore && (targetCore.statusEffects || []).some(e => e.id === sc.value));
  }
  if (sc.type === 'TARGET_HAS_ANY_DEBUFF') {
    return Boolean(targetCore && (targetCore.statusEffects || []).some(e => DEBUFF_IDS.has(e.id)));
  }
  if (sc.type === 'COMPACT_TEAM') {
    return ownerPlayer.board.length <= (sc.maxCores || 4);
  }
  if (sc.type === 'LOW_PLAYER_HP') {
    return ownerPlayer.hp <= (sc.threshold || 25);
  }
  if (sc.type === 'PLAY_INDEX_AT_LEAST') {
    return playIndex >= (sc.count || 2);
  }
  if (sc.type === 'COMBO_SAME_TARGET') {
    return Boolean(targetCore && prevPlayTargetUid && prevPlayTargetUid === targetCore.uid);
  }
  if (sc.type === 'COMBO_DIFF_ALLY') {
    return Boolean(
      targetCore &&
      prevPlayTargetUid &&
      prevPlayTargetUid !== targetCore.uid &&
      ownerPlayer.board.some(c => c.uid === prevPlayTargetUid)
    );
  }
  return false;
}

export function startNextTurn(state) {
  state.turn += 1;
  state.initiative = state.turn % 2 === 1 ? 'P1' : 'P2';
  state.phase = 'PLANNING_PHASE';
  const events = [];

  const initName = state.players[state.initiative].name;
  events.push({
    type: 'TURN_START',
    turn: state.turn,
    initiative: state.initiative,
    text: `--- TURN ${state.turn}/${state.maxTurns} (Ưu tiên hòa SPD: ${initName}) ---`,
  });

  for (const pid of ['P1', 'P2']) {
    const p = state.players[pid];
    if (p.hand.length > 0) {
      p.discard.push(...p.hand);
      p.hand = [];
    }
    const drawCount = Math.min(5, p.deck.length);
    for (let i = 0; i < drawCount; i++) {
      p.hand.push(p.deck.shift());
    }

    for (const core of p.board) {
      core.actedThisTurn = false;
      core.gainedHitEnergyThisTurn = false;
      core.turnFlags = {};

      if (core.isKO) {
        core.koCooldown -= 1;
        if (core.koCooldown <= 0) {
          core.isKO = false;
          core.koCooldown = 0;
          core.currentHp = Math.max(1, Math.round(core.maxHp * 0.6));
          core.shield = 0;
          core.statusEffects = [];
          events.push({
            type: 'REVIVE',
            ownerId: pid,
            coreUid: core.uid,
            hp: core.currentHp,
            energy: core.energy,
            text: `${core.name} (${p.name}) hồi sinh với ${core.currentHp} HP (giữ ${core.energy}/3 Nộ)!`,
          });
        }
      }
    }
  }

  return events;
}

export function getSortedSpeedQueue(state, includeActed = false) {
  const all = [...state.players.P1.board, ...state.players.P2.board].filter(
    c => !c.isKO && (includeActed || !c.actedThisTurn)
  );
  return all.sort((a, b) => {
    const spdA = getEffectiveStats(a).spd;
    const spdB = getEffectiveStats(b).spd;
    if (spdB !== spdA) return spdB - spdA;
    if (a.ownerId !== b.ownerId) {
      return a.ownerId === state.initiative ? -1 : 1;
    }
    return a.slotIndex - b.slotIndex;
  });
}

function addStatus(core, id, value, duration) {
  if (id === 'STUN') {
    const existing = core.statusEffects.find(e => e.id === 'STUN');
    if (existing) existing.duration = Math.max(existing.duration, duration);
    else core.statusEffects.push({ id: 'STUN', value: 1, duration });
    return;
  }
  if (id === 'POISON') {
    const existing = core.statusEffects.find(e => e.id === 'POISON');
    if (existing) {
      existing.value = Math.min(3, existing.value + value);
      existing.duration = Math.max(existing.duration, duration);
    } else {
      core.statusEffects.push({ id: 'POISON', value: Math.min(3, value), duration });
    }
    return;
  }
  if (id === 'BURN') {
    const existing = core.statusEffects.find(e => e.id === 'BURN');
    if (existing) {
      existing.value += value;
      existing.duration = Math.max(existing.duration, duration);
    } else {
      core.statusEffects.push({ id: 'BURN', value, duration });
    }
    return;
  }
  core.statusEffects.push({ id, value, duration });
}

function cleanseCore(core, onlyOne = false) {
  if (onlyOne) {
    const idx = core.statusEffects.findIndex(e => DEBUFF_IDS.has(e.id));
    if (idx !== -1) core.statusEffects.splice(idx, 1);
  } else {
    core.statusEffects = core.statusEffects.filter(e => !DEBUFF_IDS.has(e.id));
  }
}

function findCoreByUid(state, uid) {
  return [...state.players.P1.board, ...state.players.P2.board].find(c => c.uid === uid) || null;
}

export function snapshotBoard(state) {
  return {
    P1: {
      hp: state.players.P1.hp,
      board: state.players.P1.board.map(c => ({
        uid: c.uid,
        currentHp: c.currentHp,
        maxHp: c.maxHp,
        shield: c.shield,
        energy: c.energy,
        isKO: c.isKO,
        koCooldown: c.koCooldown,
        stats: getEffectiveStats(c),
        statusEffects: c.statusEffects.map(e => ({ ...e })),
      })),
    },
    P2: {
      hp: state.players.P2.hp,
      board: state.players.P2.board.map(c => ({
        uid: c.uid,
        currentHp: c.currentHp,
        maxHp: c.maxHp,
        shield: c.shield,
        energy: c.energy,
        isKO: c.isKO,
        koCooldown: c.koCooldown,
        stats: getEffectiveStats(c),
        statusEffects: c.statusEffects.map(e => ({ ...e })),
      })),
    },
  };
}

function applySupportPlay(state, ownerId, play, prevPlayTargetUid, playIndex, events) {
  const owner = state.players[ownerId];
  const enemy = state.players[ownerId === 'P1' ? 'P2' : 'P1'];
  const card = play.card;
  const target = play.targetUid ? findCoreByUid(state, play.targetUid) : null;

  const isGlobal = card.targetType === 'ALL_ALLIES' || card.targetType === 'ALL_ENEMIES';
  if (!isGlobal && (!target || target.isKO)) return;
  if (card.targetType === 'ALLY' && target.ownerId !== ownerId) return;
  if (card.targetType === 'ENEMY' && target.ownerId === ownerId) return;

  const synergy = checkSupportSynergy(card, owner, target, prevPlayTargetUid, playIndex);
  const ownerLabel = owner.name;
  const aliveAllies = owner.board.filter(c => !c.isKO);
  const aliveEnemies = enemy.board.filter(c => !c.isKO);

  switch (card.id) {
    // === FIRE (9) ===
    case 'sup_fire_01':
      addStatus(target, 'ATK_UP', 4, 1);
      if (synergy) target.energy = Math.min(MAX_ENERGY, target.energy + 1);
      break;
    case 'sup_fire_02':
      addStatus(target, 'ATK_UP', 2, 2);
      addStatus(target, 'SPD_UP', 2, 2);
      if (synergy) target.turnFlags.burnOnHit = 3;
      break;
    case 'sup_fire_03':
      addStatus(target, 'BURN', 3, 2);
      if (synergy) addStatus(target, 'DEF_DOWN', 2, 2);
      break;
    case 'sup_fire_04':
      addStatus(target, 'ATK_UP', 3, 1);
      target.turnFlags.pierceDef = Math.max(target.turnFlags.pierceDef || 0, 0.4);
      if (synergy) target.turnFlags.bonusKoDmg = (target.turnFlags.bonusKoDmg || 0) + 2;
      break;
    case 'sup_fire_05':
      addStatus(target, 'BURN', 2, 2);
      addStatus(target, 'DEF_DOWN', 2, 1);
      if (synergy) target.shield = Math.max(0, target.shield - 6);
      break;
    case 'sup_fire_06':
      addStatus(target, 'ATK_UP', 5, 1);
      target.turnFlags.endTurnSelfDmg = (target.turnFlags.endTurnSelfDmg || 0) + 2;
      if (synergy) target.currentHp = Math.min(target.maxHp, target.currentHp + 4);
      break;
    case 'sup_fire_07':
      target.shield += 4;
      target.turnFlags.reflectDmg = (target.turnFlags.reflectDmg || 0) + 3;
      if (synergy) addStatus(target, 'ATK_UP', 3, 1);
      break;
    case 'sup_fire_08':
      for (const foe of aliveEnemies) {
        foe.shield = Math.max(0, foe.shield - 3);
        if (synergy) addStatus(foe, 'BURN', 2, 1);
      }
      break;
    case 'sup_fire_09':
      addStatus(target, 'DEF_DOWN', 3, 1);
      if (synergy) target.currentHp = Math.max(1, target.currentHp - 4);
      break;

    // === WIND (9) ===
    case 'sup_wind_01':
      addStatus(target, 'SPD_UP', 5, 1);
      if (synergy) addStatus(target, 'ATK_UP', 2, 1);
      break;
    case 'sup_wind_02':
      target.turnFlags.snipe = true;
      if (synergy) target.turnFlags.pierceDef = Math.max(target.turnFlags.pierceDef || 0, 0.5);
      break;
    case 'sup_wind_03':
      addStatus(target, 'SPD_DOWN', 5, 1);
      if (synergy) target.energy = Math.max(0, target.energy - 1);
      break;
    case 'sup_wind_04':
      for (const ally of aliveAllies) {
        addStatus(ally, 'SPD_UP', 3, 1);
        if (ally.element === 'WIND') addStatus(ally, 'ATK_UP', 2, 1);
      }
      break;
    case 'sup_wind_05':
      addStatus(target, 'SPD_DOWN', 3, 1);
      addStatus(target, 'ATK_DOWN', 2, 1);
      if (synergy && target.energy >= MAX_ENERGY) target.energy = MAX_ENERGY - 1;
      break;
    case 'sup_wind_06':
      addStatus(target, 'SPD_UP', 3, 1);
      target.turnFlags.pierceDef = Math.max(target.turnFlags.pierceDef || 0, 0.5);
      if (synergy) addStatus(target, 'ATK_UP', 3, 1);
      break;
    case 'sup_wind_07':
      target.shield += 5;
      addStatus(target, 'SPD_UP', 3, 1);
      if (synergy) cleanseCore(target, false);
      break;
    case 'sup_wind_08':
      for (const foe of aliveEnemies) {
        addStatus(foe, 'SPD_DOWN', synergy ? 4 : 2, 1);
      }
      break;
    case 'sup_wind_09':
      addStatus(target, 'ATK_DOWN', 3, 1);
      target.energy = Math.max(0, target.energy - 1);
      if (synergy && aliveAllies.length > 0) {
        const fastest = [...aliveAllies].sort((a, b) => getEffectiveStats(b).spd - getEffectiveStats(a).spd)[0];
        fastest.energy = Math.min(MAX_ENERGY, fastest.energy + 1);
      }
      break;

    // === EARTH (9) ===
    case 'sup_earth_01':
      target.shield += 7;
      if (synergy) addStatus(target, 'DEF_UP', 3, 2);
      break;
    case 'sup_earth_02':
      addStatus(target, 'DEF_DOWN', 3, 2);
      if (synergy && target.shield <= 0) addStatus(target, 'STUN', 1, 1);
      break;
    case 'sup_earth_03':
      for (const ally of aliveAllies) {
        ally.shield += ally.element === 'EARTH' ? 6 : 3;
      }
      break;
    case 'sup_earth_04':
      target.shield = synergy ? 0 : Math.max(0, target.shield - 6);
      addStatus(target, 'DEF_DOWN', 2, 2);
      break;
    case 'sup_earth_05':
      target.shield += 5;
      target.turnFlags.reflectDmg = (target.turnFlags.reflectDmg || 0) + 3;
      if (synergy) target.energy = Math.min(MAX_ENERGY, target.energy + 1);
      break;
    case 'sup_earth_06':
      target.shield += synergy ? 9 : 5;
      addStatus(target, 'ATK_UP', 2, 2);
      break;
    case 'sup_earth_07':
      for (const foe of aliveEnemies) {
        addStatus(foe, 'DEF_DOWN', 2, 1);
        if (synergy) addStatus(foe, 'SPD_DOWN', 2, 1);
      }
      break;
    case 'sup_earth_08':
      addStatus(target, 'SPD_DOWN', 3, 1);
      addStatus(target, 'DEF_DOWN', 2, 1);
      if (synergy) target.shield = Math.max(0, target.shield - 5);
      break;
    case 'sup_earth_09':
      addStatus(target, 'DEF_UP', 4, 2);
      cleanseCore(target, true);
      if (synergy) target.currentHp = Math.min(target.maxHp, target.currentHp + 5);
      break;

    // === WATER (9) ===
    case 'sup_water_01':
      target.currentHp = Math.min(target.maxHp, target.currentHp + 6);
      cleanseCore(target, false);
      if (synergy) target.shield += 4;
      break;
    case 'sup_water_02':
      addStatus(target, 'ATK_DOWN', 3, 1);
      addStatus(target, 'SPD_DOWN', 2, 1);
      if (synergy) addStatus(target, 'POISON', 1, 2);
      break;
    case 'sup_water_03':
      target.currentHp = Math.min(target.maxHp, target.currentHp + 4);
      target.energy = Math.min(MAX_ENERGY, target.energy + 1);
      if (synergy) {
        const koAlly = owner.board.find(c => c.isKO && c.koCooldown > 1);
        if (koAlly) koAlly.koCooldown -= 1;
      }
      break;
    case 'sup_water_04':
      for (const ally of aliveAllies) {
        const healAmt = ally.element === 'WATER' ? 6 : 3;
        ally.currentHp = Math.min(ally.maxHp, ally.currentHp + healAmt);
        if (ally.element === 'WATER') cleanseCore(ally, true);
      }
      break;
    case 'sup_water_05':
      addStatus(target, 'POISON', 1, 2);
      addStatus(target, 'SPD_DOWN', 2, 1);
      if (synergy) addStatus(target, 'ATK_DOWN', 3, 1);
      break;
    case 'sup_water_06':
      target.currentHp = Math.min(target.maxHp, target.currentHp + 5);
      addStatus(target, 'DEF_UP', 2, 2);
      if (synergy) target.energy = Math.min(MAX_ENERGY, target.energy + 1);
      break;
    case 'sup_water_07':
      addStatus(target, 'SPD_DOWN', 4, 1);
      if (synergy) {
        target.energy = Math.max(0, target.energy - 1);
        addStatus(target, 'ATK_DOWN', 2, 1);
      }
      break;
    case 'sup_water_08':
      for (const foe of aliveEnemies) {
        addStatus(foe, 'ATK_DOWN', 2, 1);
      }
      if (synergy && aliveEnemies.length > 0) {
        const healthiest = [...aliveEnemies].sort((a, b) => b.currentHp - a.currentHp)[0];
        addStatus(healthiest, 'POISON', 1, 2);
      }
      break;
    case 'sup_water_09':
      target.shield += 5;
      target.currentHp = Math.min(target.maxHp, target.currentHp + 3);
      if (synergy) target.turnFlags.reflectDmg = (target.turnFlags.reflectDmg || 0) + 3;
      break;

    // === NEUTRAL / ROLE / TACTICAL / COMBO (17) ===
    case 'sup_role_01':
      addStatus(target, 'ATK_UP', 3, 2);
      if (synergy) target.turnFlags.bonusKoDmg = (target.turnFlags.bonusKoDmg || 0) + 3;
      break;
    case 'sup_role_02':
      target.energy = Math.min(MAX_ENERGY, target.energy + 1);
      addStatus(target, 'SPD_UP', 2, 1);
      if (synergy) addStatus(target, 'ATK_UP', 2, 1);
      break;
    case 'sup_role_03':
      target.shield += 6;
      addStatus(target, 'DEF_UP', 2, 1);
      if (synergy) target.turnFlags.reflectDmg = (target.turnFlags.reflectDmg || 0) + 3;
      break;
    case 'sup_role_04':
      target.currentHp = Math.min(target.maxHp, target.currentHp + 5);
      target.shield += 4;
      if (synergy) target.energy = Math.min(MAX_ENERGY, target.energy + 1);
      break;
    case 'sup_role_05':
      addStatus(target, 'SPD_UP', 4, 1);
      target.energy = Math.min(MAX_ENERGY, target.energy + 1);
      if (synergy) addStatus(target, 'ATK_UP', 3, 1);
      break;
    case 'sup_role_06':
      for (const ally of aliveAllies) {
        addStatus(ally, 'ATK_UP', 2, 1);
        if (synergy) addStatus(ally, 'SPD_UP', 2, 1);
      }
      break;
    case 'sup_role_07':
      addStatus(target, 'ATK_UP', 3, 1);
      addStatus(target, 'SPD_UP', 2, 1);
      if (synergy) target.turnFlags.pierceDef = Math.max(target.turnFlags.pierceDef || 0, 0.4);
      break;
    case 'sup_role_08':
      target.shield += 6;
      cleanseCore(target, true);
      if (synergy) target.currentHp = Math.min(target.maxHp, target.currentHp + 4);
      break;
    case 'sup_role_09':
      addStatus(target, 'ATK_UP', 3, 1);
      target.turnFlags.snipe = true;
      if (synergy) {
        target.energy = Math.min(MAX_ENERGY, target.energy + 1);
        addStatus(target, 'SPD_UP', 3, 1);
      }
      break;
    case 'sup_tac_01':
      target.energy = Math.min(MAX_ENERGY, target.energy + 1);
      target.shield += 4;
      if (synergy) {
        const koAlly = owner.board.find(c => c.isKO && c.koCooldown > 1);
        if (koAlly) koAlly.koCooldown -= 1;
      }
      break;
    case 'sup_tac_02':
      addStatus(target, 'ATK_DOWN', 2, 2);
      addStatus(target, 'DEF_DOWN', 2, 2);
      if (synergy) addStatus(target, 'SPD_DOWN', 3, 1);
      break;
    case 'sup_tac_03':
      addStatus(target, 'ATK_UP', synergy ? 5 : 3, 1);
      target.shield += 3;
      if (synergy) addStatus(target, 'SPD_UP', 3, 1);
      break;
    case 'sup_tac_04':
      target.currentHp = Math.min(target.maxHp, target.currentHp + 5);
      target.shield += 5;
      if (synergy) {
        target.energy = Math.min(MAX_ENERGY, target.energy + 1);
        addStatus(target, 'ATK_UP', 4, 1);
      }
      break;
    case 'sup_combo_01':
      if (synergy) {
        addStatus(target, 'ATK_UP', 4, 1);
        addStatus(target, 'SPD_UP', 4, 1);
        target.energy = Math.min(MAX_ENERGY, target.energy + 1);
      } else {
        addStatus(target, 'ATK_UP', 2, 1);
        addStatus(target, 'SPD_UP', 2, 1);
      }
      break;
    case 'sup_combo_02':
      addStatus(target, 'ATK_UP', 3, 1);
      target.shield += 3;
      if (synergy) {
        addStatus(target, 'SPD_UP', 3, 1);
        target.energy = Math.min(MAX_ENERGY, target.energy + 1);
      }
      break;
    case 'sup_combo_03':
      for (const ally of aliveAllies) {
        addStatus(ally, 'ATK_UP', 1, 1);
        ally.shield += 2;
        if (synergy) {
          addStatus(ally, 'SPD_UP', 2, 1);
          ally.currentHp = Math.min(ally.maxHp, ally.currentHp + 3);
        }
      }
      break;
    case 'sup_risk_01':
      addStatus(target, 'ATK_UP', 6, 1);
      target.energy = Math.min(MAX_ENERGY, target.energy + 1);
      addStatus(target, 'DEF_DOWN', 4, 2);
      target.turnFlags.endTurnSelfDmg = (target.turnFlags.endTurnSelfDmg || 0) + 4;
      break;
    default:
      break;
  }

  const targetSummary =
    card.targetType === 'ALL_ALLIES'
      ? ' lên toàn đội'
      : card.targetType === 'ALL_ENEMIES'
        ? ' lên toàn bộ địch'
        : target
          ? ` lên ${target.name}`
          : '';

  events.push({
    type: 'SUPPORT_REVEAL',
    ownerId,
    step: card.revealStep,
    cardId: card.id,
    cardName: card.name,
    targetUid: target ? target.uid : null,
    targetAll: isGlobal,
    synergy,
    text: `[Hỗ trợ] ${ownerLabel} dùng "${card.name}"${targetSummary}${synergy ? ' ★ SYNERGY!' : ''}`,
    snapshot: snapshotBoard(state),
  });
}

function pickEnemyTargets(enemyPlayer, tags, attacker) {
  const alive = enemyPlayer.board.filter(c => !c.isKO);
  if (alive.length === 0) return { allKO: true, targets: [] };

  const hasAoe = tags.includes('AOE');
  if (hasAoe) return { allKO: false, targets: alive };

  const hasSnipe = tags.includes('SNIPE') || attacker.turnFlags.snipe;
  if (hasSnipe) {
    const sorted = [...alive].sort((a, b) => a.currentHp - b.currentHp || a.slotIndex - b.slotIndex);
    return { allKO: false, targets: [sorted[0]] };
  }

  const tanks = alive.filter(c => c.role === 'TANK');
  const pool = tanks.length > 0 ? tanks : alive;
  const sorted = [...pool].sort((a, b) => a.currentHp - b.currentHp || a.slotIndex - b.slotIndex);
  return { allKO: false, targets: [sorted[0]] };
}

function pickAllyTarget(ownerPlayer, mode) {
  const alive = ownerPlayer.board.filter(c => !c.isKO);
  if (alive.length === 0) return null;
  if (mode === 'HIGHEST_ATK') {
    return [...alive].sort((a, b) => getEffectiveStats(b).atk - getEffectiveStats(a).atk || a.slotIndex - b.slotIndex)[0];
  }
  if (mode === 'LOWEST_HP_PCT') {
    return [...alive].sort((a, b) => a.currentHp / a.maxHp - b.currentHp / b.maxHp || a.slotIndex - b.slotIndex)[0];
  }
  return alive[0];
}

function checkInstantWin(state, events) {
  const p1 = state.players.P1;
  const p2 = state.players.P2;
  const p1Dead = p1.hp <= 0;
  const p2Dead = p2.hp <= 0;
  if (!p1Dead && !p2Dead) return false;

  state.phase = 'GAME_OVER';
  if (p2Dead && !p1Dead) {
    state.winner = 'P1';
    state.winReason = `${p1.name} hạ gục hoàn toàn 50 HP của ${p2.name}!`;
  } else if (p1Dead && !p2Dead) {
    state.winner = 'P2';
    state.winReason = `${p2.name} hạ gục hoàn toàn 50 HP của ${p1.name}!`;
  } else {
    const p1Ratio = p1.board.filter(c => !c.isKO).length / p1.board.length;
    const p2Ratio = p2.board.filter(c => !c.isKO).length / p2.board.length;
    if (p1Ratio > p2Ratio) {
      state.winner = 'P1';
      state.winReason = `Cùng về 0 HP cuối lượt — ${p1.name} thắng nhờ tỷ lệ Core còn sống cao hơn!`;
    } else if (p2Ratio > p1Ratio) {
      state.winner = 'P2';
      state.winReason = `Cùng về 0 HP cuối lượt — ${p2.name} thắng nhờ tỷ lệ Core còn sống cao hơn!`;
    } else {
      state.winner = 'DRAW';
      state.winReason = 'Hòa kịch tính — Cả hai cùng về 0 HP với tỷ lệ Core ngang nhau!';
    }
  }
  events.push({
    type: 'GAME_OVER',
    winner: state.winner,
    reason: state.winReason,
    text: `🏆 KẾT THÚC: ${state.winReason}`,
    snapshot: snapshotBoard(state),
  });
  return true;
}

export function resolveTurn(state, p1Plays, p2Plays) {
  const events = [];
  state.phase = 'SUPPORT_REVEAL';

  const sanitizePlays = (pid, plays) => {
    const p = state.players[pid];
    const handMap = new Map(p.hand.map(c => [c.uid, c]));
    const valid = [];
    const seenUids = new Set();
    for (const pl of (plays || [])) {
      const uid = pl?.card?.uid || pl?.cardUid;
      if (!uid || seenUids.has(uid) || !handMap.has(uid)) continue;
      seenUids.add(uid);
      valid.push({ card: handMap.get(uid), targetUid: pl.targetUid || null });
    }
    return valid;
  };

  const cleanP1 = sanitizePlays('P1', p1Plays);
  const cleanP2 = sanitizePlays('P2', p2Plays);

  const removePlayed = (pid, plays) => {
    const p = state.players[pid];
    const playedUids = new Set(plays.map(pl => pl.card.uid));
    p.discard.push(...p.hand.filter(c => playedUids.has(c.uid)));
    p.hand = p.hand.filter(c => !playedUids.has(c.uid));
  };
  removePlayed('P1', cleanP1);
  removePlayed('P2', cleanP2);

  // === PHASE 3: SUPPORT REVEAL (2 Steps) ===
  const orderPids = state.initiative === 'P1' ? ['P1', 'P2'] : ['P2', 'P1'];
  const playsMap = { P1: cleanP1, P2: cleanP2 };

  for (const step of [1, 2]) {
    for (const pid of orderPids) {
      let prevTargetUid = null;
      const list = playsMap[pid];
      for (let i = 0; i < list.length; i++) {
        const play = list[i];
        if (play.card.revealStep === step) {
          applySupportPlay(state, pid, play, prevTargetUid, i, events);
        }
        prevTargetUid = play.targetUid || null;
      }
    }
  }

  // === PHASE 4: COMBAT RESOLUTION (Dynamic SPD Queue) ===
  state.phase = 'COMBAT_PHASE';

  while (true) {
    const queue = getSortedSpeedQueue(state, false);
    if (queue.length === 0) break;

    const actor = queue[0];
    actor.actedThisTurn = true;
    const owner = state.players[actor.ownerId];
    const enemy = state.players[actor.ownerId === 'P1' ? 'P2' : 'P1'];

    if (actor.statusEffects.some(e => e.id === 'STUN')) {
      events.push({
        type: 'STUN_SKIP',
        actorUid: actor.uid,
        ownerId: actor.ownerId,
        text: `💫 ${actor.name} bị Choáng, mất lượt hành động!`,
        snapshot: snapshotBoard(state),
      });
      continue;
    }

    const isUlt = actor.energy >= MAX_ENERGY;
    const action = isUlt ? actor.def.ultimateAction : actor.def.basicAction;
    if (isUlt) {
      actor.energy = 0;
    } else {
      actor.energy = Math.min(MAX_ENERGY, actor.energy + 1);
    }

    // Self / Ally / Team buffs before damage
    if (action.selfShield) actor.shield += action.selfShield;
    if (action.selfReflect) actor.turnFlags.reflectDmg = (actor.turnFlags.reflectDmg || 0) + action.selfReflect;
    if (action.selfHeal) actor.currentHp = Math.min(actor.maxHp, actor.currentHp + action.selfHeal);
    if (action.selfHealToShield) {
      const missing = actor.maxHp - actor.currentHp;
      const healed = Math.min(missing, action.selfHealToShield);
      actor.currentHp += healed;
      const overflow = action.selfHealToShield - healed;
      if (overflow > 0) actor.shield += overflow;
    }
    if (action.selfCleanse) cleanseCore(actor, false);
    if (action.selfBuff) addStatus(actor, action.selfBuff.id, action.selfBuff.value, action.selfBuff.duration);

    if (action.allyTarget) {
      const ally = pickAllyTarget(owner, action.allyTarget);
      if (ally) {
        if (action.allyBuff) addStatus(ally, action.allyBuff.id, action.allyBuff.value, action.allyBuff.duration);
        if (action.allyShield) ally.shield += action.allyShield;
        if (action.allyHeal) ally.currentHp = Math.min(ally.maxHp, ally.currentHp + action.allyHeal);
        if (action.allyCleanseOne) cleanseCore(ally, true);
        if (action.allyEnergyIfBelow2 && ally.energy < 2) {
          ally.energy = Math.min(MAX_ENERGY, ally.energy + action.allyEnergyIfBelow2);
        }
      }
    }

    if (action.teamBuff || action.teamBuff2 || action.teamShield || action.teamHeal || action.teamEnergy || action.teamCleanseOne) {
      for (const ally of owner.board.filter(c => !c.isKO)) {
        if (action.teamBuff) addStatus(ally, action.teamBuff.id, action.teamBuff.value, action.teamBuff.duration);
        if (action.teamBuff2) addStatus(ally, action.teamBuff2.id, action.teamBuff2.value, action.teamBuff2.duration);
        if (action.teamShield) ally.shield += action.teamShield;
        if (action.teamHeal) ally.currentHp = Math.min(ally.maxHp, ally.currentHp + action.teamHeal);
        if (action.teamEnergy) ally.energy = Math.min(MAX_ENERGY, ally.energy + action.teamEnergy);
        if (action.teamCleanseOne) cleanseCore(ally, true);
      }
    }
    if (action.reduceKoCooldown) {
      for (const koAlly of owner.board.filter(c => c.isKO && c.koCooldown > 1)) {
        koAlly.koCooldown -= action.reduceKoCooldown;
      }
    }

    const actorStats = getEffectiveStats(actor);
    const tags = [...(action.tags || [])];
    const targetResult = pickEnemyTargets(enemy, tags, actor);

    if (targetResult.allKO) {
      const directDmg = Math.max(1, Math.round(actorStats.atk * (action.ratio || 1.0)));
      enemy.hp = Math.max(0, enemy.hp - directDmg);
      events.push({
        type: 'DIRECT_ATTACK',
        actorUid: actor.uid,
        actorCardId: actor.cardId,
        actorName: actor.name,
        actorTitle: actor.title,
        actorElement: actor.element,
        ownerId: actor.ownerId,
        enemyId: enemy.id,
        isUlt,
        ultName: isUlt ? actor.def.ultimateName : null,
        damage: directDmg,
        text: `⚡ ${actor.name}${isUlt ? ` [${actor.def.ultimateName}]` : ''} đánh thẳng ${directDmg} dame vào HP ${enemy.name} (All-KO)!`,
        snapshot: snapshotBoard(state),
      });
      if (checkInstantWin(state, events)) return events;
      continue;
    }

    const hitDetails = [];
    for (const target of targetResult.targets) {
      const targetStats = getEffectiveStats(target);
      const counter = getCounterInfo(actor, target);

      let pierceRatio = Math.max(action.pierceDef || 0, actor.turnFlags.pierceDef || 0);
      if (action.pierceIfFaster && actorStats.spd > targetStats.spd) {
        pierceRatio = Math.max(pierceRatio, action.pierceIfFaster);
      }
      const effDef = Math.round(targetStats.def * (1 - pierceRatio));

      let rawDmg = Math.max(1, Math.round(actorStats.atk * (action.ratio || 1.0) * counter.mult - effDef));
      if (action.bonusIfTargetHas && target.statusEffects.some(e => e.id === action.bonusIfTargetHas)) {
        rawDmg += action.bonusFlatDamage || 0;
      }
      if (action.bonusIfTargetBelowHpPct && target.currentHp / target.maxHp < action.bonusIfTargetBelowHpPct) {
        rawDmg += action.bonusFlatDamage || 0;
      }
      if (action.bonusIfTargetDebuffed && target.statusEffects.some(e => DEBUFF_IDS.has(e.id))) {
        rawDmg += action.bonusIfTargetDebuffed;
      }
      if (action.bonusFromSelfShieldRatio && actor.shield > 0) {
        rawDmg += Math.min(action.maxShieldBonusDmg || 8, Math.round(actor.shield * action.bonusFromSelfShieldRatio));
      }

      if (action.breakShield) target.shield = 0;
      if (action.stripShield) target.shield = Math.max(0, target.shield - action.stripShield);

      const absorbed = Math.min(target.shield, rawDmg);
      target.shield -= absorbed;
      const hpDmg = rawDmg - absorbed;

      let koTriggered = false;
      let playerDmg = 0;
      let overkill = 0;

      if (hpDmg >= target.currentHp) {
        const rawOverkill = hpDmg - target.currentHp;
        overkill = Math.min(MAX_OVERKILL, rawOverkill);
        const bonusKo = KO_BONUS + (actor.turnFlags.bonusKoDmg || 0);
        playerDmg = overkill + bonusKo;
        target.currentHp = 0;
        target.isKO = true;
        target.koCooldown = KO_COOLDOWN;
        target.statusEffects = [];
        enemy.hp = Math.max(0, enemy.hp - playerDmg);
        koTriggered = true;

        if (action.onKoSelfHeal) {
          actor.currentHp = Math.min(actor.maxHp, actor.currentHp + action.onKoSelfHeal);
        }
        if (action.onKoSelfEnergy) {
          actor.energy = Math.min(MAX_ENERGY, actor.energy + action.onKoSelfEnergy);
        }

        if (actor.ownerId === 'P1') {
          state.stats.p1TotalOverkill += overkill;
          state.stats.p1KOs += 1;
        } else {
          state.stats.p2TotalOverkill += overkill;
          state.stats.p2KOs += 1;
        }
      } else {
        target.currentHp -= hpDmg;
        if (!target.gainedHitEnergyThisTurn) {
          target.energy = Math.min(MAX_ENERGY, target.energy + 1);
          target.gainedHitEnergyThisTurn = true;
        }
        if (action.status) addStatus(target, action.status.id, action.status.value, action.status.duration);
        if (action.status2) addStatus(target, action.status2.id, action.status2.value, action.status2.duration);
        if (action.drainTargetEnergy) target.energy = Math.max(0, target.energy - action.drainTargetEnergy);
        if (actor.turnFlags.burnOnHit) addStatus(target, 'BURN', actor.turnFlags.burnOnHit, 2);
      }

      if (target.turnFlags.reflectDmg && !actor.isKO) {
        const ref = target.turnFlags.reflectDmg;
        const refAbs = Math.min(actor.shield, ref);
        actor.shield -= refAbs;
        actor.currentHp = Math.max(1, actor.currentHp - (ref - refAbs));
      }

      hitDetails.push({
        targetUid: target.uid,
        targetName: target.name,
        rawDmg,
        absorbed,
        hpDmg,
        counterLabel: counter.label,
        koTriggered,
        overkill,
        playerDmg,
      });
    }

    if (action.extraEnemyDebuffHighestAtk) {
      const aliveEnemies = enemy.board.filter(c => !c.isKO);
      if (aliveEnemies.length > 0) {
        const topAtk = [...aliveEnemies].sort((a, b) => getEffectiveStats(b).atk - getEffectiveStats(a).atk)[0];
        const d = action.extraEnemyDebuffHighestAtk;
        addStatus(topAtk, d.id, d.value, d.duration);
      }
    }

    const summary = hitDetails
      .map(h => `${h.targetName} (-${h.rawDmg}${h.counterLabel ? ` ${h.counterLabel}` : ''}${h.koTriggered ? `, KO! -${h.playerDmg} HP ${enemy.name}` : ''})`)
      .join(', ');

    events.push({
      type: 'CORE_ACTION',
      actorUid: actor.uid,
      actorCardId: actor.cardId,
      actorName: actor.name,
      actorTitle: actor.title,
      actorElement: actor.element,
      ownerId: actor.ownerId,
      isUlt,
      ultName: isUlt ? actor.def.ultimateName : null,
      hits: hitDetails,
      text: `${isUlt ? '🌟 [ULTIMATE] ' : '⚔️ '}${actor.name}${isUlt ? ` tung "${actor.def.ultimateName}"` : ''} → ${summary}`,
      snapshot: snapshotBoard(state),
    });

    if (checkInstantWin(state, events)) return events;
  }

  // === PHASE 5: END TURN ===
  state.phase = 'END_TURN';
  for (const pid of ['P1', 'P2']) {
    const p = state.players[pid];
    for (const core of p.board) {
      if (core.isKO) continue;

      let dotTotal = 0;
      const burn = core.statusEffects.find(e => e.id === 'BURN');
      if (burn) {
        const abs = Math.min(core.shield, burn.value);
        core.shield -= abs;
        dotTotal += burn.value - abs;
      }
      const poison = core.statusEffects.find(e => e.id === 'POISON');
      if (poison) {
        dotTotal += Math.max(1, Math.round(core.maxHp * 0.1 * poison.value));
      }
      if (core.turnFlags.endTurnSelfDmg) {
        dotTotal += core.turnFlags.endTurnSelfDmg;
      }

      if (dotTotal > 0) {
        if (dotTotal >= core.currentHp) {
          core.currentHp = 0;
          core.isKO = true;
          core.koCooldown = KO_COOLDOWN;
          core.statusEffects = [];
          p.hp = Math.max(0, p.hp - KO_BONUS);
          events.push({
            type: 'DOT_KO',
            targetUid: core.uid,
            ownerId: pid,
            damage: dotTotal,
            text: `🔥 ${core.name} gục ngã do Hiệu ứng cuối lượt (-${dotTotal} HP, -${KO_BONUS} HP ${p.name})!`,
            snapshot: snapshotBoard(state),
          });
        } else {
          core.currentHp -= dotTotal;
          events.push({
            type: 'DOT_TICK',
            targetUid: core.uid,
            ownerId: pid,
            damage: dotTotal,
            text: `☠️ ${core.name} chịu -${dotTotal} sát thương hiệu ứng cuối lượt.`,
            snapshot: snapshotBoard(state),
          });
        }
      }

      for (const ef of core.statusEffects) ef.duration -= 1;
      core.statusEffects = core.statusEffects.filter(ef => ef.duration > 0);
    }
  }

  if (checkInstantWin(state, events)) return events;

  if (state.turn >= state.maxTurns) {
    state.phase = 'GAME_OVER';
    const p1 = state.players.P1;
    const p2 = state.players.P2;
    if (p1.hp > p2.hp) {
      state.winner = 'P1';
      state.winReason = `Hết 10 Turn — ${p1.name} thắng với ${p1.hp} HP so với ${p2.hp} HP của ${p2.name}!`;
    } else if (p2.hp > p1.hp) {
      state.winner = 'P2';
      state.winReason = `Hết 10 Turn — ${p2.name} thắng với ${p2.hp} HP so với ${p1.hp} HP của ${p1.name}!`;
    } else {
      const p1Ratio = p1.board.filter(c => !c.isKO).length / p1.board.length;
      const p2Ratio = p2.board.filter(c => !c.isKO).length / p2.board.length;
      if (p1Ratio > p2Ratio) {
        state.winner = 'P1';
        state.winReason = `Hết 10 Turn hòa HP — ${p1.name} thắng nhờ tỷ lệ Core còn sống cao hơn!`;
      } else if (p2Ratio > p1Ratio) {
        state.winner = 'P2';
        state.winReason = `Hết 10 Turn hòa HP — ${p2.name} thắng nhờ tỷ lệ Core còn sống cao hơn!`;
      } else {
        state.winner = 'DRAW';
        state.winReason = 'Hết 10 Turn — Hai bên hòa nhau hoàn hảo!';
      }
    }
    events.push({
      type: 'GAME_OVER',
      winner: state.winner,
      reason: state.winReason,
      text: `🏁 ${state.winReason}`,
      snapshot: snapshotBoard(state),
    });
  }

  return events;
}

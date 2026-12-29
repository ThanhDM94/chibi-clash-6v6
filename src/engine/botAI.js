// 3-Tier Tactical Bot AI (Easy / Normal / Hard) supporting all 24 Cores & 53 Support Cards

import { checkSupportSynergy, getEffectiveStats, getCounterInfo, MAX_ENERGY } from './gameEngine.js';

export function computeBotPlays(state, pid = 'P2', difficulty = 'normal') {
  const bot = state.players[pid];
  const opp = state.players[pid === 'P1' ? 'P2' : 'P1'];
  const aliveAllies = bot.board.filter(c => !c.isKO);
  const aliveEnemies = opp.board.filter(c => !c.isKO);

  if (bot.hand.length === 0 || aliveAllies.length === 0) return [];

  // === EASY BOT ===
  if (difficulty === 'easy') {
    const plays = [];
    for (const card of bot.hand) {
      if (Math.random() < 0.28) continue;
      if (card.targetType === 'ALL_ALLIES' || card.targetType === 'ALL_ENEMIES') {
        if (card.targetType === 'ALL_ENEMIES' && aliveEnemies.length === 0) continue;
        plays.push({ card, targetUid: null });
        continue;
      }
      const pool = card.targetType === 'ALLY' ? aliveAllies : aliveEnemies;
      if (pool.length === 0) continue;
      if (card.id === 'sup_risk_01' && Math.random() < 0.7) continue;
      const pick = pool[Math.floor(Math.random() * pool.length)];
      plays.push({ card, targetUid: pick.uid });
    }
    return plays;
  }

  // === NORMAL & HARD BOT ===
  const isHard = difficulty === 'hard';
  const plays = [];
  let prevTargetUid = null;

  // Order cards strategically:
  // 1) Burn/Debuff setup before Burn-detonator / Debuff-checker (sup_fire_03/05 before sup_fire_09; debuffs before sup_water_07)
  // 2) Shield-breakers before Stun-if-0-shield (sup_earth_04/08/sup_fire_05/08 before sup_earth_02)
  // 3) Single-target ally buffs before Combo cards (sup_combo_01, sup_combo_02, and sup_combo_03 as 3rd+ card!)
  const cardPriority = c => {
    if (c.id === 'sup_combo_03') return 35; // Wants playIndex >= 2
    if (c.id === 'sup_combo_01' || c.id === 'sup_combo_02') return 30;
    if (c.id === 'sup_fire_09' || c.id === 'sup_water_07' || c.id === 'sup_earth_02') return 25;
    if (c.id === 'sup_earth_04' || c.id === 'sup_earth_08' || c.id === 'sup_fire_05' || c.id === 'sup_fire_08') return 18;
    return c.revealStep * 10;
  };
  const sortedHand = [...bot.hand].sort((a, b) => cardPriority(a) - cardPriority(b));

  const enemyTanks = aliveEnemies.filter(e => e.role === 'TANK').sort((a, b) => a.currentHp - b.currentHp);
  const primaryEnemyTarget = enemyTanks[0] || [...aliveEnemies].sort((a, b) => a.currentHp - b.currentHp)[0] || null;
  const lowestEnemyAny = [...aliveEnemies].sort((a, b) => a.currentHp - b.currentHp)[0] || null;

  for (const card of sortedHand) {
    if (card.targetType === 'ALL_ALLIES' || card.targetType === 'ALL_ENEMIES') {
      if (card.targetType === 'ALL_ENEMIES' && aliveEnemies.length === 0) continue;
      plays.push({ card, targetUid: null });
      prevTargetUid = null;
      continue;
    }

    const pool = card.targetType === 'ALLY' ? aliveAllies : aliveEnemies;
    if (pool.length === 0) continue;

    if (card.id === 'sup_risk_01' || (card.id === 'sup_fire_06' && !aliveAllies.some(c => c.element === 'FIRE'))) {
      const minSafeHp = card.id === 'sup_risk_01' ? (isHard ? 12 : 10) : 7;
      const safeCarry = aliveAllies
        .filter(c => c.currentHp > minSafeHp)
        .sort((a, b) => getEffectiveStats(b).atk - getEffectiveStats(a).atk)[0];
      if (!safeCarry) continue;
      plays.push({ card, targetUid: safeCarry.uid });
      prevTargetUid = safeCarry.uid;
      continue;
    }

    let bestTarget = pool[0];
    let bestScore = -9999;

    for (const candidate of pool) {
      let score = 0;
      const stats = getEffectiveStats(candidate);
      const hasSynergy = checkSupportSynergy(card, bot, candidate, prevTargetUid, plays.length);
      if (hasSynergy) score += isHard ? 32 : 25;

      if (card.targetType === 'ALLY') {
        // Shield-scaling Roku loves huge shields!
        if (candidate.cardId === 'core_earth_striker_2' && card.desc.includes('Khiên')) {
          score += 18;
        }

        // Offensive buffs
        if (
          card.desc.includes('ATK') ||
          card.desc.includes('[SNIPE]') ||
          card.desc.includes('xuyên') ||
          card.id.startsWith('sup_combo_')
        ) {
          score += stats.atk * 1.6;
          if (candidate.role === 'STRIKER') score += 9;
          if (isHard && primaryEnemyTarget) {
            const isSnipeCard = card.id === 'sup_wind_02' || card.id === 'sup_role_09';
            const targetToCheck = isSnipeCard && lowestEnemyAny ? lowestEnemyAny : primaryEnemyTarget;
            const counter = getCounterInfo(candidate, targetToCheck);
            if (counter.mult >= 1.5) score += 22;
            else if (counter.mult >= 1.25) score += 11;
            if (isSnipeCard && lowestEnemyAny && lowestEnemyAny.currentHp <= stats.atk + 5) {
              score += 24;
            }
          }
        }

        // Shield / DEF buffs
        if (card.desc.includes('Khiên') || card.desc.includes('DEF')) {
          if (candidate.role === 'TANK') score += 15;
          score += (1 - candidate.currentHp / candidate.maxHp) * 22;
        }

        // Healing & Cleanse
        if (card.desc.includes('Hồi') || card.desc.includes('Giải')) {
          score += (1 - candidate.currentHp / candidate.maxHp) * 34;
          if (candidate.statusEffects.length > 0) score += 14;
        }

        // Energy & Speed buffs
        if (card.desc.includes('Nộ') || card.desc.includes('SPD')) {
          if (candidate.energy === MAX_ENERGY - 1) score += isHard ? 26 : 15;
          else score += 5;
        }
      } else {
        // Hostile Enemy Debuffs
        score += stats.atk * 1.4 + candidate.energy * 6;

        if (isHard) {
          if (
            (card.id === 'sup_wind_03' || card.id === 'sup_wind_05' || card.id === 'sup_wind_09' || card.id === 'sup_water_07') &&
            candidate.energy >= MAX_ENERGY
          ) {
            score += 40;
          }
          if ((card.id === 'sup_earth_04' || card.id === 'sup_earth_08' || card.id === 'sup_fire_05') && candidate.shield > 0) {
            score += candidate.shield * 3.5;
          }
          if (card.id === 'sup_earth_02' && candidate.shield === 0) {
            score += 26 + (candidate.energy >= MAX_ENERGY ? 25 : 0);
          }
        }
      }

      if (score > bestScore) {
        bestScore = score;
        bestTarget = candidate;
      }
    }

    plays.push({ card, targetUid: bestTarget.uid });
    prevTargetUid = bestTarget.uid;
  }

  return plays;
}

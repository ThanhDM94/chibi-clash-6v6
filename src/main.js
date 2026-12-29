// Main UI Controller — Chibi Clash 6v6 (Ver 1.5: Manga Chibi Art, Ultimate Cut-in, Web Audio, 40-Card Deckbuilder, 3-Tier Bot & Realtime PvP)

import {
  CORE_CARDS,
  SUPPORT_CARDS,
  ELEMENTS,
  ROLES,
  PRESET_TEAMS,
  getRecommendedDeckCounts,
} from './data/cards.js';
import { renderChibiSvg, renderSupportArtSvg, renderElementHitVfx } from './ui/cardArt.js';
import { sound } from './ui/soundEngine.js';
import {
  createMatch,
  startNextTurn,
  resolveTurn,
  getCompactResonance,
  getEffectiveStats,
  checkSupportSynergy,
  KO_BONUS,
} from './engine/gameEngine.js';
import { computeBotPlays } from './engine/botAI.js';

const $ = sel => document.querySelector(sel);
const $$ = sel => Array.from(document.querySelectorAll(sel));

const PLANNING_SECONDS = 50;
const SPEED_LEVELS = [1, 1.5, 2];
const STORAGE_SLOTS_KEY = 'chibi_clash_saved_Loadouts_v15';

const TUTORIAL_SLIDES = [
  {
    title: '1️⃣ Dàn trận Linh hoạt (1–6 Core) & Bộ bài 40 lá',
    html: `
      <p>• Chọn từ <strong>1 đến 6 Core</strong> không trùng tên. Đặt ít hơn 6 Core sẽ kích hoạt <strong>✨ Cộng hưởng Tinh gọn</strong> (mỗi ô trống cộng <code>+15% HP, +13.5% ATK, +9% DEF & +SPD</code>)!</p>
      <p style="margin-top:6px;">• Bấm <strong>🛠️ Xây bài 40 lá</strong> để tự chọn tối đa 3 bản sao mỗi thẻ Hỗ trợ từ kho <strong>${SUPPORT_CARDS.length} thẻ chiến thuật</strong>, hoặc dùng chế độ Tự động tối ưu.</p>
    `,
  },
  {
    title: '2️⃣ Lượt Đồng Thời 50 Giây & Kích hoạt ★ SYNERGY!',
    html: `
      <p>• Đầu mỗi Turn, bạn bỏ bài cũ và rút <strong>5 lá Hỗ trợ mới</strong> (miễn phí 100% Mana!).</p>
      <p style="margin-top:6px;">• Chạm thẻ Hỗ trợ rồi chạm Core mục tiêu. Khi viền thẻ sáng vàng <strong>★ SYNERGY!</strong> (đúng Nguyên tố, Vai trò hoặc Combo liên hoàn), bạn nhận thêm hiệu ứng đột biến như <code>+1 Nộ, Xuyên Giáp, Phá Khiên, Choáng</code>!</p>
    `,
  },
  {
    title: '3️⃣ Khắc Kép +50% & Tuyệt Chiêu 3 Nộ (Ultimate Cut-in)',
    html: `
      <p>• <strong>Vòng Nguyên tố (+25%):</strong> 🔥 Lửa &gt; 🌪️ Gió &gt; 🪨 Đất &gt; 💧 Nước &gt; 🔥 Lửa.</p>
      <p>• <strong>Tam giác Vai trò (+25%):</strong> 🛡️ Thủ &gt; ⚔️ Công &gt; ✨ Hỗ trợ &gt; 🛡️ Thủ. Khắc cả hai tạo <strong>💥 SUPER COUNTER +50%</strong>!</p>
      <p style="margin-top:6px;">• Khi tích đủ <strong>3 Nộ</strong>, Core tự động tung <strong>🌟 Tuyệt chiêu</strong>. Nếu bị KO, Core <strong>vẫn giữ nguyên Nộ</strong> khi hồi sinh sau 2 turn!</p>
    `,
  },
  {
    title: '4️⃣ Đánh Gục (Overkill) & Đấu Phòng Bạn Bè PvP Online',
    html: `
      <p>• Hạ gục 1 Core địch sẽ trừ thẳng <code>Sát thương tràn (tối đa 6) + 4 KO Bonus</code> (tối đa <strong>10 HP</strong>) vào <strong>50 HP</strong> của đối thủ!</p>
      <p style="margin-top:6px;">• Chuyển qua tab <strong>🌐 Phòng PvP Online</strong> để tạo Mã Phòng 6 ký tự mời bạn bè đấu trực tiếp (Server giấu bài 100% chống nhìn trộm)!</p>
    `,
  },
];

// === APP STATE ===
let selectedTeamIds = [...PRESET_TEAMS[0].coreIds];
let customDeckCounts = null; // null = auto-optimize, or { [cardId]: 0..3 } summing to 40
let draftDeckCounts = {};
let dbActiveFilter = 'ALL';
let coreActiveFilter = 'ALL';
let tutorialStep = 0;

let gameMode = 'PVE'; // 'PVE' | 'PVP'
let matchState = null;
let mySeat = 'P1'; // In PvP, player 2 has mySeat = 'P2' (rendered on bottom!)
let queuedPlays = [];
let activeSupportCard = null;
let speedIndex = 0;
let isAnimating = false;
let timerInterval = null;
let timeLeft = PLANNING_SECONDS;
let currentMaxTime = PLANNING_SECONDS;
let matchStartTime = 0;
let logEntryCount = 0;
let activeActorUid = null;
let activeTargetUids = new Set();
let actedUidsThisTurn = new Set();
let overkillTimer = null;
let emoteTimer = null;

// === PVP STATE (sessionStorage per-tab so 2 tabs on the same browser can play PvP against each other while F5 keeps seat!) ===
let ws = null;
let pvpRoomCode = null;
let pvpSessionToken = sessionStorage.getItem('chibi_pvp_token') || `tok_${Math.random().toString(36).slice(2, 10)}`;
sessionStorage.setItem('chibi_pvp_token', pvpSessionToken);
let pvpLockedIn = false;
let pvpOpponentLocked = false;

function getPlaybackSpeed() {
  return SPEED_LEVELS[speedIndex];
}

function getOppSeat() {
  return mySeat === 'P1' ? 'P2' : 'P1';
}

function formatMatchTimestamp() {
  if (!matchStartTime) return 'T0 • 00:00';
  const elapsedSec = Math.max(0, Math.floor((Date.now() - matchStartTime) / 1000));
  const mm = String(Math.floor(elapsedSec / 60)).padStart(2, '0');
  const ss = String(elapsedSec % 60).padStart(2, '0');
  const turnTag = matchState ? `T${matchState.turn}` : 'T0';
  return `${turnTag} • ${mm}:${ss}`;
}

function sumDeckCounts(countsObj) {
  if (!countsObj) return 0;
  return Object.values(countsObj).reduce((s, v) => s + (Number(v) || 0), 0);
}

function getActiveDeckIdArray() {
  const counts = customDeckCounts && sumDeckCounts(customDeckCounts) === 40
    ? customDeckCounts
    : getRecommendedDeckCounts(selectedTeamIds);
  const list = [];
  for (const [cid, qty] of Object.entries(counts)) {
    for (let i = 0; i < (Number(qty) || 0); i++) list.push(cid);
  }
  return list;
}

// === SOUND UI SYNC ===
function syncSoundButtons() {
  const muted = sound.isMuted();
  const lobbyBtn = $('#btn-lobby-sound');
  const battleBtn = $('#btn-battle-sound');
  if (lobbyBtn) lobbyBtn.textContent = muted ? '🔇 Âm thanh: TẮT' : '🔊 Âm thanh: BẬT';
  if (battleBtn) battleBtn.textContent = muted ? '🔇' : '🔊';
}

// === SAVED SLOTS (LOCALSTORAGE) ===
function loadSavedSlots() {
  try {
    const raw = localStorage.getItem(STORAGE_SLOTS_KEY);
    if (raw) return JSON.parse(raw);
  } catch (_) {}
  return [null, null, null];
}

function saveSlot(index) {
  if (selectedTeamIds.length === 0) return;
  const slots = loadSavedSlots();
  slots[index] = {
    name: `Đội ${index + 1} (${selectedTeamIds.length}C)`,
    coreIds: [...selectedTeamIds],
    deckCounts: customDeckCounts ? { ...customDeckCounts } : null,
  };
  try {
    localStorage.setItem(STORAGE_SLOTS_KEY, JSON.stringify(slots));
  } catch (_) {}
  sound.playSfx('assign');
  renderSavedSlots();
}

function applySavedSlot(index) {
  const slots = loadSavedSlots();
  const s = slots[index];
  if (!s) {
    saveSlot(index);
    return;
  }
  selectedTeamIds = [...s.coreIds];
  customDeckCounts = s.deckCounts ? { ...s.deckCounts } : null;
  sound.playSfx('select');
  renderLobby();
}

function renderSavedSlots() {
  const bar = $('#saved-slots-bar');
  if (!bar) return;
  bar.innerHTML = '';
  const slots = loadSavedSlots();
  for (let i = 0; i < 3; i++) {
    const s = slots[i];
    const wrap = document.createElement('div');
    wrap.style.display = 'flex';
    wrap.style.gap = '3px';

    const loadBtn = document.createElement('button');
    loadBtn.className = 'btn-mini';
    if (s) {
      loadBtn.style.borderColor = '#38bdf8';
      loadBtn.textContent = `📂 Slot ${i + 1}: ${s.coreIds.length} Core${s.deckCounts ? '★' : ''}`;
      loadBtn.title = 'Bấm để tải Đội hình & Bộ bài này';
      loadBtn.onclick = () => applySavedSlot(i);
    } else {
      loadBtn.textContent = `💾 Lưu vào Slot ${i + 1}`;
      loadBtn.onclick = () => saveSlot(i);
    }
    wrap.appendChild(loadBtn);

    if (s) {
      const overwriteBtn = document.createElement('button');
      overwriteBtn.className = 'btn-mini';
      overwriteBtn.textContent = '↻';
      overwriteBtn.title = `Ghi đè đội hiện tại vào Slot ${i + 1}`;
      overwriteBtn.onclick = () => saveSlot(i);
      wrap.appendChild(overwriteBtn);
    }
    bar.appendChild(wrap);
  }
}

// === INIT LOBBY ===
function initLobby() {
  syncSoundButtons();

  const savedName = localStorage.getItem('chibi_player_name') || '';
  if ($('#pvp-player-name')) $('#pvp-player-name').value = savedName;

  const presetWrap = $('#preset-buttons');
  presetWrap.innerHTML = '';
  for (const preset of PRESET_TEAMS) {
    const btn = document.createElement('button');
    btn.className = 'preset-btn';
    btn.textContent = preset.name;
    btn.title = preset.desc;
    btn.onclick = () => {
      selectedTeamIds = [...preset.coreIds];
      sound.playSfx('select');
      renderLobby();
    };
    presetWrap.appendChild(btn);
  }
  const clearBtn = document.createElement('button');
  clearBtn.className = 'preset-btn';
  clearBtn.textContent = '🗑️ Xóa hết';
  clearBtn.onclick = () => {
    selectedTeamIds = [];
    sound.playSfx('select');
    renderLobby();
  };
  presetWrap.appendChild(clearBtn);

  // Check URL ?room=XXXXXX auto-open PvP tab
  const params = new URLSearchParams(window.location.search);
  const urlRoom = params.get('room');
  if (urlRoom) {
    switchLobbyMode('PVP');
    $('#pvp-room-input').value = urlRoom.toUpperCase();
  }

  // Update "Tất cả" count pill dynamically
  const allPill = document.querySelector('#db-filter-pills [data-filter="ALL"]');
  if (allPill) allPill.textContent = `Tất cả (${SUPPORT_CARDS.length})`;

  renderLobby();
}

function switchLobbyMode(mode) {
  gameMode = mode;
  $('#tab-mode-pve').classList.toggle('active', mode === 'PVE');
  $('#tab-mode-pvp').classList.toggle('active', mode === 'PVP');
  $('#panel-pve').style.display = mode === 'PVE' ? 'block' : 'none';
  $('#panel-pvp').style.display = mode === 'PVP' ? 'flex' : 'none';
}

function renderLobby() {
  $('#selected-count').textContent = selectedTeamIds.length;
  $('#team-size-label').textContent = selectedTeamIds.length;
  $('#btn-start-match').disabled = selectedTeamIds.length === 0;
  if ($('#btn-pvp-create')) $('#btn-pvp-create').disabled = selectedTeamIds.length === 0;
  if ($('#btn-pvp-quick')) $('#btn-pvp-quick').disabled = selectedTeamIds.length === 0;
  if ($('#btn-pvp-join')) $('#btn-pvp-join').disabled = selectedTeamIds.length === 0;

  // Deck status label
  const deckLbl = $('#deck-status-label');
  if (customDeckCounts && sumDeckCounts(customDeckCounts) === 40) {
    const distinct = Object.values(customDeckCounts).filter(v => v > 0).length;
    deckLbl.textContent = `Tùy chỉnh (${distinct} loại • 40/40 lá)`;
    deckLbl.style.color = '#fde047';
  } else {
    deckLbl.textContent = 'Tự động tối ưu (40/40)';
    deckLbl.style.color = '#4ade80';
  }

  const catalog = $('#core-catalog');
  catalog.innerHTML = '';

  $$('#core-filter-pills .filter-pill').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.cfilter === coreActiveFilter);
  });

  const visibleCores = CORE_CARDS.filter(c => {
    if (coreActiveFilter === 'ALL') return true;
    if (coreActiveFilter.startsWith('ROLE_')) return c.role === coreActiveFilter.replace('ROLE_', '');
    return c.element === coreActiveFilter;
  });

  for (const card of visibleCores) {
    const pickedIdx = selectedTeamIds.indexOf(card.id);
    const el = document.createElement('div');
    el.className = `tcg-card catalog-item elem-${card.element} ${pickedIdx !== -1 ? 'picked' : ''}`;
    el.innerHTML = `
      <div class="tcg-top-header">
        ${pickedIdx !== -1 ? `<span class="tcg-picked-pill">#${pickedIdx + 1}</span>` : ''}
        <span class="tcg-card-title">${card.name}</span>
      </div>
      <div class="tcg-art-shell">
        <div class="card-art-frame">
          ${renderChibiSvg(card.id)}
        </div>
        <div class="side-energy-rail" title="Tối đa 3 Nộ kích hoạt Tuyệt chiêu">
          <span class="tech-energy-pip"></span>
          <span class="tech-energy-pip"></span>
          <span class="tech-energy-pip"></span>
        </div>
        <div class="stepped-tags">
          <span class="step-tag-top">${ELEMENTS[card.element].icon} 🛡${card.baseDef} ⚡${card.baseSpd}</span>
          <span class="step-tag-role">${ROLES[card.role].icon} ${ROLES[card.role].name}</span>
        </div>
      </div>
      <div class="tcg-bottom-hud">
        <div class="tcg-left-info">
          <div class="tcg-lobby-skill">${card.basicDesc} 🌟 ${card.ultimateName}</div>
        </div>
        <div class="hero-stat-wrap">
          <div class="hero-stat-box" title="ATK / HP Cơ bản">
            <span class="hero-stat-label">ATK/HP</span>
            ${card.baseAtk}/${card.baseHp}
          </div>
        </div>
      </div>
    `;
    el.title = `${card.name} — ${card.title}\nCơ bản: ${card.basicDesc}\nTuyệt chiêu (3 Nộ) [${card.ultimateName}]: ${card.ultimateDesc}`;
    el.onclick = () => {
      if (pickedIdx !== -1) selectedTeamIds.splice(pickedIdx, 1);
      else if (selectedTeamIds.length < 6) selectedTeamIds.push(card.id);
      sound.playSfx('select');
      renderLobby();
    };
    catalog.appendChild(el);
  }

  const slotsWrap = $('#selected-slots');
  slotsWrap.innerHTML = '';
  for (let i = 0; i < 6; i++) {
    const cid = selectedTeamIds[i];
    const slot = document.createElement('div');
    if (cid) {
      const c = CORE_CARDS.find(x => x.id === cid);
      slot.className = 'mini-slot filled';
      slot.style.borderColor = ELEMENTS[c.element].color;
      slot.innerHTML = `
        <span class="slot-num">#${i + 1}</span>
        <div>${ELEMENTS[c.element].icon} ${ROLES[c.role].icon}</div>
        <strong>${c.name}</strong>
      `;
      slot.onclick = () => {
        selectedTeamIds.splice(i, 1);
        sound.playSfx('select');
        renderLobby();
      };
    } else {
      slot.className = 'mini-slot';
      slot.innerHTML = `<span class="slot-num">#${i + 1}</span><span style="color:#64748b">Trống</span>`;
    }
    slotsWrap.appendChild(slot);
  }

  const res = getCompactResonance(selectedTeamIds.length);
  const resBox = $('#resonance-box');
  if (selectedTeamIds.length === 0) {
    resBox.innerHTML = 'Chọn từ <strong>1 đến 6 Core</strong> để bắt đầu.';
  } else if (res.emptySlots === 0) {
    resBox.innerHTML = `<strong>Đội hình Đầy đủ (6 Core):</strong> Chỉ số chuẩn 100%, phủ rộng nguyên tố &amp; chống All-KO tốt nhất.`;
  } else {
    const challengeWarn =
      selectedTeamIds.length <= 2
        ? `<div class="challenge-warn">⚠️ <strong>Đội hình Thử thách (${selectedTeamIds.length} Core):</strong> Dễ bị <strong>Trống sân (All-KO)</strong> nếu Core bị hạ gục cùng lúc. Khuyên dùng từ <strong>3–6 Core</strong> để cân bằng tốt nhất!</div>`
        : '';
    resBox.innerHTML = `
      <strong>✨ Cộng hưởng Tinh gọn (${res.emptySlots} ô trống):</strong><br/>
      • <strong>+${res.hpPct}% HP</strong> • <strong>+${res.atkPct}% ATK</strong><br/>
      • <strong>+${res.defPct}% DEF</strong> • <strong>+${res.spdBonus} SPD</strong>
      ${challengeWarn}
    `;
  }

  renderSavedSlots();
}

// === 40-CARD SUPPORT DECKBUILDER ===
function openDeckbuilder() {
  draftDeckCounts =
    customDeckCounts && sumDeckCounts(customDeckCounts) === 40
      ? { ...customDeckCounts }
      : getRecommendedDeckCounts(selectedTeamIds);
  sound.playSfx('select');
  $('#deckbuilder-modal').classList.remove('hidden');
  renderDeckbuilder();
}

function renderDeckbuilder() {
  const total = sumDeckCounts(draftDeckCounts);
  const totalEl = $('#db-total-count');
  totalEl.textContent = String(total);
  totalEl.style.color = total === 40 ? '#4ade80' : '#f87171';
  $('#btn-db-save').disabled = total !== 40;

  $$('#db-filter-pills .filter-pill').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.filter === dbActiveFilter);
  });

  const grid = $('#deckbuilder-grid');
  grid.innerHTML = '';

  const filtered = SUPPORT_CARDS.filter(c => dbActiveFilter === 'ALL' || c.element === dbActiveFilter);
  for (const card of filtered) {
    const qty = draftDeckCounts[card.id] || 0;
    const elemIcon = card.element !== 'NEUTRAL' ? `${ELEMENTS[card.element].icon} ` : '🃏 ';
    const targetCls = card.targetType === 'ALLY' ? 'ally' : (card.targetType === 'ENEMY' || card.targetType === 'ALL_ENEMIES') ? 'enemy' : 'all';
    const targetText =
      card.targetType === 'ALLY'
        ? 'Phe mình'
        : card.targetType === 'ENEMY'
          ? 'Địch'
          : card.targetType === 'ALL_ENEMIES'
            ? 'Toàn địch'
            : 'Cả đội';

    const el = document.createElement('div');
    el.className = `support-card elem-${card.element}`;
    el.style.cursor = 'default';
    if (qty > 0) el.style.borderColor = '#facc15';

    el.innerHTML = `
      <div class="sup-top-bar">${card.name}</div>
      <div class="sup-art-shell">
        <div class="sup-art-wrap">${renderSupportArtSvg(card)}</div>
        <div class="sup-stepped-type">
          <span class="sup-code-mini">${elemIcon}BƯỚC ${card.revealStep}</span>
          <span class="sup-type-ribbon">TYPE: ${targetText}</span>
        </div>
      </div>
      <div class="sup-dark-body">
        <div class="sup-desc">${card.desc}</div>
        <div class="sup-syn">★ ${card.synergyLabel}</div>
        <div class="db-card-ctrl">
          <button class="qty-btn btn-minus" ${qty <= 0 ? 'disabled' : ''}>−</button>
          <span class="qty-count">${qty} / 3 lá</span>
          <button class="qty-btn btn-plus" ${qty >= 3 || total >= 40 ? 'disabled' : ''}>+</button>
        </div>
      </div>
    `;

    el.querySelector('.btn-minus').onclick = () => {
      if ((draftDeckCounts[card.id] || 0) > 0) {
        draftDeckCounts[card.id] -= 1;
        sound.playSfx('select');
        renderDeckbuilder();
      }
    };
    el.querySelector('.btn-plus').onclick = () => {
      if ((draftDeckCounts[card.id] || 0) < 3 && sumDeckCounts(draftDeckCounts) < 40) {
        draftDeckCounts[card.id] = (draftDeckCounts[card.id] || 0) + 1;
        sound.playSfx('select');
        renderDeckbuilder();
      }
    };

    grid.appendChild(el);
  }
}

// === TUTORIAL MODAL ===
function openTutorial() {
  tutorialStep = 0;
  sound.playSfx('select');
  $('#tutorial-modal').classList.remove('hidden');
  renderTutorialSlide();
}

function renderTutorialSlide() {
  const s = TUTORIAL_SLIDES[tutorialStep];
  $('#tut-step-num').textContent = `${tutorialStep + 1}/${TUTORIAL_SLIDES.length}`;
  $('#tut-content').innerHTML = `<h3>${s.title}</h3>${s.html}`;
  $('#btn-tut-prev').disabled = tutorialStep === 0;
  $('#btn-tut-next').textContent = tutorialStep === TUTORIAL_SLIDES.length - 1 ? '✅ Bắt đầu chơi!' : 'Tiếp theo →';
}

// === START PVE MATCH ===
function startPveMatch() {
  gameMode = 'PVE';
  mySeat = 'P1';
  const botChoice = $('#bot-preset-select').value;
  const botDiff = $('#bot-difficulty-select').value;
  let botIds;
  if (botChoice === 'random') {
    const pick = PRESET_TEAMS[Math.floor(Math.random() * PRESET_TEAMS.length)];
    botIds = [...pick.coreIds];
  } else {
    botIds = [...PRESET_TEAMS.find(p => p.id === botChoice).coreIds];
  }

  const diffLabels = { easy: 'Bot Dễ 🌱', normal: 'Bot AI 🤖', hard: 'Bot Cao Thủ 🔥' };
  matchState = createMatch(selectedTeamIds, botIds, {
    p1Name: 'Bạn',
    p2Name: diffLabels[botDiff] || 'Bot AI',
    p1Deck: getActiveDeckIdArray(),
  });
  matchState.botDifficulty = botDiff;

  enterBattleScreen();
  beginNextPveTurn();
}

function enterBattleScreen() {
  matchStartTime = Date.now();
  logEntryCount = 0;
  pvpLockedIn = false;
  pvpOpponentLocked = false;
  $('#combat-log').innerHTML = '';
  $('#log-count').textContent = '0';
  $('#log-drawer').classList.add('hidden');
  $('#gameover-modal').classList.add('hidden');
  $('#core-tooltip').classList.add('hidden');
  $('#overkill-callout').classList.add('hidden');
  $('#ultimate-cutin').classList.add('hidden');
  $('#pvp-emote-bar').style.display = gameMode === 'PVP' ? 'flex' : 'none';

  $('#lobby-screen').classList.remove('active');
  $('#battle-screen').classList.add('active');

  sound.startBgm();
  syncBattleHeaderLabels();
}

function syncBattleHeaderLabels() {
  const me = matchState.players[mySeat];
  const opp = matchState.players[getOppSeat()];

  $('#p1-name-label').textContent = `👤 ${me.name}`;
  $('#p2-name-label').textContent = `${opp.name} ${gameMode === 'PVP' ? '⚔️' : '🤖'}`;
  $('#my-board-title').textContent = `👤 ĐỘI HÌNH CỦA BẠN (${me.name})`;
  $('#opp-board-title').textContent = `${gameMode === 'PVP' ? '🌐' : '🤖'} ĐỘI HÌNH ĐỐI THỦ (${opp.name})`;

  $('#p1-resonance-tag').textContent = me.resonance.emptySlots > 0 ? `+${me.resonance.hpPct}%` : '6 Core';
  $('#p2-resonance-tag').textContent = opp.resonance.emptySlots > 0 ? `+${opp.resonance.hpPct}%` : '6 Core';
}

function beginNextPveTurn() {
  queuedPlays = [];
  activeSupportCard = null;
  activeActorUid = null;
  activeTargetUids = new Set();
  actedUidsThisTurn = new Set();

  const events = startNextTurn(matchState);
  sound.playSfx('turn_start');
  for (const ev of events) appendLog(ev.text, ev.type === 'TURN_START' ? 'turn' : 'support');

  renderBattle();

  if (matchState.players[mySeat].hand.length === 0) {
    $('#action-banner').textContent = `🔥 PHA SINH TỬ (Turn ${matchState.turn}/10): Hết 40 lá Hỗ trợ — Core chuẩn bị tự quyết đấu!`;
    startPlanningTimer(4, '🔥 Pha Sinh Tử — Chuẩn bị giao tranh');
  } else {
    $('#action-banner').textContent = `Turn ${matchState.turn}: Chọn thẻ Hỗ trợ (0–5 lá) rồi chạm Core mục tiêu, xong bấm [KẾT THÚC TURN]!`;
    startPlanningTimer(PLANNING_SECONDS, '⏳ Thời gian đưa ra quyết định');
  }
}

function updateCountdownUI() {
  const pct = currentMaxTime > 0 ? Math.max(0, (timeLeft / currentMaxTime) * 100) : 0;
  const fill = $('#countdown-fill');
  const txt = $('#turn-timer');

  fill.style.width = `${pct}%`;
  txt.textContent = `${Math.max(0, timeLeft)}s / ${currentMaxTime}s`;

  fill.classList.remove('warn', 'danger');
  txt.classList.remove('warn', 'danger');
  if (timeLeft <= 10) {
    fill.classList.add('danger');
    txt.classList.add('danger');
  } else if (timeLeft <= 18) {
    fill.classList.add('warn');
    txt.classList.add('warn');
  }
}

function startPlanningTimer(seconds, labelText) {
  stopPlanningTimer();
  currentMaxTime = seconds;
  timeLeft = seconds;
  $('#countdown-label').textContent = labelText;
  updateCountdownUI();

  timerInterval = setInterval(() => {
    timeLeft = Math.max(0, timeLeft - 1);
    updateCountdownUI();
    if (timeLeft <= 0) {
      stopPlanningTimer();
      if (!isAnimating && matchState && matchState.phase === 'PLANNING_PHASE' && !pvpLockedIn) {
        appendLog('⏱️ Hết thời gian suy nghĩ — Hệ thống tự động chốt lượt!', 'plan');
        handleEndTurn();
      }
    }
  }, 1000);
}

function stopPlanningTimer() {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
}

// === RENDER BATTLE ARENA (PERSPECTIVE-AWARE FOR BOTH P1 & P2 IN PVP) ===
function renderBattle(customSnapshot = null) {
  if (!matchState) return;
  const oppSeat = getOppSeat();
  const myPlayer = matchState.players[mySeat];
  const oppPlayer = matchState.players[oppSeat];

  const myHp = customSnapshot ? customSnapshot[mySeat].hp : myPlayer.hp;
  const oppHp = customSnapshot ? customSnapshot[oppSeat].hp : oppPlayer.hp;

  $('#p1-hp-fill').style.width = `${(myHp / 50) * 100}%`;
  $('#p1-hp-text').textContent = `${myHp} / 50 HP`;
  $('#p2-hp-fill').style.width = `${(oppHp / 50) * 100}%`;
  $('#p2-hp-text').textContent = `${oppHp} / 50 HP`;

  $('#turn-counter').textContent = `T${matchState.turn}/${matchState.maxTurns}`;
  const initPlayerName = matchState.initiative === mySeat ? 'Bạn' : oppPlayer.name;
  $('#initiative-badge').textContent = `⚡ ${initPlayerName}`;
  $('#phase-label').textContent = isAnimating ? '⚔️ GIAO TRANH' : pvpLockedIn ? '⏳ ĐỢI ĐỐI THỦ' : '🧠 CHIẾN THUẬT';

  const myDeckLen = typeof myPlayer.deckCount === 'number' ? myPlayer.deckCount : myPlayer.deck.length;
  const oppDeckLen = typeof oppPlayer.deckCount === 'number' ? oppPlayer.deckCount : oppPlayer.deck.length;
  $('#p1-deck-count').textContent = `Deck: ${myDeckLen}/40`;
  $('#p2-deck-count').textContent = `Deck: ${oppDeckLen}/40`;

  renderBoard(oppSeat, '#p2-board', customSnapshot ? customSnapshot[oppSeat].board : null);
  renderBoard(mySeat, '#p1-board', customSnapshot ? customSnapshot[mySeat].board : null);
  renderSpdTimeline(customSnapshot);
  renderHand();
}

function renderBoard(pid, containerSelector, snapBoard) {
  const container = $(containerSelector);
  container.innerHTML = '';
  const player = matchState.players[pid];
  const isMyBoard = pid === mySeat;
  const prevTargetUid = queuedPlays.length > 0 ? queuedPlays[queuedPlays.length - 1].targetUid : null;

  for (let slotIdx = 1; slotIdx <= 6; slotIdx++) {
    const core = player.board.find(c => c.slotIndex === slotIdx);
    if (!core) {
      const empty = document.createElement('div');
      empty.className = 'empty-slot-card';
      empty.textContent = `Ô #${slotIdx}`;
      container.appendChild(empty);
      continue;
    }

    const snap = snapBoard ? snapBoard.find(s => s.uid === core.uid) : null;
    const curHp = snap ? snap.currentHp : core.currentHp;
    const maxHp = snap ? snap.maxHp : core.maxHp;
    const shield = snap ? snap.shield : core.shield;
    const energy = snap ? snap.energy : core.energy;
    const isKO = snap ? snap.isKO : core.isKO;
    const koCooldown = snap ? snap.koCooldown : core.koCooldown;
    const stats = snap ? snap.stats : (core.stats || getEffectiveStats(core));
    const effects = snap ? snap.statusEffects : core.statusEffects;

    let isValidTarget = false;
    let isSynergy = false;
    if (activeSupportCard && !isAnimating && !pvpLockedIn && !isKO) {
      if (activeSupportCard.targetType === 'ALLY' && isMyBoard) isValidTarget = true;
      if (activeSupportCard.targetType === 'ENEMY' && !isMyBoard) isValidTarget = true;
      if (activeSupportCard.targetType === 'ALL_ALLIES' && isMyBoard) isValidTarget = true;
      if (activeSupportCard.targetType === 'ALL_ENEMIES' && !isMyBoard) isValidTarget = true;
      if (isValidTarget) {
        isSynergy = checkSupportSynergy(activeSupportCard, matchState.players[mySeat], core, prevTargetUid, queuedPlays.length);
      }
    }

    const queuedCount = queuedPlays.filter(
      q =>
        q.targetUid === core.uid ||
        (q.card.targetType === 'ALL_ALLIES' && isMyBoard) ||
        (q.card.targetType === 'ALL_ENEMIES' && !isMyBoard)
    ).length;

    const isSpotlight = activeActorUid === core.uid;
    const isUnderAttack = activeTargetUids.has(core.uid);

    const el = document.createElement('div');
    el.className = [
      'tcg-card',
      `elem-${core.element}`,
      isKO ? 'is-ko' : '',
      isValidTarget ? 'valid-target' : '',
      isSynergy ? 'synergy-target' : '',
      isSpotlight ? 'actor-spotlight' : '',
      isUnderAttack ? 'target-under-attack' : '',
    ].filter(Boolean).join(' ');
    el.dataset.uid = core.uid;

    // Vertical side tech-energy pips fill from bottom (0) to top (2)
    const energyPips = [2, 1, 0]
      .map(i => `<span class="tech-energy-pip ${i < energy ? 'filled' : ''}"></span>`)
      .join('');

    const chips = (effects || [])
      .map(ef => {
        const isDebuff = ['ATK_DOWN', 'DEF_DOWN', 'SPD_DOWN', 'BURN', 'POISON', 'STUN'].includes(ef.id);
        const mapName = {
          ATK_UP: `ATK+${ef.value}`,
          ATK_DOWN: `ATK-${ef.value}`,
          DEF_UP: `DEF+${ef.value}`,
          DEF_DOWN: `DEF-${ef.value}`,
          SPD_UP: `SPD+${ef.value}`,
          SPD_DOWN: `SPD-${ef.value}`,
          BURN: `🔥${ef.value}`,
          POISON: `☠️x${ef.value}`,
          STUN: '💫CHOÁNG',
        };
        return `<span class="status-chip ${isDebuff ? 'debuff' : 'buff'}">${mapName[ef.id] || ef.id}</span>`;
      })
      .join('');

    const hpPct = Math.max(0, Math.min(100, (curHp / maxHp) * 100));

    el.innerHTML = `
      ${isSpotlight ? '<div class="actor-tag">⚡ RA ĐÒN!</div>' : ''}
      ${isSynergy ? '<div class="synergy-tag">★ SYNERGY!</div>' : ''}
      ${queuedCount > 0 ? `<div class="queued-badge">+${queuedCount}</div>` : ''}
      <div class="tcg-top-header">
        <span class="tcg-picked-pill">#${core.slotIndex}</span>
        <span class="tcg-card-title">${core.name}</span>
      </div>
      <div class="tcg-art-shell">
        <div class="card-art-frame">
          ${renderChibiSvg(core.cardId)}
        </div>
        <div class="side-energy-rail ${energy >= 3 ? 'ult-ready' : ''}" title="Nộ: ${energy}/3">
          ${energyPips}
        </div>
        <div class="stepped-tags">
          <span class="step-tag-top">${ELEMENTS[core.element].icon} ${ELEMENTS[core.element].name.toUpperCase()}</span>
          <span class="step-tag-role">${ROLES[core.role].icon} ${ROLES[core.role].short}</span>
        </div>
      </div>
      <div class="tcg-bottom-hud">
        <div class="tcg-left-info">
          <div class="tcg-micro-hp" title="HP: ${curHp}/${maxHp}">
            <div class="tcg-micro-hp-fill ${hpPct <= 35 ? 'low' : ''}" style="width:${hpPct}%"></div>
          </div>
          <div class="tcg-substats-line">
            <span class="sub-def">🛡${stats.def}</span>
            <span class="sub-spd">⚡${stats.spd}</span>
          </div>
          <div class="status-chips">${chips}</div>
        </div>
        <div class="hero-stat-wrap">
          ${shield > 0 ? `<span class="hero-shield-pill">🛡+${shield}</span>` : ''}
          <div class="hero-stat-box" title="ATK: ${stats.atk} | HP: ${curHp}/${maxHp}">
            <span class="hero-stat-label">ATK/HP</span>
            ${stats.atk}/${curHp}
          </div>
        </div>
      </div>
      ${isKO ? `<div class="ko-overlay"><strong>GỤC NGÃ</strong><span>${core.name}<br/>Hồi sau ${koCooldown}T<br/>(Nộ ${energy}/3)</span></div>` : ''}
    `;

    el.onmouseenter = () => showCoreTooltip(core, stats, curHp, maxHp, energy);
    el.onmouseleave = () => $('#core-tooltip').classList.add('hidden');
    if (isValidTarget) {
      el.onclick = () => assignSupportToTarget(core);
    }

    container.appendChild(el);
  }
}

function showCoreTooltip(core, stats, curHp, maxHp, energy) {
  const box = $('#core-tooltip');
  const def = core.def || CORE_CARDS.find(c => c.id === core.cardId);
  const elInfo = ELEMENTS[core.element];
  const rInfo = ROLES[core.role];
  box.innerHTML = `
    <div class="insp-title">${elInfo.icon} ${core.name} — <span style="color:#94a3b8">${core.title}</span></div>
    <div><strong>Vai trò:</strong> ${rInfo.icon} ${rInfo.name} (khắc ${ROLES[rInfo.beats].name}) • <strong>Hệ:</strong> ${elInfo.name} (khắc ${ELEMENTS[elInfo.beats].name})</div>
    <div><strong>Chỉ số:</strong> HP ${curHp}/${maxHp} | ATK ${stats.atk} | DEF ${stats.def} | SPD ${stats.spd} | Nộ ${energy}/3</div>
    ${def ? `<div class="insp-skill"><strong>Đòn cơ bản:</strong> ${def.basicDesc}</div><div class="insp-skill insp-ult"><strong>🌟 Tuyệt chiêu (${def.ultimateName}):</strong> ${def.ultimateDesc}</div>` : ''}
  `;
  box.classList.remove('hidden');
}

function renderSpdTimeline(customSnapshot = null) {
  const wrap = $('#spd-timeline');
  wrap.innerHTML = '';

  const allCores = [...matchState.players.P1.board, ...matchState.players.P2.board]
    .map(c => {
      const snapList = customSnapshot ? customSnapshot[c.ownerId].board : null;
      const snap = snapList ? snapList.find(s => s.uid === c.uid) : null;
      const isKO = snap ? snap.isKO : c.isKO;
      const spd = snap ? snap.stats.spd : (c.stats ? c.stats.spd : getEffectiveStats(c).spd);
      return { core: c, isKO, spd };
    })
    .filter(item => !item.isKO)
    .sort((a, b) => {
      if (b.spd !== a.spd) return b.spd - a.spd;
      if (a.core.ownerId !== b.core.ownerId) {
        return a.core.ownerId === matchState.initiative ? -1 : 1;
      }
      return a.core.slotIndex - b.core.slotIndex;
    });

  allCores.forEach((item, idx) => {
    const { core, spd } = item;
    const isActive = activeActorUid === core.uid;
    const hasActed = actedUidsThisTurn.has(core.uid) && !isActive;
    const isMine = core.ownerId === mySeat;

    const node = document.createElement('div');
    node.className = `tl-avatar-node ${isMine ? 'p1' : 'p2'} ${isActive ? 'active-actor' : ''} ${hasActed ? 'acted' : ''}`;
    node.title = `#${idx + 1}: ${core.name} (${isMine ? 'Bạn' : 'Đối thủ'}) • ${ROLES[core.role].name} • SPD ${spd}`;
    node.innerHTML = `
      <span class="tl-role-badge">${ROLES[core.role].icon}</span>
      <span class="tl-order-num">${idx + 1}</span>
      <div class="tl-avatar-box">${renderChibiSvg(core.cardId)}</div>
      <span class="tl-spd-badge">⚡${spd}</span>
    `;
    wrap.appendChild(node);
  });
}

function renderHand() {
  const wrap = $('#hand-cards');
  wrap.innerHTML = '';
  const hand = matchState.players[mySeat].hand || [];
  const usedUids = new Set(queuedPlays.map(q => q.card.uid));

  $('#queued-count').textContent = queuedPlays.length;
  $('#btn-undo').disabled = queuedPlays.length === 0 || isAnimating || pvpLockedIn;
  $('#btn-end-turn').disabled = isAnimating || pvpLockedIn;
  $('#btn-end-turn').textContent = pvpLockedIn ? '⏳ ĐÃ CHỐT — ĐỢI ĐỐI THỦ...' : '⚡ KẾT THÚC TURN';

  if (hand.length === 0) {
    wrap.innerHTML = `<div style="width:100%; grid-column: 1 / -1; text-align:center; padding: 28px; color: #f97316; font-weight: 900; font-size: 0.95rem;">🔥 ĐÃ HẾT 40 LÁ BÀI HỖ TRỢ — PHA SINH TỬ!</div>`;
    return;
  }

  for (const card of hand) {
    const isUsed = usedUids.has(card.uid);
    const isSelected = activeSupportCard && activeSupportCard.uid === card.uid;
    const el = document.createElement('div');
    el.className = `support-card elem-${card.element} ${isSelected ? 'selected' : ''} ${isUsed ? 'used' : ''}`;

    const elemIcon = card.element !== 'NEUTRAL' ? `${ELEMENTS[card.element].icon} ` : '🃏 ';
    const targetCls = card.targetType === 'ALLY' ? 'ally' : (card.targetType === 'ENEMY' || card.targetType === 'ALL_ENEMIES') ? 'enemy' : 'all';
    const targetText =
      card.targetType === 'ALLY'
        ? 'Phe mình'
        : card.targetType === 'ENEMY'
          ? 'Địch'
          : card.targetType === 'ALL_ENEMIES'
            ? 'Toàn địch'
            : 'Cả đội';

    el.innerHTML = `
      <div class="sup-top-bar">${card.name}</div>
      <div class="sup-art-shell">
        <div class="sup-art-wrap">${renderSupportArtSvg(card)}</div>
        <div class="sup-stepped-type">
          <span class="sup-code-mini">${elemIcon}BƯỚC ${card.revealStep}</span>
          <span class="sup-type-ribbon">TYPE: ${targetText}</span>
        </div>
      </div>
      <div class="sup-dark-body">
        <div class="sup-desc">${card.desc}</div>
        <div class="sup-syn">★ ${card.synergyLabel}</div>
      </div>
    `;
    el.onclick = () => {
      if (isAnimating || pvpLockedIn || isUsed) return;
      if (card.targetType === 'ALL_ALLIES' || card.targetType === 'ALL_ENEMIES') {
        const willSyn = checkSupportSynergy(card, matchState.players[mySeat], null, null, queuedPlays.length);
        queuedPlays.push({ card, targetUid: null });
        activeSupportCard = null;
        sound.playSfx(willSyn ? 'synergy' : 'assign');
        const scopeLabel = card.targetType === 'ALL_ALLIES' ? 'toàn đội' : 'toàn bộ địch';
        $('#action-banner').textContent = `Đã chọn "${card.name}" cho ${scopeLabel}${willSyn ? ' (★ SYNERGY!)' : ''}!`;
        appendLog(`🃏 [Thao tác] Bạn chuẩn bị dùng "${card.name}" lên ${scopeLabel}.`, 'plan');
      } else {
        activeSupportCard = isSelected ? null : card;
        sound.playSfx('select');
        $('#action-banner').textContent = activeSupportCard
          ? `Đang chọn "${card.name}" — Chạm vào Core đang phát sáng trên sân!`
          : 'Chọn thẻ Hỗ trợ bên dưới hoặc bấm [KẾT THÚC TURN]!';
      }
      renderBattle();
    };
    wrap.appendChild(el);
  }
}

function assignSupportToTarget(targetCore) {
  if (!activeSupportCard || pvpLockedIn) return;
  const chosenCard = activeSupportCard;
  const prevTargetUid = queuedPlays.length > 0 ? queuedPlays[queuedPlays.length - 1].targetUid : null;
  const willSynergy = checkSupportSynergy(chosenCard, matchState.players[mySeat], targetCore, prevTargetUid, queuedPlays.length);
  queuedPlays.push({ card: chosenCard, targetUid: targetCore.uid });
  sound.playSfx(willSynergy ? 'synergy' : 'assign');
  $('#action-banner').textContent = `Đã gán "${chosenCard.name}" lên ${targetCore.name}${willSynergy ? ' (★ SYNERGY!)' : ''}!`;
  appendLog(`🃏 [Thao tác] Bạn chuẩn bị gán "${chosenCard.name}" lên ${targetCore.name}.`, 'plan');
  activeSupportCard = null;
  renderBattle();
}

// === MANGA ULTIMATE CUT-IN, VFX & OVERKILL CALLOUTS ===
async function playUltimateCutin(ev, spd) {
  const box = $('#ultimate-cutin');
  const band = $('#cutin-band');
  band.className = `cutin-band elem-${ev.actorElement || 'FIRE'}`;
  $('#cutin-portrait').innerHTML = renderChibiSvg(ev.actorCardId);
  $('#cutin-skill').textContent = `${ev.ultName || 'TUYỆT CHIÊU'}!`;
  $('#cutin-actor').textContent = `${ev.actorName}${ev.actorTitle ? ` — ${ev.actorTitle}` : ''}`;

  sound.playSfx('ult_cutin');
  box.classList.remove('hidden');
  await sleep(Math.round(860 / spd));
  box.classList.add('hidden');
}

function spawnElementVfx(uid, element) {
  const el = document.querySelector(`.tcg-card[data-uid="${uid}"]`);
  if (!el) return;
  const pop = document.createElement('div');
  pop.className = 'element-vfx-pop';
  pop.innerHTML = renderElementHitVfx(element);
  el.appendChild(pop);
  setTimeout(() => pop.remove(), 580);
}

function triggerArenaShake() {
  const arena = $('#arena-main');
  if (!arena) return;
  arena.classList.remove('screen-shake');
  void arena.offsetWidth;
  arena.classList.add('screen-shake');
}

function showOverkillCallout(title, detail, damagedPlayerId, durationMs) {
  const box = $('#overkill-callout');
  $('#overkill-title').textContent = title;
  $('#overkill-detail').textContent = detail;
  box.classList.remove('hidden');

  const isMeDamaged = damagedPlayerId === mySeat;
  const hudEl = $(isMeDamaged ? '#hud-p1-box' : '#hud-p2-box');
  if (hudEl) {
    hudEl.classList.remove('hp-damage-flash');
    void hudEl.offsetWidth;
    hudEl.classList.add('hp-damage-flash');
  }

  triggerArenaShake();
  sound.playSfx('overkill');

  if (overkillTimer) clearTimeout(overkillTimer);
  overkillTimer = setTimeout(() => box.classList.add('hidden'), durationMs);
}

// === TURN LOCK-IN & EVENT PLAYBACK ===
async function handleEndTurn() {
  if (isAnimating || !matchState || matchState.phase === 'GAME_OVER' || pvpLockedIn) return;

  if (gameMode === 'PVP') {
    pvpLockedIn = true;
    activeSupportCard = null;
    sound.playSfx('assign');
    appendLog(`⚡ Bạn đã chốt lượt Turn ${matchState.turn} (${queuedPlays.length} lá Hỗ trợ) — Đang đợi đối thủ...`, 'plan');
    $('#action-banner').textContent = pvpOpponentLocked
      ? '⚔️ Cả 2 bên đã chốt lượt — Bắt đầu giao tranh!'
      : '⏳ Đã gửi lệnh bí mật lên Server — Đang chờ đối thủ chốt lượt...';
    renderBattle();
    sendPvpMessage({
      type: 'SUBMIT_TURN',
      plays: queuedPlays.map(q => ({ cardUid: q.card.uid, targetUid: q.targetUid })),
    });
    return;
  }

  // PVE Immediate Resolution
  stopPlanningTimer();
  appendLog(`⚡ Bạn bấm [KẾT THÚC TURN ${matchState.turn}] (${queuedPlays.length} lá Hỗ trợ).`, 'plan');
  const botPlays = computeBotPlays(matchState, 'P2', matchState.botDifficulty || 'normal');
  const events = resolveTurn(matchState, [...queuedPlays], botPlays);
  await playTurnEvents(events);

  if (matchState.phase === 'GAME_OVER') {
    showGameOver();
  } else {
    beginNextPveTurn();
  }
}

async function playTurnEvents(events) {
  stopPlanningTimer();
  isAnimating = true;
  activeSupportCard = null;
  activeActorUid = null;
  activeTargetUids = new Set();
  actedUidsThisTurn = new Set();

  $('#countdown-label').textContent = '⚔️ Đang diễn ra pha Giao tranh (theo Avatar SPD)';
  $('#turn-timer').textContent = 'ĐANG ĐÁNH...';
  $('#countdown-fill').style.width = '100%';
  $('#countdown-fill').classList.remove('warn', 'danger');
  renderHand();

  for (const ev of events) {
    const spd = getPlaybackSpeed();
    const hasKO = ev.hits && ev.hits.some(h => h.koTriggered);
    let baseDelay = 1150;
    if (ev.type === 'CORE_ACTION') baseDelay = ev.isUlt ? 1950 : 1850;
    else if (ev.type === 'DIRECT_ATTACK') baseDelay = 1950;
    else if (ev.type === 'DOT_KO') baseDelay = 1750;
    if (hasKO) baseDelay += 420;

    const delay = Math.round(baseDelay / spd);

    // Play Manga Ultimate Cut-in BEFORE striking!
    if ((ev.type === 'CORE_ACTION' || ev.type === 'DIRECT_ATTACK') && ev.isUlt) {
      await playUltimateCutin(ev, spd);
    }

    activeTargetUids = new Set();
    if (ev.type === 'CORE_ACTION' || ev.type === 'DIRECT_ATTACK' || ev.type === 'STUN_SKIP') {
      activeActorUid = ev.actorUid;
      if (ev.hits) ev.hits.forEach(h => activeTargetUids.add(h.targetUid));
    } else {
      activeActorUid = null;
    }

    $('#action-banner').textContent = ev.text;
    appendLog(ev.text, ev.isUlt ? 'ult' : ev.type === 'SUPPORT_REVEAL' ? 'support' : '');

    if (ev.snapshot) renderBattle(ev.snapshot);

    if (ev.type === 'SUPPORT_REVEAL') {
      sound.playSfx(ev.synergy ? 'synergy' : 'assign');
      if (ev.targetUid) spawnPopup(ev.targetUid, ev.synergy ? '★ SYNERGY!' : ev.cardName, 'buff');
    } else if (ev.type === 'CORE_ACTION') {
      const isMine = ev.ownerId === mySeat;
      animateCard(ev.actorUid, isMine ? 'anim-lunge-up' : 'anim-lunge-down');
      sound.playSfx(`hit_${ev.actorElement || 'FIRE'}`);
      if (ev.isUlt) spawnPopup(ev.actorUid, `🌟 ${ev.ultName}!`, 'super');

      const koHits = ev.hits.filter(h => h.koTriggered);
      let hadSuperCounter = false;

      for (const h of ev.hits) {
        animateCard(h.targetUid, 'anim-hit');
        spawnElementVfx(h.targetUid, ev.actorElement || 'FIRE');
        spawnPopup(h.targetUid, `-${h.rawDmg}${h.koTriggered ? ' 💀KO!' : ''}`, 'dmg');
        if (h.counterLabel) {
          spawnPopup(h.targetUid, h.counterLabel, 'super');
          if (h.counterLabel.includes('SUPER')) hadSuperCounter = true;
        }
      }

      if (hadSuperCounter) {
        sound.playSfx('super_counter');
        triggerArenaShake();
      }

      if (koHits.length > 0) {
        const damagedPid = ev.ownerId === 'P1' ? 'P2' : 'P1';
        const damagedName = matchState.players[damagedPid].name;
        const totalOverkill = koHits.reduce((s, h) => s + h.overkill, 0);
        const totalPlayerDmg = koHits.reduce((s, h) => s + h.playerDmg, 0);
        const title = totalOverkill > 0 ? '💥 OVERKILL + HẠ GỤC!' : '💀 ĐÁNH GỤC (KO)!';
        const detail =
          totalOverkill > 0
            ? `Sát thương tràn ${totalOverkill} + KO Bonus = -${totalPlayerDmg} HP ${damagedName}!`
            : `Hạ gục ${koHits.map(h => h.targetName).join(', ')} → -${totalPlayerDmg} HP ${damagedName}!`;
        showOverkillCallout(title, detail, damagedPid, Math.max(1150, delay - 150));
      }

      actedUidsThisTurn.add(ev.actorUid);
    } else if (ev.type === 'DIRECT_ATTACK') {
      const isMine = ev.ownerId === mySeat;
      animateCard(ev.actorUid, isMine ? 'anim-lunge-up' : 'anim-lunge-down');
      const damagedName = matchState.players[ev.enemyId].name;
      showOverkillCallout('⚡ TRỐNG SÂN (ALL-KO)!', `Đánh thẳng -${ev.damage} HP vào ${damagedName}!`, ev.enemyId, Math.max(1150, delay - 150));
      actedUidsThisTurn.add(ev.actorUid);
    } else if (ev.type === 'DOT_KO') {
      const damagedName = matchState.players[ev.ownerId].name;
      showOverkillCallout('🔥 GỤC NGÃ CUỐI LƯỢT!', `Hiệu ứng thiêu đốt/độc → -${KO_BONUS} HP ${damagedName}!`, ev.ownerId, Math.max(1100, delay - 150));
    } else if (ev.type === 'STUN_SKIP') {
      actedUidsThisTurn.add(ev.actorUid);
    }

    await sleep(delay);
  }

  activeActorUid = null;
  activeTargetUids = new Set();
  isAnimating = false;
}

function animateCard(uid, className) {
  const el = document.querySelector(`.tcg-card[data-uid="${uid}"]`);
  if (!el) return;
  el.classList.remove(className);
  void el.offsetWidth;
  el.classList.add(className);
}

function spawnPopup(uid, text, kind = 'dmg') {
  const el = document.querySelector(`.tcg-card[data-uid="${uid}"]`);
  if (!el) return;
  const pop = document.createElement('div');
  pop.className = `float-popup ${kind}`;
  pop.textContent = text;
  el.appendChild(pop);
  setTimeout(() => pop.remove(), 1450);
}

function showEmoteToast(senderName, emoteText) {
  const toast = $('#emote-toast');
  toast.textContent = `${senderName}: ${emoteText}`;
  toast.classList.remove('hidden');
  sound.playSfx('emote');
  if (emoteTimer) clearTimeout(emoteTimer);
  emoteTimer = setTimeout(() => toast.classList.add('hidden'), 2600);
}

function appendLog(text, cls = '') {
  logEntryCount += 1;
  $('#log-count').textContent = String(logEntryCount);
  const log = $('#combat-log');
  const item = document.createElement('div');
  item.className = `log-item ${cls}`;
  item.innerHTML = `<span class="log-time">${formatMatchTimestamp()}</span><span>${text}</span>`;
  log.appendChild(item);
  log.scrollTop = log.scrollHeight;
}

function showGameOver() {
  const modal = $('#gameover-modal');
  modal.classList.remove('hidden');
  const didWin = matchState.winner === mySeat;
  const isDraw = matchState.winner === 'DRAW';

  if (didWin) {
    $('#gameover-title').textContent = '🏆 BẠN CHIẾN THẮNG!';
    sound.playSfx('win');
  } else if (isDraw) {
    $('#gameover-title').textContent = '🤝 TRẬN ĐẤU HÒA!';
  } else {
    $('#gameover-title').textContent = `💀 ${matchState.players[getOppSeat()].name.toUpperCase()} CHIẾN THẮNG!`;
    sound.playSfx('lose');
  }

  const me = matchState.players[mySeat];
  const opp = matchState.players[getOppSeat()];
  const myKOs = mySeat === 'P1' ? matchState.stats.p1KOs : matchState.stats.p2KOs;
  const myOk = mySeat === 'P1' ? matchState.stats.p1TotalOverkill : matchState.stats.p2TotalOverkill;

  $('#gameover-reason').textContent = matchState.winReason;
  $('#gameover-stats').innerHTML = `
    <div><strong>HP ${me.name}:</strong> ${me.hp} / 50</div>
    <div><strong>HP ${opp.name}:</strong> ${opp.hp} / 50</div>
    <div><strong>Số lần KO địch:</strong> ${myKOs} (Overkill: ${myOk})</div>
    <div><strong>Tổng số Turn:</strong> ${matchState.turn} / 10</div>
  `;
}

function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

// === REALTIME PVP WEBSOCKET CLIENT ===
function getPlayerDisplayName() {
  const raw = ($('#pvp-player-name')?.value || '').trim();
  const name = raw || `Chibi_${Math.floor(100 + Math.random() * 900)}`;
  localStorage.setItem('chibi_player_name', name);
  return name;
}

function ensurePvpSocket(onOpenCallback) {
  if (ws && ws.readyState === WebSocket.OPEN) {
    onOpenCallback();
    return;
  }
  if (ws) {
    try { ws.close(); } catch (_) {}
  }
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  ws = new WebSocket(`${proto}//${window.location.host}/ws`);
  ws.onopen = () => {
    if (onOpenCallback) onOpenCallback();
  };
  ws.onmessage = e => {
    try {
      const msg = JSON.parse(e.data);
      handlePvpServerMessage(msg);
    } catch (_) {}
  };
  ws.onclose = () => {
    if (gameMode === 'PVP' && $('#lobby-screen').classList.contains('active')) {
      $('#pvp-status-sub').textContent = 'Đã ngắt kết nối phòng.';
    }
  };
}

function sendPvpMessage(payload) {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

async function handlePvpServerMessage(msg) {
  switch (msg.type) {
    case 'ROOM_WAITING': {
      pvpRoomCode = msg.roomCode;
      try { history.replaceState(null, '', `/?room=${msg.roomCode}`); } catch (_) {}
      $('#pvp-room-status').style.display = 'block';
      $('#pvp-status-title').textContent = msg.isQuickMatch ? '⚡ Đang tìm đối thủ Ghép Nhanh...' : '🏠 Mã Phòng Bạn Bè:';
      $('#pvp-room-code-display').textContent = msg.roomCode;
      $('#pvp-status-sub').textContent = msg.message || 'Đang chờ người chơi thứ 2 vào phòng...';
      break;
    }
    case 'PVP_ERROR': {
      $('#pvp-room-status').style.display = 'block';
      $('#pvp-status-title').textContent = '⚠️ Thông báo Phòng PvP';
      $('#pvp-room-code-display').textContent = 'LỖI';
      $('#pvp-status-sub').textContent = msg.message;
      break;
    }
    case 'MATCH_START': {
      gameMode = 'PVP';
      pvpRoomCode = msg.roomCode;
      mySeat = msg.seat; // 'P1' or 'P2'
      matchState = msg.state;
      enterBattleScreen();
      sound.playSfx('turn_start');
      for (const ev of (msg.events || [])) {
        appendLog(ev.text, ev.type === 'TURN_START' ? 'turn' : 'support');
      }
      beginPvpPlanningUI(msg.deadlineMs || PLANNING_SECONDS * 1000);
      break;
    }
    case 'OPPONENT_LOCKED': {
      pvpOpponentLocked = true;
      appendLog('🔒 Đối thủ đã bí mật chốt lượt!', 'plan');
      if (!pvpLockedIn && !isAnimating) {
        $('#action-banner').textContent = '⚡ Đối thủ đã chốt xong! Hãy chọn bài Hỗ trợ và bấm [KẾT THÚC TURN]!';
      }
      break;
    }
    case 'TURN_RESOLVED': {
      stopPlanningTimer();
      await playTurnEvents(msg.resolutionEvents || []);
      matchState = msg.nextState;
      pvpLockedIn = false;
      pvpOpponentLocked = false;
      queuedPlays = [];
      activeSupportCard = null;

      if (matchState.phase === 'GAME_OVER') {
        renderBattle();
        showGameOver();
      } else {
        sound.playSfx('turn_start');
        for (const ev of (msg.nextTurnEvents || [])) {
          appendLog(ev.text, ev.type === 'TURN_START' ? 'turn' : 'support');
        }
        beginPvpPlanningUI(msg.deadlineMs || PLANNING_SECONDS * 1000);
      }
      break;
    }
    case 'EMOTE': {
      showEmoteToast(msg.senderName, msg.emote);
      break;
    }
    case 'OPPONENT_LEFT': {
      appendLog(`⚠️ ${msg.message}`, 'turn');
      $('#action-banner').textContent = `⚠️ ${msg.message}`;
      break;
    }
    case 'REMATCH_WAITING': {
      $('#gameover-reason').textContent = '⏳ Đã gửi yêu cầu Đấu Lại — Đang chờ đối thủ đồng ý...';
      break;
    }
    default:
      break;
  }
}

function beginPvpPlanningUI(remainingMs) {
  pvpLockedIn = false;
  pvpOpponentLocked = false;
  queuedPlays = [];
  activeSupportCard = null;
  activeActorUid = null;
  activeTargetUids = new Set();
  actedUidsThisTurn = new Set();

  renderBattle();
  const sec = Math.max(4, Math.ceil(remainingMs / 1000));
  if ((matchState.players[mySeat].hand || []).length === 0) {
    $('#action-banner').textContent = `🔥 PHA SINH TỬ (Turn ${matchState.turn}/10): Đã cạn 40 lá Hỗ trợ!`;
    startPlanningTimer(sec, '🔥 Pha Sinh Tử — Sẵn sàng quyết đấu');
  } else {
    $('#action-banner').textContent = `Turn ${matchState.turn}: Chọn 0–5 lá Hỗ trợ bí mật rồi bấm [KẾT THÚC TURN]!`;
    startPlanningTimer(sec, '⏳ Thời gian chốt chiến thuật đồng thời (PvP)');
  }
}

// === EVENT LISTENERS ===
$('#btn-lobby-sound').onclick = () => {
  sound.toggleMute();
  syncSoundButtons();
};
$('#btn-battle-sound').onclick = () => {
  sound.toggleMute();
  syncSoundButtons();
};

$('#btn-lobby-tutorial').onclick = openTutorial;
$('#btn-close-tutorial').onclick = () => $('#tutorial-modal').classList.add('hidden');
if ($('#btn-lobby-backlog')) {
  $('#btn-lobby-backlog').onclick = () => {
    sound.playSfx('select');
    $('#backlog-modal').classList.remove('hidden');
  };
}
if ($('#btn-close-backlog')) {
  $('#btn-close-backlog').onclick = () => $('#backlog-modal').classList.add('hidden');
}
$$('#core-filter-pills .filter-pill').forEach(btn => {
  btn.onclick = () => {
    coreActiveFilter = btn.dataset.cfilter;
    sound.playSfx('select');
    renderLobby();
  };
});
$('#btn-tut-prev').onclick = () => {
  if (tutorialStep > 0) {
    tutorialStep -= 1;
    sound.playSfx('select');
    renderTutorialSlide();
  }
};
$('#btn-tut-next').onclick = () => {
  if (tutorialStep < TUTORIAL_SLIDES.length - 1) {
    tutorialStep += 1;
    sound.playSfx('select');
    renderTutorialSlide();
  } else {
    $('#tutorial-modal').classList.add('hidden');
  }
};

$('#btn-open-deckbuilder').onclick = openDeckbuilder;
$('#btn-close-deckbuilder').onclick = () => $('#deckbuilder-modal').classList.add('hidden');
$$('#db-filter-pills .filter-pill').forEach(btn => {
  btn.onclick = () => {
    dbActiveFilter = btn.dataset.filter;
    sound.playSfx('select');
    renderDeckbuilder();
  };
});
$('#btn-db-autofill').onclick = () => {
  draftDeckCounts = getRecommendedDeckCounts(selectedTeamIds);
  sound.playSfx('synergy');
  renderDeckbuilder();
};
$('#btn-db-clear').onclick = () => {
  draftDeckCounts = {};
  sound.playSfx('select');
  renderDeckbuilder();
};
$('#btn-db-save').onclick = () => {
  if (sumDeckCounts(draftDeckCounts) === 40) {
    customDeckCounts = { ...draftDeckCounts };
    sound.playSfx('assign');
    $('#deckbuilder-modal').classList.add('hidden');
    renderLobby();
  }
};

$('#tab-mode-pve').onclick = () => switchLobbyMode('PVE');
$('#tab-mode-pvp').onclick = () => switchLobbyMode('PVP');

$('#btn-pvp-create').onclick = () => {
  if (selectedTeamIds.length === 0) return;
  const name = getPlayerDisplayName();
  ensurePvpSocket(() => {
    sendPvpMessage({
      type: 'CREATE_ROOM',
      token: pvpSessionToken,
      playerName: name,
      coreIds: selectedTeamIds,
      deckIds: getActiveDeckIdArray(),
    });
  });
};

$('#btn-pvp-quick').onclick = () => {
  if (selectedTeamIds.length === 0) return;
  const name = getPlayerDisplayName();
  ensurePvpSocket(() => {
    sendPvpMessage({
      type: 'QUICK_MATCH',
      token: pvpSessionToken,
      playerName: name,
      coreIds: selectedTeamIds,
      deckIds: getActiveDeckIdArray(),
    });
  });
};

$('#btn-pvp-join').onclick = () => {
  if (selectedTeamIds.length === 0) return;
  const code = ($('#pvp-room-input').value || '').trim().toUpperCase();
  if (!code) {
    $('#pvp-room-input').focus();
    return;
  }
  const name = getPlayerDisplayName();
  ensurePvpSocket(() => {
    sendPvpMessage({
      type: 'JOIN_ROOM',
      roomCode: code,
      token: pvpSessionToken,
      playerName: name,
      coreIds: selectedTeamIds,
      deckIds: getActiveDeckIdArray(),
    });
  });
};

$('#btn-pvp-copy-link').onclick = () => {
  if (!pvpRoomCode) return;
  const link = `${window.location.origin}/?room=${pvpRoomCode}`;
  if (navigator.clipboard) {
    navigator.clipboard.writeText(link).catch(() => {});
  }
  $('#pvp-status-sub').textContent = `✅ Đã copy link phòng: ${link}`;
};

$('#btn-pvp-leave-room').onclick = () => {
  sendPvpMessage({ type: 'LEAVE_ROOM' });
  pvpRoomCode = null;
  $('#pvp-room-status').style.display = 'none';
};

$$('.emote-btn').forEach(btn => {
  btn.onclick = () => {
    if (gameMode === 'PVP') {
      sendPvpMessage({ type: 'EMOTE', emote: btn.dataset.emote });
    }
  };
});

$('#btn-start-match').onclick = startPveMatch;
$('#btn-end-turn').onclick = handleEndTurn;
$('#btn-undo').onclick = () => {
  if (queuedPlays.length > 0 && !isAnimating && !pvpLockedIn) {
    const removed = queuedPlays.pop();
    sound.playSfx('select');
    appendLog(`↩ [Thao tác] Bạn hoàn tác lá "${removed.card.name}".`, 'plan');
    renderBattle();
  }
};
$('#btn-speed').onclick = () => {
  speedIndex = (speedIndex + 1) % SPEED_LEVELS.length;
  $('#btn-speed').textContent = `⏩ ${getPlaybackSpeed()}x`;
};
$('#btn-toggle-log').onclick = () => $('#log-drawer').classList.toggle('hidden');
$('#btn-close-log').onclick = () => $('#log-drawer').classList.add('hidden');
$('#btn-rules').onclick = () => $('#rules-modal').classList.remove('hidden');
$('#btn-close-rules').onclick = () => $('#rules-modal').classList.add('hidden');
$('#btn-quit').onclick = () => {
  stopPlanningTimer();
  sound.stopBgm();
  isAnimating = false;
  if (gameMode === 'PVP') {
    sendPvpMessage({ type: 'LEAVE_ROOM' });
    $('#pvp-room-status').style.display = 'none';
  }
  $('#log-drawer').classList.add('hidden');
  $('#core-tooltip').classList.add('hidden');
  $('#overkill-callout').classList.add('hidden');
  $('#ultimate-cutin').classList.add('hidden');
  $('#battle-screen').classList.remove('active');
  $('#lobby-screen').classList.add('active');
};
$('#btn-rematch').onclick = () => {
  if (gameMode === 'PVP') {
    sendPvpMessage({
      type: 'REQUEST_REMATCH',
      coreIds: selectedTeamIds,
      deckIds: getActiveDeckIdArray(),
    });
  } else {
    startPveMatch();
  }
};
$('#btn-back-lobby').onclick = () => {
  sound.stopBgm();
  if (gameMode === 'PVP') {
    sendPvpMessage({ type: 'LEAVE_ROOM' });
    $('#pvp-room-status').style.display = 'none';
  }
  $('#gameover-modal').classList.add('hidden');
  $('#battle-screen').classList.remove('active');
  $('#lobby-screen').classList.add('active');
};

initLobby();

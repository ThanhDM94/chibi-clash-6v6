// High-Craft Manga Chibi Portrait Renderer — Ver 1.6 (24 Cores: 11 AI Portraits + 13 Multi-Layered Cel-Shaded Anime Chibi SVGs + 53 Support Emblems + Elemental VFX)

const HAS_JPG_PORTRAIT = new Set([
  // Ver 1 (12 Cores)
  'core_fire_striker', 'core_fire_tank', 'core_fire_tactician',
  'core_wind_striker', 'core_wind_tank', 'core_wind_tactician',
  'core_earth_striker', 'core_earth_tank', 'core_earth_tactician',
  'core_water_striker', 'core_water_tank', 'core_water_tactician',
  // Ver 2 (12 Cores — 100% Unified High-Res Manga Chibi JPG Portraits)
  'core_fire_striker_2', 'core_fire_tank_2', 'core_fire_tactician_2',
  'core_wind_striker_2', 'core_wind_tank_2', 'core_wind_tactician_2',
  'core_earth_striker_2', 'core_earth_tank_2', 'core_earth_tactician_2',
  'core_water_striker_2', 'core_water_tank_2', 'core_water_tactician_2',
]);

// Rich Parametric Cel-Shaded Manga Chibi Generator for Goro + All 12 New Season-1 Cores
const MASTER_CHIBI_SPECS = {
  core_earth_striker: {
    bg: ['#fde047', '#f59e0b', '#92400e', '#3b1704'],
    hair: ['#b45309', '#78350f', '#451a03'],
    hairHi: '#fbbf24',
    hairStyle: 'spiky',
    eye: '#d97706',
    eyeHi: '#fef08a',
    brow: 'fierce',
    mouth: 'grin',
    outfit: '#292524',
    trim: '#f59e0b',
    headgear: 'headband_gold',
    prop: 'warhammer',
    particles: '#fef08a',
  },
  // === 12 NEW SEASON-1 CORES ===
  core_fire_striker_2: { // Rekka — Kiếm Khách Diễm Dương
    bg: ['#fef08a', '#f97316', '#dc2626', '#450a0a'],
    hair: ['#f97316', '#dc2626', '#7f1d1d'],
    hairHi: '#fef08a',
    hairStyle: 'ponytail_blade',
    eye: '#ef4444',
    eyeHi: '#fde047',
    brow: 'sharp',
    mouth: 'smirk',
    outfit: '#1c1917',
    trim: '#ef4444',
    headgear: 'sun_band',
    prop: 'flame_katana',
    particles: '#fde047',
  },
  core_fire_tank_2: { // Kazan — Võ Sư Lò Rèn
    bg: ['#fb923c', '#ea580c', '#9a3412', '#290d05'],
    hair: ['#e5e7eb', '#9ca3af', '#4b5563'],
    hairHi: '#ffffff',
    hairStyle: 'spiky',
    eye: '#f97316',
    eyeHi: '#fef08a',
    brow: 'fierce',
    mouth: 'grin',
    outfit: '#44403c',
    trim: '#f97316',
    headgear: 'forge_goggles',
    prop: 'anvil_shield',
    particles: '#fb923c',
  },
  core_fire_tactician_2: { // Akari — Phù Thủy Pháo Hoa
    bg: ['#fde047', '#fb7185', '#e11d48', '#4c0519'],
    hair: ['#fb7185', '#e11d48', '#881337'],
    hairHi: '#fecdd3',
    hairStyle: 'twintails',
    eye: '#f43f5e',
    eyeHi: '#fef08a',
    brow: 'happy',
    mouth: 'open_smile',
    outfit: '#9f1239',
    trim: '#fde047',
    headgear: 'festival_mask',
    prop: 'firework_wand',
    particles: '#fef08a',
  },
  core_wind_striker_2: { // Hayate — Cung Thủ Ưng Tiễn
    bg: ['#a7f3d0', '#10b981', '#047857', '#022c22'],
    hair: ['#34d399', '#059669', '#064e3b'],
    hairHi: '#d1fae5',
    hairStyle: 'ponytail_blade',
    eye: '#10b981',
    eyeHi: '#ecfdf5',
    brow: 'sharp',
    mouth: 'smirk',
    outfit: '#064e3b',
    trim: '#6ee7b7',
    headgear: 'hawk_visor',
    prop: 'wind_bow',
    particles: '#a7f3d0',
  },
  core_wind_tank_2: { // Fujin — Hộ Pháp Lôi Phong
    bg: ['#6ee7b7', '#0d9488', '#115e59', '#042f2e'],
    hair: ['#f8fafc', '#cbd5e1', '#64748b'],
    hairHi: '#ffffff',
    hairStyle: 'wild_mane',
    eye: '#14b8a6',
    eyeHi: '#ccfbf1',
    brow: 'fierce',
    mouth: 'grin',
    outfit: '#134e4a',
    trim: '#5eead4',
    headgear: 'storm_horns',
    prop: 'wind_halberd',
    particles: '#99f6e4',
  },
  core_wind_tactician_2: { // Rin — Điệp Viên Chuông Gió
    bg: ['#99f6e4', '#2dd4bf', '#0f766e', '#083344'],
    hair: ['#1e293b', '#0f172a', '#020617'],
    hairHi: '#5eead4',
    hairStyle: 'bob_sleek',
    eye: '#2dd4bf',
    eyeHi: '#f0fdfa',
    brow: 'happy',
    mouth: 'smile',
    outfit: '#0f172a',
    trim: '#2dd4bf',
    headgear: 'wind_bells',
    prop: 'fan_kunai',
    particles: '#ccfbf1',
  },
  core_earth_striker_2: { // Roku — Võ Sĩ Nham Quyền
    bg: ['#fde68a', '#d97706', '#78350f', '#1c1917'],
    hair: ['#57534e', '#292524', '#0c0a09'],
    hairHi: '#fbbf24',
    hairStyle: 'spiky',
    eye: '#f59e0b',
    eyeHi: '#fef3c7',
    brow: 'fierce',
    mouth: 'grin',
    outfit: '#451a03',
    trim: '#fbbf24',
    headgear: 'geo_crest',
    prop: 'crystal_gauntlets',
    particles: '#fde047',
  },
  core_earth_tank_2: { // Dogu — Thần Tượng Cổ Đại
    bg: ['#fef08a', '#ca8a04', '#713f12', '#1f1607'],
    hair: ['#d6d3d1', '#a8a29e', '#57534e'],
    hairHi: '#fef08a',
    hairStyle: 'bob_sleek',
    skinTint: ['#e7e5e4', '#d6d3d1', '#a8a29e'],
    eye: '#38bdf8',
    eyeHi: '#e0f2fe',
    brow: 'sharp',
    mouth: 'smile',
    outfit: '#57534e',
    trim: '#fde047',
    headgear: 'ancient_crown',
    prop: 'relic_pillar',
    particles: '#fef08a',
  },
  core_earth_tactician_2: { // Kohaku — Giả Kim Sư Hổ Phách
    bg: ['#fef3c7', '#f59e0b', '#b45309', '#311004'],
    hair: ['#fbbf24', '#d97706', '#92400e'],
    hairHi: '#fffbeb',
    hairStyle: 'twintails',
    eye: '#b45309',
    eyeHi: '#fef08a',
    brow: 'happy',
    mouth: 'open_smile',
    outfit: '#3f2e1e',
    trim: '#fbbf24',
    headgear: 'alchemist_beret',
    prop: 'amber_flask',
    particles: '#fde68a',
  },
  core_water_striker_2: { // Yuki — Kiếm Nữ Tuyết Hoa
    bg: ['#e0f2fe', '#38bdf8', '#0284c7', '#0c2340'],
    hair: ['#f0f9ff', '#bae6fd', '#7dd3fc'],
    hairHi: '#ffffff',
    hairStyle: 'ponytail_blade',
    eye: '#2563eb',
    eyeHi: '#e0f2fe',
    brow: 'sharp',
    mouth: 'smile',
    outfit: '#1e3a8a',
    trim: '#bae6fd',
    headgear: 'snowflake_pin',
    prop: 'frost_rapier',
    particles: '#ffffff',
  },
  core_water_tank_2: { // Shio — Vệ Binh Hải Lưu
    bg: ['#7dd3fc', '#0284c7', '#1d4ed8', '#0f172a'],
    hair: ['#2563eb', '#1d4ed8', '#1e3a8a'],
    hairHi: '#93c5fd',
    hairStyle: 'wild_mane',
    eye: '#06b6d4',
    eyeHi: '#cffafe',
    brow: 'fierce',
    mouth: 'smirk',
    outfit: '#172554',
    trim: '#38bdf8',
    headgear: 'trident_helm',
    prop: 'ocean_trident',
    particles: '#bae6fd',
  },
  core_water_tactician_2: { // Coral — Công Chúa San Hô
    bg: ['#bae6fd', '#38bdf8', '#6366f1', '#1e1b4b'],
    hair: ['#f472b6', '#ec4899', '#be185d'],
    hairHi: '#fce7f3',
    hairStyle: 'twintails',
    eye: '#0ea5e9',
    eyeHi: '#e0f2fe',
    brow: 'happy',
    mouth: 'open_smile',
    outfit: '#0369a1',
    trim: '#fbcfe8',
    headgear: 'coral_tiara',
    prop: 'pearl_scepter',
    particles: '#e0f2fe',
  },
};

function renderMasterCelChibiSvg(cardId) {
  const sp = MASTER_CHIBI_SPECS[cardId] || MASTER_CHIBI_SPECS.core_earth_striker;
  const uid = `${cardId}_${Math.random().toString(36).slice(2, 7)}`;
  const bgId = `bg_${uid}`;
  const hairId = `hr_${uid}`;
  const skinId = `sk_${uid}`;
  const propId = `pr_${uid}`;
  const skinStops = sp.skinTint || ['#fff7ed', '#fed7aa', '#fdba74'];

  // Back Hair Styles
  let backHair = '';
  if (sp.hairStyle === 'spiky') {
    backHair = `<path d="M42 112 L22 78 L56 75 L46 40 L84 54 L115 20 L140 52 L176 38 L164 74 L196 82 L176 114 Z" fill="url(#${hairId})" stroke="#1c1917" stroke-width="4.2" stroke-linejoin="round"/>`;
  } else if (sp.hairStyle === 'twintails') {
    backHair = `
      <path d="M48 92 Q14 96 18 158 Q28 176 44 156 Q46 122 58 106 Z" fill="url(#${hairId})" stroke="#1c1917" stroke-width="4"/>
      <path d="M182 92 Q216 96 212 158 Q202 176 186 156 Q184 122 172 106 Z" fill="url(#${hairId})" stroke="#1c1917" stroke-width="4"/>
      <ellipse cx="115" cy="96" rx="60" ry="52" fill="url(#${hairId})" stroke="#1c1917" stroke-width="4.2"/>
    `;
  } else if (sp.hairStyle === 'ponytail_blade') {
    backHair = `
      <path d="M148 62 Q206 38 214 98 Q194 114 176 94 Z" fill="url(#${hairId})" stroke="#1c1917" stroke-width="4"/>
      <ellipse cx="115" cy="96" rx="58" ry="50" fill="url(#${hairId})" stroke="#1c1917" stroke-width="4.2"/>
    `;
  } else if (sp.hairStyle === 'wild_mane') {
    backHair = `<path d="M30 132 L18 96 L44 82 L36 46 L78 54 L115 18 L152 54 L194 46 L186 82 L212 96 L198 132 Z" fill="url(#${hairId})" stroke="#1c1917" stroke-width="4.2" stroke-linejoin="round"/>`;
  } else {
    backHair = `<path d="M52 138 Q46 52 115 44 Q184 52 178 138 Z" fill="url(#${hairId})" stroke="#1c1917" stroke-width="4.2"/>`;
  }

  // Headgear
  let headgear = '';
  if (sp.headgear === 'headband_gold' || sp.headgear === 'sun_band') {
    headgear = `<rect x="62" y="80" width="106" height="17" rx="6" fill="${sp.trim}" stroke="#1c1917" stroke-width="3.8"/><circle cx="115" cy="88.5" r="5" fill="#fef9c3" stroke="#1c1917" stroke-width="2"/>`;
  } else if (sp.headgear === 'forge_goggles') {
    headgear = `<rect x="64" y="66" width="102" height="14" rx="5" fill="#292524" stroke="#1c1917" stroke-width="3"/><circle cx="92" cy="73" r="13" fill="#fb923c" stroke="#1c1917" stroke-width="3.5"/><circle cx="138" cy="73" r="13" fill="#fb923c" stroke="#1c1917" stroke-width="3.5"/>`;
  } else if (sp.headgear === 'festival_mask') {
    headgear = `<ellipse cx="164" cy="64" rx="20" ry="16" fill="#fff1f2" stroke="#1c1917" stroke-width="3.2"/><circle cx="158" cy="63" r="3" fill="#e11d48"/><circle cx="170" cy="63" r="3" fill="#e11d48"/>`;
  } else if (sp.headgear === 'hawk_visor') {
    headgear = `<polygon points="62,82 115,66 168,82 156,92 115,80 74,92" fill="${sp.trim}" stroke="#1c1917" stroke-width="3.2"/>`;
  } else if (sp.headgear === 'storm_horns') {
    headgear = `<path d="M70 64 L48 24 L88 52 Z" fill="${sp.trim}" stroke="#1c1917" stroke-width="3.5"/><path d="M160 64 L182 24 L142 52 Z" fill="${sp.trim}" stroke="#1c1917" stroke-width="3.5"/>`;
  } else if (sp.headgear === 'wind_bells') {
    headgear = `<circle cx="62" cy="78" r="10" fill="#fde047" stroke="#1c1917" stroke-width="3"/><circle cx="168" cy="78" r="10" fill="#fde047" stroke="#1c1917" stroke-width="3"/>`;
  } else if (sp.headgear === 'geo_crest' || sp.headgear === 'ancient_crown' || sp.headgear === 'trident_helm' || sp.headgear === 'coral_tiara') {
    headgear = `<polygon points="82,66 98,42 115,56 132,38 148,66" fill="${sp.trim}" stroke="#1c1917" stroke-width="3.5"/>`;
  } else if (sp.headgear === 'alchemist_beret') {
    headgear = `<ellipse cx="115" cy="52" rx="54" ry="18" fill="${sp.outfit}" stroke="#1c1917" stroke-width="3.8"/><circle cx="115" cy="36" r="7" fill="${sp.trim}" stroke="#1c1917" stroke-width="2.5"/>`;
  } else if (sp.headgear === 'snowflake_pin') {
    headgear = `<polygon points="158,50 164,62 176,68 164,74 158,86 152,74 140,68 152,62" fill="#ffffff" stroke="#0284c7" stroke-width="2.5"/>`;
  }

  // Weapon / Prop
  let propSvg = '';
  if (sp.prop === 'warhammer' || sp.prop === 'anvil_shield' || sp.prop === 'relic_pillar') {
    propSvg = `<g transform="rotate(-14 186 122)"><rect x="178" y="88" width="11" height="122" rx="5" fill="#78350f" stroke="#1c1917" stroke-width="3.8"/><rect x="146" y="42" width="76" height="50" rx="9" fill="url(#${propId})" stroke="#1c1917" stroke-width="4.2"/><polygon points="184,56 194,68 184,80 174,68" fill="${sp.trim}"/></g>`;
  } else if (sp.prop === 'flame_katana' || sp.prop === 'frost_rapier' || sp.prop === 'wind_halberd' || sp.prop === 'ocean_trident') {
    propSvg = `<g transform="rotate(16 188 124)"><line x1="186" y1="210" x2="196" y2="34" stroke="#1c1917" stroke-width="11" stroke-linecap="round"/><line x1="186" y1="210" x2="196" y2="34" stroke="#f8fafc" stroke-width="6" stroke-linecap="round"/><circle cx="192" cy="84" r="14" fill="${sp.trim}" opacity="0.65"/></g>`;
  } else if (sp.prop === 'wind_bow') {
    propSvg = `<path d="M180 42 Q226 120 180 198" fill="none" stroke="${sp.trim}" stroke-width="7" stroke-linecap="round"/><line x1="180" y1="42" x2="180" y2="198" stroke="#ecfdf5" stroke-width="2.5"/>`;
  } else {
    // Mystical Orb / Wand / Crystal Gauntlet / Scepter
    propSvg = `<line x1="188" y1="215" x2="188" y2="88" stroke="#451a03" stroke-width="6"/><circle cx="188" cy="76" r="22" fill="${sp.trim}" opacity="0.4"/><polygon points="188,52 204,76 188,98 172,76" fill="${sp.eyeHi}" stroke="#1c1917" stroke-width="3.5"/>`;
  }

  // Eyebrows & Mouth
  const brows =
    sp.brow === 'fierce'
      ? `<path d="M76 103 L103 110" stroke="#1c1917" stroke-width="5" stroke-linecap="round"/><path d="M154 103 L127 110" stroke="#1c1917" stroke-width="5" stroke-linecap="round"/>`
      : sp.brow === 'sharp'
        ? `<path d="M76 106 L102 109" stroke="#1c1917" stroke-width="4" stroke-linecap="round"/><path d="M154 106 L128 109" stroke="#1c1917" stroke-width="4" stroke-linecap="round"/>`
        : `<path d="M78 104 Q90 98 102 104" fill="none" stroke="#1c1917" stroke-width="3.5" stroke-linecap="round"/><path d="M128 104 Q140 98 152 104" fill="none" stroke="#1c1917" stroke-width="3.5" stroke-linecap="round"/>`;

  const mouth =
    sp.mouth === 'grin'
      ? `<path d="M101 142 Q115 155 130 142 Z" fill="#ffffff" stroke="#1c1917" stroke-width="3.2"/>`
      : sp.mouth === 'open_smile'
        ? `<path d="M105 141 Q115 156 125 141 Z" fill="#fb7185" stroke="#1c1917" stroke-width="3"/>`
        : sp.mouth === 'smirk'
          ? `<path d="M105 144 Q118 148 128 139" fill="none" stroke="#1c1917" stroke-width="3.5" stroke-linecap="round"/>`
          : `<path d="M106 142 Q115 150 124 142" fill="none" stroke="#1c1917" stroke-width="3.5" stroke-linecap="round"/>`;

  return `
  <svg viewBox="0 0 240 240" class="chibi-svg" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <radialGradient id="${bgId}" cx="50%" cy="44%" r="72%">
        <stop offset="0%" stop-color="${sp.bg[0]}"/>
        <stop offset="38%" stop-color="${sp.bg[1]}"/>
        <stop offset="76%" stop-color="${sp.bg[2]}"/>
        <stop offset="100%" stop-color="${sp.bg[3]}"/>
      </radialGradient>
      <linearGradient id="${hairId}" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="${sp.hair[0]}"/>
        <stop offset="55%" stop-color="${sp.hair[1]}"/>
        <stop offset="100%" stop-color="${sp.hair[2]}"/>
      </linearGradient>
      <linearGradient id="${skinId}" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="${skinStops[0]}"/>
        <stop offset="70%" stop-color="${skinStops[1]}"/>
        <stop offset="100%" stop-color="${skinStops[2]}"/>
      </linearGradient>
      <linearGradient id="${propId}" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#f8fafc"/>
        <stop offset="55%" stop-color="#94a3b8"/>
        <stop offset="100%" stop-color="#334155"/>
      </linearGradient>
    </defs>
    <rect width="240" height="240" fill="url(#${bgId})"/>
    <!-- Elemental Halo & Manga Speedlines -->
    <circle cx="118" cy="122" r="88" fill="none" stroke="${sp.particles}" stroke-width="3" opacity="0.34" stroke-dasharray="11 7"/>
    <g stroke="${sp.particles}" stroke-width="2.4" opacity="0.42">
      <line x1="0" y1="16" x2="66" y2="72"/><line x1="240" y1="16" x2="174" y2="72"/>
      <line x1="0" y1="216" x2="72" y2="160"/><line x1="240" y1="216" x2="168" y2="160"/>
    </g>
    <circle cx="34" cy="64" r="5" fill="${sp.particles}" opacity="0.75"/>
    <circle cx="206" cy="168" r="6" fill="${sp.particles}" opacity="0.75"/>
    <circle cx="42" cy="184" r="4" fill="${sp.particles}" opacity="0.65"/>
    ${propSvg}
    <!-- Chibi Outfit -->
    <path d="M70 162 Q115 145 160 162 L172 240 L58 240 Z" fill="${sp.outfit}" stroke="#1c1917" stroke-width="4.4"/>
    <path d="M92 162 L115 206 L138 162 Z" fill="${sp.trim}" stroke="#1c1917" stroke-width="3"/>
    <ellipse cx="74" cy="175" rx="17" ry="14" fill="${sp.trim}" stroke="#1c1917" stroke-width="3.8"/>
    <ellipse cx="156" cy="175" rx="17" ry="14" fill="${sp.trim}" stroke="#1c1917" stroke-width="3.8"/>
    ${backHair}
    <!-- Ears & Head -->
    <circle cx="62" cy="122" r="10" fill="url(#${skinId})" stroke="#1c1917" stroke-width="3.5"/>
    <circle cx="168" cy="122" r="10" fill="url(#${skinId})" stroke="#1c1917" stroke-width="3.5"/>
    <ellipse cx="115" cy="118" rx="53" ry="46" fill="url(#${skinId})" stroke="#1c1917" stroke-width="4.4"/>
    <!-- Bangs + Cel Highlight -->
    <path d="M62 92 Q74 56 115 56 Q156 56 168 92 L152 80 L135 96 L115 76 L95 96 L78 80 Z" fill="url(#${hairId})" stroke="#1c1917" stroke-width="3.6" stroke-linejoin="round"/>
    <path d="M84 64 Q115 55 146 64" fill="none" stroke="${sp.hairHi}" stroke-width="4.2" stroke-linecap="round" opacity="0.72"/>
    ${headgear}
    <!-- Glossy Oversized Anime Eyes -->
    ${brows}
    <ellipse cx="91" cy="123" rx="12" ry="14.5" fill="#1c1917"/>
    <ellipse cx="91" cy="125" rx="8.8" ry="10.5" fill="${sp.eye}"/>
    <ellipse cx="91" cy="128" rx="6.4" ry="5.2" fill="${sp.eyeHi}"/>
    <circle cx="86.5" cy="118" r="4.6" fill="#ffffff"/>
    <circle cx="95.5" cy="129" r="2.2" fill="#ffffff"/>
    <ellipse cx="139" cy="123" rx="12" ry="14.5" fill="#1c1917"/>
    <ellipse cx="139" cy="125" rx="8.8" ry="10.5" fill="${sp.eye}"/>
    <ellipse cx="139" cy="128" rx="6.4" ry="5.2" fill="${sp.eyeHi}"/>
    <circle cx="134.5" cy="118" r="4.6" fill="#ffffff"/>
    <circle cx="143.5" cy="129" r="2.2" fill="#ffffff"/>
    <!-- Blush & Expression -->
    <ellipse cx="73" cy="136" rx="7" ry="3.5" fill="#fb7185" opacity="0.5"/>
    <ellipse cx="157" cy="136" rx="7" ry="3.5" fill="#fb7185" opacity="0.5"/>
    ${mouth}
    <!-- Foreground Energy Hand -->
    <circle cx="166" cy="188" r="18" fill="${sp.particles}" opacity="0.42"/>
    <circle cx="166" cy="188" r="12" fill="url(#${skinId})" stroke="#1c1917" stroke-width="3.6"/>
  </svg>`;
}

export function renderChibiSvg(cardId) {
  if (HAS_JPG_PORTRAIT.has(cardId)) {
    const fallback = renderMasterCelChibiSvg(cardId).replace('class="chibi-svg"', 'class="chibi-svg" style="display:none"');
    return `<img src="./assets/portraits/${cardId}.jpg" alt="${cardId}" class="chibi-portrait-img" decoding="async" onerror="this.style.display='none'; if(this.nextElementSibling) this.nextElementSibling.style.display='block';" />${fallback}`;
  }
  return renderMasterCelChibiSvg(cardId);
}

// Custom Manga TCG Emblem Art for all 53 Support Cards
export function renderSupportArtSvg(card) {
  const palette = {
    FIRE: { bg1: '#450a0a', bg2: '#ea580c', glow: '#fde047', stroke: '#fed7aa' },
    WIND: { bg1: '#022c22', bg2: '#10b981', glow: '#a7f3d0', stroke: '#ecfdf5' },
    EARTH: { bg1: '#292524', bg2: '#d97706', glow: '#fde68a', stroke: '#fef3c7' },
    WATER: { bg1: '#172554', bg2: '#0284c7', glow: '#7dd3fc', stroke: '#e0f2fe' },
    NEUTRAL: { bg1: '#2e1065', bg2: '#9333ea', glow: '#f0abfc', stroke: '#fae8ff' },
  }[card.element] || { bg1: '#1e1b4b', bg2: '#6366f1', glow: '#c7d2fe', stroke: '#eef2ff' };

  const gid = `supg_${card.id}_${Math.random().toString(36).slice(2, 7)}`;
  let motif = '';

  if (card.targetType === 'ALL_ENEMIES') {
    // AOE Storm Vortex motif
    motif = `
      <ellipse cx="40" cy="27" rx="26" ry="14" fill="none" stroke="${palette.glow}" stroke-width="2.5" stroke-dasharray="6 3"/>
      <polygon points="24,12 34,27 20,42" fill="${palette.glow}" opacity="0.85"/>
      <polygon points="40,8 50,27 36,46" fill="${palette.stroke}"/>
      <polygon points="56,12 66,27 52,42" fill="${palette.glow}" opacity="0.85"/>
    `;
  } else if (card.targetType === 'ENEMY') {
    motif = `
      <polygon points="40,6 50,22 68,20 54,33 60,48 40,39 20,48 26,33 12,20 30,22" fill="${palette.glow}" opacity="0.22"/>
      <path d="M18 10 L62 44 M62 10 L18 44" stroke="${palette.glow}" stroke-width="4" stroke-linecap="round"/>
      <circle cx="40" cy="27" r="9" fill="none" stroke="${palette.stroke}" stroke-width="2.5"/>
    `;
  } else if (card.targetType === 'ALL_ALLIES') {
    motif = `
      <circle cx="40" cy="27" r="18" fill="none" stroke="${palette.glow}" stroke-width="2" stroke-dasharray="4 3"/>
      <polygon points="40,9 46,22 60,23 49,32 52,45 40,38 28,45 31,32 20,23 34,22" fill="${palette.glow}" stroke="#111" stroke-width="1.5"/>
    `;
  } else if (card.desc.includes('Khiên') || card.desc.includes('DEF')) {
    motif = `
      <path d="M26 11 L54 11 L52 31 L40 45 L28 31 Z" fill="${palette.bg2}" stroke="${palette.glow}" stroke-width="2.5"/>
      <path d="M40 15 L40 40 M31 23 L49 23" stroke="${palette.stroke}" stroke-width="2.5" stroke-linecap="round"/>
    `;
  } else if (card.desc.includes('Hồi')) {
    motif = `
      <path d="M40 9 Q55 26 40 44 Q25 26 40 9 Z" fill="${palette.glow}" opacity="0.88" stroke="#0f172a" stroke-width="2"/>
      <path d="M22 28 H30 M50 28 H58 M40 4 V8" stroke="${palette.stroke}" stroke-width="2" stroke-linecap="round"/>
    `;
  } else {
    motif = `<polygon points="44,6 24,29 38,29 34,48 56,23 42,23" fill="${palette.glow}" stroke="#0f172a" stroke-width="2"/>`;
  }

  return `
    <svg viewBox="0 0 80 54" class="sup-art-svg" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id="${gid}" cx="50%" cy="50%" r="68%">
          <stop offset="0%" stop-color="${palette.bg2}"/>
          <stop offset="100%" stop-color="${palette.bg1}"/>
        </radialGradient>
      </defs>
      <rect width="80" height="54" rx="6" fill="url(#${gid})"/>
      <g opacity="0.2" stroke="#fff" stroke-width="1.2">
        <line x1="0" y1="0" x2="22" y2="16"/><line x1="80" y1="0" x2="58" y2="16"/>
        <line x1="0" y1="54" x2="22" y2="38"/><line x1="80" y1="54" x2="58" y2="38"/>
      </g>
      ${motif}
    </svg>
  `;
}

export function renderElementHitVfx(element = 'FIRE') {
  if (element === 'FIRE') {
    return `<svg viewBox="0 0 100 100" class="vfx-svg"><polygon points="50,6 62,34 92,24 70,50 94,76 62,68 50,96 38,68 8,76 30,50 10,24 38,34" fill="#f97316" opacity="0.85"/><polygon points="50,20 58,40 80,35 64,50 78,66 58,60 50,80 42,60 22,66 36,50 20,35 42,40" fill="#fef08a"/></svg>`;
  }
  if (element === 'WIND') {
    return `<svg viewBox="0 0 100 100" class="vfx-svg"><path d="M10 82 Q50 40 92 14" stroke="#6ee7b7" stroke-width="9" stroke-linecap="round" fill="none"/><path d="M18 52 Q54 24 88 44" stroke="#ffffff" stroke-width="5" stroke-linecap="round" fill="none"/></svg>`;
  }
  if (element === 'EARTH') {
    return `<svg viewBox="0 0 100 100" class="vfx-svg"><polygon points="20,76 38,36 55,60 72,26 88,76" fill="#f59e0b" stroke="#fef08a" stroke-width="4"/><line x1="8" y1="78" x2="92" y2="78" stroke="#fde047" stroke-width="6"/></svg>`;
  }
  return `<svg viewBox="0 0 100 100" class="vfx-svg"><circle cx="50" cy="50" r="34" fill="none" stroke="#38bdf8" stroke-width="8"/><polygon points="50,12 60,42 90,50 60,58 50,88 40,58 10,50 40,42" fill="#e0f2fe"/></svg>`;
}

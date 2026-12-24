/* Free Programmatic 2D Indian Cartoon Scene, Character & Animation Layer Engine
 * Zero paid APIs, zero external image keys, tiny RAM footprint (uses librsvg / rsvg-convert).
 * Generates story-accurate vertical 9:16 (1080x1920) Indian cartoon horror backgrounds,
 * consistent articulated characters (with locked visual DNA), animated pose frames (A/B),
 * expressions, props, and atmospheric layers for FFmpeg multi-plane compositing.
 */
import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";
import { spawn } from "node:child_process";

function renderSvgToPng(svgPath, pngPath, width, height) {
  return new Promise((resolve, reject) => {
    const args = ["-w", String(width), "-h", String(height), "-f", "png", "-o", pngPath, svgPath];
    const child = spawn("rsvg-convert", args, { stdio: ["ignore", "pipe", "pipe"] });
    let stderr = "";
    child.stderr.on("data", (d) => { if (stderr.length < 4000) stderr += d.toString("utf8"); });
    child.on("error", reject);
    child.on("close", (code) => {
      if (code !== 0) reject(new Error(`rsvg-convert failed (code ${code}): ${stderr.trim()}`));
      else resolve(pngPath);
    });
  });
}

export async function checkRsvgAvailable() {
  return new Promise((resolve) => {
    const child = spawn("rsvg-convert", ["--version"], { stdio: ["ignore", "pipe", "pipe"] });
    child.on("error", () => resolve(false));
    child.on("close", (code) => resolve(code === 0));
  });
}

function hashStr(str) {
  let h = 2166136261;
  const s = String(str || "");
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function seededRand(seed) {
  let x = seed || 1234567;
  return () => {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    return ((x >>> 0) % 10000) / 10000;
  };
}

function safeHex(val, fallback) {
  return typeof val === "string" && /^#[0-9a-f]{6}$/i.test(val.trim()) ? val.trim() : fallback;
}

function darkenHex(hex, amount = 0.25) {
  const clean = safeHex(hex, "#666666").slice(1);
  const r = Math.max(0, Math.round(parseInt(clean.slice(0, 2), 16) * (1 - amount)));
  const g = Math.max(0, Math.round(parseInt(clean.slice(2, 4), 16) * (1 - amount)));
  const b = Math.max(0, Math.round(parseInt(clean.slice(4, 6), 16) * (1 - amount)));
  return `#${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${b.toString(16).padStart(2, "0")}`;
}

/* ---------- LOCATION & CHARACTER CLASSIFICATION FROM GEMINI STORY OUTPUT ---------- */
export function inferLocationType(scene) {
  const explicit = String(scene?.locationType || "").toLowerCase().trim();
  const known = new Set([
    "temple", "village_lane", "haveli", "forest", "kitchen", "bedroom",
    "veranda", "courtyard", "riverbank", "road", "tea_stall", "cremation_ground"
  ]);
  if (known.has(explicit)) return explicit;

  const hay = `${scene?.title || ""} ${scene?.backgroundPrompt || ""} ${scene?.caption || ""}`.toLowerCase();
  if (/mandir|temple|shrine|garbhagriha|mandap|shikhara|मंदिर|देवालय|पूजा/.test(hay)) return "temple";
  if (/shamshan|cremation|grave|cemetery|burial|श्मशान|कब्र|मसान/.test(hay)) return "cremation_ground";
  if (/river|ghat|lake|pond|water|nadi|तालाब|नदी|घाट/.test(hay)) return "riverbank";
  if (/forest|jungle|woods|banyan|peepal|trees|जंगल|पेड़|बरगद|पीपल/.test(hay)) return "forest";
  if (/haveli|mansion|palace|hall|corridor|darwaza|archway|हवेली|महल|दरवाज़ा|कोठी/.test(hay)) return "haveli";
  if (/kitchen|rasoi|stove|utensil|thali|kadhai|रसोई|चूल्हा/.test(hay)) return "kitchen";
  if (/bedroom|bed|room|almirah|kamra|सोने|कमरा|बिस्तर/.test(hay)) return "bedroom";
  if (/tea|chai|stall|tapri|dhaba|shop|चाय|दुकान|टपरी/.test(hay)) return "tea_stall";
  if (/courtyard|aangan|tulsi|charpai|आँगन|आंगन|चारपाई/.test(hay)) return "courtyard";
  if (/veranda|verandah|porch|balcony|baramda|बरामद|आंगन/.test(hay)) return "veranda";
  if (/road|highway|street|path|सड़क|रास्ता/.test(hay)) return "road";
  return "village_lane";
}

export function inferCharacterArchetype(character) {
  const explicit = String(character?.archetype || "").toLowerCase().trim();
  const known = new Set(["chudail", "pujari", "woman_saree", "woman_kurti", "man_kurta", "elder_woman", "boy", "shadow_entity"]);
  if (known.has(explicit)) return explicit;

  const hay = `${character?.name || ""} ${character?.role || ""} ${character?.visualPrompt || ""}`.toLowerCase();
  if (/chudail|witch|bhootni|dayan|ghost woman|spirit woman|चुड़ैल|डायन|भूतनी/.test(hay)) return "chudail";
  if (/shadow|entity|demon|bhoot|pret|ghost|spirit|rakshasa|भूत|छाया|आत्मा|प्रेत|शैतान/.test(hay)) return "shadow_entity";
  if (/pujari|pandit|priest|sadhu|baba|tantrik|पुजारी|पंडित|साधु|बाबा|तांत्रिक/.test(hay)) return "pujari";
  if (/dadi|nani|grandmother|elder woman|old woman|बुढ़िया|दादी|नानी|अम्मा/.test(hay)) return "elder_woman";
  if (/raju|boy|kid|child|son|लड़का|बच्चा|बेटा/.test(hay)) return "boy";
  if (/bahu|saas|woman|wife|mother|aunt|saree|बहू|सास|माँ|औरत|पत्नी|महिला/.test(hay)) return "woman_saree";
  if (/girl|sister|daughter|young woman|kurti|लड़की|बहन|बेटी|युवती/.test(hay)) return "woman_kurti";
  if (character?.outfit === "saree") return "woman_saree";
  if (character?.outfit === "boy") return "boy";
  if (character?.outfit === "hooded") return "shadow_entity";
  if (character?.outfit === "kurti") return "woman_kurti";
  return "man_kurta";
}

function getSkyPalette(mood, locationType, sceneIndex) {
  const shift = sceneIndex % 3;
  if (mood === "crimson") {
    return { top: "#12060c", mid: "#3b1019", low: "#6e1f27", moon: "#f6c9ad", moonGlow: "#d94f3d", ground: "#1a0e12", groundLight: "#331a1f", mist: "#a34e54", accent: "#e85c42" };
  }
  if (mood === "warmLamp") {
    return { top: "#12101a", mid: "#281d2c", low: "#4f2f2b", moon: "#f4dfb3", moonGlow: "#d89c4a", ground: "#1f1613", groundLight: "#3e2b21", mist: "#8c6951", accent: "#ffb347" };
  }
  if (mood === "storm") {
    return { top: "#070c14", mid: "#132230", low: "#243b49", moon: "#c9dceb", moonGlow: "#6f9bb8", ground: "#0f161b", groundLight: "#1d2c33", mist: "#5c7d91", accent: "#9ed2f5" };
  }
  if (mood === "sepia") {
    return { top: "#1c1510", mid: "#3c2e21", low: "#634b35", moon: "#ead7b4", moonGlow: "#c29c64", ground: "#241b14", groundLight: "#443426", mist: "#8a7154", accent: "#d9a959" };
  }
  if (locationType === "temple" && shift === 1) {
    return { top: "#0b0d1e", mid: "#1e1a36", low: "#4a2736", moon: "#f8e8c8", moonGlow: "#e29a59", ground: "#1c171b", groundLight: "#34282b", mist: "#6b546c", accent: "#ffae42" };
  }
  if (shift === 2) {
    return { top: "#081221", mid: "#132642", low: "#284566", moon: "#eaf1fa", moonGlow: "#8cb6e0", ground: "#101822", groundLight: "#213245", mist: "#6483a3", accent: "#f2b857" };
  }
  return { top: "#070b18", mid: "#111c36", low: "#223456", moon: "#f2ebd4", moonGlow: "#96b3d6", ground: "#14161e", groundLight: "#282b37", mist: "#5c6f8c", accent: "#f5a943" };
}

function starsSvg(rand, count = 42, maxY = 760) {
  let out = "";
  for (let i = 0; i < count; i++) {
    const cx = Math.round(rand() * 1080);
    const cy = Math.round(rand() * maxY);
    const r = (0.9 + rand() * 2.2).toFixed(1);
    const op = (0.35 + rand() * 0.6).toFixed(2);
    out += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#fff7e2" opacity="${op}"/>`;
  }
  return out;
}

function cloudsSvg(rand, color, count = 4) {
  let out = "";
  for (let i = 0; i < count; i++) {
    const cx = Math.round(rand() * 1080);
    const cy = Math.round(180 + rand() * 420);
    const w = Math.round(210 + rand() * 220);
    const h = Math.round(34 + rand() * 34);
    out += `<ellipse cx="${cx}" cy="${cy}" rx="${w}" ry="${h}" fill="${color}" opacity="0.22"/>`;
    out += `<ellipse cx="${cx + 60}" cy="${cy - 18}" rx="${Math.round(w * 0.65)}" ry="${Math.round(h * 0.85)}" fill="${color}" opacity="0.16"/>`;
  }
  return out;
}

function diyaGlow(x, y, scale = 1) {
  return `<g transform="translate(${x},${y}) scale(${scale})">
    <circle cx="0" cy="-16" r="68" fill="url(#lampGlow)" opacity="0.65"/>
    <path d="M-24,4 Q0,24 24,4 Q16,-2 -16,-2 Z" fill="#8b3b24" stroke="#161012" stroke-width="3.5"/>
    <path d="M-8,-2 Q0,-34 8,-2 Q0,4 -8,-2 Z" fill="#ff9f2e"/>
    <path d="M-4,-3 Q0,-22 4,-3 Z" fill="#fff5ba"/>
  </g>`;
}

function treeSilhouette(x, baseY, scale = 1, color = "#0d111a", hangingRoots = false) {
  let roots = "";
  if (hangingRoots) {
    roots = `<path d="M-85,-320 Q-90,-180 -80,-90 M-45,-310 Q-50,-190 -42,-70 M50,-320 Q56,-200 48,-80 M95,-295 Q102,-190 92,-85" stroke="${color}" stroke-width="6" fill="none" stroke-linecap="round"/>`;
  }
  return `<g transform="translate(${x},${baseY}) scale(${scale})">
    <path d="M-32,0 Q-22,-180 -38,-320 L38,-320 Q22,-175 34,0 Z" fill="${color}" stroke="#09080b" stroke-width="4"/>
    <path d="M-18,-260 Q-95,-330 -150,-390 M18,-270 Q95,-340 160,-400 M0,-300 L-20,-420" stroke="${color}" stroke-width="18" fill="none" stroke-linecap="round"/>
    <circle cx="-110" cy="-385" r="95" fill="${color}"/>
    <circle cx="0" cy="-435" r="115" fill="${color}"/>
    <circle cx="115" cy="-380" r="98" fill="${color}"/>
    <circle cx="-55" cy="-340" r="80" fill="${color}"/>
    <circle cx="65" cy="-345" r="82" fill="${color}"/>
    ${roots}
  </g>`;
}

function drawBackgroundScene(scene, pal, rand, variationIdx) {
  const loc = inferLocationType(scene);
  const flip = variationIdx % 2 === 1 ? `transform="translate(1080,0) scale(-1,1)"` : "";
  const moonX = variationIdx % 2 === 0 ? 790 : 270;
  const moonY = 260 + (variationIdx % 3) * 55;
  const outline = "#161114";

  const skyBase = `
    <rect x="0" y="0" width="1080" height="1920" fill="url(#skyGrad)"/>
    ${starsSvg(rand, 46, 820)}
    <circle cx="${moonX}" cy="${moonY}" r="220" fill="url(#moonGlow)" opacity="0.52"/>
    <circle cx="${moonX}" cy="${moonY}" r="76" fill="${pal.moon}"/>
    <circle cx="${moonX - 18}" cy="${moonY - 12}" r="14" fill="#d9cbb0" opacity="0.35"/>
    <circle cx="${moonX + 22}" cy="${moonY + 18}" r="10" fill="#d9cbb0" opacity="0.3"/>
    ${cloudsSvg(rand, pal.mist, 5)}
  `;

  if (loc === "temple") {
    return `${skyBase}
      <!-- Distant hills & peepal trees -->
      <path d="M0,1180 Q240,1040 540,1140 Q840,1040 1080,1160 L1080,1920 L0,1920 Z" fill="#131521" stroke="${outline}" stroke-width="4"/>
      ${treeSilhouette(110, 1290, 0.92, "#0d0f18", true)}
      ${treeSilhouette(975, 1300, 0.85, "#0d0f18", true)}

      <!-- Ancient Indian Temple (Mandir) -->
      <g ${flip ? `transform="translate(540,0) scale(${variationIdx % 3 === 2 ? 1.12 : 1.0}) translate(-540,0)"` : ""}>
        <!-- Shikhara spire (layered sandstone tiers) -->
        <polygon points="540,390 470,560 610,560" fill="#5e3e34" stroke="${outline}" stroke-width="5"/>
        <polygon points="540,480 420,690 660,690" fill="#6b4639" stroke="${outline}" stroke-width="5"/>
        <polygon points="540,590 360,820 720,820" fill="#593a30" stroke="${outline}" stroke-width="5"/>
        <!-- Decorative horizontal stone bands -->
        <rect x="442" y="610" width="196" height="18" rx="4" fill="#462d25" stroke="${outline}" stroke-width="4"/>
        <rect x="392" y="725" width="296" height="22" rx="4" fill="#462d25" stroke="${outline}" stroke-width="4"/>
        <!-- Kalash & saffron dhwaja flag -->
        <line x1="540" y1="305" x2="540" y2="395" stroke="#d9a23b" stroke-width="7" stroke-linecap="round"/>
        <circle cx="540" cy="390" r="18" fill="#d9a23b" stroke="${outline}" stroke-width="4"/>
        <path d="M540,312 L620,338 L540,362 Z" fill="#d9532f" stroke="${outline}" stroke-width="4"/>

        <!-- Main Mandap Hall -->
        <rect x="260" y="820" width="560" height="470" fill="#6d483b" stroke="${outline}" stroke-width="6"/>
        <rect x="230" y="800" width="620" height="44" rx="6" fill="#4b3128" stroke="${outline}" stroke-width="6"/>
        <!-- Left & right carved stone pillars -->
        <rect x="295" y="844" width="54" height="446" fill="#56382d" stroke="${outline}" stroke-width="5"/>
        <rect x="731" y="844" width="54" height="446" fill="#56382d" stroke="${outline}" stroke-width="5"/>
        <rect x="282" y="860" width="80" height="26" rx="4" fill="#7c5242" stroke="${outline}" stroke-width="4"/>
        <rect x="718" y="860" width="80" height="26" rx="4" fill="#7c5242" stroke="${outline}" stroke-width="4"/>

        <!-- Glowing Sanctum Archway (Garbhagriha) -->
        <path d="M405,1290 L405,990 Q540,865 675,990 L675,1290 Z" fill="#1e0f0d" stroke="${outline}" stroke-width="6"/>
        <path d="M425,1290 L425,1008 Q540,902 655,1008 L655,1290 Z" fill="url(#templeGlow)"/>
        <!-- Subtle Shivling / deity silhouette inside sanctum -->
        <ellipse cx="540" cy="1235" rx="68" ry="18" fill="#3a1f16" stroke="${outline}" stroke-width="4"/>
        <path d="M512,1230 L512,1152 Q540,1112 568,1152 L568,1230 Z" fill="#2c1610" stroke="${outline}" stroke-width="4"/>
        <!-- Marigold toran garland across arch -->
        <path d="M350,900 Q445,955 540,905 Q635,955 730,900" fill="none" stroke="#f09c2e" stroke-width="14" stroke-dasharray="18,8" stroke-linecap="round"/>
        <!-- Hanging brass temple bell -->
        <line x1="540" y1="844" x2="540" y2="958" stroke="#c89234" stroke-width="5"/>
        <path d="M516,995 Q522,956 540,956 Q558,956 564,995 Z" fill="#d9a23b" stroke="${outline}" stroke-width="4"/>
        <circle cx="540" cy="998" r="7" fill="#704a16"/>
        <!-- Trishul standing beside entrance -->
        <line x1="705" y1="1010" x2="705" y2="1285" stroke="#c89b44" stroke-width="7"/>
        <path d="M684,1005 Q684,1045 705,1045 Q726,1045 726,1005 M705,980 L705,1050" fill="none" stroke="#c89b44" stroke-width="6" stroke-linecap="round"/>

        <!-- Flanking oil diyas -->
        ${diyaGlow(380, 1265, 1.1)}
        ${diyaGlow(700, 1265, 1.1)}
      </g>

      <!-- Stone temple steps & courtyard foreground -->
      <rect x="0" y="1290" width="1080" height="630" fill="${pal.ground}"/>
      <polygon points="310,1290 770,1290 860,1360 220,1360" fill="#463632" stroke="${outline}" stroke-width="5"/>
      <polygon points="220,1360 860,1360 950,1445 130,1445" fill="#3a2c29" stroke="${outline}" stroke-width="5"/>
      <polygon points="130,1445 950,1445 1040,1540 40,1540" fill="#2e2321" stroke="${outline}" stroke-width="5"/>
      <!-- Winding stone courtyard path -->
      <path d="M360,1540 Q460,1700 320,1920 L820,1920 Q680,1700 720,1540 Z" fill="${pal.groundLight}" opacity="0.72"/>
      <!-- Low eerie temple mist -->
      <ellipse cx="540" cy="1480" rx="640" ry="110" fill="${pal.mist}" opacity="0.20"/>
    `;
  }

  if (loc === "haveli") {
    return `${skyBase}
      <rect x="0" y="0" width="1080" height="1920" fill="#181216" opacity="0.35"/>
      <!-- Grand Haveli facade & arches -->
      <rect x="40" y="320" width="1000" height="1060" fill="#4d3b38" stroke="${outline}" stroke-width="6"/>
      <!-- Decorative top parapet -->
      <rect x="20" y="295" width="1040" height="58" rx="6" fill="#3a2a28" stroke="${outline}" stroke-width="6"/>
      <path d="M120,295 Q160,235 200,295 M340,295 Q380,235 420,295 M500,295 Q540,220 580,295 M660,295 Q700,235 740,295 M880,295 Q920,235 960,295" fill="#4d3b38" stroke="${outline}" stroke-width="5"/>
      <!-- Pillars -->
      <rect x="120" y="420" width="76" height="960" fill="#3e2e2c" stroke="${outline}" stroke-width="5"/>
      <rect x="884" y="420" width="76" height="960" fill="#3e2e2c" stroke="${outline}" stroke-width="5"/>
      <!-- Scalloped jharokha arch -->
      <path d="M210,1380 L210,690 Q320,560 430,620 Q540,480 650,620 Q760,560 870,690 L870,1380 Z" fill="#2a1f20" stroke="${outline}" stroke-width="6"/>
      <!-- Heavy carved wooden doors (ajar showing eerie blue slit) -->
      <rect x="330" y="760" width="420" height="620" fill="#0d1828" stroke="${outline}" stroke-width="6"/>
      <rect x="330" y="760" width="195" height="620" fill="#4a281d" stroke="${outline}" stroke-width="6"/>
      <polygon points="565,760 750,760 750,1380 565,1340" fill="#3b1f16" stroke="${outline}" stroke-width="6"/>
      <line x1="538" y1="760" x2="538" y2="1380" stroke="#9ec4f0" stroke-width="14" opacity="0.55"/>
      <!-- Hanging lantern -->
      <line x1="540" y1="535" x2="540" y2="670" stroke="#161012" stroke-width="6"/>
      <circle cx="540" cy="705" r="145" fill="url(#lampGlow)" opacity="0.45"/>
      <rect x="514" y="670" width="52" height="68" rx="8" fill="#ffb84d" stroke="${outline}" stroke-width="5"/>
      <!-- Floor perspective tiles -->
      <rect x="0" y="1380" width="1080" height="540" fill="#22191c"/>
      <path d="M0,1520 L1080,1520 M0,1680 L1080,1680 M540,1380 L540,1920 M380,1380 L120,1920 M700,1380 L960,1920" stroke="#3a2c30" stroke-width="4"/>
      <polygon points="520,1380 565,1380 760,1920 330,1920" fill="#8cb3e0" opacity="0.14"/>
    `;
  }

  if (loc === "forest" || loc === "cremation_ground") {
    return `${skyBase}
      <!-- Distant misty ridge with teal moonlit separation -->
      <path d="M0,1090 Q300,920 560,1060 Q840,940 1080,1075 L1080,1920 L0,1920 Z" fill="#182738"/>
      <ellipse cx="${moonX}" cy="1060" rx="540" ry="260" fill="${pal.moonGlow}" opacity="0.22"/>
      <!-- Moonlight shafts through canopy -->
      <polygon points="${moonX},290 120,1920 490,1920" fill="${pal.moonGlow}" opacity="0.16"/>
      <polygon points="${moonX},290 540,1920 960,1920" fill="${pal.moonGlow}" opacity="0.11"/>
      <!-- Mid-ground hazy banyan trees (lighter for depth) -->
      ${treeSilhouette(300, 1295, 0.90, "#1c2d42", true)}
      ${treeSilhouette(790, 1285, 0.92, "#1c2d42", true)}
      <!-- Foreground framing gnarled trees -->
      ${treeSilhouette(70, 1410, 1.32, "#0d1420", true)}
      ${treeSilhouette(1015, 1420, 1.24, "#0d1420", true)}
      <!-- Ground & eerie moonlit dirt trail -->
      <rect x="0" y="1310" width="1080" height="610" fill="#141e29"/>
      <path d="M460,1310 Q415,1520 250,1920 L850,1920 Q655,1520 620,1310 Z" fill="#2a3d4f" stroke="${outline}" stroke-width="4" opacity="0.88"/>
      ${loc === "cremation_ground" ? `${diyaGlow(280, 1450, 0.95)}${diyaGlow(790, 1470, 0.9)}` : ""}
      <!-- Drifting forest fog & glowing fireflies -->
      <ellipse cx="320" cy="1360" rx="520" ry="95" fill="${pal.mist}" opacity="0.34"/>
      <ellipse cx="780" cy="1520" rx="540" ry="110" fill="${pal.mist}" opacity="0.28"/>
      <circle cx="230" cy="1180" r="4" fill="#ffe89c" opacity="0.8"/>
      <circle cx="845" cy="1090" r="3.5" fill="#ffe89c" opacity="0.75"/>
      <circle cx="640" cy="1210" r="3" fill="#ffe89c" opacity="0.7"/>
      <circle cx="420" cy="1120" r="3.5" fill="#ffe89c" opacity="0.65"/>
    `;
  }

  if (loc === "riverbank") {
    return `${skyBase}
      <path d="M0,1040 Q260,920 560,1010 Q820,930 1080,1020 L1080,1920 L0,1920 Z" fill="#101826"/>
      ${treeSilhouette(135, 1140, 1.05, "#0b1019", true)}
      <!-- Shimmering moonlit river -->
      <rect x="0" y="1100" width="1080" height="440" fill="#10253f"/>
      <ellipse cx="${moonX}" cy="1190" rx="115" ry="22" fill="${pal.moon}" opacity="0.45"/>
      <ellipse cx="${moonX}" cy="1260" rx="150" ry="18" fill="${pal.moon}" opacity="0.28"/>
      <ellipse cx="${moonX}" cy="1335" rx="95" ry="12" fill="${pal.moon}" opacity="0.22"/>
      <!-- Floating diyas on water -->
      ${diyaGlow(330, 1280, 0.55)}
      ${diyaGlow(690, 1340, 0.5)}
      <!-- Stone ghat steps -->
      <rect x="0" y="1440" width="1080" height="480" fill="#2c2627" stroke="${outline}" stroke-width="5"/>
      <rect x="0" y="1520" width="1080" height="72" fill="#231e20" stroke="${outline}" stroke-width="4"/>
      <rect x="0" y="1605" width="1080" height="82" fill="#1b1719" stroke="${outline}" stroke-width="4"/>
      <ellipse cx="540" cy="1440" rx="640" ry="60" fill="${pal.mist}" opacity="0.22"/>
    `;
  }

  if (loc === "kitchen" || loc === "bedroom" || loc === "veranda" || loc === "tea_stall" || loc === "courtyard") {
    const wallColor = loc === "kitchen" ? "#3b352f" : loc === "bedroom" ? "#2c3140" : loc === "tea_stall" ? "#3e3129" : "#3a2f2a";
    const floorColor = loc === "kitchen" ? "#211d1a" : "#1c181a";
    const bulbX = loc === "bedroom" ? 540 : 540;
    return `
      <rect x="0" y="0" width="1080" height="1920" fill="${wallColor}"/>
      <!-- Night window looking out at storm/moon -->
      <rect x="330" y="420" width="420" height="440" fill="url(#skyGrad)" stroke="${outline}" stroke-width="10"/>
      <circle cx="620" cy="540" r="46" fill="${pal.moon}"/>
      <line x1="540" y1="420" x2="540" y2="860" stroke="${outline}" stroke-width="10"/>
      <line x1="330" y1="640" x2="750" y2="640" stroke="${outline}" stroke-width="10"/>
      <line x1="435" y1="420" x2="435" y2="860" stroke="${outline}" stroke-width="5"/>
      <line x1="645" y1="420" x2="645" y2="860" stroke="${outline}" stroke-width="5"/>
      <!-- Hanging warm ceiling bulb -->
      <line x1="${bulbX}" y1="0" x2="${bulbX}" y2="255" stroke="${outline}" stroke-width="6"/>
      <circle cx="${bulbX}" cy="295" r="240" fill="url(#lampGlow)" opacity="0.48"/>
      <circle cx="${bulbX}" cy="280" r="26" fill="#ffdf8a" stroke="${outline}" stroke-width="4"/>
      ${loc === "kitchen" ? `
        <rect x="70" y="960" width="940" height="36" fill="#593c2a" stroke="${outline}" stroke-width="5"/>
        <rect x="130" y="885" width="66" height="75" rx="8" fill="#8b949e" stroke="${outline}" stroke-width="4"/>
        <rect x="218" y="905" width="54" height="55" rx="6" fill="#a8b0b8" stroke="${outline}" stroke-width="4"/>
        <circle cx="885" cy="912" r="44" fill="#9e4d30" stroke="${outline}" stroke-width="5"/>
        <rect x="0" y="1280" width="1080" height="120" fill="#4f3728" stroke="${outline}" stroke-width="6"/>
      ` : loc === "bedroom" ? `
        <rect x="85" y="740" width="210" height="620" rx="8" fill="#2e404e" stroke="${outline}" stroke-width="6"/>
        <line x1="190" y1="740" x2="190" y2="1360" stroke="${outline}" stroke-width="5"/>
        <circle cx="860" cy="540" r="56" fill="#e8e0cf" stroke="${outline}" stroke-width="6"/>
        <line x1="860" y1="540" x2="860" y2="505" stroke="${outline}" stroke-width="5"/>
        <line x1="860" y1="540" x2="888" y2="540" stroke="${outline}" stroke-width="4"/>
        <rect x="180" y="1240" width="760" height="220" rx="16" fill="#6b3438" stroke="${outline}" stroke-width="6"/>
      ` : `
        <rect x="70" y="720" width="240" height="650" fill="#4d2c1e" stroke="${outline}" stroke-width="6"/>
        <rect x="860" y="340" width="62" height="1040" fill="#2d221f" stroke="${outline}" stroke-width="5"/>
      `}
      <!-- Floor -->
      <rect x="0" y="1360" width="1080" height="560" fill="${floorColor}" stroke="${outline}" stroke-width="6"/>
      <polygon points="280,860 800,860 980,1920 100,1920" fill="${pal.moonGlow}" opacity="0.09"/>
      <ellipse cx="540" cy="1520" rx="620" ry="80" fill="${pal.mist}" opacity="0.14"/>
    `;
  }

  // Default: village_lane or road
  return `${skyBase}
    <!-- Distant hills -->
    <path d="M0,1140 Q280,1010 580,1120 Q850,1030 1080,1135 L1080,1920 L0,1920 Z" fill="#101522"/>
    <g ${flip}>
      <!-- Left Indian village clay-tiled house -->
      <polygon points="0,840 310,940 310,1360 0,1360" fill="#4d3d35" stroke="${outline}" stroke-width="6"/>
      <polygon points="-20,840 340,945 310,875 -20,760" fill="#6d3a2c" stroke="${outline}" stroke-width="6"/>
      <rect x="70" y="1090" width="96" height="270" fill="#2c1914" stroke="${outline}" stroke-width="5"/>
      <rect x="195" y="1030" width="70" height="80" fill="#e5a94c" stroke="${outline}" stroke-width="5" opacity="0.82"/>
      <circle cx="230" cy="1070" r="95" fill="url(#lampGlow)" opacity="0.35"/>

      <!-- Right Indian village house -->
      <polygon points="750,910 1080,810 1080,1380 750,1380" fill="#3e3a42" stroke="${outline}" stroke-width="6"/>
      <polygon points="720,915 1100,795 1100,720 735,845" fill="#60362b" stroke="${outline}" stroke-width="6"/>
      <rect x="820" y="1030" width="84" height="90" fill="#f2b857" stroke="${outline}" stroke-width="5" opacity="0.72"/>
      <rect x="945" y="1110" width="95" height="270" fill="#281612" stroke="${outline}" stroke-width="5"/>

      <!-- Electric pole + sagging wires -->
      <rect x="295" y="540" width="22" height="840" fill="#23252d" stroke="${outline}" stroke-width="4"/>
      <rect x="245" y="565" width="122" height="14" fill="#23252d" stroke="${outline}" stroke-width="3"/>
      <path d="M0,585 Q150,650 306,575 Q680,710 1080,610" fill="none" stroke="#101218" stroke-width="4"/>
      <circle cx="350" cy="605" r="14" fill="#ffdf8a"/>
      <polygon points="350,605 160,1450 560,1450" fill="url(#lampGlow)" opacity="0.22"/>
    </g>

    ${treeSilhouette(175, 1185, 0.78, "#182336", true)}
    ${treeSilhouette(920, 1205, 0.68, "#182336", false)}
    <!-- Winding lane -->
    <rect x="0" y="1310" width="1080" height="610" fill="${pal.ground}"/>
    <path d="M415,1310 Q520,1520 190,1920 L890,1920 Q600,1520 665,1310 Z" fill="${pal.groundLight}" stroke="${outline}" stroke-width="4"/>
    <ellipse cx="540" cy="1470" rx="640" ry="95" fill="${pal.mist}" opacity="0.22"/>
  `;
}

export function buildBackgroundSvg(scene, variationIdx = 0) {
  const loc = inferLocationType(scene);
  const pal = getSkyPalette(scene?.mood || "nightBlue", loc, variationIdx);
  const rand = seededRand(hashStr(`${scene?.title || ""}_${loc}_${variationIdx}`));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 1920" width="1080" height="1920">
    <defs>
      <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${pal.top}"/>
        <stop offset="48%" stop-color="${pal.mid}"/>
        <stop offset="100%" stop-color="${pal.low}"/>
      </linearGradient>
      <radialGradient id="moonGlow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="${pal.moonGlow}" stop-opacity="0.9"/>
        <stop offset="100%" stop-color="${pal.moonGlow}" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="lampGlow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#ffd478" stop-opacity="0.95"/>
        <stop offset="55%" stop-color="#e58c34" stop-opacity="0.35"/>
        <stop offset="100%" stop-color="#e58c34" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="templeGlow" cx="50%" cy="62%" r="55%">
        <stop offset="0%" stop-color="#ffd27d" stop-opacity="0.95"/>
        <stop offset="48%" stop-color="#d46326" stop-opacity="0.65"/>
        <stop offset="100%" stop-color="#220c09" stop-opacity="0.96"/>
      </radialGradient>
    </defs>
    ${drawBackgroundScene(scene, pal, rand, variationIdx)}
  </svg>`;
}

/* ---------- ARTICULATED 2D INDIAN CARTOON CHARACTER SVG (LOCAL COORDS: feet ~+220, head ~-190) ---------- */
function drawCharacterSvg(character, placement, framePhase = 0) {
  const arch = inferCharacterArchetype(character);
  const expr = String(placement?.expression || "neutral").toLowerCase();
  const pose = String(placement?.pose || (arch === "chudail" ? "floating" : "idle")).toLowerCase();
  const outline = "#140f12";

  const skin = arch === "chudail"
    ? safeHex(character?.skin, "#cad4dc")
    : arch === "shadow_entity"
      ? "#2a2d36"
      : safeHex(character?.skin, "#c98b5b");
  const hair = arch === "elder_woman" ? "#c9ccd1" : safeHex(character?.hair, "#120f12");
  const primary = arch === "chudail"
    ? safeHex(character?.primary, "#8f1b24")
    : arch === "pujari"
      ? safeHex(character?.primary, "#d97724")
      : safeHex(character?.primary, "#2a6f6b");
  const secondary = arch === "chudail" ? "#450d12" : safeHex(character?.secondary, "#e5b044");
  const bottom = arch === "pujari" ? "#f0e6d2" : safeHex(character?.bottom, "#242e3d");

  const stride = pose === "walking" || pose === "running"
    ? (framePhase === 0 ? 18 : -18)
    : 0;
  const mouthOpen = expr === "speaking" || expr === "shocked" || expr === "scared"
    ? framePhase === 1 || expr !== "speaking"
    : false;
  const hairWave = framePhase === 0 ? -10 : 12;
  const floatOffset = arch === "chudail" || pose === "floating" ? (framePhase === 0 ? -12 : 4) : 0;

  // Arms angles based on pose
  let leftArm = "M-44,-40 Q-78,20 -68,90";
  let rightArm = "M44,-40 Q78,20 68,90";
  if (pose === "pointing") {
    rightArm = "M44,-40 Q95,-35 135,-58";
  } else if (pose === "scared") {
    leftArm = "M-44,-40 Q-92,-70 -76,-132";
    rightArm = "M44,-40 Q92,-70 76,-132";
  } else if (pose === "praying") {
    leftArm = "M-44,-40 Q-48,10 0,8";
    rightArm = "M44,-40 Q48,10 0,8";
  } else if (arch === "chudail" || pose === "floating") {
    leftArm = `M-46,-42 Q-92,${-12 + hairWave} -112,${45 - hairWave}`;
    rightArm = `M46,-42 Q92,${-12 - hairWave} 112,${45 + hairWave}`;
  } else if (pose === "walking" || pose === "running") {
    leftArm = `M-44,-40 Q${-64 - stride},20 ${-54 - stride * 1.3},88`;
    rightArm = `M44,-40 Q${64 + stride},20 ${54 + stride * 1.3},88`;
  }

  // Facial expressions
  const eyeColor = arch === "chudail" || arch === "shadow_entity" ? "#ffcf54" : "#161113";
  const eyeGlow = arch === "chudail" || arch === "shadow_entity"
    ? `<circle cx="-22" cy="-148" r="18" fill="${eyeColor}" opacity="0.35"/><circle cx="22" cy="-148" r="18" fill="${eyeColor}" opacity="0.35"/>`
    : "";
  const eyesSvg = expr === "scared" || expr === "shocked"
    ? `${eyeGlow}<circle cx="-22" cy="-148" r="11" fill="#fff" stroke="${outline}" stroke-width="3"/><circle cx="22" cy="-148" r="11" fill="#fff" stroke="${outline}" stroke-width="3"/><circle cx="-22" cy="-148" r="4.5" fill="${eyeColor}"/><circle cx="22" cy="-148" r="4.5" fill="${eyeColor}"/>`
    : `${eyeGlow}<ellipse cx="-22" cy="-148" rx="9" ry="7" fill="${arch === "chudail" ? "#1d1012" : "#fff"}" stroke="${outline}" stroke-width="3"/><ellipse cx="22" cy="-148" rx="9" ry="7" fill="${arch === "chudail" ? "#1d1012" : "#fff"}" stroke="${outline}" stroke-width="3"/><circle cx="-22" cy="-148" r="4.5" fill="${eyeColor}"/><circle cx="22" cy="-148" r="4.5" fill="${eyeColor}"/>`;

  const browSvg = expr === "scared" || expr === "worried"
    ? `<path d="M-36,-168 Q-22,-176 -10,-166 M10,-166 Q22,-176 36,-168" stroke="${outline}" stroke-width="4" fill="none" stroke-linecap="round"/>`
    : expr === "angry" || expr === "eerie" || arch === "chudail"
      ? `<path d="M-36,-170 L-10,-160 M36,-170 L10,-160" stroke="${outline}" stroke-width="4.5" fill="none" stroke-linecap="round"/>`
      : `<path d="M-34,-166 Q-22,-170 -11,-166 M11,-166 Q22,-170 34,-166" stroke="${outline}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`;

  const mouthSvg = mouthOpen
    ? `<ellipse cx="0" cy="-112" rx="${expr === "shocked" ? 13 : 16}" ry="${expr === "shocked" ? 16 : 11}" fill="#2b0c10" stroke="${outline}" stroke-width="3.5"/>`
    : arch === "chudail" || expr === "eerie"
      ? `<path d="M-20,-116 Q0,-94 20,-116" fill="none" stroke="#24090c" stroke-width="4" stroke-linecap="round"/>`
      : expr === "worried" || expr === "scared"
        ? `<path d="M-16,-106 Q0,-120 16,-106" fill="none" stroke="${outline}" stroke-width="3.5" stroke-linecap="round"/>`
        : `<path d="M-15,-112 Q0,-105 15,-112" fill="none" stroke="${outline}" stroke-width="3.5" stroke-linecap="round"/>`;

  const isDress = arch === "chudail" || arch === "woman_saree" || arch === "elder_woman" || arch === "shadow_entity";

  // Lower body / floating ghost mist
  let legsSvg = "";
  if (arch === "chudail") {
    legsSvg = `
      <ellipse cx="0" cy="212" rx="92" ry="26" fill="#d0dce8" opacity="0.22"/>
      <!-- Inverted eerie feet peeking below tattered saree -->
      <path d="M-38,175 Q-56,192 -66,184 M38,175 Q56,192 66,184" stroke="${skin}" stroke-width="11" stroke-linecap="round"/>
      <path d="M-46,40 L46,40 L74,178 Q42,162 20,185 Q0,160 -24,186 Q-46,162 -74,178 Z" fill="${primary}" stroke="${outline}" stroke-width="5"/>
      <path d="M-66,154 Q0,174 66,154" fill="none" stroke="${secondary}" stroke-width="12"/>
    `;
  } else if (isDress) {
    legsSvg = `
      <ellipse cx="0" cy="214" rx="68" ry="15" fill="#000" opacity="0.38"/>
      <path d="M-44,44 L44,44 L66,204 L-66,204 Z" fill="${primary}" stroke="${outline}" stroke-width="5"/>
      <rect x="-64" y="178" width="128" height="22" fill="${secondary}" stroke="${outline}" stroke-width="4"/>
      <line x1="-18" y1="54" x2="-24" y2="198" stroke="${darkenHex(primary, 0.25)}" stroke-width="3"/>
      <line x1="12" y1="54" x2="18" y2="198" stroke="${darkenHex(primary, 0.25)}" stroke-width="3"/>
    `;
  } else {
    legsSvg = `
      <ellipse cx="0" cy="216" rx="64" ry="14" fill="#000" opacity="0.38"/>
      <rect x="-34" y="68" width="28" height="126" rx="12" transform="rotate(${stride * 0.4} -20 68)" fill="${bottom}" stroke="${outline}" stroke-width="5"/>
      <rect x="6" y="68" width="28" height="126" rx="12" transform="rotate(${-stride * 0.4} 20 68)" fill="${bottom}" stroke="${outline}" stroke-width="5"/>
      <ellipse cx="${-22 - stride * 0.7}" cy="204" rx="22" ry="10" fill="#3a2319" stroke="${outline}" stroke-width="4"/>
      <ellipse cx="${24 + stride * 0.7}" cy="204" rx="22" ry="10" fill="#3a2319" stroke="${outline}" stroke-width="4"/>
    `;
  }

  // Hair behind & on top
  const backHair = arch === "chudail"
    ? `<path d="M-64,-180 Q-112,-90 ${-98 + hairWave},35 Q-68,5 -52,42 Q-20,-20 0,38 Q28,-25 54,42 Q76,0 ${98 - hairWave},30 Q112,-95 64,-180 Z" fill="${hair}" stroke="${outline}" stroke-width="5"/>`
    : arch === "woman_saree" || arch === "woman_kurti" || arch === "elder_woman"
      ? `<circle cx="0" cy="-165" r="64" fill="${hair}" stroke="${outline}" stroke-width="5"/><circle cx="0" cy="-196" r="24" fill="${hair}" stroke="${outline}" stroke-width="4"/>`
      : "";

  const frontHair = arch === "pujari"
    ? `<path d="M-40,-188 Q0,-226 40,-188 Q10,-206 -40,-188 Z" fill="${hair}"/><path d="M0,-212 Q18,-238 26,-218" stroke="${hair}" stroke-width="8" fill="none" stroke-linecap="round"/>`
    : arch === "chudail"
      ? `<path d="M-56,-162 Q-46,-218 0,-218 Q48,-218 58,-162 Q30,-182 14,-154 Q-2,-190 -24,-154 Q-40,-182 -56,-162 Z" fill="${hair}" stroke="${outline}" stroke-width="4"/>`
      : arch === "shadow_entity"
        ? `<path d="M-74,-120 Q-74,-245 0,-245 Q74,-245 74,-120 L58,-68 L-58,-68 Z" fill="#181a24" stroke="${outline}" stroke-width="6"/>`
        : `<path d="M-56,-166 Q-50,-216 0,-216 Q50,-216 56,-166 Q20,-188 -56,-166 Z" fill="${hair}" stroke="${outline}" stroke-width="4"/>`;

  const accessories = [
    arch === "pujari" ? `<path d="M-8,-178 L0,-160 L8,-178" stroke="#e04628" stroke-width="5" fill="none"/><path d="M-24,-58 L28,44" stroke="#f3ede0" stroke-width="5"/>` : "",
    (character?.bindi || arch === "woman_saree" || arch === "woman_kurti" || arch === "chudail") ? `<circle cx="0" cy="-168" r="${arch === "chudail" ? 7 : 5}" fill="#b81e24"/>` : "",
    (character?.glasses || arch === "elder_woman") ? `<circle cx="-22" cy="-148" r="16" fill="none" stroke="#181515" stroke-width="3.5"/><circle cx="22" cy="-148" r="16" fill="none" stroke="#181515" stroke-width="3.5"/><line x1="-6" y1="-148" x2="6" y2="-148" stroke="#181515" stroke-width="3.5"/>` : "",
    (character?.mustache && arch !== "chudail" && arch !== "woman_saree" && arch !== "woman_kurti") ? `<path d="M-22,-120 Q-10,-128 0,-121 Q10,-128 22,-120" stroke="#181414" stroke-width="6" fill="none" stroke-linecap="round"/>` : ""
  ].join("");

  return `<g transform="translate(0,${floatOffset})">
    ${backHair}
    ${legsSvg}
    <!-- Arms with crisp dark ink outline behind skin fill -->
    <path d="${leftArm}" stroke="${outline}" stroke-width="30" fill="none" stroke-linecap="round"/>
    <path d="${leftArm}" stroke="${skin}" stroke-width="20" fill="none" stroke-linecap="round"/>
    <path d="${rightArm}" stroke="${outline}" stroke-width="30" fill="none" stroke-linecap="round"/>
    <path d="${rightArm}" stroke="${skin}" stroke-width="20" fill="none" stroke-linecap="round"/>
    <!-- Torso -->
    <path d="M-46,-60 Q0,-76 46,-60 L54,58 L-54,58 Z" fill="${primary}" stroke="${outline}" stroke-width="5"/>
    <path d="M-46,-60 Q-26,-62 -20,58 L-54,58 Z" fill="${darkenHex(primary, 0.20)}" opacity="0.55"/>
    <!-- Dupatta / saree pallu / shawl -->
    ${arch === "woman_saree" || arch === "woman_kurti" || arch === "chudail" || arch === "pujari"
      ? `<path d="M-46,-58 L28,58 L54,48 L-18,-66 Z" fill="${secondary}" stroke="${outline}" stroke-width="4" opacity="0.95"/>`
      : ""}
    <!-- Neck & head with cel-shading crescent -->
    <rect x="-14" y="-98" width="28" height="36" rx="8" fill="${skin}" stroke="${outline}" stroke-width="4"/>
    <ellipse cx="0" cy="-148" rx="54" ry="60" fill="${skin}" stroke="${outline}" stroke-width="5"/>
    <path d="M-46,-148 Q-44,-100 0,-89 Q-28,-102 -30,-148 Q-28,-188 0,-207 Q-44,-196 -46,-148 Z" fill="${darkenHex(skin, 0.16)}" opacity="0.45"/>
    ${frontHair}
    ${browSvg}
    ${eyesSvg}
    <path d="M0,-142 L-5,-126 L4,-126" fill="none" stroke="${darkenHex(skin, 0.35)}" stroke-width="3" stroke-linecap="round"/>
    ${mouthSvg}
    ${accessories}
  </g>`;
}

export function buildCharactersLayerSvg(scene, characterMap, framePhase = 0) {
  const placements = Array.isArray(scene?.characters) ? scene.characters : [];
  const items = placements.map((p, idx) => {
    const key = String(p?.name || "").trim().toLowerCase();
    const charObj = characterMap.get(key) || { name: p?.name || `Char ${idx + 1}`, role: p?.role || "character" };
    const cx = Math.round((typeof p.x === "number" ? p.x : (placements.length === 1 ? 0.5 : 0.28 + idx * 0.42)) * 1080);
    const cy = Math.round((typeof p.y === "number" ? p.y : 0.67) * 1920);
    const sc = (typeof p.scale === "number" ? Math.max(0.65, Math.min(1.45, p.scale)) : 1.0) * 1.48;
    const flipX = placements.length > 1 && idx % 2 === 1 ? -1 : 1;
    return `<g transform="translate(${cx},${cy}) scale(${(sc * flipX).toFixed(2)},${sc.toFixed(2)})">
      ${drawCharacterSvg(charObj, p, framePhase)}
    </g>`;
  }).join("\n");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 1920" width="1080" height="1920">${items}</svg>`;
}

export function buildComposedSceneSvg(scene, characterMap, sceneIndex = 0, framePhase = 0) {
  const loc = inferLocationType(scene);
  const pal = getSkyPalette(scene?.mood || "nightBlue", loc, sceneIndex);
  const rand = seededRand(hashStr(`${scene?.title || ""}_${loc}_${sceneIndex}`));
  const placements = Array.isArray(scene?.characters) ? scene.characters : [];

  const charItems = placements.map((p, idx) => {
    const key = String(p?.name || "").trim().toLowerCase();
    const charObj = characterMap.get(key) || { name: p?.name || `Char ${idx + 1}`, role: p?.role || "character" };
    const cxRaw = typeof p.x === "number" ? p.x : (placements.length === 1 ? 0.5 : 0.30 + idx * 0.40);
    const cyRaw = typeof p.y === "number" ? p.y : 0.69;
    const cxBase = Math.max(0.24, Math.min(0.76, cxRaw));
    const cyBase = Math.max(0.64, Math.min(0.76, cyRaw));
    // Bake gentle alive motion between A/B frames so single-stream FFmpeg stays ultra-low RAM
    const motion = String(p?.motion || "bob");
    const dx = motion === "sway" ? (framePhase === 0 ? -12 : 12) : motion === "shake" ? (framePhase === 0 ? -6 : 6) : 0;
    const dy = motion === "none" ? 0 : (framePhase === 0 ? -10 : 8);
    const cx = Math.round(cxBase * 1080 + dx);
    const cy = Math.round(cyBase * 1920 + dy);
    const sc = (typeof p.scale === "number" ? Math.max(0.7, Math.min(1.25, p.scale)) : 1.0) * 1.42;
    const flipX = placements.length > 1 && idx % 2 === 1 ? -1 : 1;
    return `<g transform="translate(${cx},${cy}) scale(${(sc * flipX).toFixed(2)},${sc.toFixed(2)})">
      ${drawCharacterSvg(charObj, p, framePhase)}
    </g>`;
  }).join("\n");

  const rainLines = scene?.effect === "rain"
    ? Array.from({ length: 42 }, (_, i) => {
        const rainRand = seededRand(hashStr(`rain_${sceneIndex}_${i}_${framePhase}`));
        const rx = Math.round(rainRand() * 1120);
        const ry = Math.round(rainRand() * 1940);
        const len = 58 + Math.round(rainRand() * 44);
        const op = (0.16 + rainRand() * 0.22).toFixed(2);
        return `<line x1="${rx}" y1="${ry}" x2="${rx - Math.round(len * 0.26)}" y2="${ry + len}" stroke="#bfd8f5" stroke-opacity="${op}" stroke-width="2" stroke-linecap="round"/>`;
      }).join("\n")
    : "";

  const moodWash = scene?.mood === "crimson"
    ? `<rect width="1080" height="1920" fill="#7a1118" opacity="0.10"/>`
    : scene?.mood === "warmLamp"
    ? `<rect width="1080" height="1920" fill="#d97b28" opacity="0.06"/>`
    : scene?.mood === "sepia"
    ? `<rect width="1080" height="1920" fill="#704e28" opacity="0.14"/>`
    : scene?.mood === "storm"
    ? `<rect width="1080" height="1920" fill="#0d1b33" opacity="0.12"/>`
    : "";

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 1920" width="1080" height="1920">
    <defs>
      <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${pal.top}"/>
        <stop offset="48%" stop-color="${pal.mid}"/>
        <stop offset="100%" stop-color="${pal.low}"/>
      </linearGradient>
      <radialGradient id="moonGlow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="${pal.moonGlow}" stop-opacity="0.9"/>
        <stop offset="100%" stop-color="${pal.moonGlow}" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="lampGlow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#ffd478" stop-opacity="0.95"/>
        <stop offset="55%" stop-color="#e58c34" stop-opacity="0.35"/>
        <stop offset="100%" stop-color="#e58c34" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="templeGlow" cx="50%" cy="62%" r="55%">
        <stop offset="0%" stop-color="#ffd27d" stop-opacity="0.95"/>
        <stop offset="48%" stop-color="#d46326" stop-opacity="0.65"/>
        <stop offset="100%" stop-color="#220c09" stop-opacity="0.96"/>
      </radialGradient>
      <radialGradient id="cineVig" cx="50%" cy="46%" r="68%">
        <stop offset="52%" stop-color="#05070c" stop-opacity="0"/>
        <stop offset="100%" stop-color="#05070c" stop-opacity="0.58"/>
      </radialGradient>
    </defs>
    ${drawBackgroundScene(scene, pal, rand, sceneIndex)}
    ${charItems}
    ${rainLines}
    ${moodWash}
    <rect width="1080" height="1920" fill="url(#cineVig)"/>
  </svg>`;
}

export async function renderLocalCartoonSceneAssets({ scene, characterMap, jobDir, sceneIndex }) {
  const prefix = path.join(jobDir, `cartoon_s${String(sceneIndex).padStart(2, "0")}`);
  const hasChars = Array.isArray(scene?.characters) && scene.characters.length > 0;

  // Render composed 1080x1920 frames directly via rsvg-convert (ultra-low RAM in FFmpeg on Render Free)
  const svgAPath = `${prefix}_a.svg`;
  const pngAPath = `${prefix}_a.png`;
  await fsp.writeFile(svgAPath, buildComposedSceneSvg(scene, characterMap, sceneIndex, 0), "utf8");
  await renderSvgToPng(svgAPath, pngAPath, 1080, 1920);
  await fsp.unlink(svgAPath).catch(() => {});

  const composedFrames = [pngAPath];
  if (hasChars) {
    const svgBPath = `${prefix}_b.svg`;
    const pngBPath = `${prefix}_b.png`;
    await fsp.writeFile(svgBPath, buildComposedSceneSvg(scene, characterMap, sceneIndex, 1), "utf8");
    await renderSvgToPng(svgBPath, pngBPath, 1080, 1920);
    await fsp.unlink(svgBPath).catch(() => {});
    composedFrames.push(pngBPath);
  }

  return { bgPngPath: pngAPath, fgPaths: null, composedFrames };
}

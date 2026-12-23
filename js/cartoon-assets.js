/* Consistent 2D Indian Cartoon Backgrounds, Articulated Character Rigs & Props Library */
(function (global) {
  "use strict";

  const BUILTIN_BACKGROUNDS = [
    { id: "ind_village", name: "Village Lane", category: "Indian Cartoon", src: "assets/indian_village_lane.jpg" },
    { id: "ind_kitchen", name: "Kitchen (Night)", category: "Indian Cartoon", src: "assets/indian_kitchen_night.jpg" },
    { id: "ind_veranda", name: "House Veranda", category: "Indian Cartoon", src: "assets/indian_veranda_house.jpg" },
    { id: "ind_bedroom", name: "Storm Bedroom", category: "Indian Cartoon", src: "assets/indian_bedroom_storm.jpg" },
    { id: "ind_tea_stall", name: "Chai Stall", category: "Indian Cartoon", src: "assets/indian_tea_stall.jpg" },
    { id: "ind_haveli", name: "Haveli Hall", category: "Indian Cartoon", src: "assets/indian_haveli_hall.jpg" },
    { id: "asylum", name: "Asylum Corridor", category: "Classic Horror", src: "assets/asylum_corridor.jpg" },
    { id: "parlor", name: "Derelict Parlor", category: "Classic Horror", src: "assets/derelict_parlor.jpg" },
    { id: "cemetery", name: "Foggy Cemetery", category: "Classic Horror", src: "assets/foggy_cemetery.jpg" },
    { id: "forest", name: "Moonlit Forest", category: "Classic Horror", src: "assets/moonlit_forest.jpg" }
  ];

  const EXPRESSIONS = [
    { id: "neutral", label: "Neutral" },
    { id: "scared", label: "Scared" },
    { id: "shocked", label: "Shocked" },
    { id: "speaking", label: "Speaking" },
    { id: "worried", label: "Worried" },
    { id: "suspicious", label: "Suspicious" }
  ];

  const POSES = [
    { id: "idle", label: "Idle" },
    { id: "walking", label: "Walking" },
    { id: "pointing", label: "Pointing" },
    { id: "scared", label: "Hands Up" },
    { id: "running", label: "Running" }
  ];

  const DEFAULT_CHARACTERS = [
    {
      id: "char_raju",
      name: "Raju",
      role: "Protagonist",
      kind: "rig",
      notes: "Curious schoolboy in striped tee who notices every strange sound first.",
      builtIn: true,
      dna: {
        skin: "#c98b5b",
        skinShadow: "#a5693d",
        hair: "#1b1615",
        outfit: "boy",
        primary: "#2e7d8a",
        secondary: "#e8b04b",
        bottom: "#2a3548",
        glasses: false,
        bindi: false,
        mustache: false,
        hood: false
      }
    },
    {
      id: "char_aarav",
      name: "Aarav Bhaiya",
      role: "Storyteller",
      kind: "rig",
      notes: "Older brother in ochre kurta; calm until the lights flicker.",
      builtIn: true,
      dna: {
        skin: "#c28050",
        skinShadow: "#9a5d32",
        hair: "#181414",
        outfit: "kurta",
        primary: "#d18436",
        secondary: "#8c4a1d",
        bottom: "#ede3cf",
        glasses: false,
        bindi: false,
        mustache: true,
        hood: false
      }
    },
    {
      id: "char_dadi",
      name: "Dadi Maa",
      role: "Elder",
      kind: "rig",
      notes: "Wise grandmother in cream & maroon saree who knows the old stories.",
      builtIn: true,
      dna: {
        skin: "#be7e52",
        skinShadow: "#965c34",
        hair: "#c9ccd1",
        outfit: "saree",
        primary: "#e8dfd1",
        secondary: "#8b242a",
        bottom: "#e8dfd1",
        glasses: true,
        bindi: true,
        mustache: false,
        hood: false
      }
    },
    {
      id: "char_ananya",
      name: "Ananya",
      role: "Witness",
      kind: "rig",
      notes: "Sharp older sister in teal kurti & mustard dupatta.",
      builtIn: true,
      dna: {
        skin: "#d19363",
        skinShadow: "#aa6e40",
        hair: "#1e1717",
        outfit: "kurti",
        primary: "#2a6f6b",
        secondary: "#d9a23b",
        bottom: "#2a303c",
        glasses: false,
        bindi: true,
        mustache: false,
        hood: false
      }
    },
    {
      id: "char_shadow_elder",
      name: "The Shadow Elder",
      role: "Entity",
      kind: "rig",
      notes: "Silent hooded silhouette seen standing beside doorways after midnight.",
      builtIn: true,
      dna: {
        skin: "#3a3d47",
        skinShadow: "#22242b",
        hair: "#121318",
        outfit: "hooded",
        primary: "#1e2029",
        secondary: "#8f272c",
        bottom: "#15161c",
        glasses: false,
        bindi: false,
        mustache: false,
        hood: true
      }
    }
  ];

  const PROP_CATEGORIES = ["All", "Doors", "Furniture", "Food", "Utensils", "Objects", "Custom"];

  const BUILTIN_PROPS = [
    { id: "prop_door_closed", name: "Wooden Door", category: "Doors" },
    { id: "prop_door_ajar", name: "Door (Ajar)", category: "Doors" },
    { id: "prop_window", name: "Barred Window", category: "Doors" },
    { id: "prop_charpai", name: "Charpai Cot", category: "Furniture" },
    { id: "prop_table", name: "Wooden Table", category: "Furniture" },
    { id: "prop_chair", name: "Wooden Chair", category: "Furniture" },
    { id: "prop_almirah", name: "Steel Almirah", category: "Furniture" },
    { id: "prop_chai", name: "Hot Chai Cup", category: "Food" },
    { id: "prop_thali", name: "Steel Thali", category: "Food" },
    { id: "prop_samosa", name: "Samosa Plate", category: "Food" },
    { id: "prop_matka", name: "Clay Matka", category: "Food" },
    { id: "prop_utensils", name: "Spoon & Knife", category: "Utensils" },
    { id: "prop_kadhai", name: "Steel Kadhai", category: "Utensils" },
    { id: "prop_lantern", name: "Brass Lantern", category: "Objects" },
    { id: "prop_diya", name: "Oil Diya", category: "Objects" },
    { id: "prop_clock", name: "Wall Clock", category: "Objects" },
    { id: "prop_bulb", name: "Hanging Bulb", category: "Objects" }
  ];

  function roundedRectPath(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  /* Draws a crisp cel-shaded 2D Indian cartoon character directly on Canvas 2D
     Local coordinate space: centered horizontally at 0, feet at +125, head around -95 (total height ~260) */
  function drawCartoonCharacter(ctx, dna, options = {}) {
    const expression = options.expression || "neutral";
    const pose = options.pose || "idle";
    const t = options.time || 0;
    const outline = "#161213";

    const walkSwing = pose === "walking" ? Math.sin(t * 6.5) * 0.42 : pose === "running" ? Math.sin(t * 11) * 0.72 : 0;
    const bodyLean = pose === "running" ? 0.16 : pose === "scared" ? -0.06 : pose === "pointing" ? 0.05 : 0;
    const breathe = Math.sin(t * 2.6) * 2.2;

    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Soft ground shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.34)";
    ctx.beginPath();
    ctx.ellipse(0, 126, 42, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(bodyLean);

    // Legs
    const drawLeg = (x, angle, isFront) => {
      ctx.save();
      ctx.translate(x, 48);
      ctx.rotate(angle);
      ctx.fillStyle = dna.outfit === "saree" ? dna.primary : dna.bottom;
      ctx.strokeStyle = outline;
      ctx.lineWidth = 4;
      roundedRectPath(ctx, -11, 0, 22, 66, 9);
      ctx.fill();
      ctx.stroke();

      // Foot / sandal
      ctx.fillStyle = dna.outfit === "hooded" ? "#111218" : "#3a251a";
      ctx.beginPath();
      ctx.ellipse(4, 68, 15, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    };

    if (dna.outfit !== "saree" && dna.outfit !== "hooded") {
      drawLeg(-14, -walkSwing, false);
      drawLeg(14, walkSwing, true);
    } else if (dna.outfit === "saree") {
      // Saree drape skirt
      ctx.fillStyle = dna.primary;
      ctx.strokeStyle = outline;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-26, 36);
      ctx.lineTo(26, 36);
      ctx.lineTo(36, 118);
      ctx.lineTo(-36, 118);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Maroon/accent bottom border
      ctx.fillStyle = dna.secondary;
      ctx.fillRect(-35, 103, 70, 14);
      ctx.strokeRect(-35, 103, 70, 14);

      // Pleat lines
      ctx.strokeStyle = "rgba(0,0,0,0.22)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-10, 42); ctx.lineTo(-14, 114);
      ctx.moveTo(4, 42); ctx.lineTo(6, 114);
      ctx.stroke();
    } else {
      // Hooded robe
      ctx.fillStyle = dna.primary;
      ctx.strokeStyle = outline;
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.moveTo(-28, -20);
      ctx.lineTo(28, -20);
      ctx.lineTo(44, 120);
      ctx.lineTo(-44, 120);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = dna.secondary;
      ctx.fillRect(-4, -14, 8, 126);
    }

    // Back arm
    const drawArm = (x, y, angle, skinColor, sleeveColor, isPointing = false) => {
      ctx.save();
      ctx.translate(x, y + breathe * 0.5);
      ctx.rotate(angle);
      ctx.strokeStyle = outline;
      ctx.lineWidth = 4;

      // Sleeve
      ctx.fillStyle = sleeveColor;
      roundedRectPath(ctx, -10, -4, 20, 34, 8);
      ctx.fill();
      ctx.stroke();

      // Forearm
      ctx.fillStyle = skinColor;
      roundedRectPath(ctx, -8, 22, 16, 36, 7);
      ctx.fill();
      ctx.stroke();

      // Hand
      ctx.beginPath();
      ctx.arc(0, 62, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (isPointing) {
        roundedRectPath(ctx, -3, 66, 6, 16, 3);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    };

    let lArmAng = 0.22 + walkSwing * 0.7;
    let rArmAng = -0.22 - walkSwing * 0.7;
    let rPoint = false;

    if (pose === "scared") {
      lArmAng = 2.45 + Math.sin(t * 14) * 0.08;
      rArmAng = -2.45 - Math.sin(t * 14) * 0.08;
    } else if (pose === "pointing") {
      lArmAng = 0.35;
      rArmAng = -1.45;
      rPoint = true;
    } else if (pose === "running") {
      lArmAng = -0.9 + walkSwing;
      rArmAng = 0.9 - walkSwing;
    }

    const sleeveColor = dna.primary;
    drawArm(-32, -16, lArmAng, dna.skin, sleeveColor, false);

    // Torso
    if (dna.outfit !== "hooded") {
      ctx.fillStyle = dna.primary;
      ctx.strokeStyle = outline;
      ctx.lineWidth = 4;
      const torsoH = dna.outfit === "kurta" || dna.outfit === "kurti" ? 96 : 72;
      roundedRectPath(ctx, -32, -26 + breathe * 0.4, 64, torsoH, 16);
      ctx.fill();
      ctx.stroke();

      // Cel shading shadow strip on left edge
      ctx.fillStyle = "rgba(0,0,0,0.12)";
      roundedRectPath(ctx, -30, -24 + breathe * 0.4, 18, torsoH - 4, 12);
      ctx.fill();

      // Outfit details
      if (dna.outfit === "boy") {
        ctx.fillStyle = dna.secondary;
        ctx.fillRect(-30, 0 + breathe * 0.4, 60, 12);
        ctx.fillRect(-30, 22 + breathe * 0.4, 60, 10);
      } else if (dna.outfit === "kurta") {
        ctx.fillStyle = dna.secondary;
        roundedRectPath(ctx, -6, -24 + breathe * 0.4, 12, 34, 4);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#efe7d6";
        ctx.beginPath();
        ctx.arc(0, -10 + breathe * 0.4, 2.2, 0, Math.PI * 2);
        ctx.arc(0, 0 + breathe * 0.4, 2.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (dna.outfit === "saree" || dna.outfit === "kurti") {
        // Diagonal pallu / dupatta
        ctx.fillStyle = dna.secondary;
        ctx.strokeStyle = outline;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(-28, -22 + breathe * 0.4);
        ctx.lineTo(-10, -24 + breathe * 0.4);
        ctx.lineTo(30, 44 + breathe * 0.4);
        ctx.lineTo(14, 52 + breathe * 0.4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }

    // Neck
    ctx.fillStyle = dna.skinShadow;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 3.5;
    roundedRectPath(ctx, -10, -40 + breathe * 0.5, 20, 20, 6);
    ctx.fill();
    ctx.stroke();

    // Head
    ctx.save();
    ctx.translate(0, -76 + breathe * 0.6);

    // Back hair for saree / kurti
    if (dna.outfit === "kurti") {
      ctx.fillStyle = dna.hair;
      ctx.strokeStyle = outline;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(-28, 34, 10, 26, -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (dna.outfit === "saree") {
      // Hair bun
      ctx.fillStyle = dna.hair;
      ctx.strokeStyle = outline;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(-28, -12, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Ears
    if (!dna.hood) {
      ctx.fillStyle = dna.skin;
      ctx.strokeStyle = outline;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(-36, 4, 9, 0, Math.PI * 2);
      ctx.arc(36, 4, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Face shape
    ctx.fillStyle = dna.hood ? "#0e0f14" : dna.skin;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 36, 40, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (!dna.hood) {
      // Warm cheek cel highlight
      ctx.fillStyle = "rgba(255, 224, 195, 0.22)";
      ctx.beginPath();
      ctx.ellipse(12, -10, 14, 18, 0.2, 0, Math.PI * 2);
      ctx.fill();

      // Top hair
      ctx.fillStyle = dna.hair;
      ctx.strokeStyle = outline;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-36, -6);
      ctx.quadraticCurveTo(-38, -48, 0, -48);
      ctx.quadraticCurveTo(38, -48, 36, -6);
      ctx.quadraticCurveTo(18, -24, 0, -18);
      ctx.quadraticCurveTo(-20, -24, -36, -6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Bindi
      if (dna.bindi) {
        ctx.fillStyle = "#b92228";
        ctx.beginPath();
        ctx.arc(0, -13, 3.6, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Hood cowl
      ctx.fillStyle = dna.primary;
      ctx.strokeStyle = outline;
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.arc(0, -4, 44, Math.PI * 0.85, Math.PI * 2.15);
      ctx.lineTo(36, 36);
      ctx.quadraticCurveTo(0, -34, -36, 36);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Eyes & expressions
    const eyeY = -2;
    const eyeR = expression === "shocked" || expression === "scared" ? 8.5 : 6.8;
    const pupilR = expression === "shocked" ? 2.4 : expression === "scared" ? 2.8 : 3.6;

    if (dna.hood) {
      ctx.fillStyle = expression === "shocked" || expression === "scared" ? "#f4888c" : "#efe3dc";
      ctx.beginPath();
      ctx.ellipse(-13, eyeY, 6, 4.5, 0, 0, Math.PI * 2);
      ctx.ellipse(13, eyeY, 6, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Eye whites
      ctx.fillStyle = "#fcfaf5";
      ctx.strokeStyle = outline;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(-13, eyeY, eyeR, eyeR * (expression === "suspicious" ? 0.55 : 0.95), 0, 0, Math.PI * 2);
      ctx.ellipse(13, eyeY, eyeR, eyeR * (expression === "suspicious" ? 0.55 : 0.95), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Pupils
      ctx.fillStyle = "#191415";
      const lookX = pose === "pointing" ? 2.5 : expression === "suspicious" ? 2 : 0;
      ctx.beginPath();
      ctx.arc(-13 + lookX, eyeY, pupilR, 0, Math.PI * 2);
      ctx.arc(13 + lookX, eyeY, pupilR, 0, Math.PI * 2);
      ctx.fill();

      // Sparkle
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(-14.5 + lookX, eyeY - 2, 1.4, 0, Math.PI * 2);
      ctx.arc(11.5 + lookX, eyeY - 2, 1.4, 0, Math.PI * 2);
      ctx.fill();

      // Eyebrows
      ctx.strokeStyle = outline;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      if (expression === "scared" || expression === "worried") {
        ctx.moveTo(-21, -13); ctx.lineTo(-6, -18);
        ctx.moveTo(6, -18); ctx.lineTo(21, -13);
      } else if (expression === "shocked") {
        ctx.moveTo(-21, -19); ctx.lineTo(-6, -21);
        ctx.moveTo(6, -21); ctx.lineTo(21, -19);
      } else if (expression === "suspicious") {
        ctx.moveTo(-21, -14); ctx.lineTo(-6, -10);
        ctx.moveTo(6, -10); ctx.lineTo(21, -14);
      } else {
        ctx.moveTo(-20, -14); ctx.lineTo(-6, -14);
        ctx.moveTo(6, -14); ctx.lineTo(20, -14);
      }
      ctx.stroke();

      // Round glasses (e.g. Dadi Maa)
      if (dna.glasses) {
        ctx.strokeStyle = "#3c322b";
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(-13, eyeY, 10.5, 0, Math.PI * 2);
        ctx.moveTo(-2.5, eyeY); ctx.lineTo(2.5, eyeY);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(13, eyeY, 10.5, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Nose
      ctx.strokeStyle = outline;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, 3);
      ctx.quadraticCurveTo(4, 9, -1, 11);
      ctx.stroke();

      // Mustache
      if (dna.mustache) {
        ctx.fillStyle = dna.hair;
        ctx.beginPath();
        ctx.ellipse(-6, 15, 7, 3, -0.2, 0, Math.PI * 2);
        ctx.ellipse(6, 15, 7, 3, 0.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Mouth
      ctx.strokeStyle = outline;
      ctx.lineWidth = 3;
      if (expression === "scared") {
        ctx.fillStyle = "#5c1b20";
        ctx.beginPath();
        ctx.ellipse(0, 24, 11, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (expression === "shocked") {
        ctx.fillStyle = "#4d171c";
        ctx.beginPath();
        ctx.ellipse(0, 24, 8, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (expression === "speaking") {
        const talkOpen = 4 + Math.abs(Math.sin(t * 10)) * 5;
        ctx.fillStyle = "#6e2228";
        ctx.beginPath();
        ctx.ellipse(0, 23, 9, talkOpen, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (expression === "worried") {
        ctx.beginPath();
        ctx.arc(0, 29, 9, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
      } else if (expression === "suspicious") {
        ctx.beginPath();
        ctx.moveTo(-9, 23);
        ctx.lineTo(9, 21);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(0, 19, 8, Math.PI * 0.2, Math.PI * 0.8);
        ctx.stroke();
      }

      // Sweat drop on scared/shocked
      if (expression === "scared" || expression === "shocked") {
        ctx.fillStyle = "#8ed6f7";
        ctx.strokeStyle = "#22536e";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(26, -18);
        ctx.quadraticCurveTo(32, -8, 26, -4);
        ctx.quadraticCurveTo(20, -8, 26, -18);
        ctx.fill();
        ctx.stroke();
      }
    }

    ctx.restore(); // head

    // Front arm
    drawArm(32, -16, rArmAng, dna.skin, sleeveColor, rPoint);
    ctx.restore();
  }

  /* Draws crisp cel-shaded 2D Indian cartoon props centered at (0, 0) within ~140x140 box */
  function drawCartoonProp(ctx, propId, time = 0) {
    const out = "#161213";
    ctx.save();
    ctx.lineWidth = 3.6;
    ctx.strokeStyle = out;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    switch (propId) {
      case "prop_door_closed":
      case "prop_door_ajar": {
        ctx.fillStyle = "#4b2e1d";
        roundedRectPath(ctx, -46, -72, 92, 144, 5);
        ctx.fill(); ctx.stroke();
        if (propId === "prop_door_ajar") {
          ctx.fillStyle = "#0b0b12";
          ctx.fillRect(-38, -64, 76, 134);
          ctx.fillStyle = "#f2c15d";
          ctx.globalAlpha = 0.22;
          ctx.beginPath(); ctx.moveTo(-38, -64); ctx.lineTo(14, -64); ctx.lineTo(14, 70); ctx.lineTo(-38, 70); ctx.fill();
          ctx.globalAlpha = 1;
          ctx.fillStyle = "#7a4a2b";
          ctx.beginPath(); ctx.moveTo(38, -64); ctx.lineTo(-10, -56); ctx.lineTo(-10, 62); ctx.lineTo(38, 70); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.fillStyle = "#dfb055";
          ctx.beginPath(); ctx.arc(0, 6, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        } else {
          ctx.fillStyle = "#7b4b2c";
          ctx.fillRect(-38, -64, 76, 134); ctx.strokeRect(-38, -64, 76, 134);
          ctx.fillStyle = "#663c22";
          ctx.strokeRect(-28, -50, 56, 42);
          ctx.strokeRect(-28, 6, 56, 46);
          ctx.fillStyle = "#e0b354";
          ctx.beginPath(); ctx.arc(24, 4, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
        break;
      }
      case "prop_window": {
        ctx.fillStyle = "#19263c";
        ctx.fillRect(-48, -44, 96, 88);
        ctx.strokeRect(-48, -44, 96, 88);
        ctx.fillStyle = "#e8e3c7";
        ctx.beginPath(); ctx.arc(20, -18, 12, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#4d3527";
        ctx.lineWidth = 6;
        ctx.strokeRect(-48, -44, 96, 88);
        ctx.beginPath();
        ctx.moveTo(-16, -44); ctx.lineTo(-16, 44);
        ctx.moveTo(16, -44); ctx.lineTo(16, 44);
        ctx.moveTo(-48, 0); ctx.lineTo(48, 0);
        ctx.stroke();
        break;
      }
      case "prop_charpai": {
        ctx.fillStyle = "#7a4e2d";
        ctx.fillRect(-62, 6, 10, 36); ctx.strokeRect(-62, 6, 10, 36);
        ctx.fillRect(52, 6, 10, 36); ctx.strokeRect(52, 6, 10, 36);
        ctx.fillStyle = "#c9a469";
        roundedRectPath(ctx, -68, -14, 136, 26, 6);
        ctx.fill(); ctx.stroke();
        ctx.strokeStyle = "#8c6936";
        ctx.lineWidth = 2;
        for (let x = -54; x <= 54; x += 18) {
          ctx.beginPath(); ctx.moveTo(x, -12); ctx.lineTo(x, 10); ctx.stroke();
        }
        break;
      }
      case "prop_table": {
        ctx.fillStyle = "#6e4226";
        ctx.fillRect(-52, -8, 10, 56); ctx.strokeRect(-52, -8, 10, 56);
        ctx.fillRect(42, -8, 10, 56); ctx.strokeRect(42, -8, 10, 56);
        ctx.fillStyle = "#8d5834";
        roundedRectPath(ctx, -66, -24, 132, 18, 5);
        ctx.fill(); ctx.stroke();
        break;
      }
      case "prop_chair": {
        ctx.fillStyle = "#6b3e24";
        roundedRectPath(ctx, -28, -58, 56, 54, 6); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#8c5733";
        roundedRectPath(ctx, -34, -4, 68, 14, 4); ctx.fill(); ctx.stroke();
        ctx.fillRect(-26, 10, 9, 44); ctx.strokeRect(-26, 10, 9, 44);
        ctx.fillRect(17, 10, 9, 44); ctx.strokeRect(17, 10, 9, 44);
        break;
      }
      case "prop_almirah": {
        ctx.fillStyle = "#5c6e69";
        roundedRectPath(ctx, -44, -74, 88, 148, 4); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, -74); ctx.lineTo(0, 74); ctx.stroke();
        ctx.fillStyle = "#b5c6cc";
        roundedRectPath(ctx, -32, -56, 22, 56, 6); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#d9c27a";
        ctx.beginPath(); ctx.arc(10, -4, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        break;
      }
      case "prop_chai": {
        // Steam
        ctx.strokeStyle = "rgba(255,255,255,0.65)";
        ctx.lineWidth = 3;
        const s = Math.sin(time * 4) * 3;
        ctx.beginPath();
        ctx.moveTo(-8, -28); ctx.quadraticCurveTo(-14 + s, -42, -6, -54);
        ctx.moveTo(6, -28); ctx.quadraticCurveTo(14 - s, -42, 6, -54);
        ctx.stroke();
        ctx.strokeStyle = out; ctx.lineWidth = 3.6;
        ctx.fillStyle = "#d9edf7";
        ctx.beginPath(); ctx.moveTo(-22, -22); ctx.lineTo(22, -22); ctx.lineTo(16, 32); ctx.lineTo(-16, 32); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#b87439";
        ctx.beginPath(); ctx.moveTo(-19, -8); ctx.lineTo(19, -8); ctx.lineTo(14, 29); ctx.lineTo(-14, 29); ctx.closePath(); ctx.fill();
        break;
      }
      case "prop_thali": {
        ctx.fillStyle = "#c8cfd6";
        ctx.beginPath(); ctx.ellipse(0, 10, 56, 26, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#e3e8ec";
        ctx.beginPath(); ctx.ellipse(0, 8, 44, 18, 0, 0, Math.PI * 2); ctx.fill();
        // Katoris
        ctx.fillStyle = "#d68c2d";
        ctx.beginPath(); ctx.ellipse(-18, 4, 12, 8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#f2ead5";
        ctx.beginPath(); ctx.ellipse(16, 6, 15, 10, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#91b54a";
        ctx.beginPath(); ctx.ellipse(0, 18, 12, 7, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        break;
      }
      case "prop_samosa": {
        ctx.fillStyle = "#e4e7eb";
        ctx.beginPath(); ctx.ellipse(0, 16, 54, 18, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#d9913b";
        const drawS = (cx, cy) => {
          ctx.beginPath(); ctx.moveTo(cx, cy - 26); ctx.lineTo(cx + 22, cy + 8); ctx.lineTo(cx - 22, cy + 8); ctx.closePath(); ctx.fill(); ctx.stroke();
        };
        drawS(-14, 8);
        drawS(14, 10);
        break;
      }
      case "prop_matka": {
        ctx.fillStyle = "#b85c35";
        ctx.beginPath(); ctx.arc(0, 10, 38, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#9e4826";
        roundedRectPath(ctx, -18, -36, 36, 16, 6); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#c96e46";
        ctx.beginPath(); ctx.ellipse(0, -36, 22, 6, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        break;
      }
      case "prop_utensils": {
        // Spoon
        ctx.fillStyle = "#c8cfd6";
        ctx.fillRect(-20, -10, 8, 56); ctx.strokeRect(-20, -10, 8, 56);
        ctx.beginPath(); ctx.ellipse(-16, -24, 12, 18, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        // Knife
        ctx.fillStyle = "#4d2f20";
        ctx.fillRect(14, 14, 9, 32); ctx.strokeRect(14, 14, 9, 32);
        ctx.fillStyle = "#dce2e8";
        ctx.beginPath(); ctx.moveTo(14, 14); ctx.lineTo(14, -44); ctx.quadraticCurveTo(28, -30, 23, 14); ctx.closePath(); ctx.fill(); ctx.stroke();
        break;
      }
      case "prop_kadhai": {
        ctx.fillStyle = "#9aa2aa";
        ctx.beginPath(); ctx.arc(0, 6, 40, 0, Math.PI); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#26282e";
        ctx.beginPath(); ctx.ellipse(0, 6, 40, 10, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(-44, 6, 8, 0, Math.PI * 2); ctx.arc(44, 6, 8, 0, Math.PI * 2); ctx.stroke();
        break;
      }
      case "prop_lantern": {
        const glow = 0.25 + Math.abs(Math.sin(time * 6)) * 0.14;
        ctx.fillStyle = `rgba(255, 200, 90, ${glow})`;
        ctx.beginPath(); ctx.arc(0, 8, 52, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#a37a2b";
        roundedRectPath(ctx, -20, -34, 40, 12, 4); ctx.fill(); ctx.stroke();
        roundedRectPath(ctx, -24, 28, 48, 14, 4); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#ffe082";
        roundedRectPath(ctx, -18, -22, 36, 50, 8); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#ff9d2e";
        ctx.beginPath(); ctx.moveTo(0, -10); ctx.quadraticCurveTo(10, 10, 0, 22); ctx.quadraticCurveTo(-10, 10, 0, -10); ctx.fill();
        break;
      }
      case "prop_diya": {
        const g = 0.28 + Math.abs(Math.sin(time * 7)) * 0.16;
        ctx.fillStyle = `rgba(255, 185, 65, ${g})`;
        ctx.beginPath(); ctx.arc(0, -8, 40, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#b85c35";
        ctx.beginPath(); ctx.moveTo(-34, 6); ctx.quadraticCurveTo(0, 38, 34, 6); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#ffd65c";
        ctx.beginPath(); ctx.moveTo(0, -26); ctx.quadraticCurveTo(14, -4, 0, 8); ctx.quadraticCurveTo(-14, -4, 0, -26); ctx.fill(); ctx.stroke();
        break;
      }
      case "prop_clock": {
        ctx.fillStyle = "#5c3922";
        ctx.beginPath(); ctx.arc(0, 0, 44, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#f2ebda";
        ctx.beginPath(); ctx.arc(0, 0, 36, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(0, 0); ctx.lineTo(0, -22);
        ctx.moveTo(0, 0); ctx.lineTo(18, 6);
        ctx.stroke();
        break;
      }
      case "prop_bulb": {
        ctx.fillStyle = "rgba(255, 222, 128, 0.26)";
        ctx.beginPath(); ctx.arc(0, 12, 48, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.moveTo(0, -68); ctx.lineTo(0, -24); ctx.stroke();
        ctx.fillStyle = "#3c414d";
        ctx.fillRect(-10, -24, 20, 14); ctx.strokeRect(-10, -24, 20, 14);
        ctx.fillStyle = "#ffec99";
        ctx.beginPath(); ctx.arc(0, 10, 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        break;
      }
      default: {
        ctx.fillStyle = "#6e7380";
        roundedRectPath(ctx, -32, -32, 64, 64, 10);
        ctx.fill(); ctx.stroke();
      }
    }

    ctx.restore();
  }

  /* Procedural 2D Indian Cartoon Background Generator -> returns PNG Blob */
  async function generateCartoonBackgroundBlob(opts = {}) {
    const type = opts.type || "village";
    const timeOfDay = opts.timeOfDay || "night";
    const weather = opts.weather || "mist";
    const w = 1280;
    const h = 720;

    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");

    const palettes = {
      night: { skyTop: "#0e1729", skyBot: "#243757", wall: "#7c6756", roof: "#5b2d24", ground: "#3b322b", lamp: "#ffd76e", moon: "#f2ebd4" },
      dusk: { skyTop: "#24224a", skyBot: "#a85a4a", wall: "#967862", roof: "#6e3326", ground: "#4f3e34", lamp: "#ffdf85", moon: "#f8ebd0" },
      monsoon: { skyTop: "#131c26", skyBot: "#324452", wall: "#666059", roof: "#3b3838", ground: "#2c2f30", lamp: "#f5cb66", moon: "#cfd8e3" },
      dawn: { skyTop: "#2e466e", skyBot: "#d99d73", wall: "#b89678", roof: "#7c3c2a", ground: "#5c4a3d", lamp: "#ffe6a3", moon: "#fff4d9" }
    };
    const p = palettes[timeOfDay] || palettes.night;

    // Sky
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.72);
    sky.addColorStop(0, p.skyTop);
    sky.addColorStop(1, p.skyBot);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Moon / sun
    ctx.fillStyle = p.moon;
    ctx.beginPath();
    ctx.arc(w * 0.76, h * 0.2, 54, 0, Math.PI * 2);
    ctx.fill();

    // Ground
    ctx.fillStyle = p.ground;
    ctx.fillRect(0, h * 0.68, w, h * 0.32);
    ctx.strokeStyle = "#161213";
    ctx.lineWidth = 4;

    if (type === "village" || type === "alley") {
      // Houses on both sides
      const drawHouse = (x, y, hw, hh) => {
        ctx.fillStyle = p.wall;
        ctx.fillRect(x, y, hw, hh);
        ctx.strokeRect(x, y, hw, hh);
        ctx.fillStyle = p.roof;
        ctx.beginPath(); ctx.moveTo(x - 20, y); ctx.lineTo(x + hw / 2, y - 92); ctx.lineTo(x + hw + 20, y); ctx.closePath(); ctx.fill(); ctx.stroke();
        // Door
        ctx.fillStyle = "#52321f";
        ctx.fillRect(x + hw * 0.35, y + hh - 160, 82, 160);
        ctx.strokeRect(x + hw * 0.35, y + hh - 160, 82, 160);
        // Warm lamp
        ctx.fillStyle = p.lamp;
        ctx.globalAlpha = 0.24;
        ctx.beginPath(); ctx.arc(x + hw * 0.45, y + hh - 184, 96, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
        ctx.beginPath(); ctx.arc(x + hw * 0.45, y + hh - 184, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      };
      drawHouse(60, 260, 320, 270);
      drawHouse(880, 275, 340, 260);
      // Winding lane
      ctx.fillStyle = "#5e4c3d";
      ctx.beginPath(); ctx.moveTo(500, h * 0.68); ctx.lineTo(760, h * 0.68); ctx.lineTo(1060, h); ctx.lineTo(220, h); ctx.closePath(); ctx.fill(); ctx.stroke();
      // Overhead wire
      ctx.beginPath(); ctx.moveTo(0, 140); ctx.quadraticCurveTo(w / 2, 230, w, 120); ctx.stroke();
    } else if (type === "rooftop") {
      // Distant skyline silhouettes
      ctx.fillStyle = "#182030";
      for (let i = 0; i < 12; i++) {
        const bw = 90 + (i % 3) * 35;
        const bh = 110 + ((i * 53) % 140);
        ctx.fillRect(i * 108, h * 0.68 - bh, bw, bh);
      }
      // Parapet wall
      ctx.fillStyle = p.wall;
      ctx.fillRect(0, h * 0.56, w, 110);
      ctx.strokeRect(-2, h * 0.56, w + 4, 110);
      // Water tank
      ctx.fillStyle = "#2b323d";
      ctx.fillRect(1020, 290, 140, 160);
      ctx.strokeRect(1020, 290, 140, 160);
    } else {
      // Courtyard / Interior hall
      ctx.fillStyle = p.wall;
      ctx.fillRect(0, 90, w, h * 0.6);
      ctx.strokeRect(0, 90, w, h * 0.6);
      // Pillars
      ctx.fillStyle = "#5d3b26";
      [120, 440, 820, 1120].forEach((px) => {
        ctx.fillRect(px, 110, 48, h * 0.62);
        ctx.strokeRect(px, 110, 48, h * 0.62);
      });
      // Center archway doorway
      ctx.fillStyle = "#161a26";
      roundedRectPath(ctx, w / 2 - 90, 240, 180, 290, 90);
      ctx.fill(); ctx.stroke();
    }

    if (weather === "mist") {
      const fog = ctx.createLinearGradient(0, h * 0.52, 0, h);
      fog.addColorStop(0, "rgba(215, 224, 235, 0)");
      fog.addColorStop(1, "rgba(215, 224, 235, 0.25)");
      ctx.fillStyle = fog;
      ctx.fillRect(0, h * 0.52, w, h * 0.48);
    } else if (weather === "rain") {
      ctx.strokeStyle = "rgba(205, 225, 248, 0.35)";
      ctx.lineWidth = 2;
      for (let i = 0; i < 120; i++) {
        const rx = (i * 97) % w;
        const ry = (i * 151) % h;
        ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 14, ry + 38); ctx.stroke();
      }
    }

    return await new Promise((resolve, reject) => {
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error("Could not generate background PNG."))),
        "image/png"
      );
    });
  }

  function renderCharacterToDataUrl(dna, options = {}) {
    const c = document.createElement("canvas");
    c.width = 240;
    c.height = 300;
    const ctx = c.getContext("2d");
    ctx.translate(120, 150);
    drawCartoonCharacter(ctx, dna, options);
    return c.toDataURL("image/png");
  }

  async function renderCharacterToPngBlob(dna, options = {}) {
    const c = document.createElement("canvas");
    c.width = 480;
    c.height = 600;
    const ctx = c.getContext("2d");
    ctx.translate(240, 300);
    ctx.scale(2, 2);
    drawCartoonCharacter(ctx, dna, options);
    return await new Promise((resolve) => c.toBlob(resolve, "image/png"));
  }

  function renderPropToDataUrl(propId) {
    const c = document.createElement("canvas");
    c.width = 160;
    c.height = 160;
    const ctx = c.getContext("2d");
    ctx.translate(80, 80);
    drawCartoonProp(ctx, propId, 0);
    return c.toDataURL("image/png");
  }

  global.CartoonAssets = {
    BUILTIN_BACKGROUNDS,
    DEFAULT_CHARACTERS,
    BUILTIN_PROPS,
    PROP_CATEGORIES,
    EXPRESSIONS,
    POSES,
    drawCartoonCharacter,
    drawCartoonProp,
    renderCharacterToDataUrl,
    renderCharacterToPngBlob,
    renderPropToDataUrl,
    generateCartoonBackgroundBlob
  };
})(window);

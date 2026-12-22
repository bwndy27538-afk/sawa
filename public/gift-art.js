// رسم الهدايا — كله SVG مرسوم هنا، مجسم بإضاءة وظل، مفيش صور ولا إيموجي.
const V = 120;
const wrap = (inner, id) => `<svg viewBox="0 0 ${V} ${V}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${inner}</svg>`;

// طبقة إضاءة وظل مشتركة: ظل أرضي، لمعة، وحد ضوء
const common = (id) => `
  <defs>
    <filter id="b${id}" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="3.2"/></filter>
    <filter id="s${id}" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="1.4"/></filter>
    <radialGradient id="g${id}" cx=".33" cy=".26" r=".85">
      <stop offset="0" stop-color="#ffffff" stop-opacity=".55"/>
      <stop offset=".28" stop-color="#ffffff" stop-opacity=".12"/>
      <stop offset=".62" stop-color="#000000" stop-opacity=".10"/>
      <stop offset="1" stop-color="#000000" stop-opacity=".34"/>
    </radialGradient>
    <linearGradient id="rim${id}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#ffffff" stop-opacity=".85"/>
      <stop offset=".45" stop-color="#ffffff" stop-opacity=".08"/>
      <stop offset="1" stop-color="#ffffff" stop-opacity=".35"/>
    </linearGradient>
  </defs>
  <ellipse cx="60" cy="110" rx="30" ry="6.5" fill="#05030c" opacity=".42" filter="url(#b${id})"/>`;

const gloss = (id, d) => `<path d="${d}" fill="url(#g${id})"/>`;
const spec = (id, cx, cy, rx, ry, o = .55) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#fff" opacity="${o}" filter="url(#s${id})"/>`;
const lin = (id, stops, x2 = 1, y2 = 1) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops
  .map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join("")}</linearGradient>`;
const rad = (id, stops, cx = .34, cy = .28, r = .8) => `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stops
  .map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join("")}</radialGradient>`;

const GOLD = (id) => lin(id, [[0, "#fff7d6"], [.28, "#ffd75e"], [.52, "#c98f14"], [.74, "#ffe89a"], [1, "#8a5a06"]], 0.35, 1);
const GLASS = (id) => lin(id, [[0, "#ffffff", .92], [.35, "#dff6ff", .55], [.7, "#8fd4ff", .38], [1, "#ffffff", .7]]);

const A = {};

/* ---------- love ---------- */
A.rose = wrap(`${common("rose")}
  <defs>
    ${rad("pet", [[0, "#ff9dbb"], [.45, "#e8366e"], [1, "#8e0f38"]])}
    ${rad("pet2", [[0, "#ffc2d4"], [.6, "#ee4d7e"], [1, "#a3163f"]])}
    ${lin("leaf", [[0, "#5fd88a"], [.55, "#1f8f47"], [1, "#0d5a2c"]], .2, 1)}
  </defs>
  <path d="M60 104c-2-16-2-26 0-40" stroke="#0f6b34" stroke-width="5.5" stroke-linecap="round"/>
  <path d="M60 84c-14-1-22-9-25-20 13-2 23 6 25 20z" fill="url(#leaf)"/>
  <path d="M60 74c13-3 21-12 22-24-13 0-21 9-22 24z" fill="url(#leaf)" opacity=".92"/>
  <ellipse cx="60" cy="42" rx="25" ry="23" fill="url(#pet)"/>
  <path d="M60 62c-13 0-22-9-22-20 0-12 9-20 22-20 11 0 20 8 20 18 0 11-9 19-20 19z" fill="url(#pet2)" opacity=".85"/>
  <path d="M60 58c-9 0-15-6-15-14s6-13 15-13 14 6 14 13-5 14-14 14z" fill="url(#pet)" opacity=".95"/>
  <path d="M60 52c-5 0-9-4-9-8s4-7 9-7 8 3 8 7-3 8-8 8z" fill="#ff7ea4"/>
  <path d="M46 36c3-8 10-13 19-13" stroke="#fff" stroke-opacity=".55" stroke-width="3.4" fill="none" stroke-linecap="round"/>
  ${spec("rose", 48, 30, 8, 5, .6)}
  ${gloss("rose", "M35 42a25 23 0 0 1 50 0 25 23 0 0 1-50 0z")}
`, "rose");

A.heart = wrap(`${common("heart")}
  <defs>
    ${rad("hh", [[0, "#ff9ab8"], [.4, "#f02a63"], [.78, "#b00b3c"], [1, "#6d0424"]], .3, .24, .9)}
    ${lin("shine", [[0, "#fff", .75], [1, "#fff", 0]], .3, 1)}
  </defs>
  <path d="M60 102C34 84 20 68 20 52c0-13 10-22 22-22 8 0 14 4 18 10 4-6 10-10 18-10 12 0 22 9 22 22 0 16-14 32-40 50z" fill="url(#hh)"/>
  <path d="M60 96C37 79 25 66 25 53c0-10 7-17 17-17 7 0 13 4 18 12 5-8 11-12 18-12 10 0 17 7 17 17 0 13-12 26-35 43z" fill="url(#shine)" opacity=".18"/>
  <ellipse cx="43" cy="43" rx="10" ry="7.5" fill="#fff" opacity=".42" filter="url(#s${"heart"})"/>
  <path d="M30 40c4-10 13-16 23-16" stroke="#fff" stroke-opacity=".6" stroke-width="3.6" fill="none" stroke-linecap="round"/>
  <path d="M60 102C34 84 20 68 20 52" stroke="url(#rim${"heart"})" stroke-width="2" fill="none" opacity=".5"/>
`, "heart");

A.teddy = wrap(`${common("teddy")}
  <defs>
    ${rad("fur", [[0, "#e0aa6d"], [.45, "#b97a3c"], [1, "#6b3d14"]], .34, .28, .85)}
    ${rad("fur2", [[0, "#f6d6a8"], [1, "#c9924f"]])}
  </defs>
  <circle cx="33" cy="33" r="12.5" fill="url(#fur)"/><circle cx="87" cy="33" r="12.5" fill="url(#fur)"/>
  <circle cx="33" cy="33" r="6.5" fill="url(#fur2)" opacity=".85"/><circle cx="87" cy="33" r="6.5" fill="url(#fur2)" opacity=".85"/>
  <circle cx="60" cy="47" r="26" fill="url(#fur)"/>
  <ellipse cx="60" cy="57" rx="14" ry="10.5" fill="url(#fur2)"/>
  <ellipse cx="51" cy="41" rx="3.6" ry="4.2" fill="#2a1608"/><ellipse cx="69" cy="41" rx="3.6" ry="4.2" fill="#2a1608"/>
  <circle cx="52" cy="39.6" r="1.3" fill="#fff" opacity=".9"/><circle cx="70" cy="39.6" r="1.3" fill="#fff" opacity=".9"/>
  <ellipse cx="60" cy="55" rx="4.6" ry="3.4" fill="#38200c"/>
  <path d="M60 58v3.5M60 61.5c-2 2-5 2-6.5 0M60 61.5c2 2 5 2 6.5 0" stroke="#38200c" stroke-width="1.8" fill="none" stroke-linecap="round"/>
  <ellipse cx="60" cy="87" rx="24" ry="20" fill="url(#fur)"/>
  <ellipse cx="60" cy="90" rx="13" ry="11.5" fill="url(#fur2)"/>
  <circle cx="27" cy="72" r="9" fill="url(#fur)"/><circle cx="93" cy="72" r="9" fill="url(#fur)"/>
  <path d="M48 71h24" stroke="#d81b60" stroke-width="5.5" stroke-linecap="round"/>
  <path d="M62 71l6-4 6 4-6 4z" fill="#ff5c8a"/>
  ${spec("teddy", 48, 30, 9, 6, .35)}
  ${gloss("teddy", "M34 47a26 26 0 0 1 52 0 26 26 0 0 1-52 0z")}
`, "teddy");

A.ring = wrap(`${common("ring")}
  <defs>${GOLD("au")}${lin("dia", [[0, "#ffffff"], [.3, "#d8f6ff"], [.62, "#7fd9ff"], [1, "#2b8fbf"]], .4, 1)}
  ${rad("gem", [[0, "#ffffff"], [.45, "#bdf0ff"], [1, "#3aa8d8"]])}</defs>
  <ellipse cx="60" cy="78" rx="29" ry="25" fill="none" stroke="url(#au)" stroke-width="9"/>
  <ellipse cx="60" cy="78" rx="29" ry="25" fill="none" stroke="#fff8e1" stroke-opacity=".45" stroke-width="2.4"/>
  <ellipse cx="60" cy="78" rx="29" ry="25" fill="none" stroke="#5a3a02" stroke-opacity=".35" stroke-width="1.4"/>
  <path d="M60 18l15 16-15 20-15-20z" fill="url(#gem)"/>
  <path d="M60 18l15 16-15 8z" fill="#eaffff" opacity=".9"/>
  <path d="M45 34h30" stroke="#fff" stroke-opacity=".8" stroke-width="1.4"/>
  <path d="M60 54l-15-20" stroke="#fff" stroke-opacity=".5" stroke-width="1.2"/>
  ${spec("ring", 54, 28, 4, 3, .9)}
  ${gloss("ring", "M45 18l15 16-15 20-15-20z")}
`, "ring");

A.crown = wrap(`${common("crown")}
  <defs>${GOLD("au")}${rad("ruby", [[0, "#ff8a8a"], [.5, "#e01b1b"], [1, "#7a0000"]])}
  ${rad("sap", [[0, "#9ee8ff"], [.5, "#1e9bd6"], [1, "#08415f"]])}</defs>
  <path d="M20 92h80l8-48-25 17-23-31-23 31-25-17z" fill="url(#au)"/>
  <path d="M20 92h80l2.5-14H17.5z" fill="#ffe9a3" opacity=".55"/>
  <path d="M20 92h80l1.2-7H18.8z" fill="#8a5a06" opacity=".5"/>
  <circle cx="60" cy="33" r="6.4" fill="url(#ruby)"/><circle cx="58" cy="31" r="2" fill="#fff" opacity=".75"/>
  <circle cx="24" cy="45" r="5.2" fill="url(#sap)"/><circle cx="96" cy="45" r="5.2" fill="url(#sap)"/>
  <circle cx="43" cy="74" r="4" fill="url(#ruby)"/><circle cx="77" cy="74" r="4" fill="url(#sap)"/>
  <path d="M24 46l8 6M96 46l-8 6" stroke="#7a4c00" stroke-width="1.2" opacity=".5"/>
  ${spec("crown", 44, 60, 12, 4, .3)}
  ${gloss("crown", "M20 92h80l8-48-25 17-23-31-23 31-25-17z")}
`, "crown");

/* ---------- music ---------- */
A.guitar = wrap(`${common("guitar")}
  <defs>${rad("body", [[0, "#ffca7a"], [.45, "#e0862a"], [1, "#8a3f06"]])}
  ${lin("neck", [[0, "#7a5230"], [.5, "#4a2c12"], [1, "#2a1608"]])}
  ${rad("hole", [[0, "#1a0d05"], [1, "#3a2210"]])}</defs>
  <ellipse cx="51" cy="80" rx="27" ry="25" fill="url(#body)"/>
  <ellipse cx="51" cy="80" rx="18" ry="16" fill="url(#body)" opacity=".6"/>
  <circle cx="51" cy="80" r="9.5" fill="url(#hole)"/>
  <circle cx="51" cy="80" r="11" fill="none" stroke="#ffe0a8" stroke-opacity=".5" stroke-width="1.6"/>
  <g transform="rotate(14 68 40)"><rect x="63" y="12" width="11" height="58" rx="3" fill="url(#neck)"/>
  <rect x="60" y="6" width="17" height="13" rx="3" fill="#2a1608"/>
  <path d="M68 20v50M71 20v50M74 20v50" stroke="#f5e6c8" stroke-opacity=".55" stroke-width="1"/></g>
  <rect x="40" y="88" width="24" height="5" rx="2.5" fill="#3a2210"/>
  ${spec("guitar", 40, 66, 9, 6, .35)}
  ${gloss("guitar", "M24 80a27 25 0 0 1 54 0 27 25 0 0 1-54 0z")}
`, "guitar");

A.headphone = wrap(`${common("headphone")}
  <defs>${lin("band", [[0, "#e8eef2"], [.4, "#9fb0bd"], [.7, "#5b6b78"], [1, "#2b353d"]], .3, 1)}
  ${lin("cup", [[0, "#4b5b68"], [.45, "#22303a"], [1, "#0d1418"]])}
  ${rad("pad", [[0, "#5c6f7d"], [1, "#1b242a"]])}</defs>
  <path d="M27 70V57a33 33 0 0166 0v13" fill="none" stroke="url(#band)" stroke-width="9" stroke-linecap="round"/>
  <path d="M31 62V57a29 29 0 0158 0v5" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="2.4" stroke-linecap="round"/>
  <rect x="14" y="62" width="23" height="36" rx="11" fill="url(#cup)"/>
  <rect x="83" y="62" width="23" height="36" rx="11" fill="url(#cup)"/>
  <rect x="19" y="68" width="13" height="24" rx="6.5" fill="url(#pad)"/>
  <rect x="88" y="68" width="13" height="24" rx="6.5" fill="url(#pad)"/>
  ${spec("headphone", 60, 26, 10, 4, .3)}
  ${gloss("headphone", "M14 73a11 11 0 0 1 23 0v25a11 11 0 0 1-23 0z")}
`, "headphone");

A.mic = wrap(`${common("mic")}
  <defs>${lin("steel", [[0, "#f4f7f9"], [.35, "#b6c3cc"], [.62, "#71818d"], [1, "#3a474f"]], .25, 1)}
  ${lin("grid", [[0, "#a9b8c2"], [1, "#5d6c77"]])}</defs>
  <rect x="43" y="14" width="34" height="54" rx="17" fill="url(#steel)"/>
  <rect x="49" y="22" width="22" height="38" rx="11" fill="url(#grid)" opacity=".75"/>
  <g stroke="#2a343b" stroke-opacity=".55" stroke-width="1.2"><path d="M50 28h20M50 34h20M50 40h20M50 46h20M50 52h20"/></g>
  <path d="M30 52a30 30 0 0060 0" fill="none" stroke="#8b9aa5" stroke-width="5.5" stroke-linecap="round"/>
  <path d="M31 52a29 29 0 0058 0" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="1.6"/>
  <rect x="56" y="84" width="8" height="15" fill="#5d6c77"/>
  <rect x="41" y="97" width="38" height="7.5" rx="3.75" fill="url(#steel)"/>
  ${spec("mic", 54, 26, 6, 9, .45)}
  ${gloss("mic", "M43 31a17 17 0 0 1 34 0v20a17 17 0 0 1-34 0z")}
`, "mic");

A.piano = wrap(`${common("piano")}
  <defs>${lin("ivory", [[0, "#ffffff"], [.6, "#f0f2f4"], [1, "#cfd6dc"]], 0, 1)}
  ${lin("case", [[0, "#3a2b22"], [.5, "#1d1410"], [1, "#0a0705"]])}</defs>
  <rect x="12" y="38" width="96" height="62" rx="9" fill="url(#case)"/>
  <rect x="12" y="38" width="96" height="10" rx="6" fill="#4a3629"/>
  <rect x="18" y="46" width="84" height="28" rx="4" fill="url(#ivory)"/>
  <g fill="#15100c"><rect x="27" y="46" width="6.5" height="19"/><rect x="41" y="46" width="6.5" height="19"/><rect x="62" y="46" width="6.5" height="19"/><rect x="76" y="46" width="6.5" height="19"/><rect x="90" y="46" width="6.5" height="19"/></g>
  <rect x="18" y="74" width="84" height="6" rx="2" fill="#8a7358" opacity=".5"/>
  <rect x="12" y="80" width="96" height="20" rx="6" fill="#241a14"/>
  <rect x="12" y="80" width="96" height="3" fill="#5a4534" opacity=".7"/>
  ${spec("piano", 30, 52, 10, 4, .5)}
  ${gloss("piano", "M12 38h96v62a9 9 0 0 1-9 9H21a9 9 0 0 1-9-9z")}
`, "piano");

A.vinyl = wrap(`${common("vinyl")}
  <defs>${rad("disc", [[0, "#5c6b76"], [.35, "#1c2329"], [1, "#05080a"]], .35, .3, .85)}
  ${rad("lbl", [[0, "#ff9d6e"], [1, "#c33f1d"]])}</defs>
  <circle cx="60" cy="62" r="38" fill="url(#disc)"/>
  <g fill="none" stroke="#8fa3b0" stroke-opacity=".28" stroke-width="1.2">
    <circle cx="60" cy="62" r="32"/><circle cx="60" cy="62" r="27"/><circle cx="60" cy="62" r="22"/><circle cx="60" cy="62" r="17"/>
  </g>
  <circle cx="60" cy="62" r="13" fill="url(#lbl)"/>
  <circle cx="60" cy="62" r="3.2" fill="#0b0f12"/>
  <path d="M60 30a32 32 0 0 1 22 9" stroke="#fff" stroke-opacity=".5" stroke-width="2.4" fill="none" stroke-linecap="round"/>
  <path d="M88 22l4 24" stroke="#c3ced6" stroke-width="4" stroke-linecap="round"/>
  <circle cx="89" cy="48" r="4.4" fill="#9aa8b2"/>
  ${gloss("vinyl", "M22 62a38 38 0 0 1 76 0 38 38 0 0 1-76 0z")}
`, "vinyl");

/* ---------- friends ---------- */
A.hand = wrap(`${common("hand")}
  <defs>${rad("skin", [[0, "#ffd9a8"], [.5, "#eaa96a"], [1, "#a9692f"]], .36, .3, .8)}</defs>
  <path d="M38 100V58a7 7 0 0114 0v20-32a7 7 0 0114 0v32-36a7 7 0 0114 0v38-26a7 7 0 0114 0v32c0 16-12 28-28 28H52c-8 0-14-4-14-14z" fill="url(#skin)"/>
  <path d="M38 74c-9 2-13 9-10.5 15.5 2.5 6.5 9 8.5 13 6" fill="url(#skin)"/>
  <path d="M45 58v18M59 46v22M73 42v22M87 54v20" stroke="#b8753a" stroke-opacity=".45" stroke-width="1.6" stroke-linecap="round"/>
  ${spec("hand", 50, 54, 6, 10, .35)}
  ${gloss("hand", "M38 100V58a7 7 0 0114 0v20-32a7 7 0 0114 0v32-36a7 7 0 0114 0v38-26a7 7 0 0114 0v32c0 16-12 28-28 28H52c-8 0-14-4-14-14z")}
`, "hand");

A.coffee = wrap(`${common("coffee")}
  <defs>${lin("cup", [[0, "#ffffff"], [.45, "#f1f3f5"], [1, "#c3ccd3"]], .2, 1)}
  ${rad("brew", [[0, "#a9713f"], [.6, "#6b3f1d"], [1, "#3a1f0c"]])}
  ${lin("saucer", [[0, "#ffffff"], [1, "#c8d1d8"]])}</defs>
  <ellipse cx="60" cy="98" rx="36" ry="7" fill="url(#saucer)"/>
  <path d="M28 52h56v24a22 22 0 01-22 22H50a22 22 0 01-22-22z" fill="url(#cup)"/>
  <path d="M84 58h7a12 12 0 010 24h-7" fill="none" stroke="#dfe6ea" stroke-width="7"/>
  <path d="M85 60h5a9 9 0 010 18h-5" fill="none" stroke="#aeb9c1" stroke-width="1.4"/>
  <ellipse cx="56" cy="52" rx="28" ry="8" fill="url(#brew)"/>
  <ellipse cx="56" cy="52" rx="22" ry="5.4" fill="#c98a4f" opacity=".55"/>
  <path d="M44 36c0-6 6-6 6-12M58 34c0-6 6-6 6-12M72 36c0-6 6-6 6-12" stroke="#dfe6ea" stroke-width="3.2" fill="none" stroke-linecap="round" opacity=".75"/>
  ${spec("coffee", 40, 66, 7, 12, .4)}
  ${gloss("coffee", "M28 52h56v24a22 22 0 0 1-22 22H50a22 22 0 0 1-22-22z")}
`, "coffee");

A.pizza = wrap(`${common("pizza")}
  <defs>${lin("crust", [[0, "#ffd98a"], [.5, "#f0a53c"], [1, "#b96a10"]], .3, 1)}
  ${rad("cheese", [[0, "#ffe27a"], [1, "#f2a72c"]])}
  ${rad("pep", [[0, "#ff7b6b"], [.6, "#d92b1c"], [1, "#8c1108"]])}</defs>
  <path d="M60 16l42 82c-25 12-59 12-84 0z" fill="url(#crust)"/>
  <path d="M60 27l33 66c-20 9-46 9-66 0z" fill="url(#cheese)"/>
  <path d="M60 27l33 66" stroke="#fff" stroke-opacity=".25" stroke-width="1.6"/>
  <circle cx="50" cy="62" r="7.5" fill="url(#pep)"/><circle cx="72" cy="76" r="6.5" fill="url(#pep)"/><circle cx="45" cy="84" r="6" fill="url(#pep)"/>
  <circle cx="49" cy="60" r="2" fill="#ff9d90" opacity=".7"/><circle cx="71" cy="74" r="1.8" fill="#ff9d90" opacity=".7"/>
  <g fill="#4f7a1f"><ellipse cx="62" cy="48" rx="3" ry="2"/><ellipse cx="58" cy="76" rx="2.6" ry="1.8"/><ellipse cx="76" cy="92" rx="2.4" ry="1.6"/></g>
  ${spec("pizza", 56, 40, 10, 4, .3)}
  ${gloss("pizza", "M60 16l42 82c-25 12-59 12-84 0z")}
`, "pizza");

A.cloud = wrap(`${common("cloud")}
  <defs>${rad("puff", [[0, "#ffffff"], [.55, "#e8f4ff"], [1, "#9cc4e6"]], .35, .28, .9)}</defs>
  <path d="M32 84a17 17 0 010-34 23 23 0 0143-8 19 19 0 016 42z" fill="url(#puff)"/>
  <path d="M36 78a13 13 0 010-26" stroke="#fff" stroke-width="4" fill="none" opacity=".8" stroke-linecap="round"/>
  <ellipse cx="50" cy="62" rx="12" ry="8" fill="#fff" opacity=".55" filter="url(#s${"cloud"})"/>
  ${spec("cloud", 44, 58, 10, 6, .5)}
  ${gloss("cloud", "M32 84a17 17 0 010-34 23 23 0 0143-8 19 19 0 016 42z")}
`, "cloud");

A.rocket = wrap(`${common("rocket")}
  <defs>${lin("hull", [[0, "#ffffff"], [.4, "#dfe7ee"], [.72, "#98a6b2"], [1, "#5a6672"]], .25, 1)}
  ${lin("fin", [[0, "#ff8a5c"], [1, "#b8340f"]])}
  ${rad("glass", [[0, "#d8f6ff"], [.55, "#63c6ee"], [1, "#1a6f9b"]])}
  ${lin("flame", [[0, "#fff3b0"], [.45, "#ffa726"], [1, "#e53935"]], 0, 1)}</defs>
  <path d="M60 10c16 14 22 32 22 52 0 14-4 26-10 34H48c-6-8-10-20-10-34 0-20 6-38 22-52z" fill="url(#hull)"/>
  <path d="M60 14c11 11 16 25 17 40" stroke="#fff" stroke-opacity=".7" stroke-width="2.4" fill="none" stroke-linecap="round"/>
  <circle cx="60" cy="44" r="9.5" fill="url(#glass)"/><circle cx="57" cy="41" r="3" fill="#fff" opacity=".8"/>
  <circle cx="60" cy="44" r="11" fill="none" stroke="#7c8b98" stroke-width="1.6"/>
  <path d="M38 64l-14 22 16-3z" fill="url(#fin)"/><path d="M82 64l14 22-16-3z" fill="url(#fin)"/>
  <path d="M52 96h16l-8 18z" fill="url(#flame)"/>
  <path d="M56 96h8l-4 11z" fill="#fff8d0" opacity=".9"/>
  ${spec("rocket", 52, 26, 5, 9, .5)}
  ${gloss("rocket", "M60 10c16 14 22 32 22 52 0 14-4 26-10 34H48c-6-8-10-20-10-34 0-20 6-38 22-52z")}
`, "rocket");

/* ---------- llama ---------- */
const llamaBody = (id, furA, furB, accent, extra = "") => wrap(`${common(id)}
  <defs>${rad("fur" + id, [[0, furA], [.5, furB], [1, "#8a5a24"]], .34, .3, .85)}</defs>
  <ellipse cx="64" cy="82" rx="29" ry="21" fill="url(#fur${id})"/>
  <rect x="43" y="40" width="19" height="44" rx="9.5" fill="url(#fur${id})"/>
  <ellipse cx="50" cy="36" rx="13.5" ry="10.5" fill="url(#fur${id})"/>
  <path d="M41 28l-3.5-13 8 9z" fill="${accent}"/><path d="M56 26l4-13 2.5 12z" fill="${accent}"/>
  <circle cx="45.5" cy="36" r="2.5" fill="#3a2412"/><circle cx="55" cy="36" r="2.5" fill="#3a2412"/>
  <ellipse cx="50" cy="42" rx="3.2" ry="2.2" fill="#a9764a"/>
  <path d="M78 60c11 0 17 8 17 17" stroke="url(#fur${id})" stroke-width="7.5" fill="none" stroke-linecap="round"/>
  <rect x="46" y="96" width="7" height="13" rx="3.5" fill="url(#fur${id})"/>
  <rect x="67" y="96" width="7" height="13" rx="3.5" fill="url(#fur${id})"/>
  ${extra}
  ${spec(id, 44, 28, 6, 4, .4)}
  ${gloss(id, "M35 82a29 21 0 0 1 58 0 29 21 0 0 1-58 0z")}
`, id);

A.llama = llamaBody("llama", "#fffaf0", "#dcae72", "#b98a52");
A.llama_royal = llamaBody("llamar", "#ffe9a8", "#d99b1c", "#a87400",
  `<path d="M34 25h32l-4-11-8 6.5-8-8.5-12 13z" fill="#ffd54f"/>
   <circle cx="50" cy="19" r="3.2" fill="#e53935"/>
   <path d="M40 34c6 4 14 4 20 0" stroke="#fff" stroke-opacity=".5" stroke-width="2" fill="none"/>`);
A.llama_gold = llamaBody("llamag", "#fffbe0", "#e8b62a", "#b8860b",
  `<circle cx="66" cy="76" r="6" fill="#fff59d" opacity=".85"/>
   <path d="M60 70l3 6 6 1-4.5 4 1 6-5.5-3-5.5 3 1-6-4.5-4 6-1z" fill="#fff8d0" opacity=".8"/>`);

/* ---------- party ---------- */
A.balloon = wrap(`${common("balloon")}
  <defs>${rad("bal", [[0, "#ff9d9d"], [.45, "#e53935"], [1, "#8e0f0f"]], .34, .26, .85)}</defs>
  <path d="M60 74c-17 0-27-14-27-31S43 10 60 10s27 16 27 33-10 31-27 31z" fill="url(#bal)"/>
  <path d="M60 74l-5 8h10z" fill="#8e0f0f"/>
  <path d="M60 82c7 9-7 13 0 22" stroke="#e57373" stroke-width="2.2" fill="none"/>
  <ellipse cx="49" cy="32" rx="7" ry="11" fill="#fff" opacity=".35" filter="url(#s${"balloon"})"/>
  <path d="M38 30c3-10 11-16 20-17" stroke="#fff" stroke-opacity=".6" stroke-width="3" fill="none" stroke-linecap="round"/>
  ${gloss("balloon", "M33 43a27 33 0 0 1 54 0 27 33 0 0 1-54 0z")}
`, "balloon");

A.cake = wrap(`${common("cake")}
  <defs>${lin("sponge", [[0, "#ffe6c4"], [1, "#d79a5c"]], 0, 1)}
  ${lin("frost", [[0, "#fff3f6"], [.6, "#f7b8cd"], [1, "#d9708f"]])}
  ${rad("cherry", [[0, "#ff8a8a"], [1, "#a80f0f"]])}</defs>
  <rect x="22" y="66" width="76" height="32" rx="6" fill="url(#sponge)"/>
  <rect x="22" y="58" width="76" height="14" rx="7" fill="url(#frost)"/>
  <path d="M22 64c7 7 14 7 21 0s14-7 21 0 14 7 21 0 9-4 13-2v8H22z" fill="#fff" opacity=".9"/>
  <rect x="33" y="44" width="54" height="18" rx="5" fill="url(#sponge)"/>
  <rect x="33" y="38" width="54" height="10" rx="5" fill="url(#frost)"/>
  <circle cx="44" cy="88" r="3.4" fill="#e53935"/><circle cx="62" cy="92" r="3" fill="#e53935"/><circle cx="80" cy="86" r="3.2" fill="#e53935"/>
  <rect x="57" y="20" width="5" height="18" rx="2.5" fill="#ef5350"/>
  <path d="M59.5 12c5 5 4 9 0 9s-5-4 0-9z" fill="#ffca28"/>
  <path d="M59.5 13c2.6 2.8 2 5.4 0 5.4s-2.6-2.6 0-5.4z" fill="#fff8e1"/>
  ${spec("cake", 40, 62, 8, 4, .4)}
  ${gloss("cake", "M22 66h76v26a6 6 0 0 1-6 6H28a6 6 0 0 1-6-6z")}
`, "cake");

A.bubbles = wrap(`${common("bubbles")}
  <defs>${rad("bub", [[0, "#ffffff", .95], [.55, "#cdefff", .55], [1, "#79c9f2", .75]], .32, .26, .85)}</defs>
  <circle cx="44" cy="72" r="24" fill="url(#bub)"/>
  <circle cx="80" cy="52" r="17" fill="url(#bub)"/>
  <circle cx="78" cy="92" r="12" fill="url(#bub)"/>
  <circle cx="35" cy="62" r="6" fill="#fff" opacity=".85"/>
  <circle cx="74" cy="45" r="4.5" fill="#fff" opacity=".85"/>
  <circle cx="74" cy="88" r="3" fill="#fff" opacity=".8"/>
  <path d="M28 78a20 20 0 0 1 20-20" stroke="#fff" stroke-opacity=".6" stroke-width="2" fill="none" stroke-linecap="round"/>
  ${gloss("bubbles", "M20 72a24 24 0 0 1 48 0 24 24 0 0 1-48 0z")}
`, "bubbles");

A.fireworks = wrap(`${common("fireworks")}
  <defs>${lin("burst", [[0, "#fff59d"], [.5, "#ffb300"], [1, "#e65100"]], .2, 1)}
  ${rad("core", [[0, "#ffffff"], [.5, "#fff176"], [1, "#ffa000"]])}</defs>
  <g stroke="url(#burst)" stroke-width="5.5" stroke-linecap="round" opacity=".95">
    <path d="M60 58V20"/><path d="M60 58l26-26"/><path d="M60 58l-26-26"/>
    <path d="M60 58l32 4"/><path d="M60 58l-32 4"/>
    <path d="M60 58l18 30"/><path d="M60 58l-18 30"/>
  </g>
  <g fill="#fff" opacity=".9"><circle cx="60" cy="18" r="3.2"/><circle cx="87" cy="31" r="3"/><circle cx="33" cy="31" r="3"/><circle cx="93" cy="63" r="2.6"/><circle cx="27" cy="63" r="2.6"/><circle cx="79" cy="89" r="2.6"/><circle cx="41" cy="89" r="2.6"/></g>
  <circle cx="60" cy="58" r="9" fill="url(#core)"/>
  <circle cx="60" cy="58" r="9" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1.6"/>
  ${spec("fireworks", 57, 55, 3, 3, .9)}
`, "fireworks");

A.disco = wrap(`${common("disco")}
  <defs>${rad("ball", [[0, "#ffffff"], [.35, "#cfeaff"], [.7, "#7fb8de"], [1, "#2b6f96"]], .3, .25, .9)}
  ${lin("beam", [[0, "#ffffff", .5], [1, "#ffffff", 0]], 0, 1)}</defs>
  <path d="M60 10l5 9h-10z" fill="#8b9aa5"/><path d="M60 19v13" stroke="#8b9aa5" stroke-width="3.6"/>
  <path d="M30 92l30-30 30 30z" fill="url(#beam)" opacity=".22"/>
  <circle cx="60" cy="66" r="29" fill="url(#ball)"/>
  <g stroke="#3f7fa4" stroke-opacity=".45" stroke-width="1.6">
    <path d="M35 58h50M34 72h52M45 40v52M60 37v58M75 40v52"/>
  </g>
  <g fill="#fff" opacity=".9"><rect x="50" y="46" width="5" height="5" rx="1"/><rect x="66" y="56" width="5" height="5" rx="1"/><rect x="42" y="70" width="5" height="5" rx="1"/><rect x="62" y="80" width="5" height="5" rx="1"/></g>
  <ellipse cx="50" cy="52" rx="9" ry="6" fill="#fff" opacity=".6" filter="url(#s${"disco"})"/>
  ${gloss("disco", "M31 66a29 29 0 0 1 58 0 29 29 0 0 1-58 0z")}
`, "disco");

/* ---------- blessing ---------- */
A.baraka = wrap(`${common("baraka")}
  <defs>${rad("grn", [[0, "#c8ffdc"], [.45, "#28c76f"], [1, "#0a6b38"]], .34, .28, .85)}</defs>
  <path d="M60 96c-19-11-27-25-27-39 0-12 10-21 21-21 4 0 6 2 6 2s2-2 6-2c11 0 21 9 21 21 0 14-8 28-27 39z" fill="url(#grn)"/>
  <path d="M60 50v42" stroke="#fff" stroke-opacity=".55" stroke-width="3"/>
  <path d="M60 62l-11-8M60 74l11-8M60 86l-11-8" stroke="#fff" stroke-opacity=".45" stroke-width="2.6" stroke-linecap="round"/>
  <path d="M40 46c4-10 11-15 20-15" stroke="#fff" stroke-opacity=".5" stroke-width="3" fill="none" stroke-linecap="round"/>
  ${spec("baraka", 48, 40, 7, 5, .45)}
  ${gloss("baraka", "M33 57c0-12 10-21 21-21 4 0 6 2 6 2s2-2 6-2c11 0 21 9 21 21 0 14-8 28-27 39-19-11-27-25-27-39z")}
`, "baraka");

A.lamp = wrap(`${common("lamp")}
  <defs>${lin("brass", [[0, "#ffe9a3"], [.35, "#d9a521"], [.6, "#8a5a06"], [1, "#f4cf6a"]], .3, 1)}
  ${rad("glow", [[0, "#fff9c4", .95], [.6, "#ffd54f", .45], [1, "#ffb300", 0]])}</defs>
  <ellipse cx="60" cy="52" rx="26" ry="26" fill="url(#glow)"/>
  <path d="M40 44h40l-6 36H46z" fill="url(#brass)"/>
  <path d="M40 44h40l-4-9H44z" fill="#f4cf6a"/>
  <path d="M46 50h28l-2 10H48z" fill="#fff8d0" opacity=".65"/>
  <rect x="53" y="18" width="14" height="18" rx="5" fill="#f4cf6a"/>
  <rect x="56" y="22" width="8" height="10" rx="3" fill="#8a5a06" opacity=".6"/>
  <path d="M46 80h28v8H46z" fill="url(#brass)"/>
  <path d="M60 88v8" stroke="#d9a521" stroke-width="4" stroke-linecap="round"/>
  ${spec("lamp", 52, 30, 5, 6, .5)}
  ${gloss("lamp", "M40 44h40l-6 36H46z")}
`, "lamp");

A.star = wrap(`${common("star")}
  <defs>${rad("st", [[0, "#fffde7"], [.35, "#ffe066"], [.72, "#ffb300"], [1, "#c47f00"]], .34, .26, .85)}</defs>
  <path d="M60 10l14 30 33 4.5-24 23.5 6.5 33-29.5-16.5L30.5 101l6.5-33L13 44.5 46 40z" fill="url(#st)"/>
  <path d="M60 24l9 20 22 3-16 15.5 4.5 22-19.5-11-19.5 11 4.5-22L29 47l22-3z" fill="#fff8d0" opacity=".55"/>
  <path d="M60 24l9 20-9 4-9-4z" fill="#fff" opacity=".7"/>
  ${spec("star", 56, 30, 5, 5, .85)}
  ${gloss("star", "M60 10l14 30 33 4.5-24 23.5 6.5 33-29.5-16.5L30.5 101l6.5-33L13 44.5 46 40z")}
`, "star");

A.moon = wrap(`${common("moon")}
  <defs>${rad("mn", [[0, "#fffde7"], [.4, "#ffe082"], [.75, "#f9a825"], [1, "#b06f00"]], .32, .26, .9)}</defs>
  <path d="M76 14a44 44 0 100 84 36 36 0 010-84z" fill="url(#mn)"/>
  <path d="M82 24a35 35 0 000 64 41 41 0 010-64z" fill="#fffde7" opacity=".4"/>
  <path d="M78 20a40 40 0 010 72" stroke="#fff" stroke-opacity=".6" stroke-width="2.4" fill="none"/>
  ${spec("moon", 74, 34, 5, 9, .6)}
  ${gloss("moon", "M76 14a44 44 0 100 84 36 36 0 010-84z")}
`, "moon");

/* ---------- premium ---------- */
A.jet = wrap(`${common("jet")}
  <defs>${lin("alu", [[0, "#ffffff"], [.35, "#e3e9ee"], [.68, "#a7b4c0"], [1, "#6a7885"]], .2, 1)}
  ${lin("blue", [[0, "#7ec8ff"], [1, "#0b5a9e"]], .2, 1)}</defs>
  <path d="M12 68l74-28 20 9-32 19 6 21-11 4-15-17-23 8-4-11 21-12-36 7z" fill="url(#alu)"/>
  <path d="M88 40l16 6-28 17z" fill="url(#blue)"/>
  <path d="M20 64l62-23" stroke="#fff" stroke-opacity=".6" stroke-width="2" stroke-linecap="round"/>
  <circle cx="44" cy="63" r="2.6" fill="#7ec8ff"/><circle cx="58" cy="57" r="2.6" fill="#7ec8ff"/><circle cx="72" cy="51" r="2.6" fill="#7ec8ff"/>
  <path d="M30 76l10 4" stroke="#6a7885" stroke-width="2" stroke-linecap="round"/>
  ${spec("jet", 40, 60, 12, 4, .35)}
  ${gloss("jet", "M12 68l74-28 20 9-32 19 6 21-11 4-15-17-23 8-4-11 21-12-36 7z")}
`, "jet");

A.yacht = wrap(`${common("yacht")}
  <defs>${lin("hull", [[0, "#ffffff"], [.55, "#e6edf2"], [1, "#9fb0bd"]], 0, 1)}
  ${lin("sail", [[0, "#ffffff"], [.6, "#dff3ff"], [1, "#8fc7e6"]], .2, 1)}
  ${lin("sea", [[0, "#4dd0e1"], [1, "#0d6f8a"]], .2, 1)}</defs>
  <path d="M12 96c9 7 18 7 27 0s18-7 27 0 18 7 27 0" stroke="url(#sea)" stroke-width="4.5" fill="none" stroke-linecap="round"/>
  <path d="M18 76h84l-12 17H30z" fill="url(#hull)"/>
  <path d="M18 76h84l-3 5H21z" fill="#7c8b98" opacity=".5"/>
  <rect x="47" y="30" width="5" height="46" fill="#b0bec5"/>
  <path d="M52 32l28 44H52z" fill="url(#sail)"/>
  <path d="M47 38L28 76h19z" fill="#eaf7ff" opacity=".92"/>
  <path d="M52 32l28 44" stroke="#fff" stroke-opacity=".7" stroke-width="1.8"/>
  ${spec("yacht", 40, 52, 6, 12, .4)}
  ${gloss("yacht", "M18 76h84l-12 17H30z")}
`, "yacht");

A.castle = wrap(`${common("castle")}
  <defs>${lin("stone", [[0, "#f2f5f7"], [.45, "#c6d0d8"], [.75, "#8c9aa6"], [1, "#5c6873"]], .25, 1)}
  ${rad("win", [[0, "#fff3b0"], [.6, "#ffca28"], [1, "#e08b00"]])}</defs>
  <rect x="26" y="50" width="68" height="50" rx="3" fill="url(#stone)"/>
  <g stroke="#7c8b98" stroke-opacity=".4" stroke-width="1.2"><path d="M26 62h68M26 74h68M26 86h68M40 50v50M60 50v50M80 50v50"/></g>
  <rect x="18" y="38" width="18" height="24" fill="url(#stone)"/><rect x="84" y="38" width="18" height="24" fill="url(#stone)"/>
  <path d="M16 38l11-17 11 17z" fill="#9fb0bd"/><path d="M82 38l11-17 11 17z" fill="#9fb0bd"/>
  <rect x="52" y="26" width="16" height="26" fill="url(#stone)"/><path d="M50 26l10-15 10 15z" fill="#9fb0bd"/>
  <path d="M54 100V74a6 6 0 0112 0v26z" fill="#5d4037"/>
  <rect x="34" y="58" width="9" height="12" rx="4" fill="url(#win)"/>
  <rect x="77" y="58" width="9" height="12" rx="4" fill="url(#win)"/>
  <rect x="57" y="34" width="6" height="9" rx="3" fill="url(#win)"/>
  <path d="M60 11v-5" stroke="#ffd54f" stroke-width="2"/>
  <path d="M60 6l9 3-9 3z" fill="#ffd54f"/>
  ${spec("castle", 40, 56, 10, 4, .35)}
  ${gloss("castle", "M26 50h68v50H26z")}
`, "castle");

A.car = wrap(`${common("car")}
  <defs>${lin("paint", [[0, "#ff8a80"], [.35, "#e53935"], [.7, "#a31515"], [1, "#6b0c0c"]], .25, 1)}
  ${lin("glassc", [[0, "#e8f7ff"], [.6, "#a9d8ef"], [1, "#5f9cbb"]], .2, 1)}
  ${lin("tyre", [[0, "#4a4a4a"], [1, "#0d0d0d"]], .3, 1)}</defs>
  <path d="M16 78l7-21c2-6 7-9 13-9h48c6 0 11 3 13 9l7 21z" fill="url(#paint)"/>
  <path d="M33 50l7-13h40l7 13z" fill="url(#glassc)"/>
  <path d="M53 37h13v13H50z" fill="#cfeaf7" opacity=".5"/>
  <path d="M16 78l7-21c2-6 7-9 13-9h2L30 78z" fill="#fff" opacity=".18"/>
  <rect x="12" y="74" width="96" height="14" rx="7" fill="#b71c1c"/>
  <rect x="12" y="74" width="96" height="4" rx="2" fill="#ff8a80" opacity=".6"/>
  <circle cx="35" cy="92" r="10.5" fill="url(#tyre)"/><circle cx="35" cy="92" r="4.5" fill="#b0bec5"/>
  <circle cx="85" cy="92" r="10.5" fill="url(#tyre)"/><circle cx="85" cy="92" r="4.5" fill="#b0bec5"/>
  <rect x="78" y="60" width="10" height="5" rx="2.5" fill="#fff59d"/>
  ${spec("car", 40, 60, 12, 5, .4)}
  ${gloss("car", "M16 78l7-21c2-6 7-9 13-9h48c6 0 11 3 13 9l7 21z")}
`, "car");

export const GIFT_ART = A;
export function giftArt(id) {
  return A[id] || wrap(`${common("x")}<circle cx="60" cy="60" r="34" fill="#7e57c2"/>`, "x");
}

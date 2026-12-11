/* How-to-serve drawings: original SVG pictures of how to cut and serve each food at each age.
   Stages follow Australian guidance: NHMRC Infant Feeding Guidelines and ASCIA (smooth and mashed
   from around 6 months, lumpy and finger foods by 8–9 months, chopped family food by 12 months),
   plus Raising Children Network / NSW Health choking advice: cook, grate or mash hard fruit and veg,
   peel and quarter small round foods, take out stones, pips and bones, no whole nuts (ASCIA: under 5).
   Drawings use soft shading, plates and bowls so the size and texture read like real food. */
(function () {
  const dark = (hex, f = 0.62) => { const n = parseInt(hex.slice(1), 16); const c = s => Math.round(((n >> s) & 255) * f); return `rgb(${c(16)},${c(8)},${c(0)})`; };
  const light = (hex, f = 0.45) => { const n = parseInt(hex.slice(1), 16); const c = s => { const v = (n >> s) & 255; return Math.round(v + (255 - v) * f); }; return `rgb(${c(16)},${c(8)},${c(0)})`; };
  // seeded wobble so drawings look hand-made but stay the same every time
  const rnd = seed => () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  let uid = 0;
  // Per-drawing gradients: l = lit from above, r = rounded (lit top left), f = food surface in a bowl.
  const defs = (u, c) => `<defs>
    <linearGradient id="${u}l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${light(c, .5)}"/><stop offset=".45" stop-color="${c}"/><stop offset="1" stop-color="${dark(c, .78)}"/></linearGradient>
    <radialGradient id="${u}r" cx=".36" cy=".3" r=".85"><stop offset="0" stop-color="${light(c, .6)}"/><stop offset=".5" stop-color="${c}"/><stop offset="1" stop-color="${dark(c, .72)}"/></radialGradient>
    <radialGradient id="${u}f" cx=".45" cy=".3" r=".8"><stop offset="0" stop-color="${light(c, .35)}"/><stop offset=".7" stop-color="${c}"/><stop offset="1" stop-color="${dark(c, .82)}"/></radialGradient>
    <linearGradient id="${u}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#dfe5ec"/></linearGradient>
    <linearGradient id="${u}m" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f1f5f9"/><stop offset=".6" stop-color="#b6c2d1"/><stop offset="1" stop-color="#8090a6"/></linearGradient>
    <filter id="${u}s" x="-20%" y="-20%" width="140%" height="160%"><feDropShadow dx="0" dy="1.4" stdDeviation="1.1" flood-color="#0f172a" flood-opacity=".28"/></filter>
    <marker id="${u}a" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0 L10 5 L0 10z" fill="#64748b"/></marker></defs>`;
  const cap = (t, y = 79) => `<text x="60" y="${y}" font-size="8" text-anchor="middle" fill="#64748b" font-weight="700">${t}</text>`;
  const plate = u => `<ellipse cx="60" cy="54" rx="55" ry="16" fill="#0f172a" opacity=".07"/><ellipse cx="60" cy="51" rx="55" ry="16" fill="url(#${u}b)" stroke="#d3dae3"/><ellipse cx="60" cy="51" rx="43" ry="11" fill="#f8fafc" stroke="#e6ebf1"/>`;
  const bowl = (u, inner) => `<ellipse cx="60" cy="72" rx="36" ry="5" fill="#0f172a" opacity=".08"/>
    <path d="M16 40 Q19 71 60 71 Q101 71 104 40" fill="url(#${u}b)" stroke="#c4ccd7" stroke-width="1.5"/>
    <ellipse cx="60" cy="40" rx="44" ry="12" fill="#eef2f6" stroke="#c4ccd7" stroke-width="1.5"/>${inner}
    <path d="M24 46 Q30 52 44 54" stroke="#fff" stroke-width="2" fill="none" opacity=".0"/><path d="M22 52 Q34 66 58 67" stroke="#fff" stroke-width="2.5" fill="none" opacity=".8" stroke-linecap="round"/>`;
  const food = u => `<ellipse cx="60" cy="41" rx="39" ry="9.5" fill="url(#${u}f)"/>`;
  // a small cube seen from slightly above: front, lit top, shaded side
  const cube = (x, y, w, h, c, a) => `<g transform="rotate(${a} ${x + w / 2} ${y + h / 2})"><path d="M${x} ${y + 2} l2.5 -2.5 h${w} l-2.5 2.5z" fill="${light(c, .45)}"/><path d="M${x + w} ${y + 2} l2.5 -2.5 v${h} l-2.5 2.5z" fill="${dark(c, .75)}"/><rect x="${x}" y="${y + 2}" width="${w}" height="${h}" rx="${Math.min(w, h) / 4}" fill="${c}" stroke="${dark(c, .7)}" stroke-width=".6"/></g>`;
  const S = {
    strip: (c, u) => plate(u) + `<g transform="rotate(-12 60 46)" filter="url(#${u}s)"><rect x="22" y="38" width="76" height="15" rx="7" fill="url(#${u}l)" stroke="${dark(c, .7)}" stroke-width="1"/>
      <path d="M30 41.5 h52" stroke="${light(c, .65)}" stroke-width="2.4" stroke-linecap="round" opacity=".85"/><path d="M36 48 h14 M58 47 h18 M84 49 h6" stroke="${dark(c, .8)}" stroke-width=".9" stroke-linecap="round" opacity=".45"/></g>
      ${cap('about adult finger size')}`,
    spear: (c, u) => plate(u) + `<g filter="url(#${u}s)"><path d="M16 52 Q40 26 102 31 Q96 45 60 55 Q34 62 16 52Z" fill="url(#${u}l)" stroke="${dark(c, .7)}" stroke-width="1"/>
      <path d="M17 52 Q34 61 60 55 Q96 45 102 31" fill="none" stroke="${dark(c, .55)}" stroke-width="2.6" opacity=".55"/><path d="M28 47 Q50 35 88 33" stroke="${light(c, .7)}" stroke-width="2.6" fill="none" stroke-linecap="round" opacity=".8"/></g>
      ${cap('big enough to hold in a fist')}`,
    banana: (c, u) => plate(u) + `<g filter="url(#${u}s)"><path d="M26 42 Q56 28 94 36 Q101 38 98 43 Q60 38 30 52 Q22 50 26 42Z" fill="#fbf0c9" stroke="#d6c38a" stroke-width="1"/>
      <path d="M34 42 Q60 33 90 38" stroke="#fffbea" stroke-width="2.4" fill="none" stroke-linecap="round"/><circle cx="95" cy="40" r="2" fill="#a68b4a" opacity=".6"/>
      <path d="M14 56 Q20 44 34 41 L40 50 Q28 54 22 62Z" fill="url(#${u}l)" stroke="${dark(c, .65)}" stroke-width="1"/><path d="M34 41 Q30 30 22 28 Q30 40 26 47Z" fill="${c}" stroke="${dark(c, .65)}" stroke-width="1"/><path d="M38 47 Q48 52 50 60 Q42 54 34 54Z" fill="${dark(c, .9)}" stroke="${dark(c, .65)}" stroke-width="1"/><path d="M14 56 l-4 3" stroke="#5b4a2a" stroke-width="3" stroke-linecap="round"/></g>
      ${cap('peel left on the end as a handle')}`,
    segment: (c, u) => plate(u) + `<g filter="url(#${u}s)"><path d="M24 50 Q58 22 96 48 Q60 60 24 50Z" fill="url(#${u}r)" stroke="${dark(c, .7)}" stroke-width="1"/>
      ${[34, 44, 54, 64, 74, 84].map(x => `<path d="M${x} ${48 - (x > 40 && x < 82 ? 6 : 2)} q2 4 1 7" stroke="${light(c, .55)}" stroke-width="1.6" fill="none" stroke-linecap="round" opacity=".8"/>`).join('')}
      <path d="M28 49 Q58 28 92 47" stroke="${light(c, .7)}" stroke-width="1.4" fill="none" opacity=".7"/></g>
      ${cap('membrane and pips out')}`,
    mash: (c, u) => { const r = rnd(17); let s = ''; for (let i = 0; i < 9; i++) { const x = 30 + r() * 60, y = 36 + r() * 8; s += `<ellipse cx="${x}" cy="${y}" rx="${4 + r() * 3}" ry="${2 + r() * 1.5}" fill="url(#${u}r)" opacity=".9"/>`; }
      return bowl(u, food(u) + `<path d="M28 41 q8 -9 16 -3 q6 -8 14 -2 q8 -7 15 0 q8 -8 15 -1 q6 -4 10 5" fill="url(#${u}f)" stroke="${dark(c, .8)}" stroke-width=".8"/>` + s + `<circle cx="47" cy="40" r="1.2" fill="${dark(c, .7)}"/><circle cx="71" cy="42" r="1.1" fill="${dark(c, .7)}"/>`) + cap('soft mash, a few soft lumps'); },
    puree: (c, u) => bowl(u, food(u) + `<path d="M40 41 q10 -5 20 0 t20 0" stroke="${light(c, .55)}" stroke-width="2" fill="none" stroke-linecap="round"/><ellipse cx="50" cy="38.5" rx="9" ry="2" fill="#fff" opacity=".45"/>`) + cap('smooth and runny'),
    spoon: (c, u) => `<ellipse cx="62" cy="62" rx="44" ry="5" fill="#0f172a" opacity=".07"/><g filter="url(#${u}s)"><path d="M10 60 L62 44" stroke="url(#${u}m)" stroke-width="7" stroke-linecap="round"/>
      <ellipse cx="84" cy="38" rx="25" ry="14" fill="url(#${u}m)" stroke="#8090a6" stroke-width="1" transform="rotate(-16 84 38)"/>
      <path d="M66 40 Q70 26 86 27 Q102 26 103 36 Q100 46 84 47 Q70 48 66 40Z" fill="url(#${u}r)" stroke="${dark(c, .75)}" stroke-width=".8"/><ellipse cx="80" cy="32" rx="6" ry="2" fill="#fff" opacity=".4" transform="rotate(-10 80 32)"/></g>
      ${cap('preloaded spoon he can hold')}`,
    stir: (c, u) => bowl(u, `<ellipse cx="60" cy="41" rx="39" ry="9.5" fill="#f7f3ea"/><ellipse cx="54" cy="39" rx="22" ry="4" fill="#fff" opacity=".6"/><path d="M38 42 q8 -7 18 -2 q10 5 16 -1 q5 -4 10 1" stroke="${c}" stroke-width="3.6" fill="none" stroke-linecap="round" opacity=".9"/><path d="M40 41 q8 -6 16 -2" stroke="${light(c, .5)}" stroke-width="1.2" fill="none" stroke-linecap="round"/>`) + cap('thin, smooth, stirred through', 12),
    spread: (c, u) => { const r = rnd(19); let p = ''; for (let i = 0; i < 14; i++) p += `<ellipse cx="${24 + r() * 74}" cy="${41 + r() * 13}" rx="${.8 + r()}" ry=".7" fill="#c9974f" opacity=".7"/>`;
      return plate(u) + `<g transform="rotate(-10 60 47)" filter="url(#${u}s)"><rect x="18" y="37" width="84" height="21" rx="4" fill="#b8742d"/><rect x="21" y="39.5" width="78" height="16" rx="3" fill="#f0d49a"/>${p}
      <path d="M25 42 q6 -2 12 0 t12 0 t12 0 t12 0 t12 0 t8 0 v9 q-6 3 -12 0 t-12 0 t-12 0 t-12 0 t-12 0 t-8 0Z" fill="url(#${u}l)" opacity=".92"/><path d="M30 44 h30" stroke="#fff" stroke-width="1.2" opacity=".45" stroke-linecap="round"/></g>
      ${cap('thin layer on a toast finger')}`; },
    grated: (c, u) => { const r = rnd(7); let s = ''; const cols = [dark(c, .8), c, light(c, .3), c, light(c, .45)];
      for (let i = 0; i < 46; i++) { const k = i / 46, x = 60 + (r() + r() - 1) * 34 * (1.1 - k * .4), y = 50 + (r() + r() - 1) * 9 - k * 7, a = -50 + r() * 100;
        s += `<path d="M${x - 6} ${y} q6 ${-1 + r() * 2} 12 0" stroke="${cols[Math.floor(k * 5)]}" stroke-width="2.4" fill="none" stroke-linecap="round" transform="rotate(${a} ${x} ${y})"/>`; }
      return plate(u) + `<g filter="url(#${u}s)">${s}</g>` + cap('finely grated'); },
    shred: (c, u) => { const r = rnd(3); let s = ''; for (let i = 0; i < 22; i++) { const x = 26 + r() * 54, y = 40 + r() * 16; s += `<path d="M${x} ${y} q6 ${-3 + r() * 6} 12 ${-1 + r() * 2} t12 ${-2 + r() * 4}" stroke="${i % 3 ? light(c, .15) : dark(c, .8)}" stroke-width="${2 + r() * 1.4}" fill="none" stroke-linecap="round"/>`; }
      return plate(u) + `<g filter="url(#${u}s)">${s}</g>` + cap('finely shredded'); },
    flake: (c, u) => { const r = rnd(5); let s = ''; for (let i = 0; i < 9; i++) { const x = 28 + r() * 58, y = 38 + r() * 14, a = r() * 90;
        s += `<g transform="rotate(${a} ${x + 7} ${y + 3})"><path d="M${x} ${y} q6 -5 13 -2 q4 4 0 10 q-7 3 -13 0 q-3 -4 0 -8z" fill="url(#${u}r)" stroke="${dark(c, .75)}" stroke-width=".8"/><path d="M${x + 3} ${y + 1} q4 2 4 6 M${x + 8} ${y - 1} q3 3 2 7" stroke="${light(c, .6)}" stroke-width="1" fill="none"/></g>`; }
      return plate(u) + `<g filter="url(#${u}s)">${s}</g>` + cap('flaked, every bone out'); },
    pea: (c, u) => { const r = rnd(11); let s = ''; for (let i = 0; i < 13; i++) s += cube(28 + r() * 60, 40 + r() * 12, 6, 6, c, -20 + r() * 40);
      return plate(u) + `<g filter="url(#${u}s)">${s}</g><circle cx="104" cy="16" r="4" fill="url(#${u}pe)"/><defs><radialGradient id="${u}pe" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#d9f99d"/><stop offset=".6" stop-color="#65a30d"/><stop offset="1" stop-color="#3f6212"/></radialGradient></defs>
      <text x="96" y="19" font-size="7.5" text-anchor="end" fill="#64748b" font-weight="700">pea size</text>` + cap('small pieces to pick up'); },
    bite: (c, u) => { const r = rnd(13); let s = ''; for (let i = 0; i < 6; i++) s += cube(30 + (i % 3) * 22 + r() * 5, 36 + Math.floor(i / 3) * 12 + r() * 3, 11, 9, c, -15 + r() * 30);
      return plate(u) + `<g filter="url(#${u}s)">${s}</g>` + cap('small soft pieces'); },
    quarter: (c, u) => { const cx = 84, cy = 38, r = 16, g = 3.2;
      let s = `<g filter="url(#${u}s)"><ellipse cx="24" cy="38" rx="13" ry="16" fill="url(#${u}r)" stroke="${dark(c, .7)}" stroke-width="1"/><ellipse cx="19" cy="31" rx="3" ry="5" fill="#fff" opacity=".55"/></g><path d="M42 38 h10" stroke="#64748b" stroke-width="2" marker-end="url(#${u}a)"/><g filter="url(#${u}s)">`;
      [[1, -1], [1, 1], [-1, 1], [-1, -1]].forEach(([dx, dy]) => { const ox = cx + dx * g, oy = cy + dy * g, sw = dx * dy > 0 ? 1 : 0;
        s += `<path d="M${ox} ${oy} L${ox + dx * r} ${oy} A${r} ${r} 0 0 ${sw} ${ox} ${oy + dy * r} Z" fill="${dark(c, .85)}" stroke="${dark(c, .7)}" stroke-width="1" stroke-linejoin="round"/><path d="M${ox + dx * 1.5} ${oy + dy * 1.5} L${ox + dx * (r - 2.5)} ${oy + dy * 1.5} A${r - 4} ${r - 4} 0 0 ${sw} ${ox + dx * 1.5} ${oy + dy * (r - 2.5)} Z" fill="${light(c, .5)}"/><ellipse cx="${ox + dx * 4}" cy="${oy + dy * 4}" rx="1.3" ry="2" fill="${light(c, .2)}" opacity=".7"/>`; });
      return s + `</g>` + cap('quartered lengthways'); },
    flat: (c, u) => { const r = rnd(31); let s = ''; [[36, 45], [60, 41], [84, 46], [47, 56], [73, 57]].forEach(([x, y]) => { const w = 10 + r() * 2, h = 5.5 + r();
        s += `<path d="M${x - w} ${y} q1 -${h} ${w * .9} -${h} q${w * 1.1} 0 ${w * 1.1} ${h} q-1 ${h} -${w} ${h} q-${w} 0 -${w} -${h}z" fill="url(#${u}r)" stroke="${dark(c, .7)}" stroke-width=".9"/>
        <path d="M${x - 4} ${y} l3 -1.5 l2 2 l3 -2 M${x - 1} ${y + .5} l1 2.5" stroke="${light(c, .55)}" stroke-width="1.4" fill="none" stroke-linecap="round"/><ellipse cx="${x - w / 2}" cy="${y - h / 2}" rx="2.4" ry="1" fill="#fff" opacity=".4"/>`; });
      return plate(u) + `<g filter="url(#${u}s)">${s}</g>` + cap('squashed flat'); },
    floret: (c, u) => { const r = rnd(23); let s = ''; for (let i = 0; i < 26; i++) { const a = r() * Math.PI, d = r() * 14; s += `<circle cx="${60 + Math.cos(a) * d * 1.5}" cy="${30 - Math.sin(a) * d * .9 + 4}" r="${4.5 + r() * 2.5}" fill="url(#${u}r)" stroke="${dark(c, .7)}" stroke-width=".6"/>`; }
      return plate(u) + `<g filter="url(#${u}s)"><path d="M53 62 Q55 46 52 36 L68 36 Q65 46 67 62 Q60 65 53 62Z" fill="${light(c, .45)}" stroke="${dark(c, .7)}" stroke-width="1"/><path d="M57 60 Q58 48 56 38" stroke="${light(c, .7)}" stroke-width="1.6" fill="none"/>${s}</g>` + cap('big floret, stalk as a handle'); },
    log: (c, u) => { const r = rnd(29); let t = ''; for (let i = 0; i < 40; i++) t += `<circle cx="${27 + r() * 66}" cy="${40 + r() * 11}" r="${.5 + r() * .8}" fill="${i % 2 ? dark(c, .75) : light(c, .35)}" opacity=".8"/>`;
      return plate(u) + `<g transform="rotate(-8 60 46)" filter="url(#${u}s)"><rect x="22" y="37" width="76" height="18" rx="9" fill="url(#${u}l)" stroke="${dark(c, .7)}" stroke-width="1"/>${t}</g>` + cap('soft mince log, finger size'); },
  };
  S.cob = S.bite; // retired: corn on the cob is not advised for babies (whole kernels come off)
  const svg = (shape, colour) => { const u = 'sv' + (++uid); return `<svg viewBox="0 0 120 82" role="img" aria-label="${shape}">${defs(u, colour)}${(S[shape] || S.bite)(colour, u)}</svg>`; };

  // Colour of each food (anything missing falls back to its group colour).
  const COL = {
    Pumpkin: '#f59e0b', 'Butternut squash': '#f59e0b', 'Sweet potato': '#ea7a2c', Carrot: '#f97316', Parsnip: '#e7d9b0', Potato: '#f1dfa6', Beetroot: '#9f1d4f',
    Broccoli: '#4d9a3a', Cauliflower: '#efe8d4', Zucchini: '#6aa84f', Cucumber: '#8bc34a', Spinach: '#2f7d32', Kale: '#2e6b30', Cabbage: '#9ccc65', Capsicum: '#e53935',
    Corn: '#facc15', Peas: '#7cb342', 'Green beans': '#6aa84f', Asparagus: '#7cb342', Eggplant: '#6d3a7d', Mushroom: '#c8b39a', Onion: '#f1e4c8', Leek: '#c5e1a5', Celery: '#a5d66b',
    Apple: '#f6e3a1', Pear: '#e8e1a0', Banana: '#fbe38e', Avocado: '#9ccc65', Mango: '#fbbf24', Blueberry: '#4f5fa8', 'Grape (quartered)': '#9ccc65', Cherry: '#b91c1c', Strawberry: '#ef4444', Raspberry: '#e11d48',
    Kiwi: '#8bc34a', Peach: '#fdba74', Nectarine: '#fb923c', Apricot: '#fdba74', Plum: '#7e2a5a', Prune: '#4a2c2a', Orange: '#fb923c', Mandarin: '#fb923c', Rockmelon: '#fdba74', Honeydew: '#d9f99d', Blackberry: '#3b1f3f', Fig: '#7e3a6a', Lychee: '#f5f5f4', Passionfruit: '#facc15', Persimmon: '#fb923c', 'Brussels sprouts': '#6aa84f', 'Snow peas': '#7cb342', 'Bok choy': '#9ccc65', Silverbeet: '#2f7d32', Noodles: '#f3d27a', Kangaroo: '#7a3b2e', Veal: '#c98b6b', Flathead: '#f5efe6', Whiting: '#f5efe6', Mussels: '#f3a76c', Squid: '#f5efe6', 'Baked beans': '#e2733b', Hummus: '#e3c07b', Feta: '#fbfaf5', Parmesan: '#fde68a', Custard: '#fde68a', "Cow's milk (in food)": '#fbfaf5', 'Macadamia (ground)': '#e7d7b5', 'Mixed nut butter': '#a86f3c', 'Sunflower seed butter': '#8b7355', 'Almond meal': '#e8d4b0', 'Brazil nut (ground)': '#c9a77c', Swede: '#f4d9a0', Turnip: '#f1ece0', 'Custard apple': '#f7f2e4', Feijoa: '#e9edc9', Guava: '#f9a8b8', Buckwheat: '#b08a5e', Semolina: '#f3e3b0', Duck: '#b5654a', Mackerel: '#c9b9a6', Scallops: '#f5ead8', 'Split peas': '#d4c04a', Tempeh: '#d8c08f', 'Pecan (ground)': '#8a5a3b', 'Pistachio (ground)': '#9ccc65', 'Pumpkin seeds (ground)': '#4d7c0f', Watermelon: '#f43f5e',
    Pineapple: '#fde047', Papaya: '#fb923c', 'Dragon fruit': '#f5f5f4', Coconut: '#f5f5f4', Tomato: '#ef4444',
    'Baby rice cereal': '#f5f0e1', Rice: '#f5f0e1', 'Oats / porridge': '#e7d7b5', 'Bread / toast': '#e9c27a', Pasta: '#f3d27a', Couscous: '#f3d27a', Quinoa: '#e7d7b5', Barley: '#d6c49a', Millet: '#f0d98c', Polenta: '#facc15', 'Weet-Bix': '#c89b5a',
    Chicken: '#efd6a8', Turkey: '#efd6a8', Beef: '#8d5a3b', Lamb: '#9b6248', Pork: '#e8c3a6', Liver: '#6b2d2d',
    Salmon: '#fb8c69', Trout: '#f9a27f', Barramundi: '#f5efe6', Snapper: '#f5efe6', Cod: '#f5efe6', Tuna: '#d7a58a', Sardines: '#b7a99a', Prawns: '#fb8c69', Crab: '#f5e6dc',
    Lentils: '#d9822b', Chickpeas: '#e3c07b', 'Black beans': '#3b3030', 'Kidney beans': '#8b2c2c', 'Butter beans': '#efe6c8', 'Cannellini beans': '#f3eee0', Edamame: '#8bc34a', Tofu: '#f7f3e3', 'Peanut butter': '#c68642',
    Yoghurt: '#fbfaf5', Cheddar: '#fcd34d', Mozzarella: '#fbfaf5', Ricotta: '#fbfaf5', 'Cottage cheese': '#fbfaf5', 'Cream cheese': '#fbfaf5', 'Goat cheese': '#fbfaf5', Butter: '#fde68a', Egg: '#facc15',
    'Almond butter': '#b07d4b', 'Cashew butter': '#d7b98e', 'Hazelnut (ground)': '#a0703c', 'Walnut (ground)': '#9a7148', 'Sesame / tahini': '#d8c08f', 'Chia seeds': '#6b7280',
  };
  const st = (a, b, c) => [[6, ...a], [9, ...b], [12, ...c]];
  const SOFT_FRUIT = st(['spear', 'Ripe and soft, peeled, stone and seeds out, as a wedge or spear'], ['pea', 'Small soft pieces, peeled'], ['bite', 'Soft pieces, cut small']);
  const ROOT = st(['mash', 'Mashed, or a soft roasted wedge he can hold'], ['pea', 'Soft cooked, pea-sized pieces'], ['bite', 'Soft cooked pieces, cut small']);
  const GREEN = st(['strip', 'Steamed until soft, finger-length strips'], ['pea', 'Soft pea-sized pieces'], ['bite', 'Soft pieces, cut small']);
  const LEAFY = st(['stir', 'Cooked, chopped fine and stirred into food'], ['stir', 'Cooked and chopped fine, mixed into meals'], ['bite', 'Cooked and chopped, in family meals']);
  const GRAINY = st(['spoon', 'Soft and moist on a preloaded spoon'], ['spoon', 'Thicker, with some texture'], ['spoon', 'As the family eats it']);
  const BEANY = st(['mash', 'Well cooked, mashed or blended'], ['flat', 'Soft and squashed flat'], ['flat', 'Squashed or halved (whole beans are a choking risk)']);
  const FISH = st(['flake', 'Cooked, flaked, all bones out'], ['flake', 'Flaked pieces he can pick up'], ['flake', 'Flaked into meals, bones out']);
  const RED = st(['log', 'Mince in a soft log or patty, or slow-cooked meat that falls apart'], ['shred', 'Finely shredded or soft mince'], ['bite', 'Tender pieces cut small, or mince. No bones or gristle']);
  const NUTB = st(['stir', 'Smooth, thinned and stirred into yoghurt or porridge'], ['spread', 'Smooth, thinly spread on a toast finger'], ['spread', 'Thin spread. No whole nuts until 5']);
  const GROUP = { veg: GREEN, fruit: SOFT_FRUIT, grain: GRAINY, meat: RED, sea: FISH, beans: BEANY, dairy: st(['spoon', 'Plain and full-fat, on a spoon'], ['spoon', 'On a spoon or as a dip'], ['spoon', 'As the family eats it']), nuts: NUTB };
  const FOOD = {
    Pumpkin: ROOT, Swede: ROOT, Turnip: ROOT, 'Sweet potato': ROOT, 'Butternut squash': ROOT, Potato: ROOT, Parsnip: ROOT, Beetroot: ROOT,
    Carrot: st(['strip', 'Steamed or roasted until soft enough to squash, finger-length'], ['pea', 'Soft cooked pieces, or grated'], ['grated', 'Grated raw, or soft cooked pieces (no raw sticks until 3)']),
    Celery: st(['stir', 'Cooked soft, chopped fine into meals'], ['stir', 'Cooked soft and chopped'], ['grated', 'Cooked soft, or finely grated. Raw celery is stringy: wait until 3']),
    Capsicum: st(['strip', 'Roasted until soft, skin off, finger-length strips'], ['pea', 'Soft roasted small pieces'], ['bite', 'Soft cooked pieces (raw thin strips from 3)']),
    Broccoli: st(['floret', 'Large steamed floret, stalk as a handle'], ['pea', 'Soft florets in small pieces'], ['bite', 'Small soft florets']), Cauliflower: st(['floret', 'Large steamed floret, stalk as a handle'], ['pea', 'Soft florets in small pieces'], ['bite', 'Small soft florets']),
    Corn: st(['mash', 'Blended or mashed kernels'], ['mash', 'Mashed kernels mixed into food'], ['flat', 'Kernels squashed or mashed into food (whole kernels and the cob can choke)']),
    Peas: st(['mash', 'Mashed or blended'], ['flat', 'Each pea squashed flat'], ['flat', 'Squashed, mixed through meals']), 'Green beans': GREEN, Asparagus: GREEN,
    Spinach: LEAFY, Kale: LEAFY, Cabbage: LEAFY, Onion: LEAFY, Leek: LEAFY,
    Cucumber: st(['strip', 'Peeled, seeds out, a long strip to gnaw, or grated'], ['grated', 'Grated, or a long peeled strip'], ['grated', 'Grated, or thin peeled slices']),
    Apple: st(['grated', 'Grated, or cooked soft wedges'], ['grated', 'Grated, or soft cooked pieces'], ['grated', 'Grated, or cooked soft slices (no raw slices or chunks until 3)']),
    Pear: st(['grated', 'Ripe and soft as a wedge, or grated if firm'], ['pea', 'Soft ripe pieces'], ['bite', 'Soft ripe bite-sized pieces']),
    Banana: st(['banana', 'Half a banana, peel left on the end as a handle'], ['pea', 'Small soft pieces'], ['bite', 'Soft pieces, cut small']),
    Avocado: st(['spear', 'Ripe wedge (roll in ground oats for grip)'], ['pea', 'Small soft cubes'], ['bite', 'Soft pieces, cut small']),
    Mango: st(['spear', 'Ripe, peeled spears, stone out'], ['pea', 'Small soft pieces'], ['bite', 'Soft pieces, cut small']),
    'Grape (quartered)': st(['quarter', 'Peeled and quartered lengthways'], ['quarter', 'Peeled and quartered lengthways'], ['quarter', 'Quartered lengthways, peeled if the skin is tough']),
    Cherry: st(['quarter', 'Stone out, quartered'], ['quarter', 'Stone out, quartered'], ['quarter', 'Stone out, quartered until 5']),
    Tomato: st(['quarter', 'Cherry tomatoes quartered (big tomato: soft wedges)'], ['quarter', 'Cherry tomatoes quartered'], ['quarter', 'Cherry tomatoes quartered until 5']),
    Blueberry: st(['flat', 'Squashed flat, or cooked soft'], ['flat', 'Squashed flat'], ['flat', 'Squashed or halved']), Raspberry: st(['flat', 'Squashed slightly'], ['flat', 'Squashed or torn'], ['bite', 'Torn in half']),
    Strawberry: st(['mash', 'Very ripe, mashed or squashed'], ['pea', 'Thin slices or small pieces'], ['quarter', 'Quartered lengthways, or chopped small']),
    Watermelon: st(['strip', 'Finger-length strip, seeds out'], ['pea', 'Small pieces, seeds out'], ['bite', 'Soft pieces, cut small']), Rockmelon: st(['strip', 'Very ripe finger-length strip, skin and seeds off'], ['pea', 'Small soft pieces'], ['bite', 'Soft pieces, cut small']), Honeydew: st(['strip', 'Very ripe finger-length strip, skin and seeds off'], ['pea', 'Small soft pieces'], ['bite', 'Soft pieces, cut small']),
    Blackberry: st(['flat', 'Squashed flat'], ['flat', 'Squashed or torn in half'], ['bite', 'Torn or halved']),
    Lychee: st(['quarter', 'Peeled, seed out, quartered'], ['quarter', 'Peeled, seed out, quartered'], ['quarter', 'Peeled, seed out, quartered until 5']),
    Fig: st(['spear', 'Ripe, soft quarter or half'], ['pea', 'Small soft pieces'], ['bite', 'Soft pieces, cut small']), Persimmon: st(['spear', 'Very ripe soft wedge, skin off'], ['pea', 'Small soft pieces'], ['bite', 'Soft pieces, cut small']),
    Passionfruit: st(['stir', 'Pulp stirred into yoghurt'], ['stir', 'Pulp on yoghurt or porridge'], ['spoon', 'Pulp on a spoon']),
    'Brussels sprouts': st(['quarter', 'Steamed soft, quartered'], ['pea', 'Steamed soft, chopped small'], ['bite', 'Steamed, chopped']), 'Snow peas': st(['mash', 'Steamed very soft, strings off, mashed or chopped fine'], ['pea', 'Steamed soft, strings off, chopped small'], ['bite', 'Steamed, strings off, chopped']),
    'Bok choy': LEAFY, Silverbeet: LEAFY, Noodles: st(['strip', 'Soft long noodles he can grab'], ['pea', 'Soft noodles cut short'], ['bite', 'Chopped family noodles']),
    Kangaroo: RED, Veal: RED, Mussels: st(['mash', 'Cooked well and minced'], ['pea', 'Cooked and chopped fine'], ['bite', 'Cooked, chopped small']), Squid: st(['mash', 'Cooked tender and minced into food'], ['mash', 'Minced into meals'], ['pea', 'Tender and very finely chopped']),
    'Baked beans': st(['mash', 'Salt-reduced, mashed'], ['flat', 'Salt-reduced, squashed'], ['flat', 'Salt-reduced, lightly squashed']), Hummus: st(['stir', 'Smooth, on a spoon or stirred in'], ['spread', 'Thinly spread on a toast finger'], ['spread', 'As a dip or spread']),
    Feta: st(['grated', 'A little, crumbled fine (salty)'], ['grated', 'A little, crumbled'], ['bite', 'Small crumbles']), Parmesan: st(['grated', 'A light sprinkle'], ['grated', 'A light sprinkle'], ['grated', 'A light sprinkle']),
    Custard: st(['spoon', 'Plain, on a preloaded spoon'], ['spoon', 'Plain, on a spoon'], ['spoon', 'Plain, low sugar']), "Cow's milk (in food)": st(['stir', 'In porridge, mash or sauces'], ['stir', 'In cooking'], ['stir', 'Fine as a drink now, full-fat']),
    'Macadamia (ground)': st(['stir', 'Finely ground and stirred into food'], ['stir', 'Finely ground in food'], ['stir', 'Ground. No whole nuts until 5']), 'Pecan (ground)': st(['stir', 'Finely ground and stirred into food'], ['stir', 'Finely ground in food'], ['stir', 'Ground. No whole nuts until 5']),
    'Pistachio (ground)': st(['stir', 'Finely ground and stirred into food'], ['stir', 'Finely ground in food'], ['stir', 'Ground. No whole nuts until 5']), 'Pumpkin seeds (ground)': st(['stir', 'Finely ground and stirred in'], ['stir', 'Finely ground in food'], ['stir', 'Ground, not whole']),
    Pineapple: st(['mash', 'Very ripe, core out, mashed or chopped fine (it is stringy)'], ['pea', 'Small pieces cut across the fibres, core out'], ['bite', 'Small pieces, core out']),
    Orange: st(['segment', 'Peeled segment, membrane and pips out, squashed a little'], ['pea', 'Flesh only, membrane and pips out, in small pieces'], ['bite', 'Segments cut small, pips out']), Mandarin: st(['segment', 'Peeled segment, membrane and pips out, squashed a little'], ['pea', 'Flesh only, membrane and pips out, in small pieces'], ['bite', 'Segments cut small, pips out']),
    Prune: st(['mash', 'Puréed or mashed'], ['pea', 'Chopped finely'], ['bite', 'Chopped small']), Coconut: st(['stir', 'Coconut milk or cream in cooking, or desiccated stirred in'], ['grated', 'Desiccated or finely grated, stirred into food'], ['grated', 'Desiccated or finely grated']),
    'Baby rice cereal': st(['puree', 'Iron-fortified, mixed with his usual milk'], ['spoon', 'Thicker, or swap for family grains'], ['spoon', 'Fine to phase out now']),
    Rice: st(['mash', 'Soft sticky rice, or pressed into small balls'], ['spoon', 'Soft rice in meals'], ['spoon', 'As the family eats it']),
    'Bread / toast': st(['spread', 'Lightly toasted finger strip with a thin spread'], ['bite', 'Small soft squares'], ['bite', 'Soft pieces, cut small']),
    Pasta: st(['strip', 'Large soft shapes (penne, spirals) cooked very soft'], ['pea', 'Small soft pasta'], ['bite', 'Chopped family pasta']),
    Chicken: st(['log', 'Moist mince in a soft log or patty, or soft shredded thigh. No bones or skin'], ['shred', 'Finely shredded, moist'], ['bite', 'Tender pieces cut small, bones and skin off']), Turkey: st(['log', 'Moist mince in a soft log or patty'], ['shred', 'Finely shredded, moist'], ['bite', 'Tender pieces cut small']),
    Liver: st(['mash', 'Cooked and puréed into meals'], ['mash', 'Cooked and mashed into meals'], ['mash', 'Small amounts in meals']),
    Prawns: st(['mash', 'Cooked well and minced'], ['pea', 'Cooked and chopped small'], ['bite', 'Cooked, chopped small']), Crab: FISH,
    Sardines: st(['mash', 'Mashed with the soft bones in'], ['flake', 'Mashed or flaked'], ['flake', 'Flaked, on toast fingers']),
    Lentils: st(['mash', 'Well cooked and mashed'], ['spoon', 'Soft in meals'], ['spoon', 'In family meals']),
    Tofu: st(['strip', 'Firm tofu in finger-length strips'], ['bite', 'Small soft cubes'], ['bite', 'Small cubes']),
    Egg: st(['strip', 'Omelette strips, cooked right through'], ['bite', 'Small pieces of omelette or hard-boiled egg'], ['bite', 'Chopped small, always cooked through']),
    Cheddar: st(['grated', 'Grated, or thin slices'], ['grated', 'Grated, or thin slices'], ['grated', 'Grated or thin slices']), Mozzarella: st(['grated', 'Grated, or thin slices'], ['grated', 'Grated or torn thin'], ['bite', 'Small torn pieces']),
    'Goat cheese': st(['spread', 'Soft cheese thinly spread'], ['spread', 'Spread or crumbled'], ['bite', 'Crumbled']), 'Cream cheese': st(['spread', 'Thinly spread on a toast finger'], ['spread', 'Thinly spread'], ['spread', 'Thinly spread']),
    Butter: st(['stir', 'Only a little, melted through veg'], ['stir', 'Only a little'], ['stir', 'Only a little']),
    'Hazelnut (ground)': st(['stir', 'Finely ground and stirred into food'], ['stir', 'Finely ground in food'], ['stir', 'Ground. No whole nuts until 5']), 'Walnut (ground)': st(['stir', 'Finely ground and stirred into food'], ['stir', 'Finely ground in food'], ['stir', 'Ground. No whole nuts until 5']),
    'Sunflower seed butter': st(['stir', 'Smooth, thinned and stirred into food'], ['spread', 'Smooth, thinly spread on a toast finger'], ['spread', 'Thin spread']), 'Almond meal': st(['stir', 'Stirred into porridge, yoghurt or mash'], ['stir', 'In porridge, pancakes or baking'], ['stir', 'In porridge or baking']),
    'Custard apple': st(['spoon', 'Ripe flesh on a spoon, every black seed out'], ['spoon', 'Soft flesh, every seed out'], ['bite', 'Soft pieces, every seed out']), Feijoa: st(['spoon', 'Ripe flesh scooped onto a spoon'], ['pea', 'Scooped flesh in small pieces'], ['bite', 'Soft pieces, skin off']), Guava: st(['puree', 'Ripe, peeled, seeds sieved out, puréed'], ['pea', 'Ripe, peeled, seeds out, small pieces'], ['bite', 'Peeled, seeds out, cut small']),
    Duck: st(['log', 'Moist mince in a soft log, skin and fat off'], ['shred', 'Finely shredded, skin and fat off'], ['bite', 'Tender pieces cut small, skin off']), Scallops: st(['mash', 'Cooked through and minced'], ['pea', 'Cooked and chopped small'], ['bite', 'Cooked, chopped small']),
    'Split peas': st(['mash', 'Cooked soft and mashed, like dhal or soup'], ['spoon', 'Soft, in soups and meals'], ['spoon', 'In family meals']), Tempeh: st(['strip', 'Steamed or simmered soft, finger-length strips'], ['bite', 'Cooked, small soft cubes'], ['bite', 'Cooked, small cubes']),
    'Sesame / tahini': st(['stir', 'Smooth tahini stirred into food'], ['spread', 'Thinly spread on toast'], ['spread', 'Thin spread, or in hummus']), 'Chia seeds': st(['stir', 'Soaked, stirred into food'], ['stir', 'Soaked, in porridge or yoghurt'], ['stir', 'Soaked or ground']),
  };
  function stages(name, group) { return FOOD[name] || GROUP[group] || GREEN; }
  function colour(name, fallback) { return COL[name] || fallback || '#f59e0b'; }
  window.Serve = { svg, stages, colour };
})();

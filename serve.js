/* How-to-serve drawings: simple original SVG pictures of how to cut and serve each food at each age.
   Stages follow Australian guidance (NHMRC, NSW Health): soft textures from around 6 months,
   lumpier and finger foods by 8–9 months, chopped family food by 12 months. Hard raw foods are
   cooked soft or grated until 3, small round foods are cut, and whole nuts wait until 5. */
(function () {
  const dark = (hex, f = 0.62) => { const n = parseInt(hex.slice(1), 16); const c = s => Math.round(((n >> s) & 255) * f); return `rgb(${c(16)},${c(8)},${c(0)})`; };
  const light = (hex, f = 0.45) => { const n = parseInt(hex.slice(1), 16); const c = s => { const v = (n >> s) & 255; return Math.round(v + (255 - v) * f); }; return `rgb(${c(16)},${c(8)},${c(0)})`; };
  // seeded wobble so drawings look hand-made but stay the same every time
  const rnd = seed => () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  const bowl = inner => `<ellipse cx="60" cy="44" rx="44" ry="11" fill="#fff" stroke="#94a3b8" stroke-width="2"/>${inner}<path d="M16 44 Q20 74 60 74 Q100 74 104 44" fill="#fff" stroke="#94a3b8" stroke-width="2"/><ellipse cx="60" cy="44" rx="44" ry="11" fill="none" stroke="#94a3b8" stroke-width="2"/>`;
  const S = {
    strip: c => `<g transform="rotate(-18 60 40)"><rect x="22" y="31" width="76" height="16" rx="7" fill="${c}" stroke="${dark(c)}" stroke-width="2"/><rect x="28" y="34" width="40" height="3" rx="1.5" fill="${light(c, .55)}"/></g>
      <g opacity=".75"><path d="M20 70 h80" stroke="#64748b" stroke-width="1.5" stroke-dasharray="3 3"/><text x="60" y="79" font-size="8" text-anchor="middle" fill="#64748b" font-weight="700">about adult finger size</text></g>`,
    spear: c => `<path d="M14 52 Q40 20 104 26 Q98 40 60 54 Q34 62 14 52Z" fill="${c}" stroke="${dark(c)}" stroke-width="2"/><path d="M28 48 Q50 34 88 31" stroke="${light(c, .55)}" stroke-width="3" fill="none" stroke-linecap="round"/>
      <g opacity=".75"><path d="M14 70 h92" stroke="#64748b" stroke-width="1.5" stroke-dasharray="3 3"/><text x="60" y="79" font-size="8" text-anchor="middle" fill="#64748b" font-weight="700">big enough to hold in a fist</text></g>`,
    mash: c => bowl(`<path d="M22 46 q8 -10 16 -3 q6 -9 14 -2 q8 -8 15 0 q8 -9 15 -1 q8 -6 14 4 Q60 62 22 46Z" fill="${c}" stroke="${dark(c)}" stroke-width="1.5"/><circle cx="44" cy="44" r="2.5" fill="${dark(c, .8)}"/><circle cx="70" cy="46" r="2" fill="${dark(c, .8)}"/><circle cx="58" cy="41" r="2.2" fill="${light(c, .4)}"/>`),
    puree: c => bowl(`<ellipse cx="60" cy="46" rx="38" ry="8" fill="${c}" stroke="${dark(c)}" stroke-width="1.5"/><path d="M44 45 q8 -4 16 0 t16 0" stroke="${light(c, .5)}" stroke-width="2" fill="none"/>`),
    spoon: c => `<path d="M10 58 L64 42" stroke="#94a3b8" stroke-width="7" stroke-linecap="round"/><ellipse cx="84" cy="36" rx="24" ry="14" fill="#e2e8f0" stroke="#94a3b8" stroke-width="2" transform="rotate(-16 84 36)"/><ellipse cx="85" cy="35" rx="18" ry="9" fill="${c}" stroke="${dark(c)}" stroke-width="1.5" transform="rotate(-16 85 35)"/><circle cx="80" cy="33" r="2" fill="${light(c, .5)}"/>
      <text x="60" y="78" font-size="8" text-anchor="middle" fill="#64748b" font-weight="700">preloaded spoon he can hold</text>`,
    stir: c => bowl(`<ellipse cx="60" cy="46" rx="38" ry="8" fill="#fbfaf5" stroke="#cbd5e1" stroke-width="1.5"/><path d="M42 46 q6 -6 14 -2 q8 5 14 -1 q5 -4 8 0" stroke="${c}" stroke-width="4" fill="none" stroke-linecap="round"/>`) + `<text x="60" y="12" font-size="8" text-anchor="middle" fill="#64748b" font-weight="700">thin, smooth, stirred through</text>`,
    spread: c => `<g transform="rotate(-12 60 44)"><rect x="18" y="34" width="84" height="22" rx="5" fill="#e9c27a" stroke="#a16207" stroke-width="2"/><rect x="22" y="31" width="76" height="6" rx="3" fill="${c}" stroke="${dark(c)}" stroke-width="1.2"/></g>
      <text x="60" y="78" font-size="8" text-anchor="middle" fill="#64748b" font-weight="700">thin layer on a toast finger</text>`,
    grated: c => { const r = rnd(7); let s = ''; for (let i = 0; i < 26; i++) { const x = 28 + r() * 64, y = 30 + r() * 30, a = -40 + r() * 80; s += `<rect x="${x}" y="${y}" width="16" height="3.2" rx="1.6" fill="${i % 3 ? c : light(c, .3)}" stroke="${dark(c)}" stroke-width=".6" transform="rotate(${a} ${x + 8} ${y})"/>`; } return s + `<text x="60" y="78" font-size="8" text-anchor="middle" fill="#64748b" font-weight="700">finely grated</text>`; },
    shred: c => { const r = rnd(3); let s = ''; for (let i = 0; i < 14; i++) { const x = 22 + r() * 62, y = 26 + r() * 34; s += `<path d="M${x} ${y} q8 ${-4 + r() * 8} 16 ${-2 + r() * 4} t16 ${-3 + r() * 6}" stroke="${i % 2 ? c : dark(c, .8)}" stroke-width="3" fill="none" stroke-linecap="round"/>`; } return s + `<text x="60" y="78" font-size="8" text-anchor="middle" fill="#64748b" font-weight="700">finely shredded</text>`; },
    flake: c => { const r = rnd(5); let s = ''; for (let i = 0; i < 9; i++) { const x = 24 + r() * 66, y = 28 + r() * 30; s += `<path d="M${x} ${y} l10 -4 l8 6 l-3 8 l-11 1 z" fill="${i % 2 ? c : light(c, .25)}" stroke="${dark(c)}" stroke-width="1.2" stroke-linejoin="round" transform="rotate(${r() * 90} ${x + 6} ${y + 2})"/>`; } return s + `<text x="60" y="78" font-size="8" text-anchor="middle" fill="#64748b" font-weight="700">flaked, every bone out</text>`; },
    pea: c => { const r = rnd(11); let s = ''; for (let i = 0; i < 12; i++) { const x = 26 + r() * 68, y = 30 + r() * 28; s += `<rect x="${x}" y="${y}" width="7" height="7" rx="2.5" fill="${c}" stroke="${dark(c)}" stroke-width="1"/>`; } return s + `<circle cx="104" cy="16" r="4" fill="#84cc16" stroke="#3f6212"/><text x="96" y="19" font-size="7.5" text-anchor="end" fill="#64748b" font-weight="700">pea size</text><text x="60" y="78" font-size="8" text-anchor="middle" fill="#64748b" font-weight="700">small pieces to pick up</text>`; },
    bite: c => { const r = rnd(13); let s = ''; for (let i = 0; i < 6; i++) { const x = 22 + (i % 3) * 26 + r() * 6, y = 28 + Math.floor(i / 3) * 20 + r() * 4; s += `<rect x="${x}" y="${y}" width="15" height="13" rx="4" fill="${c}" stroke="${dark(c)}" stroke-width="1.5" transform="rotate(${-15 + r() * 30} ${x + 7} ${y + 6})"/>`; } return s + `<text x="60" y="78" font-size="8" text-anchor="middle" fill="#64748b" font-weight="700">soft bite-sized pieces</text>`; },
    quarter: c => { const cx = 82, cy = 38, r = 17, g = 3.5;
      let s = `<ellipse cx="24" cy="38" rx="13" ry="16" fill="${c}" stroke="${dark(c)}" stroke-width="1.5"/><ellipse cx="20" cy="32" rx="3" ry="5" fill="${light(c, .5)}"/><path d="M42 38 h10" stroke="#64748b" stroke-width="2" marker-end="url(#ar)"/>`;
      [[1, -1], [1, 1], [-1, 1], [-1, -1]].forEach(([dx, dy]) => { const ox = cx + dx * g, oy = cy + dy * g;
        s += `<path d="M${ox} ${oy} L${ox + dx * r} ${oy} A${r} ${r} 0 0 ${dx * dy > 0 ? 1 : 0} ${ox} ${oy + dy * r} Z" fill="${c}" stroke="${dark(c)}" stroke-width="1.5" stroke-linejoin="round"/><path d="M${ox + dx * 3} ${oy + dy * 3} L${ox + dx * (r - 5)} ${oy + dy * 3} A${r - 6} ${r - 6} 0 0 ${dx * dy > 0 ? 1 : 0} ${ox + dx * 3} ${oy + dy * (r - 5)} Z" fill="${light(c, .45)}"/>`; });
      return s + `<text x="60" y="78" font-size="8" text-anchor="middle" fill="#64748b" font-weight="700">cut into quarters, lengthways</text>`; },
    flat: c => { let s = ''; [[34, 42], [60, 36], [86, 44], [48, 56], [74, 58]].forEach(([x, y]) => { s += `<ellipse cx="${x}" cy="${y}" rx="10" ry="6" fill="${c}" stroke="${dark(c)}" stroke-width="1.5"/><path d="M${x - 5} ${y} l4 -2 l3 3" stroke="${dark(c, .8)}" fill="none"/>`; }); return s + `<text x="60" y="78" font-size="8" text-anchor="middle" fill="#64748b" font-weight="700">squashed flat between your fingers</text>`; },
    floret: c => `<path d="M54 64 L58 38 L64 38 L68 64 Z" fill="${light(c, .35)}" stroke="${dark(c)}" stroke-width="2"/><g fill="${c}" stroke="${dark(c)}" stroke-width="1.5"><circle cx="46" cy="30" r="11"/><circle cx="74" cy="30" r="11"/><circle cx="60" cy="22" r="12"/><circle cx="60" cy="34" r="10"/></g>
      <text x="60" y="78" font-size="8" text-anchor="middle" fill="#64748b" font-weight="700">big steamed floret, stalk as a handle</text>`,
    log: c => `<rect x="24" y="30" width="72" height="22" rx="11" fill="${c}" stroke="${dark(c)}" stroke-width="2" transform="rotate(-10 60 41)"/><circle cx="44" cy="40" r="2" fill="${dark(c, .8)}"/><circle cx="64" cy="36" r="2" fill="${dark(c, .8)}"/><circle cx="78" cy="34" r="1.6" fill="${light(c, .4)}"/>
      <text x="60" y="78" font-size="8" text-anchor="middle" fill="#64748b" font-weight="700">soft mince log or patty, finger size</text>`,
    cob: c => `<g transform="rotate(-10 60 42)"><rect x="40" y="26" width="40" height="32" rx="10" fill="${c}" stroke="${dark(c)}" stroke-width="2"/>${[0, 1, 2, 3].map(i => [0, 1, 2].map(j => `<circle cx="${47 + i * 9}" cy="${33 + j * 9}" r="3" fill="${light(c, .35)}"/>`).join('')).join('')}</g>
      <text x="60" y="78" font-size="8" text-anchor="middle" fill="#64748b" font-weight="700">a short round to gnaw on</text>`,
  };
  const DEF = `<defs><marker id="ar" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0 L10 5 L0 10z" fill="#64748b"/></marker></defs>`;
  const svg = (shape, colour) => `<svg viewBox="0 0 120 82" role="img" aria-label="${shape}">${DEF}${(S[shape] || S.bite)(colour)}</svg>`;

  // Colour of each food (anything missing falls back to its group colour).
  const COL = {
    Pumpkin: '#f59e0b', 'Butternut squash': '#f59e0b', 'Sweet potato': '#ea7a2c', Carrot: '#f97316', Parsnip: '#e7d9b0', Potato: '#f1dfa6', Beetroot: '#9f1d4f',
    Broccoli: '#4d9a3a', Cauliflower: '#efe8d4', Zucchini: '#6aa84f', Cucumber: '#8bc34a', Spinach: '#2f7d32', Kale: '#2e6b30', Cabbage: '#9ccc65', Capsicum: '#e53935',
    Corn: '#facc15', Peas: '#7cb342', 'Green beans': '#6aa84f', Asparagus: '#7cb342', Eggplant: '#6d3a7d', Mushroom: '#c8b39a', Onion: '#f1e4c8', Leek: '#c5e1a5', Celery: '#a5d66b',
    Apple: '#f6e3a1', Pear: '#e8e1a0', Banana: '#fbe38e', Avocado: '#9ccc65', Mango: '#fbbf24', Blueberry: '#4f5fa8', 'Grape (quartered)': '#9ccc65', Cherry: '#b91c1c', Strawberry: '#ef4444', Raspberry: '#e11d48',
    Kiwi: '#8bc34a', Peach: '#fdba74', Nectarine: '#fb923c', Apricot: '#fdba74', Plum: '#7e2a5a', Prune: '#4a2c2a', Orange: '#fb923c', Mandarin: '#fb923c', Rockmelon: '#fdba74', Honeydew: '#d9f99d', Blackberry: '#3b1f3f', Fig: '#7e3a6a', Lychee: '#f5f5f4', Passionfruit: '#facc15', Persimmon: '#fb923c', 'Brussels sprouts': '#6aa84f', 'Snow peas': '#7cb342', 'Bok choy': '#9ccc65', Silverbeet: '#2f7d32', Noodles: '#f3d27a', Kangaroo: '#7a3b2e', Veal: '#c98b6b', Flathead: '#f5efe6', Whiting: '#f5efe6', Mussels: '#f3a76c', Squid: '#f5efe6', 'Baked beans': '#e2733b', Hummus: '#e3c07b', Feta: '#fbfaf5', Parmesan: '#fde68a', Custard: '#fde68a', "Cow's milk (in food)": '#fbfaf5', 'Macadamia (ground)': '#e7d7b5', 'Pecan (ground)': '#8a5a3b', 'Pistachio (ground)': '#9ccc65', 'Pumpkin seeds (ground)': '#4d7c0f', Watermelon: '#f43f5e',
    Pineapple: '#fde047', Papaya: '#fb923c', 'Dragon fruit': '#f5f5f4', Coconut: '#f5f5f4', Tomato: '#ef4444',
    'Baby rice cereal': '#f5f0e1', Rice: '#f5f0e1', 'Oats / porridge': '#e7d7b5', 'Bread / toast': '#e9c27a', Pasta: '#f3d27a', Couscous: '#f3d27a', Quinoa: '#e7d7b5', Barley: '#d6c49a', Millet: '#f0d98c', Polenta: '#facc15', 'Weet-Bix': '#c89b5a',
    Chicken: '#efd6a8', Turkey: '#efd6a8', Beef: '#8d5a3b', Lamb: '#9b6248', Pork: '#e8c3a6', Liver: '#6b2d2d',
    Salmon: '#fb8c69', Trout: '#f9a27f', Barramundi: '#f5efe6', Snapper: '#f5efe6', Cod: '#f5efe6', Tuna: '#d7a58a', Sardines: '#b7a99a', Prawns: '#fb8c69', Crab: '#f5e6dc',
    Lentils: '#d9822b', Chickpeas: '#e3c07b', 'Black beans': '#3b3030', 'Kidney beans': '#8b2c2c', 'Butter beans': '#efe6c8', 'Cannellini beans': '#f3eee0', Edamame: '#8bc34a', Tofu: '#f7f3e3', 'Peanut butter': '#c68642',
    Yoghurt: '#fbfaf5', Cheddar: '#fcd34d', Mozzarella: '#fbfaf5', Ricotta: '#fbfaf5', 'Cottage cheese': '#fbfaf5', 'Cream cheese': '#fbfaf5', 'Goat cheese': '#fbfaf5', Butter: '#fde68a', Egg: '#facc15',
    'Almond butter': '#b07d4b', 'Cashew butter': '#d7b98e', 'Hazelnut (ground)': '#a0703c', 'Walnut (ground)': '#9a7148', 'Sesame / tahini': '#d8c08f', 'Chia seeds': '#6b7280',
  };
  const st = (a, b, c) => [[6, ...a], [9, ...b], [12, ...c]];
  const SOFT_FRUIT = st(['spear', 'Ripe, soft wedge or spear, peeled if firm, stone and seeds out'], ['pea', 'Small soft pieces'], ['bite', 'Bite-sized pieces']);
  const ROOT = st(['mash', 'Mashed, or a soft roasted wedge he can hold'], ['pea', 'Soft cooked, pea-sized pieces'], ['bite', 'Soft cooked bite-sized pieces']);
  const GREEN = st(['strip', 'Steamed until soft, finger-length strips'], ['pea', 'Soft pea-sized pieces'], ['bite', 'Soft bite-sized pieces']);
  const LEAFY = st(['stir', 'Cooked, chopped fine and stirred into food'], ['stir', 'Cooked and chopped fine, mixed into meals'], ['bite', 'Cooked and chopped, in family meals']);
  const GRAINY = st(['spoon', 'Soft and moist on a preloaded spoon'], ['spoon', 'Thicker, with some texture'], ['spoon', 'As the family eats it']);
  const BEANY = st(['mash', 'Well cooked, mashed or blended'], ['flat', 'Soft and squashed flat'], ['flat', 'Lightly squashed, or whole if very soft']);
  const FISH = st(['flake', 'Cooked, flaked, all bones out'], ['flake', 'Flaked pieces he can pick up'], ['bite', 'Bite-sized flakes in meals']);
  const RED = st(['log', 'Mince in a soft log, or a big strip of tender meat to gnaw'], ['shred', 'Finely shredded or soft mince'], ['bite', 'Tender bite-sized pieces']);
  const NUTB = st(['stir', 'Smooth, thinned and stirred into yoghurt or porridge'], ['spread', 'Smooth, thinly spread on a toast finger'], ['spread', 'Thin spread. No whole nuts until 5']);
  const GROUP = { veg: GREEN, fruit: SOFT_FRUIT, grain: GRAINY, meat: RED, sea: FISH, beans: BEANY, dairy: st(['spoon', 'Plain and full-fat, on a spoon'], ['spoon', 'On a spoon or as a dip'], ['spoon', 'As the family eats it']), nuts: NUTB };
  const FOOD = {
    Pumpkin: ROOT, 'Sweet potato': ROOT, 'Butternut squash': ROOT, Potato: ROOT, Parsnip: ROOT, Beetroot: ROOT,
    Carrot: st(['strip', 'Steamed or roasted until soft enough to squash, finger-length'], ['pea', 'Soft cooked pieces, or grated'], ['grated', 'Grated raw, or soft cooked pieces (no raw sticks until 3)']),
    Celery: st(['stir', 'Cooked soft, chopped fine into meals'], ['stir', 'Cooked soft and chopped'], ['grated', 'Finely sliced or cooked (no raw sticks until 3)']),
    Capsicum: st(['strip', 'Roasted until soft, skin off, finger-length strips'], ['pea', 'Soft roasted small pieces'], ['bite', 'Soft cooked pieces (raw thin strips from 3)']),
    Broccoli: st(['floret', 'Large steamed floret, stalk as a handle'], ['pea', 'Soft florets in small pieces'], ['bite', 'Small soft florets']), Cauliflower: st(['floret', 'Large steamed floret, stalk as a handle'], ['pea', 'Soft florets in small pieces'], ['bite', 'Small soft florets']),
    Corn: st(['mash', 'Blended or mashed kernels'], ['mash', 'Mashed kernels mixed into food'], ['cob', 'Squashed kernels, or a short cob round to gnaw']),
    Peas: st(['mash', 'Mashed or blended'], ['flat', 'Each pea squashed flat'], ['flat', 'Squashed, mixed through meals']), 'Green beans': GREEN, Asparagus: GREEN,
    Spinach: LEAFY, Kale: LEAFY, Cabbage: LEAFY, Onion: LEAFY, Leek: LEAFY,
    Cucumber: st(['strip', 'Peeled finger-length strip to gnaw'], ['strip', 'Thin peeled sticks'], ['bite', 'Small pieces']),
    Apple: st(['grated', 'Grated, or cooked soft wedges'], ['grated', 'Grated, or soft cooked pieces'], ['grated', 'Grated or thin slices (no raw chunks until 3)']),
    Pear: st(['grated', 'Ripe and soft as a wedge, or grated if firm'], ['pea', 'Soft ripe pieces'], ['bite', 'Soft ripe bite-sized pieces']),
    Banana: st(['spear', 'Half a banana, peel on the bottom as a handle'], ['pea', 'Small soft pieces'], ['bite', 'Bite-sized pieces']),
    Avocado: st(['spear', 'Ripe wedge (roll in ground oats for grip)'], ['pea', 'Small soft cubes'], ['bite', 'Bite-sized pieces']),
    Mango: st(['spear', 'Ripe spears, or the stone with some flesh on (too big to fit in his mouth)'], ['pea', 'Small soft pieces'], ['bite', 'Bite-sized pieces']),
    'Grape (quartered)': st(['quarter', 'Quartered lengthways, skin off if thick'], ['quarter', 'Quartered lengthways'], ['quarter', 'Quartered lengthways until 5']),
    Cherry: st(['quarter', 'Stone out, quartered'], ['quarter', 'Stone out, quartered'], ['quarter', 'Stone out, quartered until 5']),
    Tomato: st(['quarter', 'Cherry tomatoes quartered (big tomato: soft wedges)'], ['quarter', 'Cherry tomatoes quartered'], ['quarter', 'Cherry tomatoes quartered until 5']),
    Blueberry: st(['flat', 'Squashed flat, or cooked soft'], ['flat', 'Squashed flat'], ['flat', 'Squashed or halved']), Raspberry: st(['flat', 'Squashed slightly'], ['flat', 'Squashed or torn'], ['bite', 'Torn in half']),
    Strawberry: st(['spear', 'A large whole ripe berry to gnaw, or mashed'], ['pea', 'Thin slices or small pieces'], ['bite', 'Bite-sized pieces']),
    Watermelon: st(['strip', 'Finger-length strip, seeds out'], ['pea', 'Small pieces, seeds out'], ['bite', 'Bite-sized pieces']), Rockmelon: st(['strip', 'Very ripe finger-length strip, skin and seeds off'], ['pea', 'Small soft pieces'], ['bite', 'Bite-sized pieces']), Honeydew: st(['strip', 'Very ripe finger-length strip, skin and seeds off'], ['pea', 'Small soft pieces'], ['bite', 'Bite-sized pieces']),
    Blackberry: st(['flat', 'Squashed flat'], ['flat', 'Squashed or torn in half'], ['bite', 'Torn or halved']),
    Lychee: st(['quarter', 'Peeled, seed out, quartered'], ['quarter', 'Peeled, seed out, quartered'], ['quarter', 'Peeled, seed out, quartered until 5']),
    Fig: st(['spear', 'Ripe, soft quarter or half'], ['pea', 'Small soft pieces'], ['bite', 'Bite-sized pieces']), Persimmon: st(['spear', 'Very ripe soft wedge, skin off'], ['pea', 'Small soft pieces'], ['bite', 'Bite-sized pieces']),
    Passionfruit: st(['stir', 'Pulp stirred into yoghurt'], ['stir', 'Pulp on yoghurt or porridge'], ['spoon', 'Pulp on a spoon']),
    'Brussels sprouts': st(['quarter', 'Steamed soft, quartered'], ['pea', 'Steamed soft, chopped small'], ['bite', 'Steamed, chopped']), 'Snow peas': st(['strip', 'Steamed until very soft, whole pod to gnaw'], ['pea', 'Steamed, chopped small'], ['bite', 'Steamed, chopped']),
    'Bok choy': LEAFY, Silverbeet: LEAFY, Noodles: st(['strip', 'Soft long noodles he can grab'], ['pea', 'Soft noodles cut short'], ['bite', 'Chopped family noodles']),
    Kangaroo: RED, Veal: RED, Mussels: st(['mash', 'Cooked well and minced'], ['pea', 'Cooked and chopped fine'], ['bite', 'Cooked, chopped small']), Squid: st(['mash', 'Cooked tender and minced into food'], ['mash', 'Minced into meals'], ['pea', 'Tender and very finely chopped']),
    'Baked beans': st(['mash', 'Salt-reduced, mashed'], ['flat', 'Salt-reduced, squashed'], ['flat', 'Salt-reduced, lightly squashed']), Hummus: st(['stir', 'Smooth, on a spoon or stirred in'], ['spread', 'Thinly spread on a toast finger'], ['spread', 'As a dip or spread']),
    Feta: st(['grated', 'A little, crumbled fine (salty)'], ['grated', 'A little, crumbled'], ['bite', 'Small crumbles']), Parmesan: st(['grated', 'A light sprinkle'], ['grated', 'A light sprinkle'], ['grated', 'A light sprinkle']),
    Custard: st(['spoon', 'Plain, on a preloaded spoon'], ['spoon', 'Plain, on a spoon'], ['spoon', 'Plain, low sugar']), "Cow's milk (in food)": st(['stir', 'In porridge, mash or sauces'], ['stir', 'In cooking'], ['stir', 'Fine as a drink now, full-fat']),
    'Macadamia (ground)': st(['stir', 'Finely ground and stirred into food'], ['stir', 'Finely ground in food'], ['stir', 'Ground. No whole nuts until 5']), 'Pecan (ground)': st(['stir', 'Finely ground and stirred into food'], ['stir', 'Finely ground in food'], ['stir', 'Ground. No whole nuts until 5']),
    'Pistachio (ground)': st(['stir', 'Finely ground and stirred into food'], ['stir', 'Finely ground in food'], ['stir', 'Ground. No whole nuts until 5']), 'Pumpkin seeds (ground)': st(['stir', 'Finely ground and stirred in'], ['stir', 'Finely ground in food'], ['stir', 'Ground, not whole']),
    Pineapple: st(['strip', 'Ripe strip without the core, to suck and gnaw'], ['pea', 'Small pieces, core out'], ['bite', 'Small bite-sized pieces']),
    Orange: st(['spear', 'A segment with the skin split open, seeds out'], ['pea', 'Segments cut small'], ['bite', 'Segments in bite-sized pieces']), Mandarin: st(['spear', 'A segment with the skin split open, seeds out'], ['pea', 'Segments cut small'], ['bite', 'Segments in bite-sized pieces']),
    Prune: st(['mash', 'Puréed or mashed'], ['pea', 'Chopped finely'], ['bite', 'Chopped small']), Coconut: st(['grated', 'Finely grated or as coconut cream'], ['grated', 'Finely grated'], ['grated', 'Grated or desiccated']),
    'Baby rice cereal': st(['puree', 'Iron-fortified, mixed with his usual milk'], ['spoon', 'Thicker, or swap for family grains'], ['spoon', 'Fine to phase out now']),
    Rice: st(['mash', 'Soft sticky rice, or pressed into small balls'], ['spoon', 'Soft rice in meals'], ['spoon', 'As the family eats it']),
    'Bread / toast': st(['spread', 'Lightly toasted finger strip with a thin spread'], ['bite', 'Small soft squares'], ['bite', 'Bite-sized pieces']),
    Pasta: st(['strip', 'Large soft shapes (penne, spirals) cooked very soft'], ['pea', 'Small soft pasta'], ['bite', 'Chopped family pasta']),
    Chicken: st(['strip', 'A big, moist strip or drumstick (skin, loose bones and cartilage off), or minced'], ['shred', 'Finely shredded'], ['bite', 'Bite-sized pieces']), Turkey: st(['strip', 'A big moist strip, or minced'], ['shred', 'Finely shredded'], ['bite', 'Bite-sized pieces']),
    Liver: st(['mash', 'Cooked and puréed into meals'], ['mash', 'Cooked and mashed into meals'], ['mash', 'Small amounts in meals']),
    Prawns: st(['mash', 'Cooked well and minced'], ['pea', 'Cooked and chopped small'], ['bite', 'Cooked, bite-sized pieces']), Crab: FISH,
    Sardines: st(['mash', 'Mashed with the soft bones in'], ['flake', 'Mashed or flaked'], ['flake', 'Flaked, on toast fingers']),
    Lentils: st(['mash', 'Well cooked and mashed'], ['spoon', 'Soft in meals'], ['spoon', 'In family meals']),
    Tofu: st(['strip', 'Firm tofu in finger-length strips'], ['bite', 'Small soft cubes'], ['bite', 'Bite-sized cubes']),
    Egg: st(['strip', 'Omelette strips, cooked right through'], ['bite', 'Small pieces of omelette or hard-boiled egg'], ['bite', 'Bite-sized pieces, always cooked through']),
    Cheddar: st(['grated', 'Grated, or thin slices'], ['grated', 'Grated, or thin slices'], ['grated', 'Grated or thin slices']), Mozzarella: st(['grated', 'Grated, or thin slices'], ['grated', 'Grated or torn thin'], ['bite', 'Small torn pieces']),
    'Goat cheese': st(['spread', 'Soft cheese thinly spread'], ['spread', 'Spread or crumbled'], ['bite', 'Crumbled']), 'Cream cheese': st(['spread', 'Thinly spread on a toast finger'], ['spread', 'Thinly spread'], ['spread', 'Thinly spread']),
    Butter: st(['stir', 'Only a little, melted through veg'], ['stir', 'Only a little'], ['stir', 'Only a little']),
    'Hazelnut (ground)': st(['stir', 'Finely ground and stirred into food'], ['stir', 'Finely ground in food'], ['stir', 'Ground. No whole nuts until 5']), 'Walnut (ground)': st(['stir', 'Finely ground and stirred into food'], ['stir', 'Finely ground in food'], ['stir', 'Ground. No whole nuts until 5']),
    'Sesame / tahini': st(['stir', 'Smooth tahini stirred into food'], ['spread', 'Thinly spread on toast'], ['spread', 'Thin spread, or in hummus']), 'Chia seeds': st(['stir', 'Soaked, stirred into food'], ['stir', 'Soaked, in porridge or yoghurt'], ['stir', 'Soaked or ground']),
  };
  function stages(name, group) { return FOOD[name] || GROUP[group] || GREEN; }
  function colour(name, fallback) { return COL[name] || fallback || '#f59e0b'; }
  window.Serve = { svg, stages, colour };
})();

/* Visual Pattern Breakdown & Palette Engine for Family Quilt Log */
(function () {
  'use strict';

  var COLOR_MAP = [
    { re: /periwinkle/i, name: 'Periwinkle', hex: '#7B8CDE' },
    { re: /slate\s*blue/i, name: 'Slate Blue', hex: '#5D768E' },
    { re: /light\s*blue|baby\s*blue/i, name: 'Light Blue', hex: '#9EC5E6' },
    { re: /navy/i, name: 'Navy', hex: '#233554' },
    { re: /\bblue\b/i, name: 'Blue', hex: '#3E6B9C' },
    { re: /\bred\b|crimson|maroon/i, name: 'Red', hex: '#A63A32' },
    { re: /\bpink\b|rose/i, name: 'Pink', hex: '#D98A9C' },
    { re: /\borange\b|rust|terracotta/i, name: 'Orange', hex: '#D1743B' },
    { re: /\byellow\b|gold|mustard/i, name: 'Yellow', hex: '#DFB64D' },
    { re: /\bgreen\b|sage|emerald/i, name: 'Green', hex: '#4F7A5B' },
    { re: /\bbrown\b|chocolate/i, name: 'Brown', hex: '#704B33' },
    { re: /\btan\b|beige|khaki/i, name: 'Tan', hex: '#C6A984' },
    { re: /earth[\s-]*tone/i, name: 'Earth Tone', hex: '#9E6F4E' },
    { re: /\bpurple\b|lavender|plum/i, name: 'Purple', hex: '#7C5C8E' },
    { re: /\bblack\b|charcoal/i, name: 'Black', hex: '#2B2623' },
    { re: /\bgray\b|\bgrey\b/i, name: 'Gray', hex: '#8E8B86' },
    { re: /\bcream\b|ivory|ecru/i, name: 'Cream', hex: '#F3E9D7' },
    { re: /\bwhite\b/i, name: 'White', hex: '#FAF8F4' },
    { re: /multicolor|floral|patchwork/i, name: 'Accent Print', hex: '#C26D53' }
  ];

  function parsePalette(colorStr) {
    var text = String(colorStr || '');
    var found = [];
    var seen = {};
    for (var i = 0; i < COLOR_MAP.length; i++) {
      var item = COLOR_MAP[i];
      if (item.re.test(text) && !seen[item.name]) {
        seen[item.name] = true;
        found.push({ name: item.name, hex: item.hex });
      }
    }
    if (found.length === 0) {
      return [
        { name: 'Terracotta', hex: '#8B4A32' },
        { name: 'Sage', hex: '#4F6D5A' },
        { name: 'Cream', hex: '#F4EDE3' }
      ];
    }
    if (found.length === 1) {
      found.push({ name: 'Cream', hex: '#F4EDE3' });
    }
    return found.slice(0, 5);
  }

  function pickColors(palette) {
    var light = '#FAF6F0';
    var nonLight = [];
    for (var i = 0; i < palette.length; i++) {
      var n = palette[i].name.toLowerCase();
      if (n === 'white' || n === 'cream') {
        light = palette[i].hex;
      } else {
        nonLight.push(palette[i].hex);
      }
    }
    var primary = nonLight[0] || '#8B4A32';
    var secondary = nonLight[1] || '#4F6D5A';
    var accent = nonLight[2] || '#DFB64D';
    return { p: primary, s: secondary, a: accent, bg: light, ink: '#3B2E25' };
  }

  function svgWrap(inner, viewBox) {
    return '<svg viewBox="' + (viewBox || '0 0 120 120') + '" xmlns="http://www.w3.org/2000/svg">' + inner + '</svg>';
  }

  function makeRepeat(blockInner) {
    var defs = '<defs><g id="u">' + blockInner + '</g></defs>';
    return svgWrap(
      defs +
      '<g transform="scale(0.5)">' +
        '<use href="#u" x="0" y="0" />' +
        '<use href="#u" x="120" y="0" />' +
        '<use href="#u" x="0" y="120" />' +
        '<use href="#u" x="120" y="120" />' +
      '</g>' +
      '<rect x="0.5" y="0.5" width="119" height="119" fill="none" stroke="#CFC0AB" stroke-width="1" />'
    );
  }

  function makeAnatomy(blockInner, guides) {
    return svgWrap(
      '<g opacity="0.28">' + blockInner + '</g>' +
      guides +
      '<rect x="0.5" y="0.5" width="119" height="119" fill="none" stroke="#6E5E4F" stroke-width="1" />'
    );
  }

  function gridGuides(n) {
    var out = '';
    var step = 120 / n;
    for (var i = 1; i < n; i++) {
      var pos = (i * step).toFixed(1);
      out += '<line x1="' + pos + '" y1="0" x2="' + pos + '" y2="120" stroke="#6E5E4F" stroke-width="0.9" stroke-dasharray="3 2" />';
      out += '<line x1="0" y1="' + pos + '" x2="120" y2="' + pos + '" stroke="#6E5E4F" stroke-width="0.9" stroke-dasharray="3 2" />';
    }
    return out;
  }

  function hexPoints(cx, cy, r) {
    var pts = [];
    for (var i = 0; i < 6; i++) {
      var ang = (Math.PI / 180) * (60 * i - 30);
      pts.push((cx + r * Math.cos(ang)).toFixed(1) + ',' + (cy + r * Math.sin(ang)).toFixed(1));
    }
    return pts.join(' ');
  }

  function buildPattern(key, c) {
    var b = '';
    var g = '';

    if (key === 'drunkards_path') {
      b = '<rect width="120" height="120" fill="' + c.bg + '"/>' +
          '<path d="M0,0 L60,0 A60,60 0 0,1 0,60 Z" fill="' + c.p + '"/>' +
          '<path d="M120,0 L120,60 A60,60 0 0,1 60,0 Z" fill="' + c.p + '"/>' +
          '<path d="M0,120 L0,60 A60,60 0 0,1 60,120 Z" fill="' + c.p + '"/>' +
          '<path d="M120,120 L60,120 A60,60 0 0,1 120,60 Z" fill="' + c.p + '"/>';
      g = gridGuides(2) +
          '<path d="M60,0 A60,60 0 0,1 0,60 M120,60 A60,60 0 0,1 60,0 M0,60 A60,60 0 0,1 60,120 M60,120 A60,60 0 0,1 120,60" fill="none" stroke="' + c.ink + '" stroke-width="1.4"/>';
      return { family: 'Curved Piecing', structure: '4 Quarter-Circle Units', grid: '2×2 Block', block: b, anatomy: makeAnatomy(b, g), repeat: makeRepeat(b) };
    }

    if (key === 'boston_commons') {
      var colors = [c.p, c.s, c.a, c.bg, c.p, c.s];
      b = '<rect width="120" height="120" fill="' + c.bg + '"/>';
      for (var r = 0; r < 6; r++) {
        for (var col = 0; col < 6; col++) {
          var ci = (r + col) % colors.length;
          b += '<rect x="' + (col * 20) + '" y="' + (r * 20) + '" width="20" height="20" fill="' + colors[ci] + '" stroke="' + c.bg + '" stroke-width="0.5"/>';
        }
      }
      g = gridGuides(6) + '<line x1="0" y1="120" x2="120" y2="0" stroke="' + c.ink + '" stroke-width="1.3"/>';
      return { family: 'Stepped Patchwork', structure: 'Diagonal Square Chain', grid: '6×6 Grid', block: b, anatomy: makeAnatomy(b, g), repeat: makeRepeat(b) };
    }

    if (key === 'tulip_time') {
      b = '<rect width="120" height="120" fill="' + c.bg + '"/>' +
          '<rect x="6" y="6" width="108" height="108" fill="none" stroke="' + c.p + '" stroke-width="3"/>' +
          '<line x1="60" y1="98" x2="60" y2="54" stroke="' + c.p + '" stroke-width="5" stroke-linecap="round"/>' +
          '<path d="M60,92 Q30,86 28,62 Q48,68 60,84 Z" fill="' + c.p + '"/>' +
          '<path d="M60,92 Q90,86 92,62 Q72,68 60,84 Z" fill="' + c.p + '"/>' +
          '<path d="M60,62 C36,62 34,34 42,22 L52,36 L60,18 L68,36 L78,22 C86,34 84,62 60,62 Z" fill="' + c.s + '"/>';
      g = '<line x1="60" y1="10" x2="60" y2="110" stroke="' + c.ink + '" stroke-width="1" stroke-dasharray="3 2"/>' +
          '<path d="M60,62 C36,62 34,34 42,22 L52,36 L60,18 L68,36 L78,22 C86,34 84,62 60,62 Z" fill="none" stroke="' + c.ink + '" stroke-width="1.4"/>';
      return { family: 'Floral Appliqué', structure: '3-Petal Tulip & Leaves', grid: 'Symmetrical Medallion', block: b, anatomy: makeAnatomy(b, g), repeat: makeRepeat(b) };
    }

    if (key === 'burgoyne_surrounded') {
      b = '<rect width="120" height="120" fill="' + c.bg + '"/>' +
          '<rect x="10" y="10" width="100" height="100" fill="none" stroke="' + c.p + '" stroke-width="8"/>' +
          '<rect x="26" y="26" width="68" height="68" fill="none" stroke="' + c.p + '" stroke-width="6"/>' +
          '<rect x="44" y="44" width="32" height="32" fill="' + c.p + '"/>' +
          '<rect x="52" y="52" width="16" height="16" fill="' + c.bg + '"/>' +
          '<rect x="4" y="4" width="14" height="14" fill="' + c.p + '"/>' +
          '<rect x="102" y="4" width="14" height="14" fill="' + c.p + '"/>' +
          '<rect x="4" y="102" width="14" height="14" fill="' + c.p + '"/>' +
          '<rect x="102" y="102" width="14" height="14" fill="' + c.p + '"/>';
      g = gridGuides(5) + '<rect x="26" y="26" width="68" height="68" fill="none" stroke="' + c.ink + '" stroke-width="1.3"/>';
      return { family: 'Geometric Patchwork', structure: 'Framed Cross & Corner Squares', grid: '9-Patch Frame', block: b, anatomy: makeAnatomy(b, g), repeat: makeRepeat(b) };
    }

    if (key === 'flying_geese') {
      b = '<rect width="120" height="120" fill="' + c.bg + '"/>';
      var rowColors = [c.p, c.s, c.a, c.p];
      for (var i = 0; i < 4; i++) {
        var y = i * 30;
        b += '<polygon points="0,' + (y + 30) + ' 30,' + y + ' 60,' + (y + 30) + '" fill="' + rowColors[i] + '"/>';
        b += '<polygon points="60,' + (y + 30) + ' 90,' + y + ' 120,' + (y + 30) + '" fill="' + rowColors[(i + 1) % 4] + '"/>';
      }
      g = '';
      for (var k = 0; k < 4; k++) {
        var yy = k * 30;
        g += '<line x1="0" y1="' + yy + '" x2="120" y2="' + yy + '" stroke="' + c.ink + '" stroke-width="1" stroke-dasharray="3 2"/>';
        g += '<polyline points="0,' + (yy + 30) + ' 30,' + yy + ' 60,' + (yy + 30) + ' 90,' + yy + ' 120,' + (yy + 30) + '" fill="none" stroke="' + c.ink + '" stroke-width="1.3"/>';
      }
      return { family: 'Directional Triangles', structure: '2:1 Flying Geese Units', grid: 'Stacked Rows', block: b, anatomy: makeAnatomy(b, g), repeat: makeRepeat(b) };
    }

    if (key === 'blazing_star') {
      b = '<rect width="120" height="120" fill="' + c.bg + '"/>';
      for (var ang = 0; ang < 360; ang += 45) {
        var fill = (ang % 90 === 0) ? c.p : c.s;
        b += '<polygon points="60,60 51,38 60,10 69,38" fill="' + fill + '" transform="rotate(' + ang + ' 60 60)"/>';
      }
      b += '<circle cx="60" cy="60" r="8" fill="' + c.bg + '" stroke="' + c.p + '" stroke-width="2"/>';
      g = '<circle cx="60" cy="60" r="50" fill="none" stroke="' + c.ink + '" stroke-width="1" stroke-dasharray="3 2"/>';
      for (var a2 = 0; a2 < 180; a2 += 45) {
        g += '<line x1="60" y1="8" x2="60" y2="112" stroke="' + c.ink + '" stroke-width="1.1" transform="rotate(' + a2 + ' 60 60)"/>';
      }
      return { family: 'Star Block', structure: '8-Pointed Diamond Star', grid: 'Radial 8-Fold', block: b, anatomy: makeAnatomy(b, g), repeat: makeRepeat(b) };
    }

    if (key === 'whig_rose') {
      b = '<rect width="120" height="120" fill="' + c.bg + '"/>' +
          '<circle cx="60" cy="34" r="19" fill="' + c.p + '"/>' +
          '<circle cx="60" cy="86" r="19" fill="' + c.p + '"/>' +
          '<circle cx="34" cy="60" r="19" fill="' + c.p + '"/>' +
          '<circle cx="86" cy="60" r="19" fill="' + c.p + '"/>' +
          '<circle cx="60" cy="60" r="15" fill="' + c.s + '"/>' +
          '<circle cx="60" cy="60" r="7" fill="' + c.bg + '"/>';
      g = gridGuides(2) +
          '<circle cx="60" cy="34" r="19" fill="none" stroke="' + c.ink + '" stroke-width="1.2"/>' +
          '<circle cx="60" cy="86" r="19" fill="none" stroke="' + c.ink + '" stroke-width="1.2"/>' +
          '<circle cx="34" cy="60" r="19" fill="none" stroke="' + c.ink + '" stroke-width="1.2"/>' +
          '<circle cx="86" cy="60" r="19" fill="none" stroke="' + c.ink + '" stroke-width="1.2"/>';
      return { family: 'Floral Appliqué', structure: '4-Petal Medallion Rose', grid: '4-Fold Symmetry', block: b, anatomy: makeAnatomy(b, g), repeat: makeRepeat(b) };
    }

    if (key === 'devils_puzzle') {
      b = '<rect width="120" height="120" fill="' + c.bg + '"/>' +
          '<polygon points="60,60 60,0 120,0" fill="' + c.p + '"/>' +
          '<polygon points="60,60 120,60 120,120" fill="' + c.s + '"/>' +
          '<polygon points="60,60 60,120 0,120" fill="' + c.p + '"/>' +
          '<polygon points="60,60 0,60 0,0" fill="' + c.s + '"/>' +
          '<polygon points="60,60 30,30 60,0" fill="' + c.s + '"/>' +
          '<polygon points="60,60 90,30 120,60" fill="' + c.p + '"/>' +
          '<polygon points="60,60 90,90 60,120" fill="' + c.s + '"/>' +
          '<polygon points="60,60 30,90 0,60" fill="' + c.p + '"/>';
      g = gridGuides(2) +
          '<line x1="0" y1="0" x2="120" y2="120" stroke="' + c.ink + '" stroke-width="1.3"/>' +
          '<line x1="120" y1="0" x2="0" y2="120" stroke="' + c.ink + '" stroke-width="1.3"/>';
      return { family: 'Pinwheel / HST', structure: 'Rotating Half-Square Triangles', grid: '4×4 Pinwheel', block: b, anatomy: makeAnatomy(b, g), repeat: makeRepeat(b) };
    }

    if (key === 'flower_garden') {
      var r = 18;
      var dx = r * Math.sqrt(3);
      var centers = [
        [60, 60, c.a],
        [60 + dx, 60, c.p],
        [60 - dx, 60, c.p],
        [60 + dx / 2, 60 - 1.5 * r, c.s],
        [60 - dx / 2, 60 - 1.5 * r, c.s],
        [60 + dx / 2, 60 + 1.5 * r, c.s],
        [60 - dx / 2, 60 + 1.5 * r, c.s]
      ];
      b = '<rect width="120" height="120" fill="' + c.bg + '"/>';
      g = '';
      for (var h = 0; h < centers.length; h++) {
        var pts = hexPoints(centers[h][0], centers[h][1], r - 0.8);
        b += '<polygon points="' + pts + '" fill="' + centers[h][2] + '" stroke="' + c.bg + '" stroke-width="1.5"/>';
        g += '<polygon points="' + pts + '" fill="none" stroke="' + c.ink + '" stroke-width="1.3"/>';
      }
      return { family: 'English Paper Piecing', structure: '7-Hexagon Flower Rosette', grid: 'Hexagonal Lattice', block: b, anatomy: makeAnatomy(b, g), repeat: makeRepeat(b) };
    }

    if (key === 'nine_patch_star') {
      b = '<rect width="120" height="120" fill="' + c.bg + '"/>' +
          '<polygon points="36,36 60,8 84,36" fill="' + c.p + '"/>' +
          '<polygon points="84,36 112,60 84,84" fill="' + c.p + '"/>' +
          '<polygon points="84,84 60,112 36,84" fill="' + c.p + '"/>' +
          '<polygon points="36,84 8,60 36,36" fill="' + c.p + '"/>';
      for (var nr = 0; nr < 3; nr++) {
        for (var nc = 0; nc < 3; nc++) {
          var nf = ((nr + nc) % 2 === 0) ? c.s : c.bg;
          b += '<rect x="' + (36 + nc * 16) + '" y="' + (36 + nr * 16) + '" width="16" height="16" fill="' + nf + '"/>';
        }
      }
      g = '<rect x="36" y="36" width="48" height="48" fill="none" stroke="' + c.ink + '" stroke-width="1.3"/>' +
          '<polygon points="36,36 60,8 84,36 112,60 84,84 60,112 36,84 8,60" fill="none" stroke="' + c.ink + '" stroke-width="1.3"/>';
      return { family: 'Star & Nine-Patch', structure: '9-Patch Center + Sawtooth Points', grid: '3×3 Core + Star', block: b, anatomy: makeAnatomy(b, g), repeat: makeRepeat(b) };
    }

    if (key === 'milky_way') {
      b = '<rect width="120" height="120" fill="' + c.bg + '"/>' +
          '<polygon points="60,10 72,48 110,60 72,72 60,110 48,72 10,60 48,48" fill="' + c.p + '"/>' +
          '<rect x="14" y="14" width="22" height="22" fill="' + c.s + '"/>' +
          '<rect x="84" y="14" width="22" height="22" fill="' + c.s + '"/>' +
          '<rect x="14" y="84" width="22" height="22" fill="' + c.s + '"/>' +
          '<rect x="84" y="84" width="22" height="22" fill="' + c.s + '"/>' +
          '<rect x="50" y="50" width="20" height="20" fill="' + c.bg + '"/>';
      g = gridGuides(3) + '<polygon points="60,10 72,48 110,60 72,72 60,110 48,72 10,60 48,48" fill="none" stroke="' + c.ink + '" stroke-width="1.3"/>';
      return { family: 'Star Block', structure: '4-Pointed Star & Corner Blocks', grid: '3×3 Grid', block: b, anatomy: makeAnatomy(b, g), repeat: makeRepeat(b) };
    }

    if (key === 'betsys_dress') {
      // Overlapping Sawtooth Star and Floating Square
      b = '<rect width="120" height="120" fill="' + c.bg + '"/>' +
          '<polygon points="36,36 60,10 84,36" fill="' + c.p + '"/>' +
          '<polygon points="84,36 110,60 84,84" fill="' + c.p + '"/>' +
          '<polygon points="84,84 60,110 36,84" fill="' + c.p + '"/>' +
          '<polygon points="36,84 10,60 36,36" fill="' + c.p + '"/>' +
          '<rect x="36" y="36" width="48" height="48" fill="' + c.s + '"/>' +
          '<rect x="44" y="44" width="32" height="32" fill="' + c.bg + '"/>' +
          '<rect x="50" y="50" width="20" height="20" fill="' + c.p + '"/>' +
          '<rect x="8" y="8" width="20" height="20" fill="' + c.s + '" opacity="0.85"/>' +
          '<rect x="92" y="8" width="20" height="20" fill="' + c.s + '" opacity="0.85"/>' +
          '<rect x="8" y="92" width="20" height="20" fill="' + c.s + '" opacity="0.85"/>' +
          '<rect x="92" y="92" width="20" height="20" fill="' + c.s + '" opacity="0.85"/>';
      g = gridGuides(4) +
          '<polygon points="36,36 60,10 84,36 110,60 84,84 60,110 36,84 10,60" fill="none" stroke="' + c.ink + '" stroke-width="1.3"/>' +
          '<rect x="44" y="44" width="32" height="32" fill="none" stroke="' + c.ink + '" stroke-width="1.3"/>';
      return { family: 'Star & Floating Square', structure: 'Sawtooth Star + Floating Squares', grid: '4×4 Overlapping', block: b, anatomy: makeAnatomy(b, g), repeat: makeRepeat(b) };
    }

    if (key === 'white_dogwood') {
      // 4-petal white dogwood blossom with notched tips & golden center
      b = '<rect width="120" height="120" fill="' + c.p + '"/>' +
          '<rect x="8" y="8" width="104" height="104" fill="' + c.bg + '"/>' +
          '<path d="M60,54 C46,38 46,20 56,18 L60,24 L64,18 C74,20 74,38 60,54 Z" fill="#FFFFFF" stroke="' + c.s + '" stroke-width="1.5"/>' +
          '<path d="M60,66 C46,82 46,100 56,102 L60,96 L64,102 C74,100 74,82 60,66 Z" fill="#FFFFFF" stroke="' + c.s + '" stroke-width="1.5"/>' +
          '<path d="M54,60 C38,46 20,46 18,56 L24,60 L18,64 C20,74 38,74 54,60 Z" fill="#FFFFFF" stroke="' + c.s + '" stroke-width="1.5"/>' +
          '<path d="M66,60 C82,46 100,46 102,56 L96,60 L102,64 C100,74 82,74 66,60 Z" fill="#FFFFFF" stroke="' + c.s + '" stroke-width="1.5"/>' +
          '<circle cx="60" cy="60" r="8" fill="#DFB64D" stroke="' + c.s + '" stroke-width="1.5"/>';
      g = gridGuides(2) + '<circle cx="60" cy="60" r="42" fill="none" stroke="' + c.ink + '" stroke-width="1.1" stroke-dasharray="3 2"/>';
      return { family: 'Appliqué & Embroidery', structure: '4-Petal Dogwood Blossom', grid: 'Bordered Medallion', block: b, anatomy: makeAnatomy(b, g), repeat: makeRepeat(b) };
    }

    if (key === 'iowa_wild_rose') {
      b = '<rect width="120" height="120" fill="' + c.bg + '"/>';
      for (var p = 0; p < 5; p++) {
        b += '<ellipse cx="60" cy="34" rx="14" ry="20" fill="' + c.p + '" transform="rotate(' + (p * 72) + ' 60 60)"/>';
      }
      b += '<circle cx="60" cy="60" r="10" fill="' + c.a + '"/>';
      g = '<circle cx="60" cy="60" r="44" fill="none" stroke="' + c.ink + '" stroke-width="1.1" stroke-dasharray="3 2"/>' +
          '<circle cx="60" cy="60" r="10" fill="none" stroke="' + c.ink + '" stroke-width="1.3"/>';
      return { family: 'Floral Appliqué', structure: '5-Petal Wild Rose', grid: '5-Fold Radial', block: b, anatomy: makeAnatomy(b, g), repeat: makeRepeat(b) };
    }

    if (key === 'hearts') {
      b = '<rect width="120" height="120" fill="' + c.bg + '"/>' +
          '<rect x="8" y="8" width="104" height="104" fill="none" stroke="' + c.s + '" stroke-width="4" stroke-dasharray="6 4"/>' +
          '<path d="M60,92 C32,74 22,56 26,40 C30,26 48,24 60,40 C72,24 90,26 94,40 C98,56 88,74 60,92 Z" fill="' + c.p + '"/>';
      g = '<line x1="60" y1="12" x2="60" y2="108" stroke="' + c.ink + '" stroke-width="1" stroke-dasharray="3 2"/>' +
          '<path d="M60,92 C32,74 22,56 26,40 C30,26 48,24 60,40 C72,24 90,26 94,40 C98,56 88,74 60,92 Z" fill="none" stroke="' + c.ink + '" stroke-width="1.4"/>';
      return { family: 'Appliqué Baby Quilt', structure: 'Heart Motif + Scalloped Border', grid: 'Centered Block', block: b, anatomy: makeAnatomy(b, g), repeat: makeRepeat(b) };
    }

    if (key === 'embroidered_sashed') {
      b = '<rect width="120" height="120" fill="' + c.p + '"/>' +
          '<rect x="14" y="14" width="92" height="92" fill="' + c.bg + '"/>' +
          '<rect x="22" y="22" width="76" height="76" fill="none" stroke="' + c.p + '" stroke-width="1.5" stroke-dasharray="4 3"/>' +
          '<circle cx="60" cy="60" r="18" fill="none" stroke="' + c.p + '" stroke-width="2"/>' +
          '<circle cx="52" cy="54" r="3" fill="' + c.p + '"/>' +
          '<circle cx="68" cy="54" r="3" fill="' + c.p + '"/>';
      g = '<rect x="14" y="14" width="92" height="92" fill="none" stroke="' + c.ink + '" stroke-width="1.4"/>' +
          '<rect x="22" y="22" width="76" height="76" fill="none" stroke="' + c.ink + '" stroke-width="1" stroke-dasharray="3 2"/>';
      return { family: 'Embroidered Blocks', structure: 'Sashed Motif Squares', grid: '3×4 Sashed Grid', block: b, anatomy: makeAnatomy(b, g), repeat: makeRepeat(b) };
    }

    if (key === 'sun_bonnet_sue') {
      b = '<rect width="120" height="120" fill="' + c.bg + '"/>' +
          '<rect x="10" y="10" width="100" height="100" fill="none" stroke="' + c.p + '" stroke-width="3"/>' +
          '<ellipse cx="56" cy="40" rx="22" ry="16" fill="' + c.s + '"/>' +
          '<path d="M44,54 L76,54 L86,96 L36,96 Z" fill="' + c.p + '"/>';
      g = '<rect x="10" y="10" width="100" height="100" fill="none" stroke="' + c.ink + '" stroke-width="1.2"/>' +
          '<ellipse cx="56" cy="40" rx="22" ry="16" fill="none" stroke="' + c.ink + '" stroke-width="1.3"/>';
      return { family: 'Figural Appliqué', structure: 'Bonnet & Dress Silhouette', grid: 'Sashed Blocks', block: b, anatomy: makeAnatomy(b, g), repeat: makeRepeat(b) };
    }

    // Default clean 9-patch / star geometric block for any other or newly added quilt
    b = '<rect width="120" height="120" fill="' + c.bg + '"/>';
    for (var dr = 0; dr < 3; dr++) {
      for (var dc = 0; dc < 3; dc++) {
        var df = ((dr + dc) % 2 === 0) ? c.p : ((dr === 1 || dc === 1) ? c.s : c.bg);
        b += '<rect x="' + (dc * 40) + '" y="' + (dr * 40) + '" width="40" height="40" fill="' + df + '" stroke="' + c.bg + '" stroke-width="1"/>';
      }
    }
    g = gridGuides(3);
    return { family: 'Traditional Patchwork', structure: 'Nine-Patch Block', grid: '3×3 Grid', block: b, anatomy: makeAnatomy(b, g), repeat: makeRepeat(b) };
  }

  function matchPatternKey(quilt) {
    var name = String((quilt && quilt.quilt_design) || '').toLowerCase();
    var notes = String((quilt && quilt.notes) || '').toLowerCase();
    var combined = name + ' ' + notes;

    if (/drunkard/.test(combined)) return 'drunkards_path';
    if (/boston\s*commons/.test(combined)) return 'boston_commons';
    if (/tulip/.test(combined)) return 'tulip_time';
    if (/burgoyne/.test(combined)) return 'burgoyne_surrounded';
    if (/flying\s*geese/.test(combined)) return 'flying_geese';
    if (/blazing\s*star/.test(combined)) return 'blazing_star';
    if (/whig\s*rose/.test(combined)) return 'whig_rose';
    if (/devil/.test(combined)) return 'devils_puzzle';
    if (/flower\s*garden|hexagon/.test(combined)) return 'flower_garden';
    if (/nine\s*patch\s*star/.test(combined)) return 'nine_patch_star';
    if (/milky\s*way/.test(combined)) return 'milky_way';
    if (/betsy'?s\s*dress|sawtooth\s*star.*floating/.test(combined)) return 'betsys_dress';
    if (/dogwood/.test(combined)) return 'white_dogwood';
    if (/wild\s*rose/.test(combined)) return 'iowa_wild_rose';
    if (/heart/.test(combined)) return 'hearts';
    if (/puppy|embroidered/.test(combined)) return 'embroidered_sashed';
    if (/sun\s*bonnet/.test(combined)) return 'sun_bonnet_sue';
    return 'default';
  }

  function analyzePattern(quilt) {
    var palette = parsePalette(quilt && quilt.color);
    var c = pickColors(palette);
    var key = matchPatternKey(quilt);
    var built = buildPattern(key, c);
    return {
      family: built.family,
      structure: built.structure,
      grid: built.grid,
      palette: palette,
      svgBlock: svgWrap(built.block),
      svgAnatomy: built.anatomy,
      svgRepeat: built.repeat
    };
  }

  window.QuiltPatterns = {
    parsePalette: parsePalette,
    analyzePattern: analyzePattern
  };
})();

const SKIN = "#FFE0CC";
const SKIN_SHADE = "#F2BFA3";
const INK = "#0F172A";
const COLORS = {
  hair: ["#1E293B", "#7C4A2D", "#F59E0B", "#F472B6", "#38BDF8"],
  eyes: ["#0EA5E9", "#10B981", "#8B5CF6", "#F59E0B", "#EF4444"],
  outfit: ["#0EA5E9", "#1E293B", "#EF4444", "#10B981", "#8B5CF6"],
  gear: ["#0F172A", "#94A3B8", "#F43F5E", "#FBBF24", "#0EA5E9"],
};
// Thumbnail viewBox per part (the real avatar, cropped to where the part sits)
const CROPS = {
  hair: "20 0 160 160",
  eyes: "50 72 100 100",
  outfit: "20 100 160 160",
  gear: "20 10 160 160",
};

// SVG helpers
const shape = (d, fill, extra = "") =>
  `<path d="${d}" fill="${fill}" ${extra}/>`;
const line = (d, stroke, width = 3, extra = "") =>
  `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
const shade = (d) => shape(d, "#000", 'opacity=".14"');
const pair = (svg) =>
  `${svg}<g transform="translate(200 0) scale(-1 1)">${svg}</g>`;

// Layers: each style is (color) => svg. Hair returns [behind head, in front].
const FRINGE =
  "M50 100C44 52 68 28 100 28C134 28 158 52 150 100C146 84 140 74 130 68C122 80 108 82 98 70C90 82 74 80 66 66C58 74 52 86 50 100Z";
const SPIKES =
  "M50 100C44 70 50 50 60 40L64 18L80 36L96 10L112 36L132 16L138 40C150 52 156 74 150 100C146 84 140 74 130 68L122 82L106 66L98 84L86 68L72 80L66 68C58 74 52 86 50 100Z";
const cap = (c, d = FRINGE) =>
  shape(d, c) + line("M72 44Q100 32 128 44", "#fff", 4, 'opacity=".3"');
const HAIR = [
  (c) => ["", cap(c)],
  (c) => [
    shape(
      "M46 96C40 48 70 24 100 24S160 48 154 96L160 190C140 200 60 200 40 190Z",
      c,
    ),
    cap(c) + pair(shape("M50 100L44 178C52 186 64 182 66 172L62 104Z", c)),
  ],
  (c) => ["", cap(c, SPIKES)],
  (c) => [
    pair(
      shape("M56 70C26 74 12 124 26 184C44 172 56 140 62 98Z", c) +
        '<circle cx="56" cy="74" r="6" fill="#F43F5E"/>',
    ),
    cap(c),
  ],
];

const EYES = [
  (c) =>
    `<ellipse rx="11" ry="13" fill="#fff"/><ellipse cy="1" rx="8" ry="11" fill="${c}"/><ellipse cy="2" rx="4.5" ry="6" fill="${INK}"/><circle cx="-3" cy="-4" r="2.8" fill="#fff"/>` +
    line("M-12 -6Q0 -17 12 -6", INK),
  (c) =>
    shape("M-13 3Q0 -12 13 -3Q0 11 -13 3Z", "#fff") +
    `<ellipse rx="5" ry="5.5" fill="${c}"/><ellipse cy=".5" rx="2.6" ry="3.4" fill="${INK}"/><circle cx="-1.8" cy="-2.4" r="1.6" fill="#fff"/>` +
    line("M-14 3Q0 -13 14 -4", INK, 3.2),
  (c) =>
    shape("M-11 0A11 9 0 0 0 11 0Z", "#fff") +
    shape("M-7 0A7 7 0 0 0 7 0Z", c) +
    shape("M-3.5 0A3.5 4 0 0 0 3.5 0Z", INK) +
    line("M-13 0H13", INK, 3.2),
  (c) => line("M-11 4Q0 -10 11 4", c, 4),
].map((eye) => (c) => pair(`<g transform="translate(78 112)">${eye(c)}</g>`));

const BODY = "M30 240C30 196 52 172 100 168S170 196 170 240Z";
const neckline = (d) => shape(d, SKIN_SHADE);
const OUTFIT = [
  (c) =>
    shape(BODY, c) +
    neckline("M72 170Q100 200 128 170Z") +
    line("M68 172Q100 206 132 172", "#000", 9, 'opacity=".18"') +
    line("M92 194V214M108 194V214", "#fff", 2.5) +
    shade("M68 224H132L138 240H62Z"),
  (c) =>
    shape(BODY, c) +
    neckline("M80 169Q100 184 120 169Z") +
    shape("M80 169Q100 184 120 169L100 214Z", "#F8FAFC") +
    shape("M100 184L95 192L100 214L105 192Z", "#EF4444") +
    shade("M80 169L100 214L66 196Z") +
    shade("M120 169L100 214L134 196Z"),
  (c) =>
    shape(BODY, "#E2E8F0") +
    neckline("M80 170Q100 190 120 170Z") +
    shape("M70 170L100 222L130 170L152 184L100 240L48 184Z", c) +
    line("M52 186L100 236L148 186", "#fff", 2) +
    shape("M100 214L89 228L100 224L111 228Z", "#EF4444"),
  (c) =>
    shape(BODY, c) +
    neckline("M80 170Q100 192 120 170Z") +
    line("M78 170Q100 192 122 170", "#F8FAFC", 7) +
    line("M100 190V240", "#F8FAFC", 2.5) +
    pair(line("M38 204Q33 222 33 240", "#F8FAFC", 4)),
];

const GEAR = [
  (c) =>
    `<g fill="#fff" fill-opacity=".25" stroke="${c}" stroke-width="3"><rect x="58" y="98" width="38" height="28" rx="10"/><rect x="104" y="98" width="38" height="28" rx="10"/></g>` +
    line("M96 110H104M58 106L50 103M142 106L150 103", c),
  (c) =>
    line("M48 108C42 28 158 28 152 108", c, 6) +
    pair(
      `<rect x="38" y="94" width="18" height="34" rx="8" fill="${c}"/><rect x="42" y="100" width="5" height="22" rx="2.5" fill="#fff" opacity=".35"/>`,
    ),
  (c) =>
    pair(
      shape("M54 58L56 10L92 34Z", c) + shape("M62 46L63 24L80 35Z", "#FDA4AF"),
    ),
  (c) => line("M112 54L130 68M114 68L130 52", c, 4.5),
];

const STYLES = { hair: HAIR, eyes: EYES, outfit: OUTFIT, gear: GEAR };
const NECK = shape("M88 146H112V180H88Z", SKIN_SHADE);
const FACE =
  pair(`<circle cx="54" cy="106" r="8" fill="${SKIN}"/>`) +
  shape(
    "M54 98C54 62 74 44 100 44C126 44 146 62 146 98C146 128 124 156 100 162C76 156 54 128 54 98Z",
    SKIN,
  ) +
  pair(
    '<ellipse cx="70" cy="128" rx="9" ry="4.5" fill="#FDA4AF" opacity=".55"/>' +
      line("M66 92Q78 85 90 90", "#334155", 2.5),
  ) +
  line("M92 138Q100 144 108 138", "#9A3412", 2.5);

const layer = (a, part) =>
  STYLES[part][a[part].style](COLORS[part][a[part].color]);
const draw = (a) => {
  const [hairBack, hairFront] = layer(a, "hair");
  return `${hairBack}${NECK}${layer(a, "outfit")}${FACE}${layer(a, "eyes")}${hairFront}${layer(a, "gear")}`;
};
const makeAvatar = (roll = () => 0) =>
  Object.fromEntries(
    Object.keys(STYLES).map((part) => [
      part,
      { style: roll(STYLES[part].length), color: roll(COLORS[part].length) },
    ]),
  );

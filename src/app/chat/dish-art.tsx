// Pictures of food, chosen from the dish name. They are drawings on purpose:
// the dataset has no photos, and a photo of another plate would mislead people.

import type { ReactNode } from "react";

type Spot = [x: number, y: number, turn?: number];

// Each drawing fills a circle in the middle of a 100 by 100 square.
const FILLINGS = {
  rice: (
    <>
      <circle cx="50" cy="50" r="29" fill="#f4c64f" />
      {grains().map(([x, y, turn], i) => (
        <ellipse key={i} cx={x} cy={y} rx="3.4" ry="1.1" fill={["#fff3cf", "#ffe08a", "#f0962e"][i % 3]} transform={`rotate(${turn} ${x} ${y})`} />
      ))}
      {spots([[38, 42], [60, 38], [56, 62]], (x, y) => <circle cx={x} cy={y} r="4.500" fill="none" stroke="#b0486b" strokeWidth="1.8" />)}
      {spots([[47, 34, 20], [66, 52, 80], [40, 60, -30]], leaf)}
    </>
  ),
  noodles: (
    <>
      <circle cx="50" cy="50" r="29" fill="#c9822f" />
      {[-20, -13, -6, 1, 8, 15, 22].map((y) => (
        <path key={y} d={`M26 ${50 + y}q6-7 12 0t12 0 12 0 12 0`} fill="none" stroke={y % 2 ? "#ffd98a" : "#f4bb58"} strokeWidth="4" strokeLinecap="round" />
      ))}
      {spots([[38, 40, 30], [60, 47, -40], [46, 62, 10]], (x, y, turn) => <rect x={x - 7} y={y - 1.5} width="14" height="3" rx="1.500" fill="#e2502f" transform={`rotate(${turn} ${x} ${y})`} />)}
      {spots([[56, 36, 60], [36, 55, -20], [62, 62, 20]], leaf)}
    </>
  ),
  paneer: (
    <>
      <circle cx="50" cy="50" r="29" fill="#dd5a26" />
      <path d="M30 44c10-10 28-9 38 1M32 60c9 9 27 9 35-1" fill="none" stroke="#f28a4c" strokeWidth="3" strokeLinecap="round" />
      {spots([[40, 40, 12], [58, 38, -18], [48, 53, 30], [64, 55, 8], [38, 60, -10]], (x, y, turn) => (
        <g transform={`rotate(${turn} ${x} ${y})`}>
          <rect x={x - 5.5} y={y - 4} width="12" height="11" rx="2" fill="#e8c795" />
          <rect x={x - 6} y={y - 6} width="12" height="11" rx="2" fill="#fff6e0" />
        </g>
      ))}
      {spots([[50, 34, 20], [55, 64, 70]], leaf)}
    </>
  ),
  curry: (
    <>
      <circle cx="50" cy="50" r="29" fill="#c4521d" />
      <path d="M50 50c0-5 8-5 8 1s-13 9-16 0 9-17 19-12 9 22-3 25" fill="none" stroke="#ffe3b3" strokeWidth="3" strokeLinecap="round" />
      {spots([[37, 42], [63, 58], [44, 65]], (x, y) => <ellipse cx={x} cy={y} rx="7" ry="5" fill="#8f3413" />)}
      {spots([[56, 34, 30], [36, 57, -20]], leaf)}
    </>
  ),
  chaat: (
    <>
      <circle cx="50" cy="50" r="29" fill="#f1e3c4" />
      {spots([[39, 39], [61, 39], [39, 61], [61, 61], [50, 50]], (x, y) => (
        <>
          <circle cx={x} cy={y} r="10" fill="#d98a2b" />
          <circle cx={x - 2} cy={y - 2} r="7" fill="#f0b24f" />
          <circle cx={x} cy={y} r="4.500" fill="#5b7f2f" />
          <circle cx={x + 1} cy={y - 1} r="1.8" fill="#c22f1c" />
        </>
      ))}
    </>
  ),
  salad: (
    <>
      <circle cx="50" cy="50" r="29" fill="#4f9440" />
      {spots([[36, 40, 20], [55, 33, 80], [68, 47, 140], [62, 65, 200], [42, 67, 260], [31, 55, 320], [50, 50, 45]], (x, y, turn) => (
        <path d={`M${x - 9} ${y}q9-10 18 0-9 10-18 0z`} fill={turn! % 40 ? "#8ccb5a" : "#6db548"} transform={`rotate(${turn} ${x} ${y})`} />
      ))}
      {spots([[43, 44], [60, 42], [54, 60]], (x, y) => <circle cx={x} cy={y} r="5" fill="#e8452f" stroke="#ff8d75" strokeWidth="1.500" />)}
      {spots([[36, 52], [64, 54]], (x, y) => <circle cx={x} cy={y} r="4" fill="#f7fbe8" stroke="#a7d17c" strokeWidth="1.500" />)}
    </>
  ),
  idli: (
    <>
      <circle cx="50" cy="50" r="29" fill="#e6efe4" />
      {spots([[42, 41], [60, 45], [44, 60]], (x, y) => (
        <>
          <circle cx={x} cy={y + 1.5} r="11" fill="#d9cfb8" />
          <circle cx={x} cy={y} r="11" fill="#fffaf0" />
        </>
      ))}
      <circle cx="63" cy="64" r="8" fill="#9c4a1c" />
      <circle cx="63" cy="64" r="6" fill="#e07a2c" />
      {spots([[63, 63, 20]], leaf)}
    </>
  ),
  sweet: (
    <>
      <circle cx="50" cy="50" r="29" fill="#e9a94a" />
      {spots([[40, 41], [60, 41], [50, 58]], (x, y) => (
        <>
          <circle cx={x} cy={y} r="11" fill="#6e3318" />
          <circle cx={x - 3} cy={y - 4} r="3" fill="#b8683a" />
        </>
      ))}
      {spots([[41, 40, 20], [61, 42, 70], [50, 57, -30]], (x, y, turn) => <ellipse cx={x} cy={y} rx="3.500" ry="1.4" fill="#a9d36c" transform={`rotate(${turn} ${x} ${y})`} />)}
    </>
  ),
  dosa: (
    <>
      <circle cx="50" cy="50" r="31" fill="#6fa052" />
      <g transform="rotate(-24 50 50)">
        <rect x="15" y="41" width="70" height="20" rx="10" fill="#b8691f" />
        <rect x="15" y="39" width="70" height="19" rx="9.500" fill="#e39a3b" />
        <path d="M24 45h50M30 51h38" stroke="#f7ca7a" strokeWidth="2.500" strokeLinecap="round" />
      </g>
      <circle cx="65" cy="68" r="8" fill="#e9efe0" />
      <circle cx="65" cy="68" r="6" fill="#fffdf5" />
      <circle cx="34" cy="31" r="8" fill="#e9efe0" />
      <circle cx="34" cy="31" r="6" fill="#d4431f" />
    </>
  ),
  seafood: (
    <>
      <circle cx="50" cy="50" r="29" fill="#e2752c" />
      {spots([[41, 42, 0], [60, 46, 130], [47, 62, 250]], (x, y, turn) => (
        <g transform={`rotate(${turn} ${x} ${y})`}>
          <path d={`M${x - 7} ${y + 5}a9 9 0 1 1 14 0`} fill="none" stroke="#ffc3a1" strokeWidth="6" strokeLinecap="round" />
          <path d={`M${x + 7} ${y + 5}l4 5`} stroke="#d8401f" strokeWidth="3.500" strokeLinecap="round" />
        </g>
      ))}
      {spots([[57, 32, 30], [34, 56, -20]], leaf)}
    </>
  ),
};

type Kind = keyof typeof FILLINGS;

// The first match wins, so "Paneer Biryani" is drawn as rice.
const KINDS: [words: RegExp, kind: Kind, tile: string, bowl: string][] = [
  [/biryani|rice|khichdi|thali/i, "rice", "#ffdf9e", "#8c4a2f"],
  [/noodle|manchurian/i, "noodles", "#ffc9b5", "#26343b"],
  [/dosa|roll|paratha/i, "dosa", "#ffe2a8", "#f6f1e4"],
  [/idli|medu|upma|custard|rasmalai/i, "idli", "#c5e8d3", "#c8692f"],
  [/salad|bowl|sprout/i, "salad", "#d6f0b8", "#b98b5e"],
  [/paneer/i, "paneer", "#ffcdb2", "#5c4033"],
  [/puri|bhel|dabeli|pav|bhature|chaat/i, "chaat", "#ffd9a0", "#2f7a68"],
  [/brownie|gulab|chikki|dessert|sweet/i, "sweet", "#f9c9d0", "#fffaf0"],
  [/fish|prawn|crab/i, "seafood", "#b9e1ea", "#2b5d80"],
];

export function DishArt({ name, className = "" }: { name: string; className?: string }) {
  const [, kind, tile, bowl] = KINDS.find(([words]) => words.test(name)) ?? [null, "curry" as Kind, "#ffd0ad", "#3f2d25"];

  return (
    <svg viewBox="0 0 100 100" className={className} style={{ background: tile }} aria-hidden>
      <circle cx="50" cy="54" r="38" fill="#000" opacity="0.1" />
      <circle cx="50" cy="50" r="38" fill={bowl} />
      <circle cx="50" cy="50" r="33" fill="#fff" opacity="0.16" />
      {FILLINGS[kind]}
    </svg>
  );
}

// Draws the same small shape in several places.
function spots(places: Spot[], draw: (x: number, y: number, turn?: number) => ReactNode) {
  return places.map(([x, y, turn], i) => <g key={i}>{draw(x, y, turn)}</g>);
}

function leaf(x: number, y: number, turn = 0) {
  return <path d={`M${x - 5} ${y}q5-6 10 0-5 6-10 0z`} fill="#4c9a4a" transform={`rotate(${turn} ${x} ${y})`} />;
}

// Rice: rings of grains, each one turned a little differently.
function grains(): [number, number, number][] {
  return [5, 11, 17, 23].flatMap((radius) => {
    const count = radius * 1.4;
    return Array.from({ length: Math.round(count) }, (_, i): [number, number, number] => {
      const angle = (i / Math.round(count)) * Math.PI * 2 + radius;
      return [Math.round(50 + radius * Math.cos(angle)), Math.round(50 + radius * Math.sin(angle)), (i * 47 + radius * 13) % 180];
    });
  });
}

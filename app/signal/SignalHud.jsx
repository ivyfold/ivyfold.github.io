"use client";

import "./SignalHud.css";

// Botanical plates and technical drawings in a common 100-unit square.
function Leaf() {
  return (
    <g transform="rotate(39 50 50)">
      <path fill="currentColor" fillOpacity=".11" d="M50 94C7 71 20 33 50 3C78 29 94 70 50 94Z" />
      <path strokeWidth="2" d="M50 100Q53 70 50 4" />
      {[1,-1].map(side => (
        <g key={side} transform={side === 1 ? undefined : "translate(100 2) scale(-1 1)"}>
          {[10,17,22,25,26,23,16].map((w,i) => (
            <g key={i} transform={`translate(51 ${31+i*10})`}>
              <path d={`M0 0Q${w*.63} -3 ${w} -15`} />
              <path opacity=".65" strokeWidth=".84" d={`M${w*.4} -3l1 -7M${w*.65} -7l1 -7M1 5l${w*.8} -8`} />
            </g>
          ))}
        </g>
      ))}
    </g>
  );
}

function Dial({children}) {
  return (
    <g>
      <circle cx="50" cy="50" r="48" opacity=".65" strokeDasharray="1 5.28" strokeWidth="3" />
      <circle cx="50" cy="50" r="44" opacity=".39" />
      <g className="signal-hud-orbit">
        <circle cx="50" cy="50" r="44" strokeDasharray="33 72 9 162.46" strokeWidth="2.2" />
        <circle cx="94" cy="50" r="2.8" fill="currentColor" />
      </g>
      {children}
    </g>
  );
}

function Plant() {
  return (
    <>
      <path d="M14 96 Q50 57 47 22 M45 49Q66 36 73 7 M38 65Q69 66 91 47 M31 76Q13 61 12 40" />
      <path fill="currentColor" fillOpacity=".14" d="M45 49Q24 35 43 4Q61 28 45 49ZM45 49Q46 10 76 4Q85 38 45 49ZM38 65Q65 39 95 45Q80 76 38 65ZM31 76Q-1 71 10 35Q38 53 31 76Z" />
      <path opacity=".72" d="M32 60L14 55 M24 68L12 65 M45 38L36 26 M54 41L60 19 M63 31L74 26 M51 64L61 54 M65 60L76 65" />
    </>
  );
}

function Roots() {
  return (
    <g>
      <path d="M48 1C48 35 17 14 7 52M51 2C51 26 66 44 63 79L68 94M52 2C53 33 94 17 98 57M50 3Q47 30 31 41T10 81M49 3Q47 36 46 50T36 97M51 17Q78 42 83 79" />
      <path opacity=".8" strokeWidth="1.2" d="M28 25L18 23L2 33 M39 19L27 33L19 48 M20 43L9 54L6 67 M24 47L26 60L15 80L15 94 M47 32L35 56L33 82 M44 64L26 88 M47 41L54 68L50 90 M56 32L71 51L76 71L73 89 M63 62L56 78 M63 23L76 31L88 50 M78 26L88 21L95 26 M78 59L93 74" />
    </g>
  );
}

function Widgets() {
  return (
    <g strokeWidth="2.2">
      {[0,1,2,3].map(i => (
        <rect key={i} x={i%2*46+6} y={i>1 ? 52 : 6} width="39" height="39" rx="9" fill="currentColor" fillOpacity={i===3 ? ".4" : ".08"} />
      ))}
      <path d="M19 24Q38 7 62 59L55 56M62 59L65 52"/>
      <circle cx="50" cy="37" r="6" fill="currentColor" />
    </g>
  );
}

function Board({discs = false}) {
  return (
    <g>
      <rect x="5" y="5" width="90" height="90" fill="currentColor" fillOpacity=".06" />
      <path d={discs ? "M5 27.5H95M5 50H95M5 72.5H95M27.5 5V95M50 5V95M72.5 5V95" : "M5 35H95M5 65H95M35 5V95M65 5V95"}/>
      {discs ? [[39,39],[61,61],[61,39],[39,61],[84,61]].map(([x,y],i) => (
        <circle key={i} cx={x} cy={y} r="8.7" fill={i<2 ? "none" : "currentColor"} />
      )) : [[8,20,27],[5,50,27],[3,50,57],[9,80,57],[4,20,87]].map(([n,x,y]) => (
        <text key={n} x={x} y={y} textAnchor="middle" stroke="none" fill="currentColor" fontSize="21">{n}</text>
      ))}
    </g>
  );
}

function Dumbbell() {
  return (
    <g transform="rotate(-33 50 50)" strokeWidth="2">
      <path d="M26 46H74V54H26Z M2 44H9V56H2Z M91 44H98V56H91Z" />
      {[8,18,72,82].map((x,i) => (
        <rect key={x} x={x} y={i===0 || i===3 ? 31 : 21} width="10" height={i===0 || i===3 ? 38 : 58} rx="3" fill="currentColor" fillOpacity=".14" />
      ))}
      <path d="M31 54l6 -8m2 8l6 -8m2 8l6 -8m2 8l6 -8m2 8l6 -8" />
    </g>
  );
}

function Books() {
  return <path fill="currentColor" fillOpacity=".11" d="M5 43H83V61H5ZM8 61H94V79H8ZM3 79H84V96H3ZM16 42L32 4L94 29L88 43ZM16 19L84 43 M15 50H76M17 68H86M7 87H78" />;
}

function Egg() {
  return (
    <g transform="rotate(15 50 50)">
      <path d="M50 7C34 7 17 43 17 61A33 33 0 0 0 83 61C83 43 66 7 50 7Z" fill="currentColor" fillOpacity=".1" />
      <g fill="currentColor">
        <ellipse cx="44" cy="24" rx="6" ry="4" />
        <ellipse cx="66" cy="35" rx="4" ry="6" />
        <ellipse cx="26" cy="57" rx="4" ry="7" />
        <circle cx="64" cy="80" r="5" />
        <circle cx="38" cy="75" r="5" />
        <ellipse cx="43" cy="51" rx="2" ry="4" />
        <ellipse cx="62" cy="51" rx="2" ry="4" />
      </g>
      <ellipse cx="53" cy="60" rx="4" ry="6" />
    </g>
  );
}

function Cart() {
  return (
    <g strokeWidth="2.5">
      <path d="M9 38H91L86 67H14ZM5 32H95V38H5ZM21 68V81H78V68M17 32V14M7 14H27M2 74H9M86 80H98" />
      {[22,78].map(x => <circle key={x} cx={x} cy="81" r="10" fill="currentColor" fillOpacity=".35" />)}
    </g>
  );
}

const diagrams = {
  leafia: {
    ja: ["植物の詳細", "水やり", "お世話の記録", "植え替え"],
    en: ["Plant details", "Watering", "Care history", "Repotting"],
    upper: <Leaf />,
    middle: <Dial><path d="M50 18C46 29 29 43 29 57A21 21 0 0 0 71 57C71 43 54 29 50 18ZM36 57Q36 67 45 70" fill="currentColor" fillOpacity=".18" /></Dial>,
    lower: <Roots />,
    lateral: <Plant />,
    levels: [12,21,22,37,39,51,56,68],
  },
  widgetplay: {
    ja: ["ナンプレ", "リバーシ", "タイルを合成", "ホーム画面"],
    en: ["Sudoku", "Reversi", "Merge tiles", "Home Screen"],
    upper: <Board />,
    middle: <Board discs />,
    lower: <Widgets />,
    lateral: <path d="M44 17H56V36H75V48H56V67H44V48H25V36H44ZM37 81H45M56 81H64" strokeWidth="3" />,
    levels: [5,5,17,17,34,34,66,66],
  },
  loadnote: {
    ja: ["重量", "セット数", "種目別の推移", "メモ"],
    en: ["Weight", "Sets", "Progress", "Notes"],
    upper: <Dumbbell />,
    middle: <Dial><path d="M24 50H36L43 28L54 72L61 50H77" strokeWidth="3" /></Dial>,
    lower: <path d="M15 11H78V49M78 83V95H15ZM25 29H67M25 44H58M25 60H41M52 70L83 39L92 48L61 79L47 83ZM78 44L87 53" />,
    lateral: <path d="M12 22H88V88H12ZM12 40H88M30 14V28M70 14V28M25 61H34M55 61H73M25 74H46M56 74H64" />,
    levels: [8,28,23,41,37,48,46,67],
  },
  studyseed: {
    ja: ["本", "黒猫", "書斎のたね", "作成中"],
    en: ["Books", "Black cat", "StudySeed", "In progress"],
    upper: <Books />,
    middle: <path fill="currentColor" fillOpacity=".13" d="M16 16L36 33Q50 28 64 33L84 16V47C103 92 -1 92 16 47ZM28 51L38 53M62 53L72 51M46 59L50 62L54 59ZM15 60L2 58M16 65L3 68M85 60L98 58M84 65L97 68" />,
    lower: <Plant />,
    lateral: <path d="M50 25Q33 13 5 18V77Q33 72 50 84Q64 72 95 77V18Q67 13 50 25V84M15 30L40 33M15 40L40 43M15 50L40 53M85 30L61 33M85 40L61 43" />,
    levels: [5,12,14,26,45,54,59,68],
  },
  yolkaboo: {
    ja: ["たまご", "カート", "ジャンプ", "コース"],
    en: ["Egg", "Cart", "Jump", "Track"],
    upper: <Egg />,
    middle: <Cart />,
    lower: <path d="M12 91V11Q31 2 51 11T90 11V64Q71 74 51 64T12 64M31 7V60M51 11V64M71 16V69M12 28Q31 19 51 28T90 28M12 46Q31 37 51 46T90 46" />,
    lateral: <path d="M5 76Q51 -43 95 76M5 82H95M5 90H21M35 90H64M78 90H95" strokeDasharray="6 4" strokeWidth="3" />,
    levels: [8,34,52,64,64,52,34,8],
  },
};

function Plot({levels}) {
  const points = levels.map((h,i) => [130+i*29, 353-h]);
  return (
    <g>
      <path d="M117 282V361H348" opacity=".6" />
      <path opacity=".24" strokeWidth="1" d="M117 282H348M117 302H348M117 322H348M117 342H348M164 282V361M211 282V361M258 282V361M305 282V361M348 282V361" />
      <polyline className="signal-hud-trace" points={points.map(p => p.join(",")).join(" ")} pathLength="1" strokeWidth="2.5" />
      {points.map(([x,y],i) => (
        <g key={x}>
          <path opacity=".48" strokeWidth="4" d={`M${x} 359V${y+12}`} />
          <circle cx={x} cy={y} r={i===7 ? 4 : 2.8} fill="currentColor" />
        </g>
      ))}
      <circle className="signal-hud-pulse" cx={333} cy={points[7][1]} r="8" />
    </g>
  );
}

export default function SignalHud({slug, lang}) {
  const plate = diagrams[slug === "widgetgame" ? "widgetplay" : slug];
  if (!plate) return null;
  const labels = lang === "ja" ? plate.ja : plate.en;
  return (
    <svg key={slug} className="signal-hud" viewBox="0 0 360 500" aria-hidden="true"
      fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
      <path d="M101 4V487M102 132H351M102 242H351M102 379H351" strokeWidth="1" opacity=".3"/>
      <path opacity=".6" d="M98 132H105M98 242H105M98 379H105M5 60H16M5 225H16M5 444H16M87 60H96M87 225H96M87 444H96"/>
      <g transform="translate(119 13) scale(1.12)">{plate.upper}</g>
      <g transform="translate(125 138)">{plate.middle}</g>
      <g transform="translate(122 389)">{plate.lower}</g>
      <g opacity=".79">
        <g transform="translate(3 89) scale(.88)">{plate.lateral}</g>
        <path d="M47 185V303" strokeDasharray="2 8" />
        <circle cx="47" cy="248" r="4" fill="currentColor" />
        <g transform="translate(2 323) scale(.9)"><Dial><g transform="translate(19 19) scale(.62)">{plate.upper}</g></Dial></g>
      </g>
      {[53,174,423].map((y,i) => (
        <g key={y} transform={`translate(244 ${y})`}>
          <text fill="currentColor" stroke="none">{labels[[0,1,3][i]]}</text>
          <path strokeWidth="2.2" opacity=".7" d="M0 15H83 M0 22H45 M0 29H62 M0 36H24"/>
        </g>
      ))}
      <text x="117" y="269" fill="currentColor" stroke="none">{labels[2]}</text>
      <Plot levels={plate.levels} />
    </svg>
  );
}

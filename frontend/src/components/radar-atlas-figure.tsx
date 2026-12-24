import { useState } from "react";

const marks = [
  [273, 150], [288, 184], [305, 161], [317, 218], [334, 180], [349, 142],
  [365, 201], [381, 174], [397, 221], [412, 151], [430, 186], [446, 212],
  [291, 228], [324, 245], [352, 227], [387, 247], [422, 236], [455, 164],
];

export function RadarAtlasFigure({ figureNumber = "01", caption = "Regression signal" }: { figureNumber?: string; caption?: string }) {
  const [replay, setReplay] = useState(0);
  return (
    <figure className="radar-figure" aria-labelledby="radar-caption">
      <svg viewBox="0 0 620 430" role="img" aria-labelledby="radar-title radar-description">
        <title id="radar-title">Conceptual radar illustration</title>
        <desc id="radar-description">An engraved satellite dish beneath a circular instrument grid with paired quality observations and one labeled illustrative anomaly.</desc>
        <defs>
          <pattern id="dish-hatch" width="5" height="5" patternTransform="rotate(34)" patternUnits="userSpaceOnUse">
            <path d="M0 0v5" stroke="#173e2b" strokeOpacity=".55" strokeWidth=".7" />
          </pattern>
          <linearGradient id="scan-wedge" x1="0" x2="1" y1="1" y2="0">
            <stop offset="0" stopColor="#286345" stopOpacity=".02" />
            <stop offset="1" stopColor="#286345" stopOpacity=".32" />
          </linearGradient>
        </defs>
        <g className="radar-grid" fill="none" stroke="#526158">
          <circle cx="384" cy="190" r="138" strokeWidth="1.5" />
          <circle cx="384" cy="190" r="110" strokeDasharray="4 4" />
          <circle cx="384" cy="190" r="82" strokeDasharray="4 4" />
          <circle cx="384" cy="190" r="54" strokeDasharray="4 4" />
          <circle cx="384" cy="190" r="27" strokeDasharray="4 4" />
          {Array.from({ length: 12 }, (_, index) => {
            const angle = (index * Math.PI) / 6;
            return <line key={index} x1="384" y1="190" x2={384 + Math.cos(angle) * 138} y2={190 + Math.sin(angle) * 138} strokeOpacity=".7" />;
          })}
          <path key={replay} className={replay ? "radar-sweep radar-sweep-replay" : "radar-sweep"} d="M384 190L384 52A138 138 0 0 1 482 93Z" fill="url(#scan-wedge)" stroke="none" />
        </g>
        {marks.map(([x, y], index) => <circle key={index} cx={x} cy={y} r="4" fill="#286345" stroke="#f6f1e6" strokeWidth="1.2" />)}
        <circle cx="403" cy="276" r="5" fill="#b42e20" />
        <path d="M403 276l18 20" stroke="#b42e20" strokeWidth="1.5" />
        <rect x="414" y="291" width="77" height="29" fill="#fcf8ef" stroke="#b42e20" />
        <text x="452" y="311" textAnchor="middle" className="radar-red-label">−7 pp</text>
        <g className="radar-labels">
          <text x="399" y="61">+15 pp</text><text x="399" y="89">+10 pp</text><text x="399" y="117">+5 pp</text>
          <text x="399" y="145">0 pp</text><text x="399" y="173">−5 pp</text><text x="399" y="201">−10 pp</text><text x="399" y="229">−15 pp</text>
        </g>
        <g className="dish-engraving" stroke="#173e2b" strokeWidth="1.5" fill="#e6e3d3">
          <path d="M0 380q37-29 69-13 22-27 53-10 39-25 73 4 30-25 62-11 35-19 70 2 37-20 72 4 35-20 69 0 38-12 69 9" fill="none" />
          <path d="M0 393q50-20 87-9 43-22 78-5 47-21 91-1 40-19 76 0 46-22 92 0 48-22 96 1 43-12 100 8" fill="none" />
          <path d="M38 392h103v18H38zM62 376h74v16H62zM73 361h58v15H73z" />
          <path d="M146 275l-14 86h29l19-82" fill="#d4d0bd" />
          <path d="M139 287l-42 68m60-62 30 68m-47-80-13-67" fill="none" strokeWidth="2" />
          <path d="M102 275q-20-34-6-70 8-25 35-35 34 9 55 39 17 24 20 49-44 37-104 17z" fill="url(#dish-hatch)" />
          <path d="M111 271q-17-29-6-59 8-22 26-31 28 9 46 33 14 19 17 40-37 30-83 17z" fill="none" strokeWidth="2.5" />
          <path d="M98 205q52 16 108 53m-107-39q48 14 100 47m-94-65q44 14 89 42m-77-54q37 12 72 34m-57-44q26 8 50 23" fill="none" strokeWidth=".8" />
          <path d="M106 270l38-88m-25 95 51-83m-38 87 59-69m-76 70 65-54" fill="none" strokeWidth=".7" />
          <path d="M94 270l-5 12h40l5-12m13-2 8 12h36l1-12" fill="none" strokeWidth="2" />
          <path d="M143 277h31v16h-31zM130 351h43v10h-43z" />
          <path d="M0 410h620" fill="none" strokeWidth="2" />
        </g>
        <g className="radar-legend">
          <circle cx="548" cy="108" r="5" fill="#286345" /><text x="561" y="111">Observation</text><text x="561" y="126">(Δ quality)</text>
          <circle cx="548" cy="154" r="5" fill="#b42e20" /><text x="561" y="157">Anomaly</text><text x="561" y="172">(−7 pp)</text>
          <path d="M541 195h15" stroke="#526158" strokeDasharray="3 3" /><text x="561" y="198">Tolerance</text><text x="561" y="213">ring</text>
          <rect x="542" y="231" width="12" height="12" fill="#286345" fillOpacity=".32" /><text x="561" y="242">Radar scan</text><text x="561" y="257">(conceptual)</text>
        </g>
      </svg>
      <figcaption id="radar-caption"><span>Fig. {figureNumber}</span> / {caption} <button type="button" onClick={() => setReplay((value) => value + 1)} aria-label="Replay the conceptual radar sweep">↻</button></figcaption>
    </figure>
  );
}

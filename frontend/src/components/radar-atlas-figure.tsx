import { useState } from "react";

const marks = [
  [273, 150], [288, 184], [305, 161], [317, 218], [334, 180], [349, 142],
  [365, 201], [381, 174], [397, 221], [412, 151], [430, 186], [446, 212],
  [291, 228], [324, 245], [352, 227], [387, 247], [422, 236], [455, 164],
];

export function RadarAtlasFigure({ figureNumber = "01", caption = "Regression signal", conceptualOnly = false, className }: { figureNumber?: string; caption?: string; conceptualOnly?: boolean; className?: string }) {
  const [replay, setReplay] = useState(0);
  return (
    <figure className={`radar-figure ${className ?? ""}`} aria-labelledby="radar-caption">
      <svg viewBox="0 0 650 430" role="img" aria-labelledby="radar-title radar-description">
        <title id="radar-title">Conceptual radar illustration</title>
        <desc id="radar-description">An engraved satellite dish beneath a circular instrument grid. {conceptualOnly ? "All marks are conceptual and do not show project measurements." : "It shows illustrative paired observations and an example anomaly."}</desc>
        <defs>
          <linearGradient id="scan-wedge" x1="0" x2="1" y1="1" y2="0">
            <stop offset="0" stopColor="#286345" stopOpacity=".02" />
            <stop offset="1" stopColor="#286345" stopOpacity=".32" />
          </linearGradient>
        </defs>
        <image href="/radar-atlas-dish-engraving.png" x="0" y="206" width="620" height="204" preserveAspectRatio="none" aria-hidden="true" />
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
        <text x="452" y="311" textAnchor="middle" className="radar-red-label">{conceptualOnly ? "Example" : "−7 pp"}</text>
        <g className="radar-labels">
          <text x="399" y="61">+15 pp</text><text x="399" y="89">+10 pp</text><text x="399" y="117">+5 pp</text>
          <text x="399" y="145">0 pp</text><text x="399" y="173">−5 pp</text><text x="399" y="201">−10 pp</text><text x="399" y="229">−15 pp</text>
        </g>
        <g className="radar-legend">
          <circle cx="548" cy="108" r="5" fill="#286345" /><text x="561" y="111">{conceptualOnly ? "Illustration" : "Observation"}</text><text x="561" y="126">{conceptualOnly ? "(not measured)" : "(Δ quality)"}</text>
          <circle cx="548" cy="154" r="5" fill="#b42e20" /><text x="561" y="157">{conceptualOnly ? "Example signal" : "Anomaly"}</text><text x="561" y="172">{conceptualOnly ? "(conceptual)" : "(−7 pp)"}</text>
          <path d="M541 195h15" stroke="#526158" strokeDasharray="3 3" /><text x="561" y="198">Tolerance</text><text x="561" y="213">ring</text>
          <rect x="542" y="231" width="12" height="12" fill="#286345" fillOpacity=".32" /><text x="561" y="242">Radar scan</text><text x="561" y="257">(conceptual)</text>
        </g>
      </svg>
      <figcaption id="radar-caption"><span>Fig. {figureNumber}</span> / {caption} <button type="button" onClick={() => setReplay((value) => value + 1)} aria-label="Replay the conceptual radar sweep">↻</button></figcaption>
    </figure>
  );
}

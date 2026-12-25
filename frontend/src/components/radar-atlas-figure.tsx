import { useState } from "react";

const marks = [
  [273, 150], [288, 184], [305, 161], [317, 218], [334, 180], [349, 142],
  [350, 201], [350, 174], [425, 221], [420, 151], [430, 186], [446, 212],
  [291, 228], [324, 245], [352, 227], [420, 247], [422, 236], [455, 164],
];

export function RadarAtlasFigure({ figureNumber = "01", caption = "Regression signal", conceptualOnly = false, layout = "wide", simplifiedMobile = false, compact = false, className }: { figureNumber?: string; caption?: string; conceptualOnly?: boolean; layout?: "wide" | "portrait"; simplifiedMobile?: boolean; compact?: boolean; className?: string }) {
  const [replay, setReplay] = useState(0);
  const portrait = layout === "portrait";
  return (
    <figure className={`radar-figure ${portrait ? "radar-figure--portrait" : ""} ${compact ? "radar-figure--compact" : ""} ${simplifiedMobile ? "radar-figure--simplified-mobile" : ""} ${className ?? ""}`} aria-labelledby="radar-caption">
      <svg viewBox={portrait ? "0 0 940 740" : compact ? "0 0 940 390" : "0 0 940 430"} role="img" aria-labelledby="radar-title radar-description">
        <title id="radar-title">Conceptual radar illustration</title>
        <desc id="radar-description">An engraved satellite dish beneath a circular instrument grid. {conceptualOnly ? "All marks are conceptual and do not show project measurements." : "It shows illustrative paired observations and an example anomaly."}</desc>
        <defs>
          <linearGradient id="scan-wedge" x1="0" x2="1" y1="1" y2="0">
            <stop offset="0" stopColor="#286345" stopOpacity=".02" />
            <stop offset="1" stopColor="#286345" stopOpacity=".32" />
          </linearGradient>
        </defs>
        <image href="/radar-atlas-dish-engraving.png" x={portrait ? "50" : "110"} y={portrait ? "340" : compact ? "157" : "197"} width={portrait ? "840" : "700"} height={portrait ? "390" : "233"} preserveAspectRatio="none" aria-hidden="true" />
        <g transform={portrait ? "translate(-166 -37) scale(1.8)" : "translate(-17 -59) scale(1.34)"}>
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
        <circle cx={portrait ? "357" : "403"} cy={portrait ? "254" : "276"} r="5" fill="#b42e20" />
        <path className="radar-example-callout" d={portrait ? "M357 254l18 18" : "M403 276l18 20"} stroke="#b42e20" strokeWidth="1.5" />
        <rect className="radar-example-callout" x={portrait ? "370" : "414"} y={portrait ? "271" : "291"} width={portrait ? "50" : "77"} height={portrait ? "24" : "29"} fill="#fcf8ef" stroke="#b42e20" />
        <text x={portrait ? "395" : "452"} y={portrait ? "288" : "311"} textAnchor="middle" className="radar-red-label">{conceptualOnly ? "Example" : "−7 pp"}</text>
        <g className="radar-labels">
          <text className="radar-top-label" textAnchor="middle" x="190" y="50">Quality change</text><text className="radar-top-label" textAnchor="middle" x="190" y="65">(candidate minus baseline)</text>
          <text textAnchor="middle" x="384" y={portrait ? "42" : "61"}>+15 pp</text><text textAnchor="middle" x="384" y={portrait ? "78" : "89"}>+10 pp</text><text textAnchor="middle" x="384" y={portrait ? "106" : "117"}>+5 pp</text>
          <text textAnchor="middle" x="384" y={portrait ? "131" : "145"}>0 pp</text><text textAnchor="middle" x="384" y={portrait ? "160" : "173"}>−5 pp</text><text textAnchor="middle" x="384" y={portrait ? "188" : "201"}>−10 pp</text><text textAnchor="middle" x="384" y={portrait ? "213" : "229"}>−15 pp</text>
        </g>
        </g>
        <g className="radar-legend" transform={portrait ? "translate(-50 -30) scale(1.5)" : "translate(-17 -59) scale(1.34)"}>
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

import { useEffect, useRef, useState } from "react";

type IllustrationScene = "observatory" | "paired-signal" | "dataset" | "evaluation" | "comparison" | "gate" | "alert" | "trends" | "login" | "workspace" | "onboarding" | "error" | "unavailable" | "evidence";

const sceneMeta: Record<IllustrationScene, { title: string; description: string; label: string }> = {
  observatory: { title: "Interactive scientific observatory", description: "An engraved radio telescope and conceptual optical radar lens. The sweep is illustrative and contains no project measurements.", label: "OBSERVATORY / PAIRED EVIDENCE" },
  "paired-signal": { title: "Paired baseline and candidate signals", description: "Two measured signal traces connected by paired observations, with a tolerance band around zero change.", label: "BASELINE ↔ CANDIDATE" },
  dataset: { title: "Dataset preparation instrument", description: "A prepared stack of versioned case cards and an input quality check.", label: "01 / PREPARE CASES" },
  evaluation: { title: "Model evaluation chamber", description: "Two model chambers receive the same paired cases for a controlled evaluation.", label: "02 / RUN BOTH MODELS" },
  comparison: { title: "Statistical comparison instrument", description: "A paired difference ruler shows an estimate, interval and tolerance bounds.", label: "03 / ESTIMATE CHANGE" },
  gate: { title: "Quality gate", description: "An evidence interval passes through a configured quality threshold gate.", label: "04 / APPLY POLICY" },
  alert: { title: "Alert detection", description: "A monitored signal reaches a marked threshold and raises a review indicator.", label: "SIGNAL / REVIEW" },
  trends: { title: "Historical quality trends", description: "A measured quality trace over several evaluations with an uncertainty ribbon.", label: "HISTORY / BY METRIC" },
  login: { title: "Secure workspace sign in", description: "Paired model signals pass through a protected access chamber before entering a private workspace.", label: "PRIVATE WORKSPACE" },
  workspace: { title: "Empty workspace", description: "An open observatory bay is ready for its first project.", label: "NO PROJECTS YET" },
  onboarding: { title: "Evaluation workflow onboarding", description: "Four connected instruments form the project to trends workflow.", label: "PROJECT → TRENDS" },
  error: { title: "Unavailable resource", description: "The requested signal path ends before its expected observation.", label: "RESOURCE / NOT FOUND" },
  unavailable: { title: "Service unavailable", description: "A signal is interrupted while the observatory waits for the service to return.", label: "CONNECTION / WAITING" },
  evidence: { title: "Insufficient evidence", description: "Sparse paired observations leave the confidence interval broad and unresolved.", label: "EVIDENCE / INCONCLUSIVE" },
};

/** Original, data-free line illustrations. Every plotted mark is conceptual and never implies a result. */
export function AtlasIllustration({ scene, className = "", compact = false }: { scene: IllustrationScene; className?: string; compact?: boolean }) {
  const [replay, setReplay] = useState(0);
  const svgRef = useRef<SVGSVGElement>(null);
  useEffect(() => {
    if (scene !== "observatory") return;
    const svg = svgRef.current;
    if (!svg) return;
    let inView = false;
    const updateMotion = () => svg.classList.toggle("atlas-motion-paused", document.hidden || !inView);
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      updateMotion();
    }, { rootMargin: "80px" });
    observer.observe(svg);
    document.addEventListener("visibilitychange", updateMotion);
    updateMotion();
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", updateMotion);
    };
  }, [scene]);
  const meta = sceneMeta[scene];
  const id = `atlas-${scene}`;
  const isSignal = scene === "paired-signal" || scene === "trends" || scene === "alert" || scene === "evidence";
  const isChamber = scene === "evaluation" || scene === "login" || scene === "observatory";
  return <><svg ref={svgRef} className={`atlas-illustration ${compact ? "atlas-illustration--compact" : ""} ${className}`} viewBox="0 0 420 250" role="img" aria-labelledby={`${id}-title ${id}-desc`}>
    <title id={`${id}-title`}>{meta.title}</title><desc id={`${id}-desc`}>{meta.description}</desc>
    <defs>
      <linearGradient id={`${id}-glass`} x1="0" x2="1" y1="1" y2="0"><stop stopColor="var(--atlas-glass-a)" stopOpacity=".08"/><stop offset=".55" stopColor="var(--atlas-glass-b)" stopOpacity=".36"/><stop offset="1" stopColor="var(--atlas-glass-a)" stopOpacity=".1"/></linearGradient>
      <pattern id={`${id}-hatch`} width="7" height="7" patternTransform="rotate(35)" patternUnits="userSpaceOnUse"><path d="M0 0V7" stroke="var(--atlas-ink)" strokeOpacity=".14" strokeWidth="1"/></pattern>
      <clipPath id={`${id}-engraving-lens-clip`}><circle cx="271" cy="115" r="51"/></clipPath>
    </defs>
    <rect x=".5" y=".5" width="419" height="249" rx="3" className="atlas-frame"/>
    <path className="atlas-frame-corner" d="M16 38V16h22M382 16h22v22M404 212v22h-22M38 234H16v-22"/>
    <text x="22" y="30" className="atlas-micro">{meta.label}</text>
    <path className="atlas-rule" d="M22 42H398"/>

    {scene === "observatory" && <g className="atlas-hero-lens">
      <image href="/art/radar-observatory-engraving.webp" x="32" y="48" width="356" height="178" preserveAspectRatio="xMidYMid meet" aria-hidden="true"/>
      <circle cx="271" cy="115" r="51" className="atlas-ripple"/>
      <path d="M246 76q15-21 36-21" className="atlas-reflection"/>
      <path key={replay} d="M271 115 300 74a51 51 0 0 1 22 31Z" clipPath={`url(#${id}-engraving-lens-clip)`} className={`atlas-sweep atlas-observatory-sweep radar-sweep ${replay ? "radar-sweep-replay" : ""}`}/>
      <circle cx="271" cy="115" r="3" className="atlas-node"/>
      <path d="M97 213h214" className="atlas-rule"/><path d="M103 207v11m202-11v11" className="atlas-wire"/>
    </g>}
    {isSignal && <g><path d="M54 188H366M54 75V188" className="atlas-wire"/><path d="M54 132H366" className="atlas-dashed"/><rect x="55" y="110" width="310" height="44" className="atlas-band"/>
      {scene === "trends" ? <><path d="M60 158 107 140 151 150 197 104 242 116 291 83 358 96" className="atlas-signal atlas-signal--muted"/><path d="M60 149 107 134 151 142 197 111 242 105 291 92 358 75" className="atlas-signal"/><path d="M60 162 107 149 151 158 197 126 242 120 291 105 358 89" className="atlas-signal atlas-signal--thin"/><text x="56" y="209" className="atlas-note">earlier</text><text x="356" y="209" textAnchor="end" className="atlas-note">latest evaluation</text></> : <><path d="M59 156 84 155 105 132 127 147 151 149 177 102 197 112 222 121 246 95 268 112 294 115 319 80 359 94" className="atlas-signal atlas-signal--muted"/><path d="M59 164 84 160 105 151 127 161 151 160 177 145 197 152 222 151 246 138 268 144 294 141 319 129 359 133" className="atlas-signal"/><circle cx="105" cy="132" r="4" className="atlas-node"/><circle cx="105" cy="151" r="4" className="atlas-node atlas-node--light"/><path d="M318 80v49" className="atlas-alert-line"/><text x="321" y="72" className="atlas-note">{scene === "evidence" ? "wide interval" : scene === "alert" ? "threshold" : "paired change"}</text><text x="54" y="209" className="atlas-note">case 01</text><text x="366" y="209" textAnchor="end" className="atlas-note">case 24 / illustrative</text></>}
    </g>}
    {scene === "dataset" && <g><path d="M87 85h176l25 23v93H87Z" className="atlas-paper atlas-paper-back"/><path d="M73 96h176l25 23v93H73Z" className="atlas-paper atlas-paper-mid"/><path d="M59 108h176l25 23v81H59Z" className="atlas-paper"/><path d="M235 108v23h25" className="atlas-wire"/><path d="M78 149h143M78 165h115M78 181h130" className="atlas-rule"/><circle cx="319" cy="130" r="37" className="atlas-glass"/><path d="M319 93v74m-37-37h74m-63-26 52 52m0-52-52 52" className="atlas-crosshair"/><path d="m309 130 8 8 15-18" className="atlas-signal"/><text x="319" y="188" textAnchor="middle" className="atlas-note">schema check</text></g>}
    {scene === "login" && <g className="atlas-secure-chamber">
      <path d="M58 194V82h304v112Z" className="atlas-secure-panel"/>
      <path d="M58 82h304M58 194h304" className="atlas-secure-rail"/>
      <circle cx="210" cy="132" r="66" className="atlas-secure-orbit atlas-secure-orbit--outer"/>
      <circle cx="210" cy="132" r="51" className="atlas-secure-orbit atlas-secure-orbit--inner"/>
      <path d="M210 84 245 99v27c0 25-15 43-35 54-20-11-35-29-35-54V99Z" className="atlas-secure-shield"/>
      <path d="M195 126v-8a15 15 0 0 1 30 0v8" className="atlas-secure-lock"/>
      <rect x="190" y="125" width="40" height="34" rx="3" className="atlas-secure-lock-body"/>
      <circle cx="210" cy="139" r="3" className="atlas-secure-keyhole"/><path d="M210 142v7" className="atlas-secure-keyhole-line"/>
      <path d="M78 139h58l13-13 12 13h16m47 0h16l12-13 13 13h57" className="atlas-secure-signal"/>
      <circle cx="78" cy="139" r="4" className="atlas-secure-node"/><circle cx="342" cy="139" r="4" className="atlas-secure-node"/>
      <text x="78" y="180" className="atlas-note">identity</text><text x="342" y="180" textAnchor="end" className="atlas-note">private workspace</text>
      <text x="210" y="215" textAnchor="middle" className="atlas-note">ACCESS CHECK / PRIVATE WORKSPACE</text>
    </g>}
    {isChamber && scene !== "observatory" && scene !== "login" && <g><path d="M75 198V89l70-27 70 27v109Z" className="atlas-chamber" style={{ fill: `url(#${id}-glass)` }}/><path d="M145 62v136M75 89l70 27 70-27" className="atlas-wire"/><path d="M99 136h92v62H99Z" className="atlas-glass" style={{ fill: `url(#${id}-glass)` }}/><path d="M112 177 132 153l17 13 30-37" className="atlas-signal"/><circle cx="132" cy="153" r="4" className="atlas-node"/><path d="M269 198V89l70-27 70 27v109Z" className="atlas-chamber atlas-chamber--second" style={{ fill: `url(#${id}-hatch)` }}/><path d="M339 62v136m-70-109 70 27 70-27" className="atlas-wire"/><path d="M292 136h92v62h-92Z" className="atlas-glass" style={{ fill: `url(#${id}-glass)` }}/><path d="m304 166 17-13 19 8 23-20" className="atlas-signal atlas-signal--muted"/><circle cx="363" cy="141" r="4" className="atlas-node atlas-node--light"/><path d="M145 48V55m194-7v7" className="atlas-leader"/><text x="145" y="220" textAnchor="middle" className="atlas-note">baseline</text><text x="339" y="220" textAnchor="middle" className="atlas-note">candidate</text><path d="M223 127h30m-7-7 7 7-7 7" className="atlas-arrow"/></g>}
    {scene === "comparison" && <g><path d="M60 147H360" className="atlas-wire"/><path d="M60 126H360" className="atlas-dashed"/><path d="M60 166H360" className="atlas-dashed"/><path d="M153 137H276" className="atlas-signal"/><path d="M153 125v24m123-24v24" className="atlas-signal"/><circle cx="215" cy="137" r="7" className="atlas-node"/><path d="M210 82v51m10-47-10-10-10 10" className="atlas-leader"/><text x="60" y="184" className="atlas-note">− tolerance</text><text x="210" y="184" textAnchor="middle" className="atlas-note">0 / no change</text><text x="360" y="184" textAnchor="end" className="atlas-note">+ tolerance</text><text x="215" y="211" textAnchor="middle" className="atlas-note">estimate + confidence interval</text></g>}
    {scene === "gate" && <g><path d="M91 82v108m0-108h70v108H91m168-108h70v108h-70m70-108v108" className="atlas-gate"/><path d="M116 137h185" className="atlas-dashed"/><path d="m189 137 18 14 34-41" className="atlas-signal"/><path d="M91 69h70m98 0h70" className="atlas-wire"/><text x="126" y="210" textAnchor="middle" className="atlas-note">policy boundary</text><text x="294" y="210" textAnchor="middle" className="atlas-note">evidence interval</text></g>}
    {(scene === "workspace" || scene === "onboarding" || scene === "error" || scene === "unavailable") && <g>{scene === "onboarding" ? <><path d="M56 133h308" className="atlas-wire"/><circle cx="83" cy="133" r="26" className="atlas-glass"/><circle cx="168" cy="133" r="26" className="atlas-glass"/><circle cx="253" cy="133" r="26" className="atlas-glass"/><circle cx="338" cy="133" r="26" className="atlas-glass"/><path d="M72 133h22m-7-7 7 7-7 7m69 0h22m-7-7 7 7-7 7m69 0h22m-7-7 7 7-7 7" className="atlas-arrow"/><path d="M75 133h16m-5-6 6 6-6 6m70-6h16m-5-6 6 6-6 6m70-6h16m-5-6 6 6-6 6" className="atlas-signal"/><text x="83" y="180" textAnchor="middle" className="atlas-note">project</text><text x="168" y="180" textAnchor="middle" className="atlas-note">dataset</text><text x="253" y="180" textAnchor="middle" className="atlas-note">compare</text><text x="338" y="180" textAnchor="middle" className="atlas-note">trend</text></> : <><path d="M133 197V123a77 77 0 0 1 154 0v74" className="atlas-chamber"/><path d="M112 197h196m-172 0v12m148-12v12m-163 0h178" className="atlas-wire"/><circle cx="210" cy="123" r="42" className="atlas-glass"/><circle cx="210" cy="123" r="24" className="atlas-ring"/>{scene === "error" ? <path d="m194 107 32 32m0-32-32 32" className="atlas-alert-line"/> : scene === "unavailable" ? <path d="M174 123h18m12 0h12m12 0h18" className="atlas-dashed"/> : <><path d="M210 123 232 89a40 40 0 0 1 17 34Z" className="atlas-sweep"/><path d="M172 70 152 51m106 19 20-19" className="atlas-wire"/></>}</>}</g>}
    <path className="atlas-base-rule" d="M22 231H398"/><text x="22" y="244" className="atlas-footer">FIELD NOTE / {scene.toUpperCase()}</text><text x="398" y="244" textAnchor="end" className="atlas-footer">CONCEPTUAL • NOT MEASURED</text>
  </svg>{scene === "observatory" && <figcaption className="atlas-replay-caption"><span>Conceptual radar sweep</span><button type="button" aria-label="Replay the conceptual radar sweep" title="Replay sweep" onClick={() => setReplay((value) => value + 1)}>↻</button></figcaption>}</>;
}

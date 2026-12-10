/* ==========================================================================
   CE 3100 Highway Geometric & Pavement Design Suite
   Module 1: Horizontal Curves
   Module 2: Vertical Curves
   Module 3: AASHTO 1993 Pavement Design (with Diagrams & Step-by-Step Solvers)
   ========================================================================== */

// -------------------- TAB NAVIGATION --------------------
document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab-btn").forEach((b) => {
      b.classList.remove("active");
      b.setAttribute("aria-selected", "false");
    });
    document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
    btn.classList.add("active");
    btn.setAttribute("aria-selected", "true");
    document.getElementById(`tab-${btn.dataset.tab}`).classList.add("active");
  });
});

// -------------------- SHARED HELPERS --------------------
function parseStation(raw) {
  const s = String(raw).trim();
  if (s.includes("+")) {
    const parts = s.split("+");
    return parseFloat(parts[0]) * 100 + parseFloat(parts[1] || 0);
  }
  return parseFloat(s);
}

function formatStation(ft) {
  const sign = ft < 0 ? "-" : "";
  const abs = Math.abs(ft);
  const sta = Math.floor(abs / 100);
  const rem = (abs - sta * 100).toFixed(2).padStart(5, "0");
  return `${sign}${sta}+${rem}`;
}

function fmt(num, dec = 2) {
  if (!Number.isFinite(num)) return "N/A";
  return Number(num).toLocaleString("en-US", {
    minimumFractionDigits: dec,
    maximumFractionDigits: dec,
  });
}

// AASHTO Tables (US Customary)
const TABLE_3_1_SSD = {
  15: 80, 20: 115, 25: 155, 30: 200, 35: 250, 40: 305, 45: 360,
  50: 425, 55: 495, 60: 570, 65: 645, 70: 730, 75: 820, 80: 910,
};

const TABLE_3_5_FS = {
  15: 0.175, 20: 0.170, 25: 0.165, 30: 0.160, 35: 0.155, 40: 0.150,
  45: 0.145, 50: 0.140, 55: 0.130, 60: 0.120, 65: 0.110, 70: 0.100,
  75: 0.090, 80: 0.080,
};

const TABLE_3_5_RV = {
  4: { 15: 70, 20: 125, 25: 205, 30: 300, 35: 420, 40: 565, 45: 730, 50: 930, 55: 1190, 60: 1505 },
  6: { 15: 65, 20: 115, 25: 185, 30: 275, 35: 380, 40: 510, 45: 660, 50: 835, 55: 1065, 60: 1340, 65: 1660, 70: 2050, 75: 2510, 80: 3060 },
  8: { 15: 60, 20: 105, 25: 170, 30: 250, 35: 350, 40: 465, 45: 600, 50: 760, 55: 965, 60: 1205, 65: 1485, 70: 1820, 75: 2215, 80: 2675 },
  10: { 15: 55, 20: 100, 25: 160, 30: 230, 35: 320, 40: 430, 45: 555, 50: 695, 55: 880, 60: 1095, 65: 1345, 70: 1640, 75: 1985, 80: 2380 },
  12: { 15: 50, 20: 90, 25: 145, 30: 215, 35: 295, 40: 395, 45: 510, 50: 640, 55: 805, 60: 1000, 65: 1225, 70: 1490, 75: 1795, 80: 2140 },
};

const TABLE_3_2_K_CREST = {
  15: 3, 20: 7, 25: 12, 30: 19, 35: 29, 40: 44, 45: 61,
  50: 84, 55: 114, 60: 151, 65: 193, 70: 247, 75: 312, 80: 384,
};

const TABLE_3_3_K_SAG = {
  15: 10, 20: 17, 25: 26, 30: 37, 35: 49, 40: 64, 45: 79,
  50: 96, 55: 115, 60: 136, 65: 157, 70: 181, 75: 206, 80: 231,
};

/* ==========================================================================
   MODULE 1: HORIZONTAL CURVES
   ========================================================================== */
const hcModeEl = document.getElementById("hc-mode");
const hcSsdModeEl = document.getElementById("hc-ssd-mode");

hcModeEl.addEventListener("change", () => {
  const m = hcModeEl.value;
  document.getElementById("hc-v-wrap").style.display = (m === "speed" || m === "formula") ? "" : "none";
  document.getElementById("hc-r-wrap").style.display = m === "rev-r" ? "" : "none";
  document.getElementById("hc-t-wrap").style.display = m === "rev-t" ? "" : "none";
});

hcSsdModeEl.addEventListener("change", () => {
  document.getElementById("hc-ssd-custom-wrap").style.display = hcSsdModeEl.value === "custom" ? "" : "none";
});

document.getElementById("btn-calc-hc").addEventListener("click", () => {
  const mode = hcModeEl.value;
  const ePct = parseFloat(document.getElementById("hc-e").value);
  const eDec = ePct / 100;
  const fsIn = parseFloat(document.getElementById("hc-fs").value);
  const deltaDeg = parseFloat(document.getElementById("hc-delta").value);
  const deltaRad = (deltaDeg * Math.PI) / 180;
  const laneOffset = parseFloat(document.getElementById("hc-offset").value) || 0;
  const staType = document.getElementById("hc-sta-type").value;
  const staBase = parseStation(document.getElementById("hc-sta-val").value);
  const halfLane = parseFloat(document.getElementById("hc-half-lane").value) || 0;
  const msAvail = parseFloat(document.getElementById("hc-ms-avail").value);

  let V, Rv, R, fsUsed, speedNote = "";

  if (mode === "speed" || mode === "formula") {
    V = parseFloat(document.getElementById("hc-v").value);
    fsUsed = Number.isFinite(fsIn) ? fsIn : (TABLE_3_5_FS[V] ?? 0.12);
    if (mode === "speed" && TABLE_3_5_RV[ePct] && TABLE_3_5_RV[ePct][V]) {
      Rv = TABLE_3_5_RV[ePct][V];
      speedNote = `Table 3.5 lookup at V = ${V} mph, e = ${ePct}%`;
    } else {
      Rv = (V * V) / (15 * (eDec + fsUsed));
      speedNote = `V² / [15(e + f_s)] = ${V}² / [15(${eDec.toFixed(3)} + ${fsUsed.toFixed(3)})]`;
    }
    R = Rv + laneOffset;
  } else {
    if (mode === "rev-r") {
      R = parseFloat(document.getElementById("hc-r").value);
    } else {
      const T_in = parseFloat(document.getElementById("hc-t").value);
      R = T_in / Math.tan(deltaRad / 2);
    }
    Rv = R - laneOffset;
    if (Number.isFinite(fsIn)) {
      fsUsed = fsIn;
      V = Math.sqrt(15 * Rv * (eDec + fsUsed));
      speedNote = `V = sqrt(15 · R_v · (e + f_s)) with f_s = ${fsUsed}`;
    } else {
      // Iterate Table 3.5 fs to find max safe speed
      let bestV = 15;
      for (const spd of Object.keys(TABLE_3_5_FS).map(Number).sort((a, b) => a - b)) {
        const fsTry = TABLE_3_5_FS[spd];
        const vMax = Math.sqrt(15 * Rv * (eDec + fsTry));
        if (vMax >= spd) bestV = spd;
      }
      fsUsed = TABLE_3_5_FS[bestV];
      V = Math.sqrt(15 * Rv * (eDec + fsUsed));
      speedNote = `Matched Table 3.5 f_s = ${fsUsed} (${bestV} mph design speed; exact V_max = ${fmt(V, 2)} mph)`;
    }
  }

  const D = 5729.578 / R;
  const T = R * Math.tan(deltaRad / 2);
  const L = R * deltaRad;
  const LC = 2 * R * Math.sin(deltaRad / 2);
  const M = R * (1 - Math.cos(deltaRad / 2));
  const E = R * (1 / Math.cos(deltaRad / 2) - 1);

  let pcSta, piSta, ptSta;
  if (staType === "PI") {
    piSta = staBase;
    pcSta = piSta - T;
    ptSta = pcSta + L;
  } else if (staType === "PC") {
    pcSta = staBase;
    piSta = pcSta + T;
    ptSta = pcSta + L;
  } else {
    ptSta = staBase;
    pcSta = ptSta - L;
    piSta = pcSta + T;
  }

  let SSD;
  if (hcSsdModeEl.value === "custom") {
    SSD = parseFloat(document.getElementById("hc-ssd-custom").value);
  } else {
    const roundedV = Math.round(V / 5) * 5;
    SSD = TABLE_3_1_SSD[roundedV] || (1.4667 * V * 2.5 + (V * V) / (30 * (11.2 / 32.2)));
  }

  let Ms, ssdFormulaText, noticeHtml = "";
  if (SSD <= L) {
    const angleDeg = (90 * SSD) / (Math.PI * Rv);
    Ms = Rv * (1 - Math.cos((angleDeg * Math.PI) / 180));
    ssdFormulaText = `R_v[1 - cos(90·SSD / (π·R_v))] = ${fmt(Rv)}[1 - cos(${fmt(angleDeg)}°)]`;
  } else {
    Ms = Rv * (1 - Math.cos(deltaRad / 2)) + ((SSD - L) / 2) * Math.sin(deltaRad / 2);
    ssdFormulaText = `R_v[1 - cos(Δ/2)] + ((SSD - L)/2)·sin(Δ/2)`;
    noticeHtml = `<div class="banner banner-warn"><strong>Engineering Notice:</strong> Stopping Sight Distance (${fmt(SSD)} ft) exceeds Curve Length (${fmt(L)} ft). Applied the <em>SSD &gt; L</em> sight-offset formula.</div>`;
  }

  const MsEdge = Math.max(0, Ms - halfLane);
  let clearanceRow = "";
  if (Number.isFinite(msAvail)) {
    const pass = msAvail >= Ms;
    clearanceRow = `<tr>
      <td>Clearance Check</td>
      <td>Compare M<sub>s,avail</sub> (${fmt(msAvail)} ft) vs. Required M<sub>s</sub> (${fmt(Ms)} ft)</td>
      <td class="result-val" style="color:${pass ? "#137333" : "#c5221f"}">${pass ? "PASS (Adequate)" : "FAIL (Inadequate)"}</td>
    </tr>`;
  }

  document.getElementById("hc-results").innerHTML = `
    ${noticeHtml}
    <h3>1. Horizontal Curve Geometry &amp; Stationing</h3>
    <table class="res-table">
      <thead><tr><th>Parameter</th><th>Formula &amp; Substitution</th><th>Result</th></tr></thead>
      <tbody>
        <tr><td>Design / Max Safe Speed (<em>V</em>)</td><td><span class="formula-code">${speedNote}</span></td><td class="result-val">${fmt(V)} mph</td></tr>
        <tr><td>Inside-Lane Radius (<em>R<sub>v</sub></em>)</td><td><span class="formula-code">R - lane_offset</span></td><td class="result-val">${fmt(Rv)} ft</td></tr>
        <tr><td>Centerline Radius (<em>R</em>)</td><td><span class="formula-code">R_v + ${fmt(laneOffset)} ft</span></td><td class="result-val">${fmt(R)} ft</td></tr>
        <tr><td>Degree of Curve (<em>D</em>)</td><td><span class="formula-code">5729.578 / ${fmt(R)}</span></td><td class="result-val">${fmt(D, 3)}&deg;</td></tr>
        <tr><td>Tangent Distance (<em>T</em>)</td><td><span class="formula-code">${fmt(R)} &middot; tan(${fmt(deltaDeg / 2)}&deg;)</span></td><td class="result-val">${fmt(T)} ft</td></tr>
        <tr><td>Length of Curve (<em>L</em>)</td><td><span class="formula-code">(π/180)(${fmt(R)})(${fmt(deltaDeg)}&deg;)</span></td><td class="result-val">${fmt(L)} ft</td></tr>
        <tr><td>Long Chord (<em>LC</em>)</td><td><span class="formula-code">2(${fmt(R)}) &middot; sin(${fmt(deltaDeg / 2)}&deg;)</span></td><td class="result-val">${fmt(LC)} ft</td></tr>
        <tr><td>Middle Ordinate (<em>M</em>)</td><td><span class="formula-code">${fmt(R)}[1 - cos(${fmt(deltaDeg / 2)}&deg;)]</span></td><td class="result-val">${fmt(M)} ft</td></tr>
        <tr><td>External Distance (<em>E</em>)</td><td><span class="formula-code">${fmt(R)}[1/cos(${fmt(deltaDeg / 2)}&deg;) - 1]</span></td><td class="result-val">${fmt(E)} ft</td></tr>
        <tr><td>PC Station</td><td><span class="formula-code">PI - T</span></td><td class="result-val">${formatStation(pcSta)}</td></tr>
        <tr><td>PI Station</td><td><span class="formula-code">PC + T</span></td><td class="result-val">${formatStation(piSta)}</td></tr>
        <tr><td>PT Station</td><td><span class="formula-code">PC + L</span></td><td class="result-val">${formatStation(ptSta)}</td></tr>
      </tbody>
    </table>

    <h3>2. Stopping Sight Distance &amp; Lateral Clearance</h3>
    <table class="res-table">
      <thead><tr><th>Parameter</th><th>Formula &amp; Substitution</th><th>Result</th></tr></thead>
      <tbody>
        <tr><td>Stopping Sight Distance (<em>SSD</em>)</td><td><span class="formula-code">AASHTO Design / Input SSD</span></td><td class="result-val">${fmt(SSD)} ft</td></tr>
        <tr><td>Clearance from Inside Lane Centerline (<em>M<sub>s</sub></em>)</td><td><span class="formula-code">${ssdFormulaText}</span></td><td class="result-val">${fmt(Ms)} ft</td></tr>
        <tr><td>Clearance from Inside Pavement Edge</td><td><span class="formula-code">M_s - ${fmt(halfLane)} ft</span></td><td class="result-val">${fmt(MsEdge)} ft</td></tr>
        ${clearanceRow}
      </tbody>
    </table>
  `;
});

/* ==========================================================================
   MODULE 2: VERTICAL CURVES
   ========================================================================== */
const vcMethodEl = document.getElementById("vc-method");

vcMethodEl.addEventListener("change", () => {
  const m = vcMethodEl.value;
  document.getElementById("vc-ssd-basis-wrap").style.display = m === "ssd" ? "" : "none";
  document.getElementById("vc-tr-a-wrap").style.display = m === "ssd" ? "" : "none";
  document.getElementById("vc-known-l-wrap").style.display = m === "known-l" ? "" : "none";
  document.getElementById("vc-offset-wrap").style.display = m === "offset" ? "" : "none";
});

document.getElementById("btn-calc-vc").addEventListener("click", () => {
  const method = vcMethodEl.value;
  const V = parseFloat(document.getElementById("vc-v").value);
  const G1 = parseFloat(document.getElementById("vc-g1").value);
  const G2 = parseFloat(document.getElementById("vc-g2").value);
  const A = Math.abs(G2 - G1);
  const isCrest = G1 > G2;
  const curveLabel = isCrest ? "Crest Vertical Curve (G1 > G2)" : "Sag Vertical Curve (G1 < G2)";

  let L, K, extraNote = "";

  if (method === "table") {
    K = isCrest ? (TABLE_3_2_K_CREST[V] || 151) : (TABLE_3_3_K_SAG[V] || 96);
    L = K * A;
    extraNote = `AASHTO ${isCrest ? "Table 3.2" : "Table 3.3"} K = ${K} ft/% at V = ${V} mph`;
  } else if (method === "known-l") {
    L = parseFloat(document.getElementById("vc-l-in").value);
    K = L / A;
    extraNote = `Specified L = ${fmt(L)} ft`;
  } else if (method === "offset") {
    const offY = parseFloat(document.getElementById("vc-off-y").value);
    const offX = parseFloat(document.getElementById("vc-off-x").value);
    L = (A * offX * offX) / (200 * offY);
    K = L / A;
    const tbl = isCrest ? TABLE_3_2_K_CREST : TABLE_3_3_K_SAG;
    let supportedV = 15;
    for (const spd of Object.keys(tbl).map(Number).sort((a, b) => a - b)) {
      if (K >= tbl[spd]) supportedV = spd;
    }
    extraNote = `L = A·x² / (200·Y) = ${fmt(L)} ft | Supports ${supportedV} mph (K = ${fmt(K)})`;
  } else {
    // SSD formula
    const basis = document.getElementById("vc-ssd-basis").value;
    const tr = parseFloat(document.getElementById("vc-tr").value);
    const decel = parseFloat(document.getElementById("vc-a").value);
    const vFps = (V * 5280) / 3600;
    let SSD, gGov = 0;

    if (basis === "table") {
      SSD = TABLE_3_1_SSD[V] || 570;
      extraNote = `Table 3.1 SSD = ${SSD} ft`;
    } else {
      if (basis === "downgrade") gGov = Math.min(G1, G2, 0);
      else if (basis === "two-way") gGov = -Math.max(Math.abs(G1), Math.abs(G2));
      else gGov = 0;
      const gDec = gGov / 100;
      SSD = vFps * tr + (vFps * vFps) / (2 * 32.2 * (decel / 32.2 + gDec));
      extraNote = `SSD = ${fmt(SSD)} ft using G = ${gGov.toFixed(2)}%`;
    }

    if (isCrest) {
      L = (A * SSD * SSD) / 2158;
      if (L < SSD) {
        L = 2 * SSD - 2158 / A;
        extraNote += " [Applied SSD > L Crest Formula]";
      }
    } else {
      L = (A * SSD * SSD) / (400 + 3.5 * SSD);
      if (L < SSD) {
        L = 2 * SSD - (400 + 3.5 * SSD) / A;
        extraNote += " [Applied SSD > L Sag Formula]";
      }
    }
    K = L / A;
  }

  const refType = document.getElementById("vc-ref-type").value;
  const refSta = parseStation(document.getElementById("vc-ref-sta").value);
  const refElev = parseFloat(document.getElementById("vc-ref-elev").value);

  let pvcSta, pviSta, pvtSta, pvcElev, pviElev, pvtElev;
  if (refType === "PVI") {
    pviSta = refSta;
    pvcSta = pviSta - L / 2;
    pvtSta = pviSta + L / 2;
    pviElev = refElev;
    pvcElev = pviElev - (G1 / 100) * (L / 2);
    pvtElev = pviElev + (G2 / 100) * (L / 2);
  } else if (refType === "PVC") {
    pvcSta = refSta;
    pviSta = pvcSta + L / 2;
    pvtSta = pvcSta + L;
    pvcElev = refElev;
    pviElev = pvcElev + (G1 / 100) * (L / 2);
    pvtElev = pviElev + (G2 / 100) * (L / 2);
  } else {
    pvtSta = refSta;
    pviSta = pvtSta - L / 2;
    pvcSta = pvtSta - L;
    pvtElev = refElev;
    pviElev = pvtElev - (G2 / 100) * (L / 2);
    pvcElev = pviElev - (G1 / 100) * (L / 2);
  }

  // High / Low point
  let extRow = "";
  if ((G1 > 0 && G2 < 0) || (G1 < 0 && G2 > 0)) {
    const xExt = (-L * G1) / (G2 - G1);
    const staExt = pvcSta + xExt;
    const elevExt = pvcElev + (G1 / 100) * xExt + ((G2 - G1) / (200 * L)) * xExt * xExt;
    extRow = `<tr>
      <td>${isCrest ? "High Point" : "Low Point"} (<em>x<sub>ext</sub></em>)</td>
      <td><span class="formula-code">x = -L·G1 / (G2 - G1) = ${fmt(xExt)} ft from PVC</span></td>
      <td class="result-val">Sta ${formatStation(staExt)} | Elev ${fmt(elevExt)} ft</td>
    </tr>`;
  }

  const targetSta = parseStation(document.getElementById("vc-target-sta").value);
  const xTarget = targetSta - pvcSta;
  const yOffsetTarget = ((G2 - G1) / (200 * L)) * xTarget * xTarget;
  const elevTarget = pvcElev + (G1 / 100) * xTarget + yOffsetTarget;

  document.getElementById("vc-results").innerHTML = `
    <h3>1. Curve Length (<em>L</em>) &amp; <em>K</em>-Value Design</h3>
    <table class="res-table">
      <thead><tr><th>Parameter</th><th>Formula &amp; Substitution</th><th>Result</th></tr></thead>
      <tbody>
        <tr><td>Curve Type &amp; Grade Change (<em>A</em>)</td><td><span class="formula-code">|${G2}% - (${G1}%)|</span></td><td class="result-val">${fmt(A)}% (${curveLabel})</td></tr>
        <tr><td>Design Basis</td><td><span class="formula-code">${extraNote}</span></td><td class="result-val">K = ${fmt(K)} ft/%</td></tr>
        <tr><td>Curve Length (<em>L</em>)</td><td><span class="formula-code">L = K &middot; A</span></td><td class="result-val">${fmt(L)} ft</td></tr>
      </tbody>
    </table>

    <h3>2. Curve Stations, Elevations &amp; Target Point</h3>
    <table class="res-table">
      <thead><tr><th>Point</th><th>Formula &amp; Substitution</th><th>Result</th></tr></thead>
      <tbody>
        <tr><td>PVC (Beginning)</td><td><span class="formula-code">Station &amp; Elevation</span></td><td class="result-val">${formatStation(pvcSta)} | ${fmt(pvcElev)} ft</td></tr>
        <tr><td>PVI (Intersection)</td><td><span class="formula-code">PVC + L/2</span></td><td class="result-val">${formatStation(pviSta)} | ${fmt(pviElev)} ft</td></tr>
        <tr><td>PVT (End)</td><td><span class="formula-code">PVC + L</span></td><td class="result-val">${formatStation(pvtSta)} | ${fmt(pvtElev)} ft</td></tr>
        ${extRow}
        <tr><td>Target Station Check</td><td><span class="formula-code">x = ${fmt(xTarget)} ft from PVC | Offset Y = ${fmt(Math.abs(yOffsetTarget), 3)} ft</span></td><td class="result-val">${formatStation(targetSta)} | Elev ${fmt(elevTarget)} ft</td></tr>
      </tbody>
    </table>
  `;
});

/* ==========================================================================
   MODULE 3: AASHTO 1993 PAVEMENT DESIGN (WITH DIAGRAMS & EQUATIONS)
   ========================================================================== */
const pvModeEl = document.getElementById("pv-mode");
const flexSolveForEl = document.getElementById("flex-solve-for");

function renderDefaultPavementDiagram(mode) {
  const box = document.getElementById("pv-diagram-box");
  if (mode === "esal") {
    box.innerHTML = `
      <svg viewBox="0 0 640 210" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Axle Load Equivalency Diagram">
        <rect x="0" y="0" width="640" height="210" fill="#f8fafc" rx="6"/>
        <text x="320" y="22" text-anchor="middle" font-size="13" font-weight="700" fill="#1b365d">Traffic &amp; Axle Load Equivalency (18-kip Standard ESAL)</text>
        <!-- Standard 18-kip Single Axle -->
        <rect x="35" y="45" width="250" height="125" rx="8" fill="#ffffff" stroke="#cbd5e1"/>
        <text x="160" y="66" text-anchor="middle" font-size="11.5" font-weight="700" fill="#1b365d">Standard Reference Axle (LEF = 1.00)</text>
        <line x1="75" y1="115" x2="245" y2="115" stroke="#334155" stroke-width="5"/>
        <rect x="65" y="92" width="18" height="46" rx="3" fill="#1e293b"/>
        <rect x="86" y="92" width="18" height="46" rx="3" fill="#1e293b"/>
        <rect x="216" y="92" width="18" height="46" rx="3" fill="#1e293b"/>
        <rect x="237" y="92" width="18" height="46" rx="3" fill="#1e293b"/>
        <line x1="160" y1="76" x2="160" y2="108" stroke="#dc2626" stroke-width="2.5"/>
        <polygon points="160,113 155,104 165,104" fill="#dc2626"/>
        <text x="160" y="156" text-anchor="middle" font-size="11" fill="#334155">18,000 lb (18-kip) Single Axle</text>

        <!-- Mixed Truck Traffic -->
        <rect x="315" y="45" width="290" height="125" rx="8" fill="#ffffff" stroke="#cbd5e1"/>
        <text x="460" y="66" text-anchor="middle" font-size="11.5" font-weight="700" fill="#1b365d">Design Lane Cumulative ESALs (W18)</text>
        <text x="460" y="94" text-anchor="middle" font-size="11" fill="#1e293b">W18 = (&Sigma; N_i &times; LEF_i) &times; D_D &times; D_L &times; G_f</text>
        <text x="460" y="118" text-anchor="middle" font-size="10.5" fill="#475569">Growth Factor G_f = [(1 + g)^n &minus; 1] / g</text>
        <text x="460" y="142" text-anchor="middle" font-size="10.5" fill="#2b6cb0" font-weight="600">4th-Power Law: LEF &approx; (W_axle / W_std)^4</text>
        <text x="460" y="160" text-anchor="middle" font-size="10" fill="#64748b">Single: 18k | Tandem: 33k | Tridem: 48k</text>
        <text x="320" y="194" text-anchor="middle" font-size="10.5" fill="#5b6b82">Enter axle counts and loads on the left to compute cumulative design ESALs.</text>
      </svg>
    `;
  } else if (mode === "sn") {
    box.innerHTML = `
      <svg viewBox="0 0 640 230" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Flexible Pavement Cross-Section">
        <rect x="0" y="0" width="640" height="230" fill="#f8fafc" rx="6"/>
        <text x="320" y="22" text-anchor="middle" font-size="13" font-weight="700" fill="#1b365d">Flexible Pavement Layer Cross-Section (SN = a1D1 + a2D2m2 + a3D3m3)</text>
        <!-- Surface -->
        <rect x="120" y="40" width="320" height="36" fill="#334155" stroke="#1e293b"/>
        <text x="280" y="62" text-anchor="middle" font-size="11.5" font-weight="600" fill="#ffffff">HMA Surface Course (a1, D1)</text>
        <!-- Base -->
        <rect x="120" y="76" width="320" height="44" fill="#94a3b8" stroke="#475569"/>
        <text x="280" y="102" text-anchor="middle" font-size="11.5" font-weight="600" fill="#0f172a">Granular Base Course (a2, D2, m2)</text>
        <!-- Subbase -->
        <rect x="120" y="120" width="320" height="48" fill="#cbd5e1" stroke="#64748b"/>
        <text x="280" y="148" text-anchor="middle" font-size="11.5" font-weight="600" fill="#0f172a">Granular Subbase Course (a3, D3, m3)</text>
        <!-- Subgrade -->
        <rect x="120" y="168" width="320" height="42" fill="#d6c7b2" stroke="#8c7a6b"/>
        <text x="280" y="193" text-anchor="middle" font-size="11.5" font-weight="600" fill="#3e2723">Prepared Roadbed Subgrade (M_R)</text>

        <!-- Dimension Callouts -->
        <line x1="460" y1="40" x2="460" y2="76" stroke="#1b365d" stroke-width="1.5"/>
        <text x="470" y="62" font-size="11" fill="#1b365d" font-weight="600">D1 (in.)</text>
        <line x1="460" y1="76" x2="460" y2="120" stroke="#1b365d" stroke-width="1.5"/>
        <text x="470" y="102" font-size="11" fill="#1b365d" font-weight="600">D2 (in.)</text>
        <line x1="460" y1="120" x2="460" y2="168" stroke="#1b365d" stroke-width="1.5"/>
        <text x="470" y="148" font-size="11" fill="#1b365d" font-weight="600">D3 (in.)</text>
      </svg>
    `;
  } else if (mode === "flex") {
    box.innerHTML = `
      <svg viewBox="0 0 640 215" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Flexible Pavement Serviceability Curve">
        <rect x="0" y="0" width="640" height="215" fill="#f8fafc" rx="6"/>
        <text x="320" y="22" text-anchor="middle" font-size="13" font-weight="700" fill="#1b365d">AASHTO 1993 Flexible Pavement Performance &amp; Reliability</text>
        <!-- Axes -->
        <line x1="80" y1="170" x2="360" y2="170" stroke="#334155" stroke-width="2"/>
        <line x1="80" y1="42" x2="80" y2="170" stroke="#334155" stroke-width="2"/>
        <text x="220" y="192" text-anchor="middle" font-size="11" fill="#334155">Cumulative Traffic Loadings (W18) / Time</text>
        <text x="34" y="108" text-anchor="middle" font-size="11" fill="#334155" transform="rotate(-90, 34, 108)">PSI (p)</text>
        <!-- p_i and p_t -->
        <line x1="80" y1="58" x2="345" y2="58" stroke="#94a3b8" stroke-dasharray="4,4"/>
        <text x="74" y="62" text-anchor="end" font-size="10.5" font-weight="600" fill="#1b365d">p_i</text>
        <line x1="80" y1="132" x2="345" y2="132" stroke="#dc2626" stroke-dasharray="4,4"/>
        <text x="74" y="136" text-anchor="end" font-size="10.5" font-weight="600" fill="#dc2626">p_t</text>
        <!-- Performance Curve -->
        <path d="M 80 58 Q 215 68 310 132" fill="none" stroke="#2b6cb0" stroke-width="3"/>
        <circle cx="310" cy="132" r="4.5" fill="#dc2626"/>
        <line x1="310" y1="132" x2="310" y2="170" stroke="#dc2626" stroke-dasharray="3,3"/>
        <text x="310" y="182" text-anchor="middle" font-size="10" font-weight="700" fill="#dc2626">W18 (Life)</text>

        <!-- Summary Box -->
        <rect x="385" y="45" width="225" height="125" rx="7" fill="#ffffff" stroke="#cbd5e1"/>
        <text x="497" y="67" text-anchor="middle" font-size="11" font-weight="700" fill="#1b365d">Key Design Inputs</text>
        <text x="497" y="90" text-anchor="middle" font-size="10.5" fill="#334155">&Delta;PSI = p_i &minus; p_t</text>
        <text x="497" y="112" text-anchor="middle" font-size="10.5" fill="#334155">Reliability R &harr; Z_R (Normal Deviate)</text>
        <text x="497" y="134" text-anchor="middle" font-size="10.5" fill="#334155">Structural Number (SN) &amp; M_R</text>
        <text x="497" y="156" text-anchor="middle" font-size="10" fill="#2b6cb0" font-weight="600">Solves Allowable W18 or R (%)</text>
      </svg>
    `;
  } else {
    box.innerHTML = `
      <svg viewBox="0 0 640 220" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Rigid Pavement Slab Cross-Section">
        <rect x="0" y="0" width="640" height="220" fill="#f8fafc" rx="6"/>
        <text x="320" y="22" text-anchor="middle" font-size="13" font-weight="700" fill="#1b365d">AASHTO 1993 Rigid Pavement (PCC Slab) Cross-Section</text>
        <!-- Wheel Load -->
        <line x1="250" y1="34" x2="250" y2="62" stroke="#dc2626" stroke-width="2.5"/>
        <polygon points="250,67 245,58 255,58" fill="#dc2626"/>
        <text x="250" y="31" text-anchor="middle" font-size="10.5" font-weight="700" fill="#dc2626">Wheel Load (W18)</text>

        <!-- PCC Slab -->
        <rect x="110" y="68" width="340" height="58" fill="#e2e8f0" stroke="#475569" stroke-width="1.5"/>
        <!-- Joint & Dowel -->
        <line x1="330" y1="68" x2="330" y2="126" stroke="#64748b" stroke-width="1.5" stroke-dasharray="3,2"/>
        <rect x="312" y="94" width="36" height="6" rx="2" fill="#1b365d"/>
        <text x="215" y="101" text-anchor="middle" font-size="11.5" font-weight="700" fill="#1e293b">PCC Slab (D, S'c, Ec)</text>
        <text x="392" y="88" text-anchor="middle" font-size="9.5" font-weight="600" fill="#1b365d">Dowel / Joint (J)</text>

        <!-- Subbase / Subgrade -->
        <rect x="110" y="126" width="340" height="54" fill="#d6c7b2" stroke="#8c7a6b"/>
        <text x="280" y="157" text-anchor="middle" font-size="11.5" font-weight="600" fill="#3e2723">Subbase / Subgrade Support (k, Cd)</text>

        <!-- Thickness Callout -->
        <line x1="472" y1="68" x2="472" y2="126" stroke="#1b365d" stroke-width="2"/>
        <line x1="466" y1="68" x2="478" y2="68" stroke="#1b365d" stroke-width="1.5"/>
        <line x1="466" y1="126" x2="478" y2="126" stroke="#1b365d" stroke-width="1.5"/>
        <text x="486" y="101" font-size="12" font-weight="700" fill="#1b365d">Slab D (in.)</text>
        <text x="320" y="202" text-anchor="middle" font-size="10.5" fill="#5b6b82">Solves the AASHTO 1993 rigid pavement equation iteratively for slab thickness D.</text>
      </svg>
    `;
  }
}

pvModeEl.addEventListener("change", () => {
  const m = pvModeEl.value;
  document.querySelectorAll(".pv-subpanel").forEach((el) => (el.style.display = "none"));
  document.getElementById(`pv-panel-${m}`).style.display = "block";
  renderDefaultPavementDiagram(m);
});

flexSolveForEl.addEventListener("change", () => {
  const solveFor = flexSolveForEl.value;
  document.getElementById("flex-r-wrap").style.display = solveFor === "life" ? "" : "none";
  document.getElementById("flex-w18-in-wrap").style.display = solveFor === "reliability" ? "" : "none";
  document.getElementById("flex-annual-esal-wrap").style.display = solveFor === "life" ? "" : "none";
  document.getElementById("flex-growth-wrap").style.display = solveFor === "life" ? "" : "none";
});

// Axle Table Rows
const axleTbody = document.getElementById("axle-tbody");

function estimateLEF(type, loadKips) {
  const stdLoad = type === "single" ? 18 : type === "tandem" ? 33 : 48;
  return Math.pow(loadKips / stdLoad, 4);
}

function addAxleRow(type = "single", load = 18, count = 500, customLef = "") {
  const tr = document.createElement("tr");
  tr.innerHTML = `
    <td>
      <select class="ax-type">
        <option value="single" ${type === "single" ? "selected" : ""}>Single Axle</option>
        <option value="tandem" ${type === "tandem" ? "selected" : ""}>Tandem Axle</option>
        <option value="tridem" ${type === "tridem" ? "selected" : ""}>Tridem Axle</option>
      </select>
    </td>
    <td><input type="number" class="ax-load" value="${load}" step="0.5" min="1" /></td>
    <td><input type="number" class="ax-count" value="${count}" step="1" min="0" /></td>
    <td><input type="number" class="ax-lef" value="${customLef}" placeholder="Auto (4th power)" step="0.001" /></td>
    <td><button type="button" class="btn-remove" title="Remove row">&times;</button></td>
  `;
  tr.querySelector(".btn-remove").addEventListener("click", () => tr.remove());
  axleTbody.appendChild(tr);
}

document.getElementById("btn-add-axle").addEventListener("click", () => addAxleRow("single", 18, 250, ""));

// Seed default representative truck axles
addAxleRow("single", 12, 800, "");
addAxleRow("single", 20, 450, "");
addAxleRow("tandem", 34, 600, "");
addAxleRow("tridem", 48, 120, "");

// Standard Normal CDF & Inverse CDF (Acklam's approximation for Reliability R <-> Z_R)
function normalCDF(z) {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.3989422804014327 * Math.exp((-z * z) / 2);
  const p =
    d *
    t *
    (0.31938153 +
      t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return z >= 0 ? 1 - p : p;
}

function reliabilityToZR(R_pct) {
  // Reliability R = P(Z >= Z_R) = 1 - Phi(Z_R) => Phi(Z_R) = 1 - R/100
  const p = Math.min(0.999999, Math.max(0.000001, 1 - R_pct / 100));
  const a = [-3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2, 1.38357751867269e2, -3.066479806614716e1, 2.506628277459239];
  const b = [-5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2, 6.680131188771972e1, -1.328068155288572e1];
  const c = [-7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996, 3.754408661907416];
  const pLow = 0.02425;
  const pHigh = 1 - pLow;
  let q, r;
  if (p < pLow) {
    q = Math.sqrt(-2 * Math.log(p));
    return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
      ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }
  if (p <= pHigh) {
    q = p - 0.5;
    r = q * q;
    return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q /
      (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
  }
  q = Math.sqrt(-2 * Math.log(1 - p));
  return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
    ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
}

// AASHTO 1993 Flexible log10(W18)
function flexibleLogW18(SN, MR, ZR, So, pi, pt) {
  const dPSI = pi - pt;
  const term1 = ZR * So;
  const term2 = 9.36 * Math.log10(SN + 1) - 0.20;
  const denom = 0.40 + 1094 / Math.pow(SN + 1, 5.19);
  const term3 = Math.log10(dPSI / (4.2 - 1.5)) / denom;
  const term4 = 2.32 * Math.log10(MR) - 8.07;
  return term1 + term2 + term3 + term4;
}

// AASHTO 1993 Rigid log10(W18)
function rigidLogW18(D, ZR, So, pi, pt, Sc, Ec, k, J, Cd) {
  const dPSI = pi - pt;
  const term1 = ZR * So;
  const term2 = 7.35 * Math.log10(D + 1) - 0.06;
  const denom = 1 + (1.624e7) / Math.pow(D + 1, 8.46);
  const term3 = Math.log10(dPSI / (4.5 - 1.5)) / denom;
  const d075 = Math.pow(D, 0.75);
  const inner = (Sc * Cd * (d075 - 1.132)) / (215.63 * J * (d075 - 18.42 / Math.pow(Ec / k, 0.25)));
  const term4 = (4.22 - 0.32 * pt) * Math.log10(inner);
  return term1 + term2 + term3 + term4;
}

document.getElementById("btn-calc-pv").addEventListener("click", () => {
  const mode = pvModeEl.value;
  const diagBox = document.getElementById("pv-diagram-box");
  const resBox = document.getElementById("pv-results");

  if (mode === "esal") {
    const pavType = document.getElementById("esal-pavement-type").value;
    const Dd = parseFloat(document.getElementById("esal-dd").value) / 100;
    const Dl = parseFloat(document.getElementById("esal-dl").value) / 100;
    const g = parseFloat(document.getElementById("esal-g").value) / 100;
    const n = parseFloat(document.getElementById("esal-n").value);
    const basis = document.getElementById("esal-period-basis").value;

    const rows = Array.from(axleTbody.querySelectorAll("tr"));
    let twoWayBaseEsals = 0;
    let breakdownRows = "";

    rows.forEach((tr, idx) => {
      const type = tr.querySelector(".ax-type").value;
      const load = parseFloat(tr.querySelector(".ax-load").value) || 0;
      const count = parseFloat(tr.querySelector(".ax-count").value) || 0;
      const lefInput = parseFloat(tr.querySelector(".ax-lef").value);
      const lef = Number.isFinite(lefInput) ? lefInput : estimateLEF(type, load);
      const groupEsal = count * lef;
      twoWayBaseEsals += groupEsal;

      breakdownRows += `<tr>
        <td>Group ${idx + 1}: ${type.charAt(0).toUpperCase() + type.slice(1)} (${fmt(load, 1)} kips)</td>
        <td><span class="formula-code">${fmt(count, 0)} &times; ${fmt(lef, 4)}</span></td>
        <td class="result-val">${fmt(groupEsal, 1)}</td>
      </tr>`;
    });

    const initialAnnualTwoWay = basis === "daily" ? twoWayBaseEsals * 365 : twoWayBaseEsals;
    const initialAnnualDesignLane = initialAnnualTwoWay * Dd * Dl;
    const Gf = Math.abs(g) < 1e-9 ? n : (Math.pow(1 + g, n) - 1) / g;
    const totalDesignEsals = initialAnnualDesignLane * Gf;

    // Update Diagram with live calculated values
    diagBox.innerHTML = `
      <svg viewBox="0 0 640 215" xmlns="http://www.w3.org/2000/svg">
        <rect x="0" y="0" width="640" height="215" fill="#f8fafc" rx="6"/>
        <text x="320" y="22" text-anchor="middle" font-size="13" font-weight="700" fill="#1b365d">Design ESAL Flow Pipeline (${pavType.toUpperCase()} Pavement)</text>
        <rect x="25" y="45" width="175" height="95" rx="7" fill="#ffffff" stroke="#2b6cb0" stroke-width="1.5"/>
        <text x="112" y="68" text-anchor="middle" font-size="10.5" font-weight="700" fill="#1b365d">1. Two-Way Annual ESALs</text>
        <text x="112" y="95" text-anchor="middle" font-size="12" font-weight="700" fill="#0f172a">${fmt(initialAnnualTwoWay, 0)}</text>
        <text x="112" y="116" text-anchor="middle" font-size="9.5" fill="#64748b">ESALs / yr (Year 1)</text>

        <line x1="200" y1="92" x2="230" y2="92" stroke="#1b365d" stroke-width="2"/>
        <polygon points="235,92 226,87 226,97" fill="#1b365d"/>

        <rect x="235" y="45" width="170" height="95" rx="7" fill="#ffffff" stroke="#2b6cb0" stroke-width="1.5"/>
        <text x="320" y="68" text-anchor="middle" font-size="10.5" font-weight="700" fill="#1b365d">2. Design Lane (Dd &middot; Dl)</text>
        <text x="320" y="95" text-anchor="middle" font-size="12" font-weight="700" fill="#0f172a">${fmt(initialAnnualDesignLane, 0)}</text>
        <text x="320" y="116" text-anchor="middle" font-size="9.5" fill="#64748b">Dd=${fmt(Dd * 100, 0)}%, Dl=${fmt(Dl * 100, 0)}%</text>

        <line x1="405" y1="92" x2="435" y2="92" stroke="#1b365d" stroke-width="2"/>
        <polygon points="440,92 431,87 431,97" fill="#1b365d"/>

        <rect x="440" y="45" width="175" height="95" rx="7" fill="#eff6ff" stroke="#1b365d" stroke-width="2"/>
        <text x="527" y="68" text-anchor="middle" font-size="10.5" font-weight="700" fill="#1b365d">3. Total Design W18</text>
        <text x="527" y="95" text-anchor="middle" font-size="12.5" font-weight="700" fill="#1b365d">${fmt(totalDesignEsals, 0)}</text>
        <text x="527" y="116" text-anchor="middle" font-size="9.5" fill="#1e3a8a">Gf = ${fmt(Gf, 2)} (n = ${n} yr)</text>

        <text x="320" y="172" text-anchor="middle" font-size="11" fill="#334155">W18 = (Initial Annual Design-Lane ESALs) &times; Gf = ${fmt(initialAnnualDesignLane, 0)} &times; ${fmt(Gf, 3)}</text>
        <text x="320" y="192" text-anchor="middle" font-size="10" fill="#5b6b82">Tip: Copy Total Design W18 directly into Sub-Modules 3 or 4.</text>
      </svg>
    `;

    resBox.innerHTML = `
      <div class="eq-card">
        <strong>Governing Equations (AASHTO 1993 Traffic Analysis):</strong>
        <code>W18 = (ESAL_0,2-way) &times; D_D &times; D_L &times; G_f</code> &nbsp;|&nbsp;
        <code>G_f = [(1 + g)^n &minus; 1] / g</code> &nbsp;|&nbsp;
        <code>LEF &approx; (W_axle / W_std)^4</code>
      </div>
      <h3>1. Axle Group ESAL Breakdown (${basis === "daily" ? "Daily" : "Annual"} Two-Way)</h3>
      <table class="res-table">
        <thead><tr><th>Axle Group</th><th>Count &times; LEF</th><th>Base ESALs</th></tr></thead>
        <tbody>
          ${breakdownRows}
          <tr><td><strong>Total Two-Way Base ESALs</strong></td><td><span class="formula-code">&Sigma; (N_i &times; LEF_i)</span></td><td class="result-val">${fmt(twoWayBaseEsals, 1)} ${basis === "daily" ? "ESALs/day" : "ESALs/yr"}</td></tr>
        </tbody>
      </table>
      <h3>2. Cumulative Design ESALs (<em>W<sub>18</sub></em>)</h3>
      <table class="res-table">
        <thead><tr><th>Step</th><th>Formula &amp; Substitution</th><th>Result</th></tr></thead>
        <tbody>
          <tr><td>Initial Annual Two-Way ESALs</td><td><span class="formula-code">${basis === "daily" ? `${fmt(twoWayBaseEsals, 1)} &times; 365` : "Given annual count"}</span></td><td class="result-val">${fmt(initialAnnualTwoWay, 0)} ESALs/yr</td></tr>
          <tr><td>Initial Annual Design-Lane ESALs (<em>W<sub>18,0</sub></em>)</td><td><span class="formula-code">${fmt(initialAnnualTwoWay, 0)} &times; ${Dd.toFixed(2)} &times; ${Dl.toFixed(2)}</span></td><td class="result-val">${fmt(initialAnnualDesignLane, 0)} ESALs/yr</td></tr>
          <tr><td>Traffic Growth Factor (<em>G<sub>f</sub></em>)</td><td><span class="formula-code">[(1 + ${g.toFixed(4)})^${n} &minus; 1] / ${g.toFixed(4)}</span></td><td class="result-val">${fmt(Gf, 3)}</td></tr>
          <tr><td><strong>Cumulative Design ESALs (<em>W<sub>18</sub></em>)</strong></td><td><span class="formula-code">${fmt(initialAnnualDesignLane, 0)} &times; ${fmt(Gf, 3)}</span></td><td class="result-val">${fmt(totalDesignEsals, 0)} ESALs</td></tr>
        </tbody>
      </table>
    `;
  } else if (mode === "sn") {
    const a1 = parseFloat(document.getElementById("sn-a1").value) || 0;
    const d1 = parseFloat(document.getElementById("sn-d1").value) || 0;
    const a2 = parseFloat(document.getElementById("sn-a2").value) || 0;
    const d2 = parseFloat(document.getElementById("sn-d2").value) || 0;
    const m2 = parseFloat(document.getElementById("sn-m2").value) || 0;
    const a3 = parseFloat(document.getElementById("sn-a3").value) || 0;
    const d3 = parseFloat(document.getElementById("sn-d3").value) || 0;
    const m3 = parseFloat(document.getElementById("sn-m3").value) || 0;
    const snReq = parseFloat(document.getElementById("sn-req").value);

    const sn1 = a1 * d1;
    const sn2 = a2 * d2 * m2;
    const sn3 = a3 * d3 * m3;
    const snTotal = sn1 + sn2 + sn3;
    const totalThickness = d1 + d2 + d3;

    // Scaled SVG cross-section
    const h1 = Math.max(26, Math.min(54, d1 * 6));
    const h2 = Math.max(30, Math.min(60, d2 * 4.5));
    const h3 = Math.max(30, Math.min(64, d3 * 4));
    const y1 = 38;
    const y2 = y1 + h1;
    const y3 = y2 + h2;
    const y4 = y3 + h3;

    diagBox.innerHTML = `
      <svg viewBox="0 0 640 245" xmlns="http://www.w3.org/2000/svg">
        <rect x="0" y="0" width="640" height="245" fill="#f8fafc" rx="6"/>
        <text x="320" y="22" text-anchor="middle" font-size="13" font-weight="700" fill="#1b365d">Solved Flexible Pavement Section (Total SN = ${fmt(snTotal, 2)} | Total Depth = ${fmt(totalThickness, 2)} in.)</text>
        <rect x="95" y="${y1}" width="310" height="${h1}" fill="#334155" stroke="#1e293b"/>
        <text x="250" y="${y1 + h1 / 2 + 4}" text-anchor="middle" font-size="11" font-weight="600" fill="#fff">Surface: D1 = ${fmt(d1, 2)}" (a1 = ${a1})</text>
        <text x="420" y="${y1 + h1 / 2 + 4}" font-size="11" font-weight="700" fill="#1b365d">SN1 = ${fmt(sn1, 3)}</text>

        <rect x="95" y="${y2}" width="310" height="${h2}" fill="#94a3b8" stroke="#475569"/>
        <text x="250" y="${y2 + h2 / 2 + 4}" text-anchor="middle" font-size="11" font-weight="600" fill="#0f172a">Base: D2 = ${fmt(d2, 2)}" (a2=${a2}, m2=${m2})</text>
        <text x="420" y="${y2 + h2 / 2 + 4}" font-size="11" font-weight="700" fill="#1b365d">SN2 = ${fmt(sn2, 3)}</text>

        <rect x="95" y="${y3}" width="310" height="${h3}" fill="#cbd5e1" stroke="#64748b"/>
        <text x="250" y="${y3 + h3 / 2 + 4}" text-anchor="middle" font-size="11" font-weight="600" fill="#0f172a">Subbase: D3 = ${fmt(d3, 2)}" (a3=${a3}, m3=${m3})</text>
        <text x="420" y="${y3 + h3 / 2 + 4}" font-size="11" font-weight="700" fill="#1b365d">SN3 = ${fmt(sn3, 3)}</text>

        <rect x="95" y="${y4}" width="310" height="32" fill="#d6c7b2" stroke="#8c7a6b"/>
        <text x="250" y="${y4 + 20}" text-anchor="middle" font-size="11" font-weight="600" fill="#3e2723">Compacted Roadbed Subgrade</text>
        <text x="420" y="${y4 + 20}" font-size="11.5" font-weight="700" fill="#137333">&Sigma; SN = ${fmt(snTotal, 2)}</text>
      </svg>
    `;

    let checkBanner = "";
    if (Number.isFinite(snReq)) {
      const ok = snTotal >= snReq;
      checkBanner = `<div class="banner ${ok ? "banner-ok" : "banner-fail"}">
        <strong>Structural Adequacy Check:</strong> Provided <em>SN</em> = <strong>${fmt(snTotal, 2)}</strong> vs. Required <em>SN<sub>req</sub></em> = <strong>${fmt(snReq, 2)}</strong> &rarr; <strong>${ok ? "ADEQUATE (SN_provided &ge; SN_req)" : "INADEQUATE (Increase layer thicknesses)"}</strong>
      </div>`;
    }

    resBox.innerHTML = `
      ${checkBanner}
      <div class="eq-card">
        <strong>Governing Equation (AASHTO 1993 Structural Number):</strong>
        <code>SN = a1&middot;D1 + a2&middot;D2&middot;m2 + a3&middot;D3&middot;m3</code>
      </div>
      <h3>Layer-by-Layer Structural Number Contribution</h3>
      <table class="res-table">
        <thead><tr><th>Pavement Layer</th><th>Formula &amp; Substitution</th><th>Contribution</th></tr></thead>
        <tbody>
          <tr><td>1. HMA Surface Course</td><td><span class="formula-code">${a1} &times; ${d1} in.</span></td><td class="result-val">${fmt(sn1, 3)}</td></tr>
          <tr><td>2. Granular Base Course</td><td><span class="formula-code">${a2} &times; ${d2} in. &times; ${m2}</span></td><td class="result-val">${fmt(sn2, 3)}</td></tr>
          <tr><td>3. Granular Subbase Course</td><td><span class="formula-code">${a3} &times; ${d3} in. &times; ${m3}</span></td><td class="result-val">${fmt(sn3, 3)}</td></tr>
          <tr><td><strong>Total Structural Number (<em>SN</em>)</strong></td><td><span class="formula-code">${fmt(sn1, 3)} + ${fmt(sn2, 3)} + ${fmt(sn3, 3)}</span></td><td class="result-val">${fmt(snTotal, 2)}</td></tr>
        </tbody>
      </table>
    `;
  } else if (mode === "flex") {
    const solveFor = flexSolveForEl.value;
    const SN = parseFloat(document.getElementById("flex-sn").value);
    const MR = parseFloat(document.getElementById("flex-mr").value);
    const So = parseFloat(document.getElementById("flex-so").value);
    const pi = parseFloat(document.getElementById("flex-pi").value);
    const pt = parseFloat(document.getElementById("flex-pt").value);
    const dPSI = pi - pt;

    let R, ZR, W18, logW18, lifeYearsText = "";

    if (solveFor === "life") {
      R = parseFloat(document.getElementById("flex-r").value);
      ZR = reliabilityToZR(R);
      logW18 = flexibleLogW18(SN, MR, ZR, So, pi, pt);
      W18 = Math.pow(10, logW18);

      const w18Annual = parseFloat(document.getElementById("flex-annual-esal").value);
      const g = parseFloat(document.getElementById("flex-growth").value) / 100;
      if (Number.isFinite(w18Annual) && w18Annual > 0) {
        let years;
        if (Math.abs(g) < 1e-9) {
          years = W18 / w18Annual;
        } else {
          years = Math.log(1 + (W18 * g) / w18Annual) / Math.log(1 + g);
        }
        lifeYearsText = `<tr><td>Estimated Design Life (<em>n</em>)</td><td><span class="formula-code">ln(1 + W18&middot;g / W18,0) / ln(1 + g)</span></td><td class="result-val">${fmt(years, 1)} years</td></tr>`;
      }
    } else {
      W18 = parseFloat(document.getElementById("flex-w18-in").value);
      logW18 = Math.log10(W18);
      const logAtZR0 = flexibleLogW18(SN, MR, 0, So, pi, pt);
      ZR = (logW18 - logAtZR0) / So;
      R = (1 - normalCDF(ZR)) * 100;
    }

    // Normal Reliability Bell Curve SVG
    const zClamped = Math.max(-3.2, Math.min(3.2, ZR));
    const zPx = 320 + zClamped * 55;
    diagBox.innerHTML = `
      <svg viewBox="0 0 640 215" xmlns="http://www.w3.org/2000/svg">
        <rect x="0" y="0" width="640" height="215" fill="#f8fafc" rx="6"/>
        <text x="320" y="22" text-anchor="middle" font-size="13" font-weight="700" fill="#1b365d">Flexible Pavement Reliability &amp; Capacity (R = ${fmt(R, 2)}%, Z_R = ${fmt(ZR, 3)})</text>
        <line x1="110" y1="160" x2="530" y2="160" stroke="#334155" stroke-width="2"/>
        <path d="M 130 158 C 190 156, 245 48, 320 48 C 395 48, 450 156, 510 158" fill="none" stroke="#1b365d" stroke-width="2.5"/>
        <line x1="${zPx}" y1="45" x2="${zPx}" y2="160" stroke="#dc2626" stroke-width="2" stroke-dasharray="4,3"/>
        <text x="${zPx}" y="176" text-anchor="middle" font-size="10.5" font-weight="700" fill="#dc2626">Z_R = ${fmt(ZR, 3)}</text>
        <text x="395" y="115" text-anchor="middle" font-size="11" font-weight="700" fill="#137333">Reliability R = ${fmt(R, 2)}%</text>
        <text x="395" y="132" text-anchor="middle" font-size="10" fill="#334155">Allowable W18 = ${fmt(W18, 0)} ESALs</text>
        <text x="320" y="198" text-anchor="middle" font-size="10" fill="#5b6b82">SN = ${fmt(SN, 2)} | M_R = ${fmt(MR, 0)} psi | &Delta;PSI = ${fmt(dPSI, 1)} | S_0 = ${So}</text>
      </svg>
    `;

    resBox.innerHTML = `
      <div class="eq-card">
        <strong>AASHTO 1993 Flexible Pavement Performance Equation:</strong>
        <code>log10(W18) = Z_R&middot;S_0 + 9.36&middot;log10(SN + 1) &minus; 0.20 + log10(&Delta;PSI / 2.7) / [0.40 + 1094/(SN + 1)^5.19] + 2.32&middot;log10(M_R) &minus; 8.07</code>
      </div>
      <h3>Flexible Pavement Solver Results</h3>
      <table class="res-table">
        <thead><tr><th>Parameter</th><th>Formula &amp; Substitution</th><th>Result</th></tr></thead>
        <tbody>
          <tr><td>Serviceability Loss (&Delta;PSI)</td><td><span class="formula-code">p_i &minus; p_t = ${pi} &minus; ${pt}</span></td><td class="result-val">${fmt(dPSI, 2)}</td></tr>
          <tr><td>Standard Normal Deviate (<em>Z<sub>R</sub></em>)</td><td><span class="formula-code">${solveFor === "life" ? `From R = ${fmt(R, 2)}%` : "[log10(W18) - log10(W18|ZR=0)] / S_0"}</span></td><td class="result-val">${fmt(ZR, 3)}</td></tr>
          <tr><td>Design Reliability (<em>R</em>)</td><td><span class="formula-code">P(Z &ge; Z_R) = 1 &minus; &Phi;(Z_R)</span></td><td class="result-val">${fmt(R, 2)}%</td></tr>
          <tr><td>log<sub>10</sub>(<em>W<sub>18</sub></em>)</td><td><span class="formula-code">AASHTO 1993 Flexible Equation</span></td><td class="result-val">${fmt(logW18, 4)}</td></tr>
          <tr><td><strong>Allowable ESALs (<em>W<sub>18</sub></em>)</strong></td><td><span class="formula-code">10^(${fmt(logW18, 4)})</span></td><td class="result-val">${fmt(W18, 0)} ESALs</td></tr>
          ${lifeYearsText}
        </tbody>
      </table>
    `;
  } else {
    // RIGID PAVEMENT SLAB THICKNESS (D)
    const W18 = parseFloat(document.getElementById("rig-w18").value);
    const R = parseFloat(document.getElementById("rig-r").value);
    const So = parseFloat(document.getElementById("rig-so").value);
    const pi = parseFloat(document.getElementById("rig-pi").value);
    const pt = parseFloat(document.getElementById("rig-pt").value);
    const Sc = parseFloat(document.getElementById("rig-sc").value);
    const Ec = parseFloat(document.getElementById("rig-ec").value);
    const k = parseFloat(document.getElementById("rig-k").value);
    const J = parseFloat(document.getElementById("rig-j").value);
    const Cd = parseFloat(document.getElementById("rig-cd").value);

    const ZR = reliabilityToZR(R);
    const targetLogW18 = Math.log10(W18);
    const dPSI = pi - pt;

    // Bisection solver for D between 3.0 in. and 24.0 in.
    let lo = 3.0, hi = 24.0, D_calc = 10.0;
    for (let i = 0; i < 80; i++) {
      const mid = 0.5 * (lo + hi);
      const val = rigidLogW18(mid, ZR, So, pi, pt, Sc, Ec, k, J, Cd);
      if (val < targetLogW18) lo = mid;
      else hi = mid;
      D_calc = mid;
    }
    const D_design = Math.ceil(D_calc * 2) / 2; // Round up to nearest 0.5 in.
    const capAtDesign = Math.pow(10, rigidLogW18(D_design, ZR, So, pi, pt, Sc, Ec, k, J, Cd));

    // Update Rigid Slab SVG with live dimensions
    const slabPx = Math.max(36, Math.min(84, D_design * 5));
    diagBox.innerHTML = `
      <svg viewBox="0 0 640 225" xmlns="http://www.w3.org/2000/svg">
        <rect x="0" y="0" width="640" height="225" fill="#f8fafc" rx="6"/>
        <text x="320" y="22" text-anchor="middle" font-size="13" font-weight="700" fill="#1b365d">Solved Rigid PCC Slab: D_calc = ${fmt(D_calc, 2)} in. &rarr; Design D = ${fmt(D_design, 1)} in.</text>
        <line x1="230" y1="34" x2="230" y2="60" stroke="#dc2626" stroke-width="2.5"/>
        <polygon points="230,65 225,56 235,56" fill="#dc2626"/>
        <text x="230" y="31" text-anchor="middle" font-size="10.5" font-weight="700" fill="#dc2626">W18 = ${fmt(W18, 0)} ESALs</text>

        <rect x="105" y="66" width="330" height="${slabPx}" fill="#e2e8f0" stroke="#475569" stroke-width="1.5"/>
        <line x1="320" y1="66" x2="320" y2="${66 + slabPx}" stroke="#64748b" stroke-width="1.5" stroke-dasharray="3,2"/>
        <rect x="302" y="${66 + slabPx / 2 - 3}" width="36" height="6" rx="2" fill="#1b365d"/>
        <text x="210" y="${66 + slabPx / 2 + 4}" text-anchor="middle" font-size="11" font-weight="700" fill="#1e293b">PCC Slab (S'c=${Sc}, Ec=${fmt(Ec / 1e6, 2)}M)</text>
        <text x="378" y="${66 + slabPx / 2 - 4}" text-anchor="middle" font-size="9.5" font-weight="600" fill="#1b365d">J = ${J}</text>

        <rect x="105" y="${66 + slabPx}" width="330" height="44" fill="#d6c7b2" stroke="#8c7a6b"/>
        <text x="270" y="${66 + slabPx + 26}" text-anchor="middle" font-size="11" font-weight="600" fill="#3e2723">Subgrade / Subbase Support (k = ${k} pci, Cd = ${Cd})</text>

        <line x1="458" y1="66" x2="458" y2="${66 + slabPx}" stroke="#1b365d" stroke-width="2"/>
        <line x1="452" y1="66" x2="464" y2="66" stroke="#1b365d" stroke-width="1.5"/>
        <line x1="452" y1="${66 + slabPx}" x2="464" y2="${66 + slabPx}" stroke="#1b365d" stroke-width="1.5"/>
        <text x="472" y="${66 + slabPx / 2 + 4}" font-size="12" font-weight="700" fill="#1b365d">D = ${fmt(D_design, 1)} in.</text>
      </svg>
    `;

    resBox.innerHTML = `
      <div class="eq-card">
        <strong>AASHTO 1993 Rigid Pavement Equation:</strong>
        <code>log10(W18) = Z_R&middot;S_0 + 7.35&middot;log10(D + 1) &minus; 0.06 + log10(&Delta;PSI / 3.0) / [1 + 1.624&times;10^7/(D + 1)^8.46] + (4.22 &minus; 0.32&middot;p_t)&middot;log10[S'c&middot;Cd&middot;(D^0.75 &minus; 1.132) / (215.63&middot;J&middot;(D^0.75 &minus; 18.42/(Ec/k)^0.25))]</code>
      </div>
      <h3>Rigid Slab Thickness Solver Results</h3>
      <table class="res-table">
        <thead><tr><th>Parameter</th><th>Formula &amp; Substitution</th><th>Result</th></tr></thead>
        <tbody>
          <tr><td>Target log<sub>10</sub>(<em>W<sub>18</sub></em>)</td><td><span class="formula-code">log10(${fmt(W18, 0)})</span></td><td class="result-val">${fmt(targetLogW18, 4)}</td></tr>
          <tr><td>Standard Normal Deviate (<em>Z<sub>R</sub></em>)</td><td><span class="formula-code">At Reliability R = ${fmt(R, 2)}%</span></td><td class="result-val">${fmt(ZR, 3)}</td></tr>
          <tr><td>Serviceability Loss (&Delta;PSI)</td><td><span class="formula-code">p_i &minus; p_t = ${pi} &minus; ${pt}</span></td><td class="result-val">${fmt(dPSI, 2)}</td></tr>
          <tr><td>Calculated Slab Thickness (<em>D<sub>calc</sub></em>)</td><td><span class="formula-code">Iterative root of AASHTO Rigid Eq.</span></td><td class="result-val">${fmt(D_calc, 2)} in.</td></tr>
          <tr><td><strong>Recommended Design Slab Thickness (<em>D</em>)</strong></td><td><span class="formula-code">Rounded up to nearest 0.5 in.</span></td><td class="result-val">${fmt(D_design, 1)} in.</td></tr>
          <tr><td>Allowable ESALs at <em>D</em> = ${fmt(D_design, 1)} in.</td><td><span class="formula-code">10^(log10 W18 at D_design)</span></td><td class="result-val">${fmt(capAtDesign, 0)} ESALs</td></tr>
        </tbody>
      </table>
    `;
  }
});

// Render initial Pavement diagram on load
renderDefaultPavementDiagram("esal");

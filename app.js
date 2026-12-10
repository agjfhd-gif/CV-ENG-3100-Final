// ============================================================================
// CE 3100 Transportation Engineering Solver (Modules 1, 2, & 3)
// ============================================================================

// --- AASHTO Reference Tables ---
const TABLE_3_1_SSD = {
  15: 80, 20: 115, 25: 155, 30: 200, 35: 250, 40: 305, 45: 360,
  50: 425, 55: 495, 60: 570, 65: 645, 70: 730, 75: 820, 80: 910
};

const TABLE_3_5_FS = {
  15: 0.175, 20: 0.170, 25: 0.165, 30: 0.160, 35: 0.155, 40: 0.150,
  45: 0.145, 50: 0.140, 55: 0.130, 60: 0.120, 65: 0.110, 70: 0.100,
  75: 0.090, 80: 0.080
};

const TABLE_3_5_RV = {
  4:  { 15: 70, 20: 125, 25: 205, 30: 300, 35: 420, 40: 565, 45: 730, 50: 930, 55: 1190, 60: 1505 },
  6:  { 15: 65, 20: 115, 25: 185, 30: 275, 35: 380, 40: 510, 45: 660, 50: 835, 55: 1065, 60: 1340, 65: 1660, 70: 2050, 75: 2510, 80: 3060 },
  8:  { 15: 60, 20: 105, 25: 170, 30: 250, 35: 345, 40: 465, 45: 600, 50: 760, 55: 965, 60: 1205, 65: 1480, 70: 1810, 75: 2210, 80: 2670 },
  10: { 15: 55, 20: 100, 25: 155, 30: 230, 35: 315, 40: 425, 45: 550, 50: 695, 55: 880, 60: 1095, 65: 1345, 70: 1640, 75: 1970, 80: 2370 },
  12: { 15: 50, 20: 90, 25: 145, 30: 215, 35: 290, 40: 390, 45: 505, 50: 640, 55: 805, 60: 1005, 65: 1230, 70: 1490, 75: 1790, 80: 2140 }
};

const TABLE_3_2_K_CREST = {
  15: 3, 20: 7, 25: 12, 30: 19, 35: 29, 40: 44, 45: 61,
  50: 84, 55: 114, 60: 151, 65: 193, 70: 247, 75: 312, 80: 384
};

const TABLE_3_3_K_SAG = {
  15: 10, 20: 17, 25: 26, 30: 37, 35: 49, 40: 64, 45: 79,
  50: 96, 55: 115, 60: 136, 65: 157, 70: 181, 75: 206, 80: 231
};

// --- Utility Helpers ---
function parseStation(str) {
  if (typeof str === "number") return str;
  const clean = String(str).trim();
  if (clean.includes("+")) {
    const parts = clean.split("+");
    const sta = parseFloat(parts[0]) || 0;
    const rem = parseFloat(parts[1]) || 0;
    return sta * 100 + rem;
  }
  return parseFloat(clean) || 0;
}

function formatStation(ft) {
  const sign = ft < 0 ? "-" : "";
  const absFt = Math.abs(ft);
  const sta = Math.floor(absFt / 100);
  const rem = (absFt - sta * 100).toFixed(2).padStart(5, "0");
  return `${sign}${sta}+${rem}`;
}

function deg2rad(deg) { return (deg * Math.PI) / 180; }
function rad2deg(rad) { return (rad * 180) / Math.PI; }

// Normal inverse CDF (Acklam's approximation) for custom reliability if needed
function normSInv(p) {
  if (p <= 0 || p >= 1) return 0;
  const a = [-3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2, 1.383577518672690e2, -3.066479806614716e1, 2.506628277459239e0];
  const b = [-5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2, 6.680131188771972e1, -1.328068155288572e1];
  const c = [-7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838e0, -2.549732539343734e0, 4.374664141464968e0, 2.938163982698783e0];
  const d = [7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996e0, 3.754408661907416e0];
  const pLow = 0.02425, pHigh = 1 - pLow;
  let q, r;
  if (p < pLow) {
    q = Math.sqrt(-2 * Math.log(p));
    return (((((c[0]*q + c[1])*q + c[2])*q + c[3])*q + c[4])*q + c[5]) / ((((d[0]*q + d[1])*q + d[2])*q + d[3])*q + 1);
  } else if (p <= pHigh) {
    q = p - 0.5;
    r = q * q;
    return (((((a[0]*r + a[1])*r + a[2])*r + a[3])*r + a[4])*r + a[5])*q / (((((b[0]*r + b[1])*r + b[2])*r + b[3])*r + b[4])*r + 1);
  } else {
    q = Math.sqrt(-2 * Math.log(1 - p));
    return -(((((c[0]*q + c[1])*q + c[2])*q + c[3])*q + c[4])*q + c[5]) / ((((d[0]*q + d[1])*q + d[2])*q + d[3])*q + 1);
  }
}

function normCDF(z) {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.3989423 * Math.exp((-z * z) / 2);
  const prob = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return z > 0 ? 1 - prob : prob;
}

// ============================================================================
// NAVIGATION & DYNAMIC UI BINDINGS
// ============================================================================
document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
    document.querySelectorAll(".module-panel").forEach((p) => p.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById(btn.dataset.tab).classList.add("active");
  });
});

document.querySelectorAll(".sub-tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".sub-tab-btn").forEach((b) => b.classList.remove("active"));
    document.querySelectorAll(".sub-panel").forEach((p) => p.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById(btn.dataset.subtab).classList.add("active");
  });
});

// Module 1 dynamic visibility
document.getElementById("h_mode").addEventListener("change", (e) => {
  const mode = e.target.value;
  document.getElementById("h_speed_group").style.display = mode.startsWith("speed") ? "flex" : "none";
  document.getElementById("h_radius_group").style.display = mode === "rev_radius" ? "flex" : "none";
  document.getElementById("h_tangent_group").style.display = mode === "rev_tangent" ? "flex" : "none";
});

document.getElementById("h_ssd_source").addEventListener("change", (e) => {
  document.getElementById("h_custom_ssd_group").style.display = e.target.value === "custom" ? "flex" : "none";
});

// Module 2 dynamic visibility
document.getElementById("v_method").addEventListener("change", (e) => {
  const m = e.target.value;
  document.getElementById("v_speed_group").style.display = (m === "ssd_formula" || m === "k_table") ? "flex" : "none";
  document.getElementById("v_given_l_group").style.display = m === "given_l" ? "flex" : "none";
  document.getElementById("v_rev_x_group").style.display = m === "rev_offset" ? "flex" : "none";
  document.getElementById("v_rev_y_group").style.display = m === "rev_offset" ? "flex" : "none";
  document.getElementById("v_ssd_basis_group").style.display = m === "ssd_formula" ? "flex" : "none";
  document.getElementById("v_tr_a_group").style.display = m === "ssd_formula" ? "flex" : "none";
});

document.getElementById("v_ref_point").addEventListener("change", (e) => {
  const pt = e.target.value;
  document.getElementById("v_ref_sta_label").textContent = `${pt} Station (ft or XX+XX)`;
  document.getElementById("v_ref_elev_label").textContent = `${pt} Elevation (ft)`;
});

// Module 3 dynamic visibility
document.getElementById("pe_mode").addEventListener("change", (e) => {
  const isAxle = e.target.value === "axle_table";
  document.getElementById("pe_axle_builder").style.display = isAxle ? "block" : "none";
  document.getElementById("pe_aadt_group").style.display = isAxle ? "none" : "flex";
  document.getElementById("pe_truck_pct_group").style.display = isAxle ? "none" : "flex";
  document.getElementById("pe_tf_group").style.display = isAxle ? "none" : "flex";
});

// ============================================================================
// MODULE 1: HORIZONTAL CURVES SOLVER & SVG DIAGRAM
// ============================================================================
function solveHorizontal() {
  const mode = document.getElementById("h_mode").value;
  const ePct = parseFloat(document.getElementById("h_e").value) || 0;
  const eDec = ePct / 100;
  const fsInput = parseFloat(document.getElementById("h_fs").value);
  const delta = parseFloat(document.getElementById("h_delta").value) || 0;
  const laneOffset = parseFloat(document.getElementById("h_lane_offset").value) || 0;
  const staType = document.getElementById("h_sta_type").value;
  const staVal = parseStation(document.getElementById("h_sta_val").value);
  const ssdSource = document.getElementById("h_ssd_source").value;
  const halfLane = parseFloat(document.getElementById("h_half_lane").value) || 0;
  const availMs = parseFloat(document.getElementById("h_avail_ms").value);

  const noticeEl = document.getElementById("h_notice");
  noticeEl.style.display = "none";
  let notices = [];

  let V = parseFloat(document.getElementById("h_speed").value) || 60;
  let Rv = 0, R = 0, fsUsed = 0, speedNote = "";

  if (mode === "speed_table") {
    const tbl = TABLE_3_5_RV[ePct];
    if (tbl && tbl[V]) {
      Rv = tbl[V];
      fsUsed = TABLE_3_5_FS[V] || 0.12;
      speedNote = `Table 3.5 lookup at V = ${V} mph, e = ${ePct}%`;
    } else {
      fsUsed = !isNaN(fsInput) ? fsInput : (TABLE_3_5_FS[V] || 0.12);
      Rv = (V * V) / (15 * (eDec + fsUsed));
      speedNote = `Formula fallback V² / [15(e + f_s)] with f_s = ${fsUsed.toFixed(3)}`;
    }
    R = Rv + laneOffset;
  } else if (mode === "speed_formula") {
    fsUsed = !isNaN(fsInput) ? fsInput : (TABLE_3_5_FS[V] || 0.12);
    Rv = (V * V) / (15 * (eDec + fsUsed));
    R = Rv + laneOffset;
    speedNote = `V² / [15(${eDec.toFixed(2)} + ${fsUsed.toFixed(3)})]`;
  } else if (mode === "rev_radius") {
    R = parseFloat(document.getElementById("h_radius").value) || 1000;
    Rv = R - laneOffset;
    if (!isNaN(fsInput)) {
      fsUsed = fsInput;
      V = Math.sqrt(15 * Rv * (eDec + fsUsed));
      speedNote = `Reverse-solved with user f_s = ${fsUsed.toFixed(3)}`;
    } else {
      // Auto-match Table 3.5 limiting side friction factor
      const speeds = Object.keys(TABLE_3_5_FS).map(Number).sort((a, b) => b - a);
      let matchedV = 15;
      for (const spd of speeds) {
        const vCalc = Math.sqrt(15 * Rv * (eDec + TABLE_3_5_FS[spd]));
        if (vCalc >= spd) { matchedV = spd; fsUsed = TABLE_3_5_FS[spd]; V = vCalc; break; }
      }
      if (!fsUsed) { fsUsed = 0.175; V = Math.sqrt(15 * Rv * (eDec + fsUsed)); }
      speedNote = `Auto-matched Table 3.5 f_s = ${fsUsed.toFixed(3)} (max design speed ${matchedV} mph)`;
    }
  } else if (mode === "rev_tangent") {
    const T_in = parseFloat(document.getElementById("h_tangent").value) || 500;
    R = T_in / Math.tan(deg2rad(delta / 2));
    Rv = R - laneOffset;
    if (!isNaN(fsInput)) {
      fsUsed = fsInput;
      V = Math.sqrt(15 * Rv * (eDec + fsUsed));
      speedNote = `From R = T / tan(Δ/2) and f_s = ${fsUsed.toFixed(3)}`;
    } else {
      const speeds = Object.keys(TABLE_3_5_FS).map(Number).sort((a, b) => b - a);
      let matchedV = 15;
      for (const spd of speeds) {
        const vCalc = Math.sqrt(15 * Rv * (eDec + TABLE_3_5_FS[spd]));
        if (vCalc >= spd) { matchedV = spd; fsUsed = TABLE_3_5_FS[spd]; V = vCalc; break; }
      }
      if (!fsUsed) { fsUsed = 0.175; V = Math.sqrt(15 * Rv * (eDec + fsUsed)); }
      speedNote = `Auto-matched Table 3.5 f_s = ${fsUsed.toFixed(3)} (max design speed ${matchedV} mph)`;
    }
  }

  const D = 5729.578 / R;
  const T = R * Math.tan(deg2rad(delta / 2));
  const L = R * deg2rad(delta);
  const LC = 2 * R * Math.sin(deg2rad(delta / 2));
  const M = R * (1 - Math.cos(deg2rad(delta / 2)));
  const E = R * (1 / Math.cos(deg2rad(delta / 2)) - 1);

  let pcSta = 0, piSta = 0, ptSta = 0;
  if (staType === "PI") {
    piSta = staVal;
    pcSta = piSta - T;
    ptSta = pcSta + L;
  } else if (staType === "PC") {
    pcSta = staVal;
    piSta = pcSta + T;
    ptSta = pcSta + L;
  } else {
    ptSta = staVal;
    pcSta = ptSta - L;
    piSta = pcSta + T;
  }

  // SSD & Sight Clearance Ms
  let ssd = 0, ssdNote = "";
  if (ssdSource === "custom") {
    ssd = parseFloat(document.getElementById("h_custom_ssd").value) || 400;
    ssdNote = "User-entered custom SSD";
  } else {
    const roundSpd = Math.min(80, Math.max(15, Math.floor(V / 5) * 5));
    ssd = TABLE_3_1_SSD[roundSpd] || 570;
    ssdNote = `AASHTO Table 3.1 at ${roundSpd} mph`;
  }

  let Ms = 0, msFormulaText = "";
  if (ssd <= L) {
    Ms = Rv * (1 - Math.cos(deg2rad((90 * ssd) / (Math.PI * Rv))));
    msFormulaText = `R_v[1 - cos(90·SSD / (π·R_v))] [SSD ≤ L]`;
  } else {
    Ms = Rv * (1 - Math.cos(deg2rad(delta / 2))) + ((ssd - L) / 2) * Math.sin(deg2rad(delta / 2));
    msFormulaText = `R_v[1 - cos(Δ/2)] + ((SSD - L)/2)·sin(Δ/2) [SSD > L]`;
    notices.push(`Stopping Sight Distance (${ssd.toFixed(2)} ft) exceeds Curve Length (${L.toFixed(2)} ft). Applied the SSD > L sight-offset formula.`);
  }
  const msEdge = Math.max(0, Ms - halfLane);

  let clearanceRow = "";
  if (!isNaN(availMs)) {
    const pass = availMs >= Ms;
    const badge = pass
      ? `<span class="badge-pass">PASS (${availMs.toFixed(2)} ≥ ${Ms.toFixed(2)} ft)</span>`
      : `<span class="badge-fail">FAIL (${availMs.toFixed(2)} < ${Ms.toFixed(2)} ft)</span>`;
    clearanceRow = `<tr><td>Obstruction Clearance Check</td><td class="formula-cell">Compare M<sub>s,avail</sub> vs M<sub>s,req</sub></td><td class="val-cell">${badge}</td></tr>`;
  }

  if (notices.length > 0) {
    noticeEl.innerHTML = `<strong>Engineering Notice:</strong> ${notices.join(" ")}`;
    noticeEl.style.display = "block";
  }

  document.getElementById("h_results").innerHTML = `
    <div class="res-section-title">1. Horizontal Curve Geometry &amp; Stationing</div>
    <table class="results-table">
      <thead><tr><th>Parameter / Step</th><th>Formula &amp; Substitution</th><th>Result</th></tr></thead>
      <tbody>
        <tr><td>Design / Safe Speed (<em>V</em>)</td><td class="formula-cell">${speedNote}</td><td class="val-cell">${V.toFixed(2)} mph</td></tr>
        <tr><td>Inside-Lane Radius (<em>R<sub>v</sub></em>)</td><td class="formula-cell">R - lane_offset = ${R.toFixed(2)} - ${laneOffset.toFixed(2)}</td><td class="val-cell">${Rv.toFixed(2)} ft</td></tr>
        <tr><td>Centerline Radius (<em>R</em>)</td><td class="formula-cell">R_v + lane_offset = ${Rv.toFixed(2)} + ${laneOffset.toFixed(2)}</td><td class="val-cell">${R.toFixed(2)} ft</td></tr>
        <tr><td>Degree of Curve (<em>D</em>)</td><td class="formula-cell">5729.578 / ${R.toFixed(2)}</td><td class="val-cell">${D.toFixed(3)}&deg;</td></tr>
        <tr><td>Tangent Distance (<em>T</em>)</td><td class="formula-cell">${R.toFixed(2)} &middot; tan(${(delta / 2).toFixed(2)}&deg;)</td><td class="val-cell">${T.toFixed(2)} ft</td></tr>
        <tr><td>Length of Curve (<em>L</em>)</td><td class="formula-cell">(π/180)(${R.toFixed(2)})(${delta}&deg;)</td><td class="val-cell">${L.toFixed(2)} ft</td></tr>
        <tr><td>Long Chord (<em>LC</em>)</td><td class="formula-cell">2(${R.toFixed(2)}) &middot; sin(${(delta / 2).toFixed(2)}&deg;)</td><td class="val-cell">${LC.toFixed(2)} ft</td></tr>
        <tr><td>Middle Ordinate (<em>M</em>)</td><td class="formula-cell">${R.toFixed(2)}[1 - cos(${(delta / 2).toFixed(2)}&deg;)]</td><td class="val-cell">${M.toFixed(2)} ft</td></tr>
        <tr><td>External Distance (<em>E</em>)</td><td class="formula-cell">${R.toFixed(2)}[1/cos(${(delta / 2).toFixed(2)}&deg;) - 1]</td><td class="val-cell">${E.toFixed(2)} ft</td></tr>
        <tr><td>PC / PI / PT Stations</td><td class="formula-cell">PC = PI - T ; PT = PC + L</td><td class="val-cell">PC: ${formatStation(pcSta)}<br/>PI: ${formatStation(piSta)}<br/>PT: ${formatStation(ptSta)}</td></tr>
      </tbody>
    </table>

    <div class="res-section-title">2. Stopping Sight Distance &amp; Lateral Clearance</div>
    <table class="results-table">
      <thead><tr><th>Parameter / Step</th><th>Formula &amp; Substitution</th><th>Result</th></tr></thead>
      <tbody>
        <tr><td>Stopping Sight Distance (<em>SSD</em>)</td><td class="formula-cell">${ssdNote}</td><td class="val-cell">${ssd.toFixed(2)} ft</td></tr>
        <tr><td>Clearance from Lane Centerline (<em>M<sub>s</sub></em>)</td><td class="formula-cell">${msFormulaText}</td><td class="val-cell">${Ms.toFixed(2)} ft</td></tr>
        <tr><td>Clearance from Inside Shoulder Edge</td><td class="formula-cell">M_s - half_lane = ${Ms.toFixed(2)} - ${halfLane.toFixed(2)}</td><td class="val-cell">${msEdge.toFixed(2)} ft</td></tr>
        ${clearanceRow}
      </tbody>
    </table>
  `;

  drawHorizontalSVG({ R, T, L, M, E, delta, pcSta, piSta, ptSta, Ms });
}

function drawHorizontalSVG(d) {
  const svg = document.getElementById("svg_horiz");
  svg.innerHTML = `
    <defs>
      <marker id="arrowH" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M 0 1 L 10 5 L 0 9 z" fill="#1b365d"/>
      </marker>
    </defs>
    <!-- Tangents -->
    <line x1="80" y1="220" x2="320" y2="45" stroke="#94a3b8" stroke-width="2" stroke-dasharray="6,4"/>
    <line x1="560" y1="220" x2="320" y2="45" stroke="#94a3b8" stroke-width="2" stroke-dasharray="6,4"/>
    <!-- Radius lines -->
    <line x1="145" y1="173" x2="320" y2="265" stroke="#cbd5e1" stroke-width="1.5" stroke-dasharray="4,4"/>
    <line x1="495" y1="173" x2="320" y2="265" stroke="#cbd5e1" stroke-width="1.5" stroke-dasharray="4,4"/>
    <!-- Long Chord -->
    <line x1="145" y1="173" x2="495" y2="173" stroke="#64748b" stroke-width="1.5" stroke-dasharray="3,3"/>
    <!-- Curve Arc -->
    <path d="M 145 173 Q 320 75 495 173" fill="none" stroke="#1b365d" stroke-width="3.5"/>
    <!-- Middle Ordinate & External -->
    <line x1="320" y1="45" x2="320" y2="124" stroke="#d97706" stroke-width="2"/>
    <line x1="320" y1="124" x2="320" y2="173" stroke="#0f766e" stroke-width="2"/>
    <!-- Key Points -->
    <circle cx="320" cy="45" r="4.5" fill="#dc2626"/>
    <circle cx="145" cy="173" r="4.5" fill="#1b365d"/>
    <circle cx="495" cy="173" r="4.5" fill="#1b365d"/>
    <!-- Labels -->
    <text x="320" y="32" text-anchor="middle" font-size="12" font-weight="bold" fill="#dc2626">PI (${formatStation(d.piSta)}) | &Delta; = ${d.delta}&deg;</text>
    <text x="135" y="192" text-anchor="end" font-size="11" font-weight="bold" fill="#1b365d">PC (${formatStation(d.pcSta)})</text>
    <text x="505" y="192" text-anchor="start" font-size="11" font-weight="bold" fill="#1b365d">PT (${formatStation(d.ptSta)})</text>
    <text x="215" y="102" text-anchor="end" font-size="11" fill="#475569">T = ${d.T.toFixed(1)} ft</text>
    <text x="320" y="114" text-anchor="middle" font-size="11" font-weight="bold" fill="#1b365d">L = ${d.L.toFixed(1)} ft (R = ${d.R.toFixed(1)} ft)</text>
    <text x="328" y="88" font-size="11" font-weight="bold" fill="#d97706">E = ${d.E.toFixed(2)} ft</text>
    <text x="328" y="153" font-size="11" font-weight="bold" fill="#0f766e">M = ${d.M.toFixed(2)} ft (M_s = ${d.Ms.toFixed(2)} ft)</text>
  `;
}

// ============================================================================
// MODULE 2: VERTICAL CURVES SOLVER & SVG DIAGRAM
// ============================================================================
function solveVertical() {
  const method = document.getElementById("v_method").value;
  const g1 = parseFloat(document.getElementById("v_g1").value) || 0;
  const g2 = parseFloat(document.getElementById("v_g2").value) || 0;
  const A = Math.abs(g2 - g1);
  const isCrest = g1 > g2;
  const curveType = isCrest ? "Crest Vertical Curve (G1 > G2)" : "Sag Vertical Curve (G1 < G2)";

  const refPoint = document.getElementById("v_ref_point").value;
  const refSta = parseStation(document.getElementById("v_ref_sta").value);
  const refElev = parseFloat(document.getElementById("v_ref_elev").value) || 0;
  const targetSta = parseStation(document.getElementById("v_target_sta").value);

  const noticeEl = document.getElementById("v_notice");
  noticeEl.style.display = "none";
  let notices = [];

  let L = 0, K = 0, step1Rows = "";

  if (method === "given_l") {
    L = parseFloat(document.getElementById("v_given_l").value) || 600;
    K = A > 0 ? L / A : 0;
    step1Rows += `<tr><td>Specified Length (<em>L</em>)</td><td class="formula-cell">User-specified L</td><td class="val-cell">${L.toFixed(2)} ft</td></tr>`;
  } else if (method === "k_table") {
    const V = parseFloat(document.getElementById("v_speed").value) || 60;
    const roundSpd = Math.min(80, Math.max(15, Math.floor(V / 5) * 5));
    K = isCrest ? (TABLE_3_2_K_CREST[roundSpd] || 151) : (TABLE_3_3_K_SAG[roundSpd] || 136);
    L = K * A;
    step1Rows += `<tr><td>AASHTO Table ${isCrest ? "3.2" : "3.3"} <em>K</em></td><td class="formula-cell">Lookup at V = ${roundSpd} mph</td><td class="val-cell">${K.toFixed(1)} ft/%</td></tr>`;
    step1Rows += `<tr><td>Minimum Length (<em>L</em>)</td><td class="formula-cell">K &middot; A = ${K} &times; ${A.toFixed(2)}</td><td class="val-cell">${L.toFixed(2)} ft</td></tr>`;
  } else if (method === "rev_offset") {
    const xRev = parseFloat(document.getElementById("v_rev_x").value) || 200;
    const yRev = parseFloat(document.getElementById("v_rev_y").value) || 2;
    L = (A * xRev * xRev) / (200 * yRev);
    K = A > 0 ? L / A : 0;
    const kTbl = isCrest ? TABLE_3_2_K_CREST : TABLE_3_3_K_SAG;
    let supportedV = 15;
    Object.keys(kTbl).map(Number).sort((a, b) => a - b).forEach((spd) => {
      if (K >= kTbl[spd]) supportedV = spd;
    });
    step1Rows += `<tr><td>Solved Curve Length (<em>L</em>)</td><td class="formula-cell">A&middot;x&sup2; / (200&middot;Y) = (${A.toFixed(2)})(${xRev}&sup2;) / (200&middot;${yRev})</td><td class="val-cell">${L.toFixed(2)} ft</td></tr>`;
    step1Rows += `<tr><td>Supported Design Speed</td><td class="formula-cell">K = ${K.toFixed(2)} ft/% vs Table ${isCrest ? "3.2" : "3.3"}</td><td class="val-cell">${supportedV} mph</td></tr>`;
  } else {
    // SSD Formula
    const V = parseFloat(document.getElementById("v_speed").value) || 60;
    const basis = document.getElementById("v_ssd_basis").value;
    const tr = parseFloat(document.getElementById("v_tr").value) || 2.5;
    const dec = parseFloat(document.getElementById("v_dec").value) || 11.2;

    let ssd = 0, ssdFormulaNote = "";
    if (basis === "table") {
      const roundSpd = Math.min(80, Math.max(15, Math.floor(V / 5) * 5));
      ssd = TABLE_3_1_SSD[roundSpd] || 570;
      ssdFormulaNote = `Table 3.1 Design SSD at ${roundSpd} mph`;
    } else {
      let gGovPct = 0;
      if (basis === "restrictive_2way") {
        gGovPct = -Math.max(Math.abs(g1), Math.abs(g2));
      } else {
        gGovPct = Math.min(g1, g2, 0);
      }
      const gGov = gGovPct / 100;
      const vFps = (V * 5280) / 3600;
      const rtd = vFps * tr;
      const bd = (vFps * vFps) / (2 * 32.2 * (dec / 32.2 + gGov));
      ssd = rtd + bd;
      ssdFormulaNote = `V&middot;t_r + V&sup2;/[2g(a/g + G)] with G = ${gGovPct.toFixed(2)}% (RTD: ${rtd.toFixed(2)}, BD: ${bd.toFixed(2)})`;
    }

    if (isCrest) {
      const lLess = (A * ssd * ssd) / 2158;
      if (lLess >= ssd) {
        L = lLess;
        step1Rows += `<tr><td>Stopping Sight Distance (<em>SSD</em>)</td><td class="formula-cell">${ssdFormulaNote}</td><td class="val-cell">${ssd.toFixed(2)} ft</td></tr>`;
        step1Rows += `<tr><td>Minimum Crest Length (<em>L<sub>m</sub></em>) [SSD &lt; L]</td><td class="formula-cell">(A &middot; SSD&sup2;) / 2158 = (${A.toFixed(2)} &times; ${ssd.toFixed(2)}&sup2;) / 2158</td><td class="val-cell">${L.toFixed(2)} ft</td></tr>`;
      } else {
        L = 2 * ssd - 2158 / A;
        notices.push(`Calculated L (${lLess.toFixed(2)} ft) < SSD (${ssd.toFixed(2)} ft). Switched to the SSD > L Crest equation: L_m = 2S - 2158/A.`);
        step1Rows += `<tr><td>Stopping Sight Distance (<em>SSD</em>)</td><td class="formula-cell">${ssdFormulaNote}</td><td class="val-cell">${ssd.toFixed(2)} ft</td></tr>`;
        step1Rows += `<tr><td>Minimum Crest Length (<em>L<sub>m</sub></em>) [SSD &gt; L]</td><td class="formula-cell">2(${ssd.toFixed(2)}) - 2158 / ${A.toFixed(2)}</td><td class="val-cell">${L.toFixed(2)} ft</td></tr>`;
      }
    } else {
      const lLess = (A * ssd * ssd) / (400 + 3.5 * ssd);
      if (lLess >= ssd) {
        L = lLess;
        step1Rows += `<tr><td>Stopping Sight Distance (<em>SSD</em>)</td><td class="formula-cell">${ssdFormulaNote}</td><td class="val-cell">${ssd.toFixed(2)} ft</td></tr>`;
        step1Rows += `<tr><td>Minimum Sag Length (<em>L<sub>m</sub></em>) [SSD &lt; L]</td><td class="formula-cell">(A &middot; SSD&sup2;) / (400 + 3.5&middot;SSD)</td><td class="val-cell">${L.toFixed(2)} ft</td></tr>`;
      } else {
        L = 2 * ssd - (400 + 3.5 * ssd) / A;
        notices.push(`Calculated L (${lLess.toFixed(2)} ft) < SSD (${ssd.toFixed(2)} ft). Switched to the SSD > L Sag equation.`);
        step1Rows += `<tr><td>Stopping Sight Distance (<em>SSD</em>)</td><td class="formula-cell">${ssdFormulaNote}</td><td class="val-cell">${ssd.toFixed(2)} ft</td></tr>`;
        step1Rows += `<tr><td>Minimum Sag Length (<em>L<sub>m</sub></em>) [SSD &gt; L]</td><td class="formula-cell">2S - (400 + 3.5S)/A</td><td class="val-cell">${L.toFixed(2)} ft</td></tr>`;
      }
    }
    K = A > 0 ? L / A : 0;
  }

  // Compute PVC, PVI, PVT Stations & Elevations
  let pvcSta = 0, pviSta = 0, pvtSta = 0;
  let pvcElev = 0, pviElev = 0, pvtElev = 0;

  if (refPoint === "PVI") {
    pviSta = refSta;
    pvcSta = pviSta - L / 2;
    pvtSta = pviSta + L / 2;
    pviElev = refElev;
    pvcElev = pviElev - (g1 / 100) * (L / 2);
    pvtElev = pviElev + (g2 / 100) * (L / 2);
  } else if (refPoint === "PVC") {
    pvcSta = refSta;
    pviSta = pvcSta + L / 2;
    pvtSta = pvcSta + L;
    pvcElev = refElev;
    pviElev = pvcElev + (g1 / 100) * (L / 2);
    pvtElev = pviElev + (g2 / 100) * (L / 2);
  } else {
    pvtSta = refSta;
    pviSta = pvtSta - L / 2;
    pvcSta = pvtSta - L;
    pvtElev = refElev;
    pviElev = pvtElev - (g2 / 100) * (L / 2);
    pvcElev = pviElev - (g1 / 100) * (L / 2);
  }

  // High / Low point
  let extHtml = "N/A (grades have same sign)";
  if (g1 * g2 < 0 && L > 0) {
    const xExt = (-L * g1) / (g2 - g1);
    const staExt = pvcSta + xExt;
    const elevExt = pvcElev + (g1 / 100) * xExt + ((g2 - g1) / (200 * L)) * xExt * xExt;
    extHtml = `${isCrest ? "High" : "Low"} Pt at <strong>${formatStation(staExt)}</strong> (x = ${xExt.toFixed(2)} ft)<br/>Elev = <strong>${elevExt.toFixed(2)} ft</strong>`;
  }

  // Target Station Check
  const xTarg = targetSta - pvcSta;
  const yOffTarg = L > 0 ? ((g2 - g1) / (200 * L)) * xTarg * xTarg : 0;
  const elevTarg = pvcElev + (g1 / 100) * xTarg + yOffTarg;

  if (notices.length > 0) {
    noticeEl.innerHTML = `<strong>Engineering Notice:</strong> ${notices.join(" ")}`;
    noticeEl.style.display = "block";
  }

  document.getElementById("v_results").innerHTML = `
    <div class="res-section-title">1. Curve Length (<em>L</em>) &amp; <em>K</em>-Value Design</div>
    <table class="results-table">
      <thead><tr><th>Parameter / Step</th><th>Formula &amp; Substitution</th><th>Result</th></tr></thead>
      <tbody>
        <tr><td>Curve Type &amp; Grade Change (<em>A</em>)</td><td class="formula-cell">|G_2 - G_1| = |${g2}% - (${g1}%)|</td><td class="val-cell">${A.toFixed(2)}% (${curveType})</td></tr>
        ${step1Rows}
        <tr><td>Rate of Vertical Curvature (<em>K</em>)</td><td class="formula-cell">K = L / A = ${L.toFixed(2)} / ${A.toFixed(2)}</td><td class="val-cell">${K.toFixed(2)} ft/%</td></tr>
      </tbody>
    </table>

    <div class="res-section-title">2. Curve Stations, Elevations &amp; Extreme Point</div>
    <table class="results-table">
      <thead><tr><th>Point</th><th>Station</th><th>Elevation</th></tr></thead>
      <tbody>
        <tr><td>PVC (Beginning)</td><td class="val-cell">${formatStation(pvcSta)}</td><td class="val-cell">${pvcElev.toFixed(2)} ft</td></tr>
        <tr><td>PVI (Vertex)</td><td class="val-cell">${formatStation(pviSta)}</td><td class="val-cell">${pviElev.toFixed(2)} ft</td></tr>
        <tr><td>PVT (End)</td><td class="val-cell">${formatStation(pvtSta)}</td><td class="val-cell">${pvtElev.toFixed(2)} ft</td></tr>
        <tr><td>Turning Point (High / Low)</td><td colspan="2" class="val-cell">${extHtml}</td></tr>
        <tr><td>Target Check (${formatStation(targetSta)})</td><td class="formula-cell">x = ${xTarg.toFixed(2)} ft | Offset |Y| = ${Math.abs(yOffTarg).toFixed(3)} ft</td><td class="val-cell">${elevTarg.toFixed(2)} ft</td></tr>
      </tbody>
    </table>
  `;

  drawVerticalSVG({ isCrest, g1, g2, L, pvcSta, pviSta, pvtSta, pvcElev, pviElev, pvtElev });
}

function drawVerticalSVG(d) {
  const svg = document.getElementById("svg_vert");
  if (d.isCrest) {
    svg.innerHTML = `
      <line x1="90" y1="210" x2="320" y2="65" stroke="#94a3b8" stroke-width="2" stroke-dasharray="6,4"/>
      <line x1="320" y1="65" x2="550" y2="210" stroke="#94a3b8" stroke-width="2" stroke-dasharray="6,4"/>
      <path d="M 140 178 Q 320 75 500 178" fill="none" stroke="#1b365d" stroke-width="3.5"/>
      <circle cx="320" cy="65" r="4.5" fill="#dc2626"/>
      <circle cx="140" cy="178" r="4.5" fill="#1b365d"/>
      <circle cx="500" cy="178" r="4.5" fill="#1b365d"/>
      <line x1="140" y1="245" x2="500" y2="245" stroke="#0f766e" stroke-width="2"/>
      <text x="320" y="48" text-anchor="middle" font-size="11" font-weight="bold" fill="#dc2626">PVI: ${formatStation(d.pviSta)} (Elev ${d.pviElev.toFixed(2)} ft)</text>
      <text x="135" y="198" text-anchor="end" font-size="11" font-weight="bold" fill="#1b365d">PVC: ${formatStation(d.pvcSta)} (${d.pvcElev.toFixed(2)}')</text>
      <text x="505" y="198" text-anchor="start" font-size="11" font-weight="bold" fill="#1b365d">PVT: ${formatStation(d.pvtSta)} (${d.pvtElev.toFixed(2)}')</text>
      <text x="200" y="110" text-anchor="end" font-size="11" fill="#475569">G1 = ${d.g1}%</text>
      <text x="440" y="110" text-anchor="start" font-size="11" fill="#475569">G2 = ${d.g2}%</text>
      <text x="320" y="238" text-anchor="middle" font-size="12" font-weight="bold" fill="#0f766e">L = ${d.L.toFixed(2)} ft</text>
    `;
  } else {
    svg.innerHTML = `
      <line x1="90" y1="55" x2="320" y2="205" stroke="#94a3b8" stroke-width="2" stroke-dasharray="6,4"/>
      <line x1="320" y1="205" x2="550" y2="55" stroke="#94a3b8" stroke-width="2" stroke-dasharray="6,4"/>
      <path d="M 140 88 Q 320 195 500 88" fill="none" stroke="#1b365d" stroke-width="3.5"/>
      <circle cx="320" cy="205" r="4.5" fill="#dc2626"/>
      <circle cx="140" cy="88" r="4.5" fill="#1b365d"/>
      <circle cx="500" cy="88" r="4.5" fill="#1b365d"/>
      <line x1="140" y1="248" x2="500" y2="248" stroke="#0f766e" stroke-width="2"/>
      <text x="320" y="223" text-anchor="middle" font-size="11" font-weight="bold" fill="#dc2626">PVI: ${formatStation(d.pviSta)} (Elev ${d.pviElev.toFixed(2)} ft)</text>
      <text x="135" y="75" text-anchor="end" font-size="11" font-weight="bold" fill="#1b365d">PVC: ${formatStation(d.pvcSta)} (${d.pvcElev.toFixed(2)}')</text>
      <text x="505" y="75" text-anchor="start" font-size="11" font-weight="bold" fill="#1b365d">PVT: ${formatStation(d.pvtSta)} (${d.pvtElev.toFixed(2)}')</text>
      <text x="200" y="155" text-anchor="end" font-size="11" fill="#475569">G1 = ${d.g1}%</text>
      <text x="440" y="155" text-anchor="start" font-size="11" fill="#475569">G2 = ${d.g2}%</text>
      <text x="320" y="241" text-anchor="middle" font-size="12" font-weight="bold" fill="#0f766e">L = ${d.L.toFixed(2)} ft</text>
    `;
  }
}

// ============================================================================
// MODULE 3: PAVEMENT DESIGN (AASHTO 1993) — ESALs, FLEXIBLE, RIGID
// ============================================================================
let lastComputedESAL = 4500000;

const AXLE_STD_LOADS = { Single: 18, Tandem: 33, Tridem: 48 };

function addAxleRow(type = "Single", load = 18, count = 450, customLef = null) {
  const tbody = document.getElementById("axle_tbody");
  const tr = document.createElement("tr");
  const stdLoad = AXLE_STD_LOADS[type] || 18;
  const autoLef = customLef !== null ? customLef : Math.pow(load / stdLoad, 4);

  tr.innerHTML = `
    <td>
      <select class="ax-type">
        <option value="Single" ${type === "Single" ? "selected" : ""}>Single (18k)</option>
        <option value="Tandem" ${type === "Tandem" ? "selected" : ""}>Tandem (33k)</option>
        <option value="Tridem" ${type === "Tridem" ? "selected" : ""}>Tridem (48k)</option>
      </select>
    </td>
    <td><input type="number" class="ax-load" value="${load}" step="any" /></td>
    <td><input type="number" class="ax-count" value="${count}" step="any" /></td>
    <td><input type="number" class="ax-lef" value="${autoLef.toFixed(3)}" step="0.001" /></td>
    <td><button type="button" class="btn-del" title="Remove row">&times;</button></td>
  `;

  const typeSel = tr.querySelector(".ax-type");
  const loadInp = tr.querySelector(".ax-load");
  const lefInp = tr.querySelector(".ax-lef");

  const updateAutoLef = () => {
    const t = typeSel.value;
    const w = parseFloat(loadInp.value) || 0;
    const std = AXLE_STD_LOADS[t] || 18;
    lefInp.value = Math.pow(w / std, 4).toFixed(3);
  };

  typeSel.addEventListener("change", updateAutoLef);
  loadInp.addEventListener("input", updateAutoLef);
  tr.querySelector(".btn-del").addEventListener("click", () => tr.remove());
  tbody.appendChild(tr);
}

function addLayerRow(name = "Asphalt Surface (HMA)", a = 0.44, d = 5.0, m = 1.0) {
  const tbody = document.getElementById("layer_tbody");
  const tr = document.createElement("tr");
  tr.innerHTML = `
    <td><input type="text" class="ly-name" value="${name}" /></td>
    <td><input type="number" class="ly-a" value="${a}" step="0.01" /></td>
    <td><input type="number" class="ly-d" value="${d}" step="0.1" /></td>
    <td><input type="number" class="ly-m" value="${m}" step="0.05" /></td>
    <td><button type="button" class="btn-del" title="Remove layer">&times;</button></td>
  `;
  tr.querySelector(".btn-del").addEventListener("click", () => tr.remove());
  tbody.appendChild(tr);
}

document.getElementById("btn_add_axle").addEventListener("click", () => addAxleRow("Tandem", 34, 300));
document.getElementById("btn_add_layer").addEventListener("click", () => addLayerRow("Subbase Layer", 0.11, 8.0, 1.0));

document.getElementById("btn_pull_esal_flex").addEventListener("click", () => {
  document.getElementById("pf_w18").value = Math.round(lastComputedESAL);
  const yrs = parseFloat(document.getElementById("pe_years").value) || 20;
  document.getElementById("pf_annual_w18").value = Math.round(lastComputedESAL / yrs);
});

document.getElementById("btn_pull_esal_rigid").addEventListener("click", () => {
  document.getElementById("pr_w18").value = Math.round(lastComputedESAL);
});

// 3A. Design ESALs Solver
function solveESAL() {
  const mode = document.getElementById("pe_mode").value;
  const Dd = parseFloat(document.getElementById("pe_dir").value) || 0.5;
  const Dl = parseFloat(document.getElementById("pe_lane").value) || 1.0;
  const years = parseFloat(document.getElementById("pe_years").value) || 20;
  const rPct = parseFloat(document.getElementById("pe_growth").value) || 0;
  const r = rPct / 100;

  const Gf = r === 0 ? years : (Math.pow(1 + r, years) - 1) / r;
  let W18 = 0, firstYearESAL = 0, breakdownHtml = "";

  const noticeEl = document.getElementById("p_notice");
  noticeEl.style.display = "none";

  if (mode === "axle_table") {
    const basis = document.getElementById("pe_count_basis").value;
    const rows = document.querySelectorAll("#axle_tbody tr");
    let rawPeriodESAL = 0;
    let rowDetails = [];

    rows.forEach((tr) => {
      const type = tr.querySelector(".ax-type").value;
      const load = parseFloat(tr.querySelector(".ax-load").value) || 0;
      const cnt = parseFloat(tr.querySelector(".ax-count").value) || 0;
      const lef = parseFloat(tr.querySelector(".ax-lef").value) || 0;
      const esalPart = cnt * lef;
      rawPeriodESAL += esalPart;
      rowDetails.push(`<tr><td>${type} (${load} kips)</td><td class="formula-cell">${cnt.toLocaleString()} &times; ${lef.toFixed(3)}</td><td class="val-cell">${esalPart.toLocaleString(undefined, { maximumFractionDigits: 1 })}</td></tr>`);
    });

    if (basis === "daily") {
      firstYearESAL = rawPeriodESAL * 365 * Dd * Dl;
      W18 = firstYearESAL * Gf;
    } else {
      W18 = rawPeriodESAL * Dd * Dl;
      firstYearESAL = W18 / Gf;
    }

    breakdownHtml = `
      <div class="res-section-title">Axle Group ESAL Contributions (Before D<sub>D</sub>, D<sub>L</sub> &amp; Growth)</div>
      <table class="results-table">
        <thead><tr><th>Axle Group</th><th>Count &times; LEF</th><th>Base ESALs (${basis === "daily" ? "per day" : "period"})</th></tr></thead>
        <tbody>${rowDetails.join("")}</tbody>
      </table>
    `;
  } else {
    const aadt = parseFloat(document.getElementById("pe_aadt").value) || 18000;
    const tPct = parseFloat(document.getElementById("pe_truck_pct").value) || 12;
    const tf = parseFloat(document.getElementById("pe_tf").value) || 1.15;
    firstYearESAL = aadt * (tPct / 100) * tf * 365 * Dd * Dl;
    W18 = firstYearESAL * Gf;
  }

  lastComputedESAL = W18;

  document.getElementById("p_results").innerHTML = `
    <div class="res-section-title">Design ESALs (W<sub>18</sub>) Summary</div>
    <table class="results-table">
      <thead><tr><th>Parameter / Step</th><th>Formula &amp; Substitution</th><th>Result</th></tr></thead>
      <tbody>
        <tr><td>Growth Factor (<em>G<sub>f</sub></em>)</td><td class="formula-cell">${r === 0 ? `n = ${years}` : `[(1 + ${r.toFixed(3)})^${years} - 1] / ${r.toFixed(3)}`}</td><td class="val-cell">${Gf.toFixed(3)}</td></tr>
        <tr><td>Initial Year Design-Lane ESALs</td><td class="formula-cell">Includes D_D = ${Dd} &times; D_L = ${Dl}</td><td class="val-cell">${Math.round(firstYearESAL).toLocaleString()} ESALs/yr</td></tr>
        <tr><td>Cumulative Design ESALs (<em>W<sub>18</sub></em>)</td><td class="formula-cell">W_18,0 &times; G_f</td><td class="val-cell">${Math.round(W18).toLocaleString()} ESALs (${(W18 / 1e6).toFixed(3)}M)</td></tr>
      </tbody>
    </table>
    ${breakdownHtml}
  `;

  drawESALSVG({ W18, firstYearESAL, years, rPct, Gf });
}

// AASHTO 1993 Flexible Equation: log10(W18) as a function of SN, ZR, S0, dPSI, MR
function aashtoFlexLogW18(SN, ZR, S0, dPSI, MR) {
  const term1 = ZR * S0;
  const term2 = 9.36 * Math.log10(SN + 1) - 0.20;
  const denom = 0.40 + 1094 / Math.pow(SN + 1, 5.19);
  const term3 = Math.log10(dPSI / (4.2 - 1.5)) / denom;
  const term4 = 2.32 * Math.log10(MR) - 8.07;
  return term1 + term2 + term3 + term4;
}

// 3B. Flexible Pavement Solver (SN from Layers + Design Life & Reliability)
function solveFlexible() {
  const goal = document.getElementById("pf_goal").value;
  const W18_target = parseFloat(document.getElementById("pf_w18").value) || 4500000;
  const annualW18 = parseFloat(document.getElementById("pf_annual_w18").value) || 225000;
  const MR = parseFloat(document.getElementById("pf_mr").value) || 7500;
  const relPct = parseFloat(document.getElementById("pf_rel").value) || 90;
  const ZR = normSInv(1 - relPct / 100);
  const S0 = parseFloat(document.getElementById("pf_s0").value) || 0.45;
  const pi = parseFloat(document.getElementById("pf_pi").value) || 4.2;
  const pt = parseFloat(document.getElementById("pf_pt").value) || 2.5;
  const dPSI = pi - pt;

  const noticeEl = document.getElementById("p_notice");
  noticeEl.style.display = "none";

  // Gather layer inputs
  const layerRows = document.querySelectorAll("#layer_tbody tr");
  let layers = [];
  let SN_provided = 0;
  let totalThick = 0;
  let layerTableRows = "";

  layerRows.forEach((tr) => {
    const name = tr.querySelector(".ly-name").value || "Layer";
    const a = parseFloat(tr.querySelector(".ly-a").value) || 0;
    const d = parseFloat(tr.querySelector(".ly-d").value) || 0;
    const m = parseFloat(tr.querySelector(".ly-m").value) || 1.0;
    const snPart = a * d * m;
    SN_provided += snPart;
    totalThick += d;
    layers.push({ name, a, d, m, snPart });
    layerTableRows += `<tr><td>${name}</td><td class="formula-cell">${a.toFixed(2)} &times; ${d.toFixed(1)}" &times; ${m.toFixed(2)}</td><td class="val-cell">${snPart.toFixed(3)}</td></tr>`;
  });

  // Bisection solve for Required SN given W18_target
  let lo = 0.5, hi = 15.0;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    const logW = aashtoFlexLogW18(mid, ZR, S0, dPSI, MR);
    if (logW < Math.log10(W18_target)) lo = mid;
    else hi = mid;
  }
  const SN_required = (lo + hi) / 2;

  // Allowable ESALs & Design Life for provided SN at target reliability
  const logW_allow = aashtoFlexLogW18(SN_provided, ZR, S0, dPSI, MR);
  const W18_allow = Math.pow(10, logW_allow);
  const designLifeYrs = annualW18 > 0 ? W18_allow / annualW18 : 0;

  // Achieved Reliability at W18_target with SN_provided
  const logW_50 = aashtoFlexLogW18(SN_provided, 0, S0, dPSI, MR);
  const zAchieved = (Math.log10(W18_target) - logW_50) / S0;
  const achievedRelPct = (1 - normCDF(zAchieved)) * 100;

  const adequate = SN_provided >= SN_required;
  const statusBadge = adequate
    ? `<span class="badge-pass">ADEQUATE (SN ${SN_provided.toFixed(2)} ≥ ${SN_required.toFixed(2)})</span>`
    : `<span class="badge-fail">UNDER-DESIGNED (SN ${SN_provided.toFixed(2)} < ${SN_required.toFixed(2)})</span>`;

  if (!adequate && goal === "req_sn") {
    noticeEl.innerHTML = `<strong>Design Note:</strong> Provided layers yield SN = ${SN_provided.toFixed(2)}, which is below SN<sub>req</sub> = ${SN_required.toFixed(2)}. Increase layer thickness(es) by &Delta;SN = ${(SN_required - SN_provided).toFixed(2)}.`;
    noticeEl.style.display = "block";
  }

  document.getElementById("p_results").innerHTML = `
    <div class="res-section-title">1. Layer Structural Number Breakdown (SN = &Sigma; a<sub>i</sub> D<sub>i</sub> m<sub>i</sub>)</div>
    <table class="results-table">
      <thead><tr><th>Layer</th><th>a<sub>i</sub> &times; D<sub>i</sub> &times; m<sub>i</sub></th><th>Layer SN</th></tr></thead>
      <tbody>
        ${layerTableRows}
        <tr><td><strong>Total Provided SN</strong></td><td class="formula-cell">Total Thickness = ${totalThick.toFixed(1)} in</td><td class="val-cell">${SN_provided.toFixed(3)}</td></tr>
      </tbody>
    </table>

    <div class="res-section-title">2. AASHTO 1993 Flexible Design Life, Reliability &amp; Required SN</div>
    <table class="results-table">
      <thead><tr><th>Parameter / Step</th><th>Formula &amp; Inputs</th><th>Result</th></tr></thead>
      <tbody>
        <tr><td>Required Structural Number (<em>SN<sub>req</sub></em>)</td><td class="formula-cell">For W_18 = ${W18_target.toLocaleString()}, R = ${relPct}% (Z_R = ${ZR.toFixed(3)}), M_R = ${MR.toLocaleString()} psi</td><td class="val-cell">${SN_required.toFixed(3)} (${statusBadge})</td></tr>
        <tr><td>Allowable ESAL Capacity (<em>W<sub>18,allow</sub></em>)</td><td class="formula-cell">At SN = ${SN_provided.toFixed(2)}, R = ${relPct}%, &Delta;PSI = ${dPSI.toFixed(1)}</td><td class="val-cell">${Math.round(W18_allow).toLocaleString()} ESALs</td></tr>
        <tr><td>Estimated Flexible Design Life</td><td class="formula-cell">W_18,allow / Annual ESALs (${annualW18.toLocaleString()}/yr)</td><td class="val-cell">${designLifeYrs.toFixed(2)} years</td></tr>
        <tr><td>Achieved Reliability at Target W<sub>18</sub></td><td class="formula-cell">Z_R = [log10(W_18) - log10(W_50)] / S_0 = ${zAchieved.toFixed(3)}</td><td class="val-cell">${achievedRelPct.toFixed(2)}%</td></tr>
      </tbody>
    </table>
  `;

  drawFlexibleSVG({ layers, SN_provided, SN_required, MR, designLifeYrs, achievedRelPct });
}

// AASHTO 1993 Rigid Equation: log10(W18) as a function of D (in)
function aashtoRigidLogW18(D, ZR, S0, dPSI, Sc, Ec, k, J, Cd) {
  const term1 = ZR * S0;
  const term2 = 7.35 * Math.log10(D + 1) - 0.06;
  const denom = 1 + 1.624e7 / Math.pow(D + 1, 8.46);
  const term3 = Math.log10(dPSI / (4.5 - 1.5)) / denom;
  const d075 = Math.pow(D, 0.75);
  const innerNum = Sc * Cd * (d075 - 1.132);
  const innerDen = 215.63 * J * (d075 - 18.42 / Math.pow(Ec / k, 0.25));
  const term4 = (4.22 - 0.32 * (4.5 - dPSI)) * Math.log10(Math.max(1e-6, innerNum / innerDen));
  return term1 + term2 + term3 + term4;
}

// 3C. Rigid Slab Thickness Solver
function solveRigid() {
  const W18 = parseFloat(document.getElementById("pr_w18").value) || 8500000;
  const relPct = parseFloat(document.getElementById("pr_rel").value) || 95;
  const ZR = normSInv(1 - relPct / 100);
  const S0 = parseFloat(document.getElementById("pr_s0").value) || 0.35;
  const pi = parseFloat(document.getElementById("pr_pi").value) || 4.5;
  const pt = parseFloat(document.getElementById("pr_pt").value) || 2.5;
  const dPSI = pi - pt;
  const Sc = parseFloat(document.getElementById("pr_sc").value) || 650;
  const Ec = parseFloat(document.getElementById("pr_ec").value) || 4200000;
  const k = parseFloat(document.getElementById("pr_k").value) || 150;
  const J = parseFloat(document.getElementById("pr_j").value) || 3.2;
  const Cd = parseFloat(document.getElementById("pr_cd").value) || 1.0;

  const noticeEl = document.getElementById("p_notice");
  noticeEl.style.display = "none";

  // Solve for D via bisection
  let lo = 4.0, hi = 24.0;
  const targetLog = Math.log10(W18);
  for (let i = 0; i < 70; i++) {
    const mid = (lo + hi) / 2;
    const val = aashtoRigidLogW18(mid, ZR, S0, dPSI, Sc, Ec, k, J, Cd);
    if (val < targetLog) lo = mid;
    else hi = mid;
  }
  const D_exact = (lo + hi) / 2;
  const D_half_in = Math.ceil(D_exact * 2) / 2;
  const D_full_in = Math.ceil(D_exact);

  const lRadius = Math.pow((Ec * Math.pow(D_half_in, 3)) / (12 * (1 - 0.15 * 0.15) * k), 0.25);

  document.getElementById("p_results").innerHTML = `
    <div class="res-section-title">Rigid Pavement (JPCP) Slab Thickness Results (AASHTO 1993)</div>
    <table class="results-table">
      <thead><tr><th>Parameter / Step</th><th>Formula &amp; Substitution</th><th>Result</th></tr></thead>
      <tbody>
        <tr><td>Reliability &amp; Serviceability</td><td class="formula-cell">R = ${relPct}% (Z_R = ${ZR.toFixed(3)}), S_0 = ${S0}, &Delta;PSI = ${pi} - ${pt}</td><td class="val-cell">&Delta;PSI = ${dPSI.toFixed(1)}</td></tr>
        <tr><td>Exact Calculated Slab Thickness (<em>D</em>)</td><td class="formula-cell">AASHTO 1993 Rigid Eq. for W_18 = ${W18.toLocaleString()}</td><td class="val-cell">${D_exact.toFixed(2)} in</td></tr>
        <tr><td>Recommended Constructible Thickness</td><td class="formula-cell">Rounded up to nearest 0.5 in (and full 1.0 in)</td><td class="val-cell">${D_half_in.toFixed(1)} in (or ${D_full_in} in)</td></tr>
        <tr><td>Radius of Relative Stiffness (<em>&ell;</em>)</td><td class="formula-cell">[E_c &middot; D&sup3; / (12(1 - &mu;&sup2;)k)]<sup>0.25</sup> at D = ${D_half_in.toFixed(1)}"</td><td class="val-cell">${lRadius.toFixed(2)} in</td></tr>
      </tbody>
    </table>
  `;

  drawRigidSVG({ D_exact, D_half_in, Sc, Ec, k, J, Cd, W18 });
}

// --- Pavement SVG Diagrams ---
function drawESALSVG(d) {
  const svg = document.getElementById("svg_pave");
  svg.innerHTML = `
    <rect x="30" y="25" width="580" height="230" rx="8" fill="#ffffff" stroke="#cbd5e1"/>
    <text x="320" y="52" text-anchor="middle" font-size="13" font-weight="bold" fill="#1b365d">AASHTO Traffic Equivalence &amp; Cumulative ESAL Accumulation</text>
    <!-- Truck Axle Schematic -->
    <rect x="85" y="82" width="160" height="42" rx="5" fill="#e2e8f0" stroke="#475569" stroke-width="1.5"/>
    <text x="165" y="107" text-anchor="middle" font-size="11" font-weight="bold" fill="#1e293b">Design Vehicle Mix</text>
    <circle cx="110" cy="132" r="11" fill="#1e293b"/>
    <circle cx="205" cy="132" r="11" fill="#1e293b"/>
    <circle cx="230" cy="132" r="11" fill="#1e293b"/>
    <line x1="65" y1="145" x2="265" y2="145" stroke="#0f766e" stroke-width="3"/>
    <text x="165" y="165" text-anchor="middle" font-size="10.5" fill="#475569">LEF &approx; (W_axle / W_std)&sup4;</text>
    <text x="165" y="182" text-anchor="middle" font-size="10.5" fill="#475569">18k Single | 33k Tandem | 48k Tridem</text>

    <!-- Arrow -->
    <line x1="280" y1="125" x2="345" y2="125" stroke="#1b365d" stroke-width="2.5"/>
    <polygon points="345,119 357,125 345,131" fill="#1b365d"/>

    <!-- Output Box -->
    <rect x="370" y="78" width="210" height="110" rx="6" fill="#f0fdf4" stroke="#16a34a" stroke-width="1.5"/>
    <text x="475" y="102" text-anchor="middle" font-size="11" font-weight="bold" fill="#166534">Cumulative Design ESALs (W18)</text>
    <text x="475" y="128" text-anchor="middle" font-size="16" font-weight="bold" fill="#0f172a">${(d.W18 / 1e6).toFixed(3)} Million</text>
    <text x="475" y="148" text-anchor="middle" font-size="10.5" fill="#334155">n = ${d.years} yrs | r = ${d.rPct}% (G_f = ${d.Gf.toFixed(2)})</text>
    <text x="475" y="166" text-anchor="middle" font-size="10.5" fill="#334155">Yr 1: ${Math.round(d.firstYearESAL).toLocaleString()} ESALs</text>

    <text x="320" y="228" text-anchor="middle" font-size="11" fill="#475569">W18 = (&Sigma; Count_i &times; LEF_i) &times; D_D &times; D_L &times; G_f</text>
  `;
}

function drawFlexibleSVG(d) {
  const svg = document.getElementById("svg_pave");
  const colors = ["#1e293b", "#475569", "#94a3b8", "#cbd5e1"];
  let y = 55;
  let layerRects = "";
  d.layers.slice(0, 4).forEach((ly, idx) => {
    const h = Math.min(46, Math.max(26, ly.d * 3.5));
    const fill = colors[idx % colors.length];
    const txtColor = idx < 2 ? "#ffffff" : "#0f172a";
    layerRects += `
      <rect x="80" y="${y}" width="310" height="${h}" fill="${fill}" stroke="#0f172a" stroke-width="1"/>
      <text x="235" y="${y + h / 2 + 4}" text-anchor="middle" font-size="11" font-weight="bold" fill="${txtColor}">${ly.name}: D=${ly.d}" (a=${ly.a}, m=${ly.m}) &rarr; SN=${ly.snPart.toFixed(2)}</text>
    `;
    y += h;
  });
  layerRects += `
    <rect x="80" y="${y}" width="310" height="36" fill="#fef3c7" stroke="#b45309" stroke-width="1" stroke-dasharray="4,3"/>
    <text x="235" y="${y + 22}" text-anchor="middle" font-size="11" font-weight="bold" fill="#92400e">Subgrade Soil (M_R = ${d.MR.toLocaleString()} psi)</text>
  `;

  svg.innerHTML = `
    <text x="320" y="34" text-anchor="middle" font-size="13" font-weight="bold" fill="#1b365d">Flexible Pavement Cross-Section &amp; Structural Number (SN)</text>
    ${layerRects}
    <rect x="415" y="55" width="195" height="175" rx="6" fill="#f8fafc" stroke="#cbd5e1"/>
    <text x="512" y="82" text-anchor="middle" font-size="11.5" font-weight="bold" fill="#1b365d">Performance Summary</text>
    <text x="512" y="108" text-anchor="middle" font-size="11" fill="#0f172a">Provided SN: <tspan font-weight="bold">${d.SN_provided.toFixed(2)}</tspan></text>
    <text x="512" y="130" text-anchor="middle" font-size="11" fill="#0f172a">Required SN: <tspan font-weight="bold">${d.SN_required.toFixed(2)}</tspan></text>
    <text x="512" y="156" text-anchor="middle" font-size="11" fill="#0f766e">Design Life: <tspan font-weight="bold">${d.designLifeYrs.toFixed(1)} yrs</tspan></text>
    <text x="512" y="180" text-anchor="middle" font-size="11" fill="#0f766e">Reliability: <tspan font-weight="bold">${d.achievedRelPct.toFixed(1)}%</tspan></text>
    <text x="512" y="208" text-anchor="middle" font-size="10" fill="#64748b">SN = &Sigma; a_i &middot; D_i &middot; m_i</text>
  `;
}

function drawRigidSVG(d) {
  const svg = document.getElementById("svg_pave");
  svg.innerHTML = `
    <text x="320" y="34" text-anchor="middle" font-size="13" font-weight="bold" fill="#1b365d">Rigid Pavement (JPCP) Cross-Section &amp; Slab Thickness</text>
    <!-- PCC Slab -->
    <rect x="90" y="65" width="320" height="65" fill="#cbd5e1" stroke="#1e293b" stroke-width="2"/>
    <!-- Joint & Dowel Bar -->
    <line x1="250" y1="65" x2="250" y2="130" stroke="#475569" stroke-width="1.5" stroke-dasharray="4,3"/>
    <line x1="225" y1="97" x2="275" y2="97" stroke="#dc2626" stroke-width="4"/>
    <text x="250" y="85" text-anchor="middle" font-size="10.5" font-weight="bold" fill="#0f172a">PCC Slab: D = ${d.D_half_in.toFixed(1)} in (exact ${d.D_exact.toFixed(2)}")</text>
    <text x="250" y="117" text-anchor="middle" font-size="10" fill="#334155">S'_c = ${d.Sc} psi | E_c = ${(d.Ec / 1e6).toFixed(2)}&times;10&sup6; psi | J = ${d.J}</text>
    <!-- Base & Subgrade -->
    <rect x="90" y="130" width="320" height="32" fill="#94a3b8" stroke="#1e293b" stroke-width="1"/>
    <text x="250" y="150" text-anchor="middle" font-size="10.5" font-weight="bold" fill="#0f172a">Granular / Treated Subbase (C_d = ${d.Cd})</text>
    <rect x="90" y="162" width="320" height="45" fill="#fef3c7" stroke="#b45309" stroke-width="1" stroke-dasharray="4,3"/>
    <text x="250" y="189" text-anchor="middle" font-size="11" font-weight="bold" fill="#92400e">Subgrade Reaction Modulus k = ${d.k} pci</text>

    <!-- Summary Card -->
    <rect x="430" y="65" width="180" height="142" rx="6" fill="#f8fafc" stroke="#cbd5e1"/>
    <text x="520" y="92" text-anchor="middle" font-size="11.5" font-weight="bold" fill="#1b365d">Rigid Design Output</text>
    <text x="520" y="122" text-anchor="middle" font-size="16" font-weight="bold" fill="#0f766e">D = ${d.D_half_in.toFixed(1)} in</text>
    <text x="520" y="145" text-anchor="middle" font-size="10.5" fill="#334155">Exact: ${d.D_exact.toFixed(2)} in</text>
    <text x="520" y="168" text-anchor="middle" font-size="10.5" fill="#334155">W18 = ${(d.W18 / 1e6).toFixed(2)}M ESALs</text>
    <text x="520" y="190" text-anchor="middle" font-size="10" fill="#64748b">AASHTO 1993 JPCP</text>
  `;
}

// ============================================================================
// INITIALIZATION
// ============================================================================
document.getElementById("btn_calc_horiz").addEventListener("click", solveHorizontal);
document.getElementById("btn_calc_vert").addEventListener("click", solveVertical);
document.getElementById("btn_calc_esal").addEventListener("click", solveESAL);
document.getElementById("btn_calc_flex").addEventListener("click", solveFlexible);
document.getElementById("btn_calc_rigid").addEventListener("click", solveRigid);

// Seed default rows for Module 3
addAxleRow("Single", 12, 600);
addAxleRow("Single", 18, 450);
addAxleRow("Tandem", 34, 380);

addLayerRow("Asphalt Concrete (HMA)", 0.44, 5.0, 1.0);
addLayerRow("Crushed Stone Base", 0.14, 8.0, 1.0);
addLayerRow("Granular Subbase", 0.11, 10.0, 1.0);

// Run initial calculations so all three tabs populate immediately
solveHorizontal();
solveVertical();
solveESAL();

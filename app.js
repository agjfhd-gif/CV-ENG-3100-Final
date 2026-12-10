// ============================================================================
// CE 3100 Highway Geometric Design Toolkit
// Final Project: Horizontal & Vertical Curves
// ============================================================================

// --- Embedded AASHTO Tables ---
// Table 3.1: Stopping Sight Distance (US Customary)
const TABLE_3_1 = {
  15: { dr: 55.1, db: 21.6, calc: 76.7, design: 80 },
  20: { dr: 73.5, db: 38.4, calc: 111.9, design: 115 },
  25: { dr: 91.9, db: 60.0, calc: 151.9, design: 155 },
  30: { dr: 110.3, db: 86.4, calc: 196.7, design: 200 },
  35: { dr: 128.6, db: 117.6, calc: 246.2, design: 250 },
  40: { dr: 147.0, db: 153.6, calc: 300.6, design: 305 },
  45: { dr: 165.4, db: 194.4, calc: 359.8, design: 360 },
  50: { dr: 183.8, db: 240.0, calc: 423.8, design: 425 },
  55: { dr: 202.1, db: 290.3, calc: 492.4, design: 495 },
  60: { dr: 220.5, db: 345.5, calc: 566.0, design: 570 },
  65: { dr: 238.9, db: 405.5, calc: 644.4, design: 645 },
  70: { dr: 257.3, db: 470.3, calc: 727.6, design: 730 },
  75: { dr: 275.6, db: 539.9, calc: 815.5, design: 820 },
  80: { dr: 294.0, db: 614.3, calc: 908.3, design: 910 }
};

// Table 3.2: Crest Vertical Curves K-values (US Customary)
const TABLE_3_2 = {
  15: { ssd: 80, calc: 3.0, design: 3 },
  20: { ssd: 115, calc: 6.1, design: 7 },
  25: { ssd: 155, calc: 11.1, design: 12 },
  30: { ssd: 200, calc: 18.5, design: 19 },
  35: { ssd: 250, calc: 29.0, design: 29 },
  40: { ssd: 305, calc: 43.1, design: 44 },
  45: { ssd: 360, calc: 60.1, design: 61 },
  50: { ssd: 425, calc: 83.7, design: 84 },
  55: { ssd: 495, calc: 113.5, design: 114 },
  60: { ssd: 570, calc: 150.6, design: 151 },
  65: { ssd: 645, calc: 192.8, design: 193 },
  70: { ssd: 730, calc: 246.9, design: 247 },
  75: { ssd: 820, calc: 311.6, design: 312 },
  80: { ssd: 910, calc: 383.7, design: 384 }
};

// Table 3.3: Sag Vertical Curves K-values (US Customary)
const TABLE_3_3 = {
  15: { ssd: 80, calc: 9.4, design: 10 },
  20: { ssd: 115, calc: 16.5, design: 17 },
  25: { ssd: 155, calc: 25.5, design: 26 },
  30: { ssd: 200, calc: 36.4, design: 37 },
  35: { ssd: 250, calc: 49.0, design: 49 },
  40: { ssd: 305, calc: 63.4, design: 64 },
  45: { ssd: 360, calc: 78.1, design: 79 },
  50: { ssd: 425, calc: 95.7, design: 96 },
  55: { ssd: 495, calc: 114.9, design: 115 },
  60: { ssd: 570, calc: 135.7, design: 136 },
  65: { ssd: 645, calc: 156.5, design: 157 },
  70: { ssd: 730, calc: 180.3, design: 181 },
  75: { ssd: 820, calc: 205.6, design: 206 },
  80: { ssd: 910, calc: 231.0, design: 231 }
};

// Limiting Side Friction f_s by Design Speed (Table 3.5, AASHTO 6th Ed.)
const TABLE_FS_6TH = {
  10: 0.38, 15: 0.32, 20: 0.27, 25: 0.23, 30: 0.20, 35: 0.18,
  40: 0.16, 45: 0.15, 50: 0.14, 55: 0.13, 60: 0.12, 65: 0.11,
  70: 0.10, 75: 0.09, 80: 0.08
};

// Table 3.5 Rounded Minimum Radius R_v (ft)
const TABLE_3_5_RV = {
  4: { 10: 16, 15: 42, 20: 86, 25: 154, 30: 250, 35: 371, 40: 533, 45: 711, 50: 926, 55: 1190, 60: 1500 },
  6: { 10: 15, 15: 39, 20: 81, 25: 144, 30: 231, 35: 340, 40: 485, 45: 643, 50: 833, 55: 1060, 60: 1340, 65: 1660, 70: 2040, 75: 2500, 80: 3050 },
  8: { 10: 14, 15: 38, 20: 76, 25: 134, 30: 214, 35: 314, 40: 444, 45: 587, 50: 758, 55: 960, 60: 1200, 65: 1480, 70: 1810, 75: 2210, 80: 2670 },
  10: { 10: 14, 15: 36, 20: 72, 25: 126, 30: 200, 35: 292, 40: 410, 45: 540, 50: 694, 55: 877, 60: 1090, 65: 1340, 70: 1630, 75: 1970, 80: 2370 },
  12: { 10: 13, 15: 34, 20: 68, 25: 119, 30: 188, 35: 272, 40: 381, 45: 500, 50: 641, 55: 807, 60: 1000, 65: 1220, 70: 1480, 75: 1790, 80: 2130 }
};

// --- Helper: Station Parsing & Formatting ---
function parseStation(input) {
  if (typeof input !== "string") return NaN;
  const cleaned = input.trim();
  if (cleaned === "") return NaN;

  if (cleaned.includes("+")) {
    const parts = cleaned.split("+");
    if (parts.length !== 2) return NaN;
    const hundreds = parseFloat(parts[0]);
    const remainder = parseFloat(parts[1]);
    if (isNaN(hundreds) || isNaN(remainder) || remainder < 0 || remainder >= 100) {
      return NaN;
    }
    const sign = hundreds < 0 ? -1 : 1;
    return sign * (Math.abs(hundreds) * 100 + remainder);
  }
  return parseFloat(cleaned);
}

function formatStation(feet) {
  if (!isFinite(feet)) return "N/A";
  const sign = feet < 0 ? "-" : "";
  const absFeet = Math.abs(feet);
  const hundreds = Math.floor(absFeet / 100);
  const remainder = (absFeet - hundreds * 100).toFixed(2).padStart(5, "0");
  return `${sign}${hundreds}+${remainder}`;
}

// Helper: Stopping Sight Distance Formula
function computeSSDFormula(V_mph, tr, a_fps2, grade_decimal) {
  const V_fps = V_mph * (5280 / 3600);
  const dr = V_fps * tr;
  const g = 32.2;
  const denom = 2 * g * (a_fps2 / g + grade_decimal);
  if (denom <= 0) {
    return { valid: false, reason: "Effective braking deceleration (a/g + G) is zero or negative; vehicle cannot stop on this steep downgrade." };
  }
  const db = (V_fps * V_fps) / denom;
  const ssd = dr + db;
  return { valid: true, V_fps, dr, db, ssd };
}

// Helper: Nearest standard 5-mph Table 3.1 speed for SSD lookup when V is reverse-solved
function getNearestTable31Speed(V_mph) {
  const speeds = Object.keys(TABLE_3_1).map(Number).sort((a, b) => a - b);
  let best = speeds[0];
  let minDiff = Math.abs(V_mph - best);
  for (const s of speeds) {
    const diff = Math.abs(V_mph - s);
    if (diff < minDiff) {
      minDiff = diff;
      best = s;
    }
  }
  return best;
}

// Helper: Solve Max Design Speed from Rv and e (checking Table 3.5 & formula)
function solveSpeedFromRv(Rv, e_pct, userFs) {
  const e_dec = e_pct / 100;
  // If user provided an explicit f_s, compute exact formula speed
  if (!isNaN(userFs) && userFs > 0) {
    const exactV = Math.sqrt(15 * Rv * (e_dec + userFs));
    return {
      exactV,
      fsUsed: userFs,
      note: `Computed using specified f_s = ${userFs}`
    };
  }

  // Otherwise, check AASHTO Table 3.5 speed-dependent f_s values (10 to 80 mph)
  const speeds = Object.keys(TABLE_FS_6TH).map(Number).sort((a, b) => a - b);
  let maxTableDesignV = null;
  let matchedFs = 0.12;

  for (const s of speeds) {
    const fs_s = TABLE_FS_6TH[s];
    const reqRv = (s * s) / (15 * (e_dec + fs_s));
    const tableRv = TABLE_3_5_RV[e_pct] && TABLE_3_5_RV[e_pct][s] ? TABLE_3_5_RV[e_pct][s] : reqRv;
    if (Rv >= Math.min(reqRv, tableRv) - 0.5) {
      maxTableDesignV = s;
      matchedFs = fs_s;
    }
  }

  const exactV = Math.sqrt(15 * Rv * (e_dec + matchedFs));
  return {
    exactV,
    maxTableDesignV,
    fsUsed: matchedFs,
    note: maxTableDesignV
      ? `Table 3.5 max design speed = ${maxTableDesignV} mph (at f_s = ${matchedFs})`
      : `Computed with f_s = ${matchedFs}`
  };
}

// --- UI Tab & Dynamic Field Handlers ---
document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab-btn").forEach((b) => {
      b.classList.remove("active");
      b.setAttribute("aria-selected", "false");
    });
    document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));

    btn.classList.add("active");
    btn.setAttribute("aria-selected", "true");
    document.getElementById(btn.dataset.tab).classList.add("active");
  });
});

document.getElementById("h-radius-mode").addEventListener("change", (e) => {
  const mode = e.target.value;
  const isReverse = mode === "custom_r" || mode === "from_t";
  document.getElementById("h-custom-r-group").style.display = mode === "custom_r" ? "block" : "none";
  document.getElementById("h-custom-t-group").style.display = mode === "from_t" ? "block" : "none";
  document.getElementById("h-speed-group").style.display = isReverse ? "none" : "block";
});

document.getElementById("h-ssd-mode").addEventListener("change", (e) => {
  document.getElementById("h-ssd-formula-fields").style.display =
    e.target.value === "formula" ? "block" : "none";
});

document.getElementById("v-design-mode").addEventListener("change", (e) => {
  const mode = e.target.value;
  const isReverse = mode === "custom_l" || mode === "from_offset";
  document.getElementById("v-ssd-options-row").style.display = mode === "formula_ssd" ? "grid" : "none";
  document.getElementById("v-custom-l-group").style.display = mode === "custom_l" ? "block" : "none";
  document.getElementById("v-offset-group").style.display = mode === "from_offset" ? "grid" : "none";
  document.getElementById("v-speed-group").style.display = isReverse ? "none" : "block";
});

document.getElementById("v-ref-point").addEventListener("change", (e) => {
  const pt = e.target.value;
  document.getElementById("v-ref-sta-label").textContent = `${pt} Station (ft or XX+XX)`;
  document.getElementById("v-ref-elev-label").textContent = `${pt} Elevation (ft)`;
});

function renderAlerts(containerId, errors, warnings) {
  const el = document.getElementById(containerId);
  let html = "";
  errors.forEach((msg) => {
    html += `<div class="alert alert-error"><strong>Input Rejected:</strong> ${msg}</div>`;
  });
  warnings.forEach((msg) => {
    html += `<div class="alert alert-warn"><strong>Engineering Notice:</strong> ${msg}</div>`;
  });
  el.innerHTML = html;
}

function buildTableHTML(rows) {
  let html = `
    <table class="results-table">
      <thead>
        <tr>
          <th>Parameter / Step</th>
          <th>Formula &amp; Substitution</th>
          <th>Result</th>
        </tr>
      </thead>
      <tbody>
  `;
  rows.forEach((r) => {
    html += `
      <tr>
        <td><strong>${r.name}</strong></td>
        <td class="formula-text">${r.formula}</td>
        <td><strong>${r.value}</strong></td>
      </tr>
    `;
  });
  html += `</tbody></table>`;
  return html;
}

// ============================================================================
// MODULE 1: HORIZONTAL CURVE CALCULATIONS
// ============================================================================
document.getElementById("horiz-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const errors = [];
  const warnings = [];

  const rMode = document.getElementById("h-radius-mode").value;
  const isReverseMode = rMode === "custom_r" || rMode === "from_t";
  const V_input = parseFloat(document.getElementById("h-speed").value);
  const e_pct = parseFloat(document.getElementById("h-e").value);
  const fsRaw = document.getElementById("h-fs").value.trim();
  let fs = fsRaw === "" ? NaN : parseFloat(fsRaw);
  const customR = parseFloat(document.getElementById("h-custom-r").value);
  const customT = parseFloat(document.getElementById("h-custom-t").value);
  const delta_deg = parseFloat(document.getElementById("h-delta").value);
  const laneOffset = parseFloat(document.getElementById("h-lane-offset").value);
  const staType = document.getElementById("h-known-sta-type").value;
  const knownSta = parseStation(document.getElementById("h-known-sta").value);
  const ssdMode = document.getElementById("h-ssd-mode").value;
  const halfLane = parseFloat(document.getElementById("h-half-lane").value);
  const G_pct = parseFloat(document.getElementById("h-grade").value);
  const tr = parseFloat(document.getElementById("h-tr").value);
  const a = parseFloat(document.getElementById("h-decel").value);
  const msAvailRaw = document.getElementById("h-ms-avail").value.trim();
  const msAvail = msAvailRaw === "" ? NaN : parseFloat(msAvailRaw);

  // Validation
  if (!isReverseMode && (isNaN(V_input) || V_input <= 0)) {
    errors.push("Design speed V must be greater than 0 mph (or switch Solve / Radius Mode to Reverse-Solve Speed from R or T).");
  }
  if (isNaN(e_pct) || e_pct < 0) errors.push("Superelevation e cannot be negative.");
  if (e_pct > 12) warnings.push("Superelevation exceeds 12%, which is above standard AASHTO Table 3.5 maximums.");
  if (isNaN(delta_deg) || delta_deg <= 0 || delta_deg >= 180) {
    errors.push("Deflection angle Δ must be strictly between 0° and 180°. Simple circular curves are undefined at Δ ≤ 0° or Δ ≥ 180°.");
  }
  if (isNaN(laneOffset) || laneOffset < 0) errors.push("Centerline-to-inside-lane offset cannot be negative.");
  if (isNaN(knownSta)) errors.push("Station value is invalid. Enter feet (e.g., 21245) or station format (e.g., 212+45.00).");
  if (isNaN(halfLane) || halfLane < 0) errors.push("Half inside-lane width cannot be negative.");

  if (rMode === "table35") {
    if (!TABLE_3_5_RV[e_pct] || !TABLE_3_5_RV[e_pct][V_input]) {
      errors.push(`Table 3.5 lookup requires e ∈ {4, 6, 8, 10, 12}% and a standard speed V (10–80 mph; up to 60 mph for e=4%). Switch mode to "Formula R_v" for non-table values.`);
    }
  } else if (rMode === "formula") {
    if (isNaN(fs) && TABLE_FS_6TH[V_input]) {
      fs = TABLE_FS_6TH[V_input];
    }
    if (isNaN(fs) || fs <= 0) errors.push("Side friction factor f_s must be greater than 0.");
  } else if (rMode === "custom_r") {
    if (isNaN(customR) || customR <= 0) errors.push("Known centerline radius R must be greater than 0 ft.");
  } else if (rMode === "from_t") {
    if (isNaN(customT) || customT <= 0) errors.push("Known tangent length T must be greater than 0 ft.");
  }

  if (!isReverseMode && ssdMode === "table31") {
    if (!TABLE_3_1[V_input]) {
      errors.push(`Table 3.1 lookup requires a standard speed V (15–80 mph in 5 mph steps). Switch SSD Source to "Formula" for V = ${V_input} mph.`);
    }
  } else if (ssdMode === "formula") {
    if (isNaN(G_pct) || Math.abs(G_pct) > 25) errors.push("Grade G must be within ±25%.");
    if (isNaN(tr) || tr <= 0) errors.push("Reaction time t_r must be greater than 0 s.");
    if (isNaN(a) || a <= 0) errors.push("Deceleration rate a must be greater than 0 ft/s².");
  }

  if (errors.length > 0) {
    renderAlerts("horiz-alerts", errors, warnings);
    document.getElementById("horiz-results").innerHTML = "";
    return;
  }

  // Step 1: Radius & Design Speed Determination
  const delta_rad = (delta_deg * Math.PI) / 180;
  const half_delta_rad = delta_rad / 2;
  const e_dec = e_pct / 100;

  let Rv = 0;
  let R = 0;
  let V_eff = V_input;
  let rStepRows = [];

  if (rMode === "table35") {
    Rv = TABLE_3_5_RV[e_pct][V_input];
    R = Rv + laneOffset;
    rStepRows.push({
      name: "Inside-Lane Minimum Radius (R_v)",
      formula: `Table 3.5 lookup at V = ${V_input} mph, e = ${e_pct}%`,
      value: `${Rv.toFixed(2)} ft`
    });
    rStepRows.push({
      name: "Centerline Radius (R)",
      formula: `R_v + lane_offset = ${Rv.toFixed(2)} + ${laneOffset.toFixed(2)}`,
      value: `${R.toFixed(2)} ft`
    });
  } else if (rMode === "formula") {
    Rv = (V_input * V_input) / (15 * (e_dec + fs));
    R = Rv + laneOffset;
    rStepRows.push({
      name: "Inside-Lane Minimum Radius (R_v)",
      formula: `V² / [15(e + f_s)] = ${V_input}² / [15(${e_dec.toFixed(3)} + ${fs})]`,
      value: `${Rv.toFixed(2)} ft`
    });
    rStepRows.push({
      name: "Centerline Radius (R)",
      formula: `R_v + lane_offset = ${Rv.toFixed(2)} + ${laneOffset.toFixed(2)}`,
      value: `${R.toFixed(2)} ft`
    });
  } else if (rMode === "custom_r") {
    R = customR;
    Rv = R - laneOffset;
    if (Rv <= 0) {
      errors.push("Inside-lane radius Rv = R - lane_offset is ≤ 0. Increase R or reduce lane offset.");
      renderAlerts("horiz-alerts", errors, warnings);
      document.getElementById("horiz-results").innerHTML = "";
      return;
    }
    const solved = solveSpeedFromRv(Rv, e_pct, fs);
    V_eff = solved.maxTableDesignV || solved.exactV;
    rStepRows.push({
      name: "Centerline Radius (R) & Inside-Lane Radius (R_v)",
      formula: `R_v = R - lane_offset = ${R.toFixed(2)} - ${laneOffset.toFixed(2)}`,
      value: `R = ${R.toFixed(2)} ft, R_v = ${Rv.toFixed(2)} ft`
    });
    rStepRows.push({
      name: "Calculated Design Speed (V)",
      formula: `V = √[15·R_v·(e + f_s)] = √[15(${Rv.toFixed(2)})(${e_dec.toFixed(3)} + ${solved.fsUsed})]`,
      value: solved.maxTableDesignV
        ? `${solved.maxTableDesignV} mph (Exact formula: ${solved.exactV.toFixed(2)} mph)`
        : `${solved.exactV.toFixed(2)} mph`
    });
  } else if (rMode === "from_t") {
    R = customT / Math.tan(half_delta_rad);
    Rv = R - laneOffset;
    if (Rv <= 0) {
      errors.push("Derived inside-lane radius Rv is ≤ 0.");
      renderAlerts("horiz-alerts", errors, warnings);
      document.getElementById("horiz-results").innerHTML = "";
      return;
    }
    const solved = solveSpeedFromRv(Rv, e_pct, fs);
    V_eff = solved.maxTableDesignV || solved.exactV;
    rStepRows.push({
      name: "Centerline Radius (R) & Inside-Lane Radius (R_v)",
      formula: `R = T / tan(Δ/2) = ${customT.toFixed(2)} / tan(${(delta_deg / 2).toFixed(2)}°); R_v = R - ${laneOffset.toFixed(2)}`,
      value: `R = ${R.toFixed(2)} ft, R_v = ${Rv.toFixed(2)} ft`
    });
    rStepRows.push({
      name: "Calculated Design Speed (V)",
      formula: `V = √[15·R_v·(e + f_s)] = √[15(${Rv.toFixed(2)})(${e_dec.toFixed(3)} + ${solved.fsUsed})]`,
      value: solved.maxTableDesignV
        ? `${solved.maxTableDesignV} mph (Exact formula: ${solved.exactV.toFixed(2)} mph)`
        : `${solved.exactV.toFixed(2)} mph`
    });
  }

  // Step 2: Curve Geometry Elements
  const T = rMode === "from_t" ? customT : R * Math.tan(half_delta_rad);
  const L = R * delta_rad;
  const LC = 2 * R * Math.sin(half_delta_rad);
  const M = R * (1 - Math.cos(half_delta_rad));
  const E = R * (1 / Math.cos(half_delta_rad) - 1);
  const D = 5729.578 / R;

  // Step 3: Stationing
  let pcSta = 0;
  let piSta = 0;
  let ptSta = 0;
  let staFormula1 = "";
  let staFormula2 = "";

  if (staType === "PI") {
    piSta = knownSta;
    pcSta = piSta - T;
    ptSta = pcSta + L;
    staFormula1 = `PI - T = ${formatStation(piSta)} - ${T.toFixed(2)} ft`;
    staFormula2 = `PC + L = ${formatStation(pcSta)} + ${L.toFixed(2)} ft`;
  } else {
    pcSta = knownSta;
    piSta = pcSta + T;
    ptSta = pcSta + L;
    staFormula1 = `PC + T = ${formatStation(pcSta)} + ${T.toFixed(2)} ft (PI)`;
    staFormula2 = `PC + L = ${formatStation(pcSta)} + ${L.toFixed(2)} ft (PT)`;
  }

  const geomRows = [
    ...rStepRows,
    {
      name: "Degree of Curve (D, arc def.)",
      formula: `5729.578 / R = 5729.578 / ${R.toFixed(2)}`,
      value: `${D.toFixed(3)}°`
    },
    {
      name: "Tangent Distance (T)",
      formula: `R · tan(Δ/2) = ${R.toFixed(2)} · tan(${(delta_deg / 2).toFixed(2)}°)`,
      value: `${T.toFixed(2)} ft`
    },
    {
      name: "Length of Curve (L)",
      formula: `0.0174533 · R · Δ = (π/180)(${R.toFixed(2)})(${delta_deg}°)`,
      value: `${L.toFixed(2)} ft`
    },
    {
      name: "Long Chord (LC)",
      formula: `2R · sin(Δ/2) = 2(${R.toFixed(2)}) · sin(${(delta_deg / 2).toFixed(2)}°)`,
      value: `${LC.toFixed(2)} ft`
    },
    {
      name: "Middle Ordinate (M or MO)",
      formula: `R[1 - cos(Δ/2)] = ${R.toFixed(2)}[1 - cos(${(delta_deg / 2).toFixed(2)}°)]`,
      value: `${M.toFixed(2)} ft`
    },
    {
      name: "External Distance (E)",
      formula: `R[1/cos(Δ/2) - 1] = ${R.toFixed(2)}[1/cos(${(delta_deg / 2).toFixed(2)}°) - 1]`,
      value: `${E.toFixed(2)} ft`
    },
    {
      name: staType === "PI" ? "PC Station" : "PI Station",
      formula: staFormula1,
      value: staType === "PI" ? `${formatStation(pcSta)}` : `${formatStation(piSta)}`
    },
    {
      name: "PT Station",
      formula: staFormula2,
      value: `${formatStation(ptSta)}`
    }
  ];

  // Step 4: SSD & Lateral Clearance Ms
  let SSD = 0;
  let ssdRows = [];

  if (ssdMode === "table31") {
    const lookupV = TABLE_3_1[V_eff] ? V_eff : getNearestTable31Speed(V_eff);
    const row = TABLE_3_1[lookupV];
    SSD = row.design;
    ssdRows.push({
      name: "Design Stopping Sight Distance (SSD)",
      formula: `Table 3.1 lookup at V = ${lookupV} mph (Calc: ${row.calc} ft, Design: ${row.design} ft)`,
      value: `${SSD.toFixed(2)} ft`
    });
  } else {
    const res = computeSSDFormula(V_eff, tr, a, G_pct / 100);
    if (!res.valid) {
      errors.push(res.reason);
      renderAlerts("horiz-alerts", errors, warnings);
      document.getElementById("horiz-results").innerHTML = "";
      return;
    }
    SSD = res.ssd;
    ssdRows.push({
      name: "Reaction Distance (RTD)",
      formula: `V · t_r = ${res.V_fps.toFixed(2)} ft/s × ${tr} s`,
      value: `${res.dr.toFixed(2)} ft`
    });
    ssdRows.push({
      name: "Braking Distance (BD)",
      formula: `V² / [2g(a/g + G)] = ${res.V_fps.toFixed(2)}² / [64.4(${(a / 32.2).toFixed(3)} + ${(G_pct / 100).toFixed(3)})]`,
      value: `${res.db.toFixed(2)} ft`
    });
    ssdRows.push({
      name: "Calculated Stopping Sight Distance (SSD)",
      formula: `RTD + BD = ${res.dr.toFixed(2)} + ${res.db.toFixed(2)}`,
      value: `${SSD.toFixed(2)} ft`
    });
  }

  let Ms_req = 0;
  let msFormula = "";
  let msCase = "";

  if (SSD <= L) {
    const angle_deg = (90 * SSD) / (Math.PI * Rv);
    const angle_rad = (angle_deg * Math.PI) / 180;
    Ms_req = Rv * (1 - Math.cos(angle_rad));
    msFormula = `R_v[1 - cos(90·SSD / (π·R_v))] = ${Rv.toFixed(2)}[1 - cos(${angle_deg.toFixed(2)}°)]`;
    msCase = "SSD ≤ L";
  } else {
    Ms_req = Rv * (1 - Math.cos(half_delta_rad)) + ((SSD - L) / 2) * Math.sin(half_delta_rad);
    msFormula = `R_v[1 - cos(Δ/2)] + [(SSD - L)/2]sin(Δ/2)`;
    msCase = "SSD > L";
    warnings.push(`Stopping Sight Distance (${SSD.toFixed(2)} ft) exceeds Curve Length (${L.toFixed(2)} ft). Applied the SSD > L sight-offset formula.`);
  }

  const Ms_edge = Math.max(0, Ms_req - halfLane);

  ssdRows.push({
    name: `Required Clearance from Inside-Lane Centerline (M_s) [${msCase}]`,
    formula: msFormula,
    value: `${Ms_req.toFixed(2)} ft`
  });
  ssdRows.push({
    name: "Required Clearance from Inside Pavement Edge",
    formula: `M_s - half_lane = ${Ms_req.toFixed(2)} - ${halfLane.toFixed(2)}`,
    value: `${Ms_edge.toFixed(2)} ft`
  });

  if (!isNaN(msAvail)) {
    const pass = msAvail >= Ms_req;
    const badge = pass
      ? `<span class="badge badge-pass">PASS (${msAvail.toFixed(2)} ft ≥ ${Ms_req.toFixed(2)} ft)</span>`
      : `<span class="badge badge-fail">FAIL (${msAvail.toFixed(2)} ft &lt; ${Ms_req.toFixed(2)} ft)</span>`;
    ssdRows.push({
      name: "Obstruction Clearance Check",
      formula: `Compare M_s,avail (${msAvail.toFixed(2)} ft) vs. M_s,req (${Ms_req.toFixed(2)} ft)`,
      value: badge
    });
  }

  renderAlerts("horiz-alerts", errors, warnings);

  document.getElementById("horiz-results").innerHTML = `
    <h3 class="section-heading">1. Horizontal Curve Geometry &amp; Stationing</h3>
    ${buildTableHTML(geomRows)}
    <h3 class="section-heading">2. Stopping Sight Distance &amp; Lateral Clearance (M<sub>s</sub>)</h3>
    ${buildTableHTML(ssdRows)}
  `;
});

// ============================================================================
// MODULE 2: VERTICAL CURVE CALCULATIONS
// ============================================================================
document.getElementById("vert-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const errors = [];
  const warnings = [];

  const V = parseFloat(document.getElementById("v-speed").value);
  const mode = document.getElementById("v-design-mode").value;
  const g1 = parseFloat(document.getElementById("v-g1").value);
  const g2 = parseFloat(document.getElementById("v-g2").value);
  const ssdSource = document.getElementById("v-ssd-source").value;
  const tr = parseFloat(document.getElementById("v-tr").value);
  const a = parseFloat(document.getElementById("v-decel").value);
  const customL = parseFloat(document.getElementById("v-custom-l").value);
  const knownX = parseFloat(document.getElementById("v-known-x").value);
  const knownY = parseFloat(document.getElementById("v-known-y").value);
  const refPoint = document.getElementById("v-ref-point").value;
  const refSta = parseStation(document.getElementById("v-ref-sta").value);
  const refElev = parseFloat(document.getElementById("v-ref-elev").value);
  const evalSta = parseStation(document.getElementById("v-eval-sta").value);

  // Validation
  if (isNaN(g1) || isNaN(g2)) errors.push("Initial grade G1 and final grade G2 must be valid numbers.");
  if (!isNaN(g1) && !isNaN(g2) && Math.abs(g1 - g2) < 1e-6) {
    errors.push("Grades G1 and G2 are equal (A = 0%). No vertical curve is needed because there is no grade change (K = L/A divides by zero).");
  }
  if (Math.abs(g1) > 20 || Math.abs(g2) > 20) warnings.push("Grades exceed ±20%, which exceeds standard highway design limits.");
  if (isNaN(refSta)) errors.push(`${refPoint} Station is invalid. Enter feet (e.g., 14550) or station format (e.g., 145+50.00).`);
  if (isNaN(refElev)) errors.push(`${refPoint} Elevation must be a valid number.`);
  if (isNaN(evalSta)) errors.push("Target Station for elevation check is invalid.");

  if (mode === "table_k") {
    if (!TABLE_3_2[V] || !TABLE_3_3[V]) {
      errors.push(`AASHTO K-table lookup requires a standard speed V (15–80 mph in 5 mph steps). Switch Length Design Method to "SSD Formula" for V = ${V} mph.`);
    }
  } else if (mode === "formula_ssd") {
    if (isNaN(V) || V <= 0) errors.push("Design speed V must be greater than 0 mph.");
    if (ssdSource === "table31" && !TABLE_3_1[V]) {
      errors.push(`Table 3.1 lookup requires a standard speed V (15–80 mph).`);
    }
    if (ssdSource !== "table31" && (isNaN(tr) || tr <= 0 || isNaN(a) || a <= 0)) {
      errors.push("Reaction time t_r and deceleration rate a must be greater than 0.");
    }
  } else if (mode === "custom_l") {
    if (isNaN(customL) || customL <= 0) errors.push("Specified curve length L must be greater than 0 ft.");
  } else if (mode === "from_offset") {
    if (isNaN(knownX) || knownX <= 0 || isNaN(knownY) || knownY <= 0) {
      errors.push("Distance x from PVC and tangent offset Y must both be greater than 0 ft.");
    }
  }

  if (errors.length > 0) {
    renderAlerts("vert-alerts", errors, warnings);
    document.getElementById("vert-results").innerHTML = "";
    return;
  }

  const A = Math.abs(g2 - g1);
  const isCrest = g1 > g2;
  const curveType = isCrest ? "Crest Vertical Curve (G1 > G2)" : "Sag Vertical Curve (G1 < G2)";

  let L = 0;
  let K = 0;
  let designRows = [
    {
      name: "Curve Type & Grade Change (A)",
      formula: `|G₂ - G₁| = |${g2}% - (${g1}%)|`,
      value: `${A.toFixed(2)}% (${curveType})`
    }
  ];

  if (mode === "table_k") {
    const tbl = isCrest ? TABLE_3_2[V] : TABLE_3_3[V];
    const tblName = isCrest ? "Table 3.2 (Crest)" : "Table 3.3 (Sag)";
    K = tbl.design;
    L = K * A;
    designRows.push({
      name: `Design K-Value & SSD (${tblName})`,
      formula: `Lookup at V = ${V} mph → SSD = ${tbl.ssd} ft, K_design = ${K}`,
      value: `K = ${K} ft/% (SSD = ${tbl.ssd} ft)`
    });
    designRows.push({
      name: "Required Curve Length (L)",
      formula: `L = K · A = ${K} × ${A.toFixed(2)}`,
      value: `${L.toFixed(2)} ft`
    });
  } else if (mode === "formula_ssd") {
    let SSD = 0;
    if (ssdSource === "table31") {
      SSD = TABLE_3_1[V].design;
      designRows.push({
        name: "Design Stopping Sight Distance (SSD)",
        formula: `Table 3.1 lookup at V = ${V} mph`,
        value: `${SSD.toFixed(2)} ft`
      });
    } else {
      const minGrade = Math.min(g1, g2, 0);
      const G_used = ssdSource === "restrictive" ? minGrade / 100 : 0;
      const ssdRes = computeSSDFormula(V, tr, a, G_used);
      if (!ssdRes.valid) {
        errors.push(ssdRes.reason);
        renderAlerts("vert-alerts", errors, warnings);
        document.getElementById("vert-results").innerHTML = "";
        return;
      }
      SSD = ssdRes.ssd;
      designRows.push({
        name: "Stopping Sight Distance (SSD)",
        formula: `V·t_r + V²/[2g(a/g + G)] with G = ${(G_used * 100).toFixed(2)}%`,
        value: `${SSD.toFixed(2)} ft (RTD: ${ssdRes.dr.toFixed(2)}, BD: ${ssdRes.db.toFixed(2)})`
      });
    }

    if (isCrest) {
      const L_less = (A * SSD * SSD) / 2158;
      if (SSD <= L_less) {
        L = L_less;
        designRows.push({
          name: "Minimum Crest Length (L_m) [SSD < L]",
          formula: `A · SSD² / 2158 = (${A.toFixed(2)} × ${SSD.toFixed(2)}²) / 2158`,
          value: `${L.toFixed(2)} ft (Check: ${L.toFixed(1)} ≥ ${SSD.toFixed(1)} ✓)`
        });
      } else {
        L = 2 * SSD - 2158 / A;
        designRows.push({
          name: "Minimum Crest Length (L_m) [SSD > L]",
          formula: `2·SSD - 2158/A = 2(${SSD.toFixed(2)}) - 2158/${A.toFixed(2)}`,
          value: `${L.toFixed(2)} ft (Check: ${L.toFixed(1)} < ${SSD.toFixed(1)} ✓)`
        });
      }
    } else {
      const denom = 400 + 3.5 * SSD;
      const L_less = (A * SSD * SSD) / denom;
      if (SSD <= L_less) {
        L = L_less;
        designRows.push({
          name: "Minimum Sag Length (L_m) [SSD < L]",
          formula: `A · SSD² / (400 + 3.5·SSD) = (${A.toFixed(2)} × ${SSD.toFixed(2)}²) / (400 + 3.5×${SSD.toFixed(2)})`,
          value: `${L.toFixed(2)} ft (Check: ${L.toFixed(1)} ≥ ${SSD.toFixed(1)} ✓)`
        });
      } else {
        L = 2 * SSD - denom / A;
        designRows.push({
          name: "Minimum Sag Length (L_m) [SSD > L]",
          formula: `2·SSD - (400 + 3.5·SSD)/A = 2(${SSD.toFixed(2)}) - ${denom.toFixed(1)}/${A.toFixed(2)}`,
          value: `${L.toFixed(2)} ft (Check: ${L.toFixed(1)} < ${SSD.toFixed(1)} ✓)`
        });
      }
    }
    K = L / A;
    designRows.push({
      name: "Rate of Vertical Curvature (K)",
      formula: `K = L / A = ${L.toFixed(2)} / ${A.toFixed(2)}`,
      value: `${K.toFixed(2)} ft/%`
    });
  } else if (mode === "custom_l") {
    L = customL;
    K = L / A;
    const tbl = isCrest ? TABLE_3_2 : TABLE_3_3;
    const speeds = Object.keys(tbl).map(Number).sort((a, b) => a - b);
    let maxSpeed = "Below 15 mph";
    for (const s of speeds) {
      if (tbl[s].design <= K) maxSpeed = `${s} mph`;
    }
    designRows.push({
      name: "Specified Curve Length (L) & K-Value",
      formula: `K = L / A = ${L.toFixed(2)} / ${A.toFixed(2)} → compare to ${isCrest ? "Table 3.2" : "Table 3.3"}`,
      value: `L = ${L.toFixed(2)} ft, K = ${K.toFixed(2)} ft/% (Max Design Speed: ${maxSpeed})`
    });
  } else if (mode === "from_offset") {
    L = (A * knownX * knownX) / (200 * knownY);
    K = L / A;
    const tbl = isCrest ? TABLE_3_2 : TABLE_3_3;
    const speeds = Object.keys(tbl).map(Number).sort((a, b) => a - b);
    let maxSpeed = "Below 15 mph";
    for (const s of speeds) {
      if (tbl[s].design <= K) maxSpeed = `${s} mph`;
    }
    designRows.push({
      name: "Back-Calculated Curve Length (L)",
      formula: `L = A·x² / (200·Y) = (${A.toFixed(2)} × ${knownX}²) / (200 × ${knownY})`,
      value: `${L.toFixed(2)} ft`
    });
    designRows.push({
      name: "Rate of Vertical Curvature (K) & Design Speed",
      formula: `K = L / A = ${L.toFixed(2)} / ${A.toFixed(2)} → compare to ${isCrest ? "Table 3.2" : "Table 3.3"}`,
      value: `K = ${K.toFixed(2)} ft/% → Design Speed = ${maxSpeed}`
    });
  }

  // Derive PVC, PVI, and PVT Stations & Elevations from selected Reference Point
  let pvcSta = 0;
  let pviSta = 0;
  let pvtSta = 0;
  let pvcElev = 0;
  let pviElev = 0;
  let pvtElev = 0;

  let pvcStaFormula = "";
  let pviStaFormula = "";
  let pvtStaFormula = "";
  let pvcElevFormula = "";
  let pviElevFormula = "";
  let pvtElevFormula = "";

  if (refPoint === "PVI") {
    pviSta = refSta;
    pvcSta = pviSta - L / 2;
    pvtSta = pviSta + L / 2;

    pviElev = refElev;
    pvcElev = pviElev - (g1 / 100) * (L / 2);
    pvtElev = pviElev + (g2 / 100) * (L / 2);

    pvcStaFormula = `PVI - L/2 = ${formatStation(pviSta)} - ${(L / 2).toFixed(2)} ft`;
    pviStaFormula = `Given PVI Station`;
    pvtStaFormula = `PVI + L/2 = ${formatStation(pviSta)} + ${(L / 2).toFixed(2)} ft`;

    pvcElevFormula = `PVI_elev - (G₁/100)(L/2) = ${pviElev.toFixed(2)} - (${g1}/100)(${(L / 2).toFixed(2)})`;
    pviElevFormula = `Given PVI Elevation`;
    pvtElevFormula = `PVI_elev + (G₂/100)(L/2) = ${pviElev.toFixed(2)} + (${g2}/100)(${(L / 2).toFixed(2)})`;
  } else if (refPoint === "PVC") {
    pvcSta = refSta;
    pviSta = pvcSta + L / 2;
    pvtSta = pvcSta + L;

    pvcElev = refElev;
    pviElev = pvcElev + (g1 / 100) * (L / 2);
    pvtElev = pviElev + (g2 / 100) * (L / 2);

    pvcStaFormula = `Given PVC Station`;
    pviStaFormula = `PVC + L/2 = ${formatStation(pvcSta)} + ${(L / 2).toFixed(2)} ft`;
    pvtStaFormula = `PVC + L = ${formatStation(pvcSta)} + ${L.toFixed(2)} ft`;

    pvcElevFormula = `Given PVC Elevation`;
    pviElevFormula = `PVC_elev + (G₁/100)(L/2) = ${pvcElev.toFixed(2)} + (${g1}/100)(${(L / 2).toFixed(2)})`;
    pvtElevFormula = `PVI_elev + (G₂/100)(L/2) = ${pviElev.toFixed(2)} + (${g2}/100)(${(L / 2).toFixed(2)})`;
  } else if (refPoint === "PVT") {
    pvtSta = refSta;
    pviSta = pvtSta - L / 2;
    pvcSta = pvtSta - L;

    pvtElev = refElev;
    pviElev = pvtElev - (g2 / 100) * (L / 2);
    pvcElev = pviElev - (g1 / 100) * (L / 2);

    pvcStaFormula = `PVT - L = ${formatStation(pvtSta)} - ${L.toFixed(2)} ft`;
    pviStaFormula = `PVT - L/2 = ${formatStation(pvtSta)} - ${(L / 2).toFixed(2)} ft`;
    pvtStaFormula = `Given PVT Station`;

    pvcElevFormula = `PVI_elev - (G₁/100)(L/2) = ${pviElev.toFixed(2)} - (${g1}/100)(${(L / 2).toFixed(2)})`;
    pviElevFormula = `PVT_elev - (G₂/100)(L/2) = ${pvtElev.toFixed(2)} - (${g2}/100)(${(L / 2).toFixed(2)})`;
    pvtElevFormula = `Given PVT Elevation`;
  }

  // Parabolic coefficients (x in feet from PVC): y(x) = a*x^2 + b*x + c
  const a_ft = (g2 - g1) / (200 * L);
  const b_ft = g1 / 100;
  const c_ft = pvcElev;
  const Ym = (A * L) / 800;
  const pviCurveElev = pvcElev + (g1 / 100) * (L / 2) + a_ft * Math.pow(L / 2, 2);

  // High or Low Point: x_hl = -L * G1 / (G2 - G1) = K * |G1|
  let hlStaText = "";
  let hlElevText = "";
  let hlFormula = "";

  if ((g1 > 0 && g2 < 0) || (g1 < 0 && g2 > 0)) {
    const x_hl = (-L * g1) / (g2 - g1);
    const hlSta = pvcSta + x_hl;
    const hlElev = a_ft * x_hl * x_hl + b_ft * x_hl + c_ft;
    const label = isCrest ? "High Point" : "Low Point";
    hlFormula = `x = -L·G₁/(G₂ - G₁) = -(${L.toFixed(2)})(${g1})/(${g2} - ${g1}) = ${x_hl.toFixed(2)} ft from PVC`;
    hlStaText = `${label} at Sta ${formatStation(hlSta)}`;
    hlElevText = `${hlElev.toFixed(2)} ft`;
  } else {
    hlFormula = `x = -L·G₁/(G₂ - G₁) lies outside [0, L] because G₁ and G₂ have the same sign`;
    hlStaText = "No local high/low point inside curve";
    hlElevText = `Ends at PVC (${pvcElev.toFixed(2)} ft) & PVT (${pvtElev.toFixed(2)} ft)`;
    warnings.push("Grades G1 and G2 have the same sign, so there is no local turning point within the curve.");
  }

  // Evaluation at Target Station
  const x_eval = evalSta - pvcSta;
  if (x_eval < 0 || x_eval > L) {
    warnings.push(`Target station ${formatStation(evalSta)} lies outside the vertical curve limits (PVC ${formatStation(pvcSta)} to PVT ${formatStation(pvtSta)}).`);
  }
  const Y_eval = (A * x_eval * x_eval) / (200 * L);
  const tangentElev_eval = pvcElev + (g1 / 100) * x_eval;
  const curveElev_eval = a_ft * x_eval * x_eval + b_ft * x_eval + c_ft;

  renderAlerts("vert-alerts", errors, warnings);

  const elevRows = [
    {
      name: "PVC Station",
      formula: pvcStaFormula,
      value: `${formatStation(pvcSta)}`
    },
    {
      name: "PVI Station",
      formula: pviStaFormula,
      value: `${formatStation(pviSta)}`
    },
    {
      name: "PVT Station",
      formula: pvtStaFormula,
      value: `${formatStation(pvtSta)}`
    },
    {
      name: "PVC Elevation",
      formula: pvcElevFormula,
      value: `${pvcElev.toFixed(2)} ft`
    },
    {
      name: "PVI Elevation (Tangent Intersection)",
      formula: pviElevFormula,
      value: `${pviElev.toFixed(2)} ft`
    },
    {
      name: "PVT Elevation",
      formula: pvtElevFormula,
      value: `${pvtElev.toFixed(2)} ft`
    },
    {
      name: "Middle Offset (Y_m) & Curve Elevation at PVI",
      formula: `Y_m = A·L / 800 = (${A.toFixed(2)} × ${L.toFixed(2)}) / 800 = ${Ym.toFixed(2)} ft`,
      value: `Y_m = ${Ym.toFixed(2)} ft, Elev = ${pviCurveElev.toFixed(2)} ft`
    },
    {
      name: "High / Low Point Location",
      formula: hlFormula,
      value: hlStaText
    },
    {
      name: "High / Low Point Elevation",
      formula: `y(x) = PVC_elev + (G₁/100)x + [(G₂ - G₁)/(200L)]x²`,
      value: hlElevText
    },
    {
      name: `Tangent Offset (Y) & Elevation at Sta ${formatStation(evalSta)}`,
      formula: `x = ${x_eval.toFixed(2)} ft; Y = A·x²/(200L) = ${Y_eval.toFixed(3)} ft; Tangent = ${tangentElev_eval.toFixed(2)} ft`,
      value: `Curve Elev = ${curveElev_eval.toFixed(2)} ft (Offset Y = ${Y_eval.toFixed(3)} ft)`
    }
  ];

  document.getElementById("vert-results").innerHTML = `
    <h3 class="section-heading">1. Curve Length (L) &amp; K-Value Design</h3>
    ${buildTableHTML(designRows)}
    <h3 class="section-heading">2. Curve Stations, Elevations &amp; Extreme Point</h3>
    ${buildTableHTML(elevRows)}
  `;
});

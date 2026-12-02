// ============================================================================
// CE 3100 Highway Geometric Design Toolkit
// Reference: Mannering & Washburn, Principles of Highway Engineering & Traffic Analysis
// ============================================================================

// --- Helper: Station Parsing & Formatting ---
// Accepts "45+20.00" or numeric "4520" -> returns footage in feet (e.g., 4520)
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

// Formats feet (e.g., 4520.5) -> "45+20.50"
function formatStation(feet) {
  if (!isFinite(feet)) return "N/A";
  const sign = feet < 0 ? "-" : "";
  const absFeet = Math.abs(feet);
  const hundreds = Math.floor(absFeet / 100);
  const remainder = (absFeet - hundreds * 100).toFixed(2).padStart(5, "0");
  return `${sign}${hundreds}+${remainder}`;
}

// Helper: Stopping Sight Distance (Mannering & Washburn Eq. 3.1 - 3.3)
function computeSSD(V_mph, tr, a_fps2, grade_decimal) {
  const V_fps = V_mph * (5280 / 3600); // 1.4667 * V
  const dr = V_fps * tr; // Reaction distance (ft)
  const g = 32.2; // ft/s^2
  const denom = 2 * g * (a_fps2 / g + grade_decimal);
  if (denom <= 0) {
    return { valid: false, reason: "Effective braking deceleration (a/g + G) is zero or negative; vehicle cannot stop on this steep downgrade." };
  }
  const db = (V_fps * V_fps) / denom; // Braking distance (ft)
  const ssd = dr + db;
  return { valid: true, V_fps, dr, db, ssd };
}

// --- UI Tab Switching & Dynamic Inputs ---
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
  document.getElementById("h-custom-r-group").style.display =
    e.target.value === "custom" ? "block" : "none";
});

document.getElementById("v-length-mode").addEventListener("change", (e) => {
  document.getElementById("v-custom-l-group").style.display =
    e.target.value === "custom" ? "block" : "none";
});

// Helper to render alerts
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

// Helper to render step tables
function buildTableHTML(rows) {
  let html = `
    <table class="results-table">
      <thead>
        <tr>
          <th>Parameter / Step</th>
          <th>Formula &amp; Substitution</th>
          <th>Result</th>
          <th>Source (Mannering &amp; Washburn)</th>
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
        <td class="citation-text">${r.source}</td>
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

  const V = parseFloat(document.getElementById("h-speed").value);
  const e_pct = parseFloat(document.getElementById("h-e").value);
  const fs = parseFloat(document.getElementById("h-fs").value);
  const rMode = document.getElementById("h-radius-mode").value;
  const customR = parseFloat(document.getElementById("h-custom-r").value);
  const delta_deg = parseFloat(document.getElementById("h-delta").value);
  const piSta = parseStation(document.getElementById("h-pi").value);
  const G_pct = parseFloat(document.getElementById("h-grade").value);
  const tr = parseFloat(document.getElementById("h-tr").value);
  const a = parseFloat(document.getElementById("h-decel").value);
  const msAvail = parseFloat(document.getElementById("h-ms-avail").value);
  const laneOffset = parseFloat(document.getElementById("h-lane-offset").value);

  // Input Validation Checks
  if (isNaN(V) || V <= 0) errors.push("Design speed V must be greater than 0 mph.");
  if (isNaN(e_pct) || e_pct < 0) errors.push("Superelevation e cannot be negative (use 0% for flat cross-slope).");
  if (e_pct > 12) warnings.push("Superelevation exceeds 12% (0.12), which exceeds typical AASHTO maximum limits due to slow-moving vehicle sliding risks in snow/ice.");
  if (isNaN(fs) || fs <= 0) errors.push("Side friction factor fs must be greater than 0.");
  if (fs > 0.25) warnings.push("Side friction factor fs > 0.25 exceeds standard highway pavement design limits.");
  if (isNaN(delta_deg) || delta_deg <= 0 || delta_deg >= 180) {
    errors.push("Deflection angle Δ must be strictly between 0° and 180°. A simple circular curve cannot be solved for Δ ≤ 0° or Δ ≥ 180° (tan(Δ/2) approaches infinity at 180°).");
  }
  if (isNaN(piSta)) errors.push("PI Station is invalid. Enter feet (e.g., 4520) or station format (e.g., 45+20.00).");
  if (isNaN(G_pct) || Math.abs(G_pct) > 25) errors.push("Roadway grade G must be a valid number within ±25%.");
  if (isNaN(tr) || tr <= 0) errors.push("Perception-reaction time tr must be greater than 0 seconds.");
  if (isNaN(a) || a <= 0) errors.push("Deceleration rate a must be greater than 0 ft/s².");
  if (isNaN(msAvail) || msAvail < 0) errors.push("Available sight clearance Ms cannot be negative.");
  if (isNaN(laneOffset) || laneOffset < 0) errors.push("Centerline-to-inside-lane offset cannot be negative.");
  if (rMode === "custom" && (isNaN(customR) || customR <= 0)) {
    errors.push("Custom design radius R must be greater than 0 ft.");
  }

  const ssdRes = !isNaN(V) && !isNaN(tr) && !isNaN(a) && !isNaN(G_pct)
    ? computeSSD(V, tr, a, G_pct / 100)
    : { valid: false };
  if (errors.length === 0 && !ssdRes.valid) {
    errors.push(ssdRes.reason);
  }

  if (errors.length > 0) {
    renderAlerts("horiz-alerts", errors, warnings);
    document.getElementById("horiz-results").innerHTML = "";
    return;
  }

  // Step 1: Minimum Radius (Mannering & Washburn Eq. 3.31)
  const e_dec = e_pct / 100;
  const R_min = (V * V) / (15 * (e_dec + fs));
  const R = rMode === "custom" ? customR : R_min;

  if (rMode === "custom" && customR < R_min) {
    warnings.push(`Specified radius R = ${customR.toFixed(2)} ft is less than R_min = ${R_min.toFixed(2)} ft for V = ${V} mph. Vehicle side-friction demand will exceed design limits.`);
  }

  // Step 2: Curve Geometry Elements (Mannering & Washburn Eq. 3.33 - 3.36)
  const delta_rad = (delta_deg * Math.PI) / 180;
  const half_delta_rad = delta_rad / 2;

  const T = R * Math.tan(half_delta_rad); // Tangent length (ft)
  const L = R * delta_rad; // Curve length (ft)
  const M = R * (1 - Math.cos(half_delta_rad)); // Middle ordinate (ft)
  const E = R * (1 / Math.cos(half_delta_rad) - 1); // External distance (ft)
  const D = (18000 / (Math.PI * R)); // Degree of curve, arc definition (deg)

  // Step 3: Stationing (Mannering & Washburn Ch. 3)
  const pcSta = piSta - T;
  const ptSta = pcSta + L;

  // Step 4: Stopping Sight Distance & Lateral Clearance Check (Eq. 3.37)
  const SSD = ssdRes.ssd;
  const Rv = R - laneOffset; // Radius to centerline of inside travel lane
  if (Rv <= 0) {
    errors.push("Inside lane radius Rv (R - lane offset) is ≤ 0. Radius is too small for the specified lane offset.");
    renderAlerts("horiz-alerts", errors, warnings);
    document.getElementById("horiz-results").innerHTML = "";
    return;
  }

  let Ms_req = 0;
  let sightFormulaDesc = "";
  let sightNote = "";

  if (SSD <= L) {
    // Standard case: S <= L (Eq. 3.37)
    const angle_deg = (28.65 * SSD) / Rv;
    const angle_rad = (angle_deg * Math.PI) / 180;
    Ms_req = Rv * (1 - Math.cos(angle_rad));
    sightFormulaDesc = `S ≤ L: Rv × [1 - cos(28.65 × ${SSD.toFixed(2)} / ${Rv.toFixed(2)})]`;
    sightNote = "Standard case (SSD ≤ Curve Length L)";
  } else {
    // S > L case: sight distance extends onto tangents
    const delta_half_rad = delta_rad / 2;
    Ms_req = Rv * (1 - Math.cos(delta_half_rad)) + ((SSD - L) / 2) * Math.sin(delta_half_rad);
    sightFormulaDesc = `S > L: Rv[1 - cos(Δ/2)] + [(S - L)/2]sin(Δ/2)`;
    sightNote = "Extended case (SSD > Curve Length L; sightline extends onto tangents)";
    warnings.push(`Stopping Sight Distance (${SSD.toFixed(2)} ft) exceeds Curve Length (${L.toFixed(2)} ft). Applied the S > L horizontal sight-line offset equation.`);
  }

  const sightPass = msAvail >= Ms_req;
  const badgeHTML = sightPass
    ? `<span class="badge badge-pass">PASS (Clearance Adequate: ${msAvail.toFixed(2)} ft ≥ ${Ms_req.toFixed(2)} ft)</span>`
    : `<span class="badge badge-fail">FAIL (Sight Obstruction: ${msAvail.toFixed(2)} ft &lt; ${Ms_req.toFixed(2)} ft)</span>`;

  renderAlerts("horiz-alerts", errors, warnings);

  const geomRows = [
    {
      name: "Minimum Radius (R_min)",
      formula: `V² / [15(e + fs)] = ${V}² / [15(${e_dec.toFixed(3)} + ${fs})]`,
      value: `${R_min.toFixed(2)} ft`,
      source: "Eq. 3.31"
    },
    {
      name: "Selected Design Radius (R)",
      formula: rMode === "custom" ? "User-specified design radius" : "Set equal to R_min",
      value: `${R.toFixed(2)} ft`,
      source: "Section 3.3.2"
    },
    {
      name: "Degree of Curve (D, arc def.)",
      formula: `18,000 / (π × ${R.toFixed(2)})`,
      value: `${D.toFixed(3)}°`,
      source: "Eq. 3.32"
    },
    {
      name: "Tangent Length (T)",
      formula: `R × tan(Δ/2) = ${R.toFixed(2)} × tan(${(delta_deg / 2).toFixed(2)}°)`,
      value: `${T.toFixed(2)} ft`,
      source: "Eq. 3.33"
    },
    {
      name: "Curve Length (L)",
      formula: `R × Δ_rad = ${R.toFixed(2)} × ${delta_rad.toFixed(4)} rad`,
      value: `${L.toFixed(2)} ft`,
      source: "Eq. 3.34"
    },
    {
      name: "Middle Ordinate (M)",
      formula: `R × [1 - cos(Δ/2)] = ${R.toFixed(2)} × [1 - cos(${(delta_deg / 2).toFixed(2)}°)]`,
      value: `${M.toFixed(2)} ft`,
      source: "Eq. 3.35"
    },
    {
      name: "External Distance (E)",
      formula: `R × [1/cos(Δ/2) - 1] = ${R.toFixed(2)} × [1/cos(${(delta_deg / 2).toFixed(2)}°) - 1]`,
      value: `${E.toFixed(2)} ft`,
      source: "Eq. 3.36"
    },
    {
      name: "PC Station (Point of Curvature)",
      formula: `PI Station - T = ${formatStation(piSta)} - ${T.toFixed(2)} ft`,
      value: `${formatStation(pcSta)} (${pcSta.toFixed(2)} ft)`,
      source: "Section 3.3.2"
    },
    {
      name: "PT Station (Point of Tangency)",
      formula: `PC Station + L = ${formatStation(pcSta)} + ${L.toFixed(2)} ft`,
      value: `${formatStation(ptSta)} (${ptSta.toFixed(2)} ft)`,
      source: "Section 3.3.2"
    }
  ];

  const ssdRows = [
    {
      name: "Design Speed in ft/s (V)",
      formula: `${V} mph × (5280 / 3600)`,
      value: `${ssdRes.V_fps.toFixed(2)} ft/s`,
      source: "Unit Conversion"
    },
    {
      name: "Reaction Distance (d_r)",
      formula: `V × t_r = ${ssdRes.V_fps.toFixed(2)} × ${tr}`,
      value: `${ssdRes.dr.toFixed(2)} ft`,
      source: "Eq. 3.1"
    },
    {
      name: "Braking Distance (d_b)",
      formula: `V² / [2g(a/g + G)] = ${ssdRes.V_fps.toFixed(2)}² / [64.4(${(a / 32.2).toFixed(3)} + ${(G_pct / 100).toFixed(3)})]`,
      value: `${ssdRes.db.toFixed(2)} ft`,
      source: "Eq. 3.2"
    },
    {
      name: "Required Stopping Sight Distance (SSD)",
      formula: `d_r + d_b = ${ssdRes.dr.toFixed(2)} + ${ssdRes.db.toFixed(2)}`,
      value: `${SSD.toFixed(2)} ft`,
      source: "Eq. 3.3"
    },
    {
      name: "Inside Lane Radius (R_v)",
      formula: `R - offset = ${R.toFixed(2)} - ${laneOffset.toFixed(2)}`,
      value: `${Rv.toFixed(2)} ft`,
      source: "Section 3.3.3"
    },
    {
      name: `Required Lateral Clearance (M_s,req) [${sightNote}]`,
      formula: sightFormulaDesc,
      value: `${Ms_req.toFixed(2)} ft`,
      source: "Eq. 3.37 / AASHTO Green Book"
    },
    {
      name: "Sight Distance Adequacy Check",
      formula: `Compare M_s,avail (${msAvail.toFixed(2)} ft) vs. M_s,req (${Ms_req.toFixed(2)} ft)`,
      value: badgeHTML,
      source: "Section 3.3.3"
    }
  ];

  document.getElementById("horiz-results").innerHTML = `
    <h3 class="section-heading">1. Curve Geometry &amp; Stationing</h3>
    ${buildTableHTML(geomRows)}
    <h3 class="section-heading">2. Stopping Sight Distance (SSD) &amp; Clearance Check</h3>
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
  const g1 = parseFloat(document.getElementById("v-g1").value);
  const g2 = parseFloat(document.getElementById("v-g2").value);
  const pviSta = parseStation(document.getElementById("v-pvi-sta").value);
  const pviElev = parseFloat(document.getElementById("v-pvi-elev").value);
  const lMode = document.getElementById("v-length-mode").value;
  const customL = parseFloat(document.getElementById("v-custom-l").value);
  const evalSta = parseStation(document.getElementById("v-eval-sta").value);
  const tr = parseFloat(document.getElementById("v-tr").value);
  const a = parseFloat(document.getElementById("v-decel").value);
  const H1 = parseFloat(document.getElementById("v-h1").value);
  const H2 = parseFloat(document.getElementById("v-h2").value);
  const H_head = parseFloat(document.getElementById("v-H-headlight").value);
  const beta_deg = parseFloat(document.getElementById("v-beta").value);

  // Input Validation Checks
  if (isNaN(V) || V <= 0) errors.push("Design speed V must be greater than 0 mph.");
  if (isNaN(g1) || isNaN(g2)) errors.push("Initial grade g1 and final grade g2 must be valid numbers.");
  if (Math.abs(g1) > 20 || Math.abs(g2) > 20) warnings.push("Grades exceed ±20%, which is beyond standard highway design limits.");
  if (!isNaN(g1) && !isNaN(g2) && Math.abs(g1 - g2) < 1e-6) {
    errors.push("Grades g1 and g2 are equal (A = 0%). No vertical curve is needed because there is no grade break (dividing by A = 0 in K = L/A is undefined).");
  }
  if (isNaN(pviSta)) errors.push("PVI Station is invalid. Enter feet (e.g., 12000) or station format (e.g., 120+00.00).");
  if (isNaN(pviElev)) errors.push("PVI Elevation must be a valid number.");
  if (isNaN(evalSta)) errors.push("Target Station for elevation check is invalid.");
  if (isNaN(tr) || tr <= 0) errors.push("Perception-reaction time tr must be greater than 0 seconds.");
  if (isNaN(a) || a <= 0) errors.push("Deceleration rate a must be greater than 0 ft/s².");
  if (isNaN(H1) || H1 <= 0 || isNaN(H2) || H2 < 0) errors.push("Eye height H1 must be > 0 ft and object height H2 must be ≥ 0 ft.");
  if (isNaN(H_head) || H_head <= 0 || isNaN(beta_deg) || beta_deg <= 0) {
    errors.push("Headlight height H and upward beam angle β must be greater than 0.");
  }
  if (lMode === "custom" && (isNaN(customL) || customL <= 0)) {
    errors.push("Custom curve length L must be greater than 0 ft.");
  }

  // Conservative grade for SSD on vertical curves: steeper downgrade or level
  // Standard Mannering & Washburn practice uses G = 0 unless a specific grade is given, or conservative min(g1, g2, 0).
  // Here we use G = 0 (standard AASHTO SSD table baseline) and note it clearly.
  const ssdRes = !isNaN(V) && !isNaN(tr) && !isNaN(a)
    ? computeSSD(V, tr, a, 0)
    : { valid: false };

  if (errors.length > 0) {
    renderAlerts("vert-alerts", errors, warnings);
    document.getElementById("vert-results").innerHTML = "";
    return;
  }

  const SSD = ssdRes.ssd;
  const A = Math.abs(g2 - g1); // Algebraic difference in grades (%)
  const isCrest = g1 > g2;
  const curveType = isCrest ? "Crest Vertical Curve (g1 > g2)" : "Sag Vertical Curve (g1 < g2)";

  let L_min = 0;
  let lFormula = "";
  let lCitation = "";
  let ssdRegime = "";

  if (isCrest) {
    // Crest vertical curve (Mannering & Washburn Eq. 3.16 & 3.17)
    const sqrtTerm = Math.pow(Math.sqrt(2 * H1) + Math.sqrt(2 * H2), 2);
    const L_less = (A * SSD * SSD) / sqrtTerm;
    if (SSD <= L_less) {
      L_min = L_less;
      ssdRegime = "SSD ≤ L";
      lFormula = `A·S² / [√(2H₁) + √(2H₂)]² = (${A.toFixed(2)} × ${SSD.toFixed(2)}²) / ${sqrtTerm.toFixed(2)}`;
      lCitation = "Eq. 3.16 (or Eq. 3.18 for H₁=3.5, H₂=2.0)";
    } else {
      L_min = 2 * SSD - sqrtTerm / A;
      ssdRegime = "SSD > L";
      lFormula = `2S - [√(2H₁) + √(2H₂)]² / A = 2(${SSD.toFixed(2)}) - ${sqrtTerm.toFixed(2)} / ${A.toFixed(2)}`;
      lCitation = "Eq. 3.17 (or Eq. 3.19 for H₁=3.5, H₂=2.0)";
    }
  } else {
    // Sag vertical curve (Mannering & Washburn Eq. 3.22 & 3.23)
    const beta_rad = (beta_deg * Math.PI) / 180;
    const tanBeta = Math.tan(beta_rad);
    const denomLess = 2 * (H_head + SSD * tanBeta);
    const L_less = (A * SSD * SSD) / denomLess;
    if (SSD <= L_less) {
      L_min = L_less;
      ssdRegime = "SSD ≤ L";
      lFormula = `A·S² / [2(H + S·tanβ)] = (${A.toFixed(2)} × ${SSD.toFixed(2)}²) / [2(${H_head} + ${SSD.toFixed(2)}·tan(${beta_deg}°))]`;
      lCitation = "Eq. 3.22 (or Eq. 3.24 for H=2.0, β=1°)";
    } else {
      L_min = 2 * SSD - (2 * (H_head + SSD * tanBeta)) / A;
      ssdRegime = "SSD > L";
      lFormula = `2S - [2(H + S·tanβ)] / A = 2(${SSD.toFixed(2)}) - [2(${H_head} + ${SSD.toFixed(2)}·tan(${beta_deg}°))] / ${A.toFixed(2)}`;
      lCitation = "Eq. 3.23 (or Eq. 3.25 for H=2.0, β=1°)";
    }
  }

  const L = lMode === "custom" ? customL : L_min;
  if (lMode === "custom" && customL < L_min) {
    warnings.push(`Specified curve length L = ${customL.toFixed(2)} ft is less than minimum required L_min = ${L_min.toFixed(2)} ft for stopping sight distance.`);
  }

  const K = L / A; // Rate of vertical curvature (ft per % change in grade)

  // PVC and PVT Stations & Elevations (Mannering & Washburn Section 3.2)
  const pvcSta = pviSta - L / 2;
  const pvtSta = pviSta + L / 2;
  const pvcElev = pviElev - (g1 / 100) * (L / 2);
  const pvtElev = pviElev + (g2 / 100) * (L / 2);

  // Parabolic curve equation: y(x) = a_coeff * x^2 + b_coeff * x + c_coeff
  // where x is distance from PVC in stations (100-ft units) OR in feet:
  // Using x in feet: y(x) = pvcElev + (g1/100)*x + ((g2 - g1)/(200*L))*x^2
  const a_ft = (g2 - g1) / (200 * L);
  const b_ft = g1 / 100;
  const c_ft = pvcElev;

  // High or Low Point (Turning point where dy/dx = 0)
  // x_hl = -b_ft / (2 * a_ft) = (-g1 * L) / (g2 - g1)
  let hlStaText = "";
  let hlElevText = "";
  let hlFormulaText = "";

  if ((g1 > 0 && g2 < 0) || (g1 < 0 && g2 > 0)) {
    const x_hl = (-g1 * L) / (g2 - g1); // distance from PVC in ft
    const hlSta = pvcSta + x_hl;
    const hlElev = a_ft * x_hl * x_hl + b_ft * x_hl + c_ft;
    const extremeLabel = isCrest ? "High Point" : "Low Point";
    hlFormulaText = `x_hl = -g₁·L / (g₂ - g₁) = -(${g1})(${L.toFixed(2)}) / (${g2} - ${g1}) = ${x_hl.toFixed(2)} ft from PVC`;
    hlStaText = `${extremeLabel} at Sta ${formatStation(hlSta)} (${hlSta.toFixed(2)} ft)`;
    hlElevText = `${hlElev.toFixed(2)} ft`;
  } else {
    hlFormulaText = `x_hl = -g₁·L / (g₂ - g₁) falls outside [0, L] because g₁ and g₂ have the same sign`;
    hlStaText = "No local high/low point inside curve (monotonic grade)";
    hlElevText = `Min/Max at ends: PVC (${pvcElev.toFixed(2)} ft) & PVT (${pvtElev.toFixed(2)} ft)`;
    warnings.push("Initial and final grades have the same sign; therefore, there is no local crest peak or sag low point within the curve limits.");
  }

  // Elevation at User-Specified Target Station
  const x_eval = evalSta - pvcSta;
  if (x_eval < 0 || x_eval > L) {
    warnings.push(`Target station ${formatStation(evalSta)} lies outside the vertical curve limits (PVC ${formatStation(pvcSta)} to PVT ${formatStation(pvtSta)}). Parabolic equation is only valid within the curve.`);
  }
  const evalElev = a_ft * x_eval * x_eval + b_ft * x_eval + c_ft;

  renderAlerts("vert-alerts", errors, warnings);

  const ssdRows = [
    {
      name: "Curve Classification & Grade Change (A)",
      formula: `|g₂ - g₁| = |${g2}% - (${g1}%)|`,
      value: `${A.toFixed(2)}% (${curveType})`,
      source: "Eq. 3.11"
    },
    {
      name: "Reaction Distance (d_r)",
      formula: `V × t_r = ${ssdRes.V_fps.toFixed(2)} ft/s × ${tr} s`,
      value: `${ssdRes.dr.toFixed(2)} ft`,
      source: "Eq. 3.1"
    },
    {
      name: "Braking Distance on Level Grade (d_b)",
      formula: `V² / [2g(a/g)] = ${ssdRes.V_fps.toFixed(2)}² / [64.4(${(a / 32.2).toFixed(3)})]`,
      value: `${ssdRes.db.toFixed(2)} ft`,
      source: "Eq. 3.2 (G = 0)"
    },
    {
      name: "Required Stopping Sight Distance (SSD)",
      formula: `d_r + d_b = ${ssdRes.dr.toFixed(2)} + ${ssdRes.db.toFixed(2)}`,
      value: `${SSD.toFixed(2)} ft`,
      source: "Eq. 3.3"
    },
    {
      name: `Minimum Curve Length (L_min) [${ssdRegime}]`,
      formula: lFormula,
      value: `${L_min.toFixed(2)} ft`,
      source: lCitation
    },
    {
      name: "Selected Design Length (L) & K-Value",
      formula: `K = L / A = ${L.toFixed(2)} / ${A.toFixed(2)}`,
      value: `L = ${L.toFixed(2)} ft (K = ${K.toFixed(2)} ft/%)`,
      source: "Eq. 3.20"
    }
  ];

  const elevRows = [
    {
      name: "PVC Station (Point of Vertical Curvature)",
      formula: `PVI Station - L/2 = ${formatStation(pviSta)} - ${(L / 2).toFixed(2)} ft`,
      value: `${formatStation(pvcSta)} (${pvcSta.toFixed(2)} ft)`,
      source: "Section 3.2.1"
    },
    {
      name: "PVT Station (Point of Vertical Tangency)",
      formula: `PVI Station + L/2 = ${formatStation(pviSta)} + ${(L / 2).toFixed(2)} ft`,
      value: `${formatStation(pvtSta)} (${pvtSta.toFixed(2)} ft)`,
      source: "Section 3.2.1"
    },
    {
      name: "PVC Elevation",
      formula: `PVI Elev - (g₁/100)(L/2) = ${pviElev.toFixed(2)} - (${g1}/100)(${(L / 2).toFixed(2)})`,
      value: `${pvcElev.toFixed(2)} ft`,
      source: "Section 3.2.1"
    },
    {
      name: "PVT Elevation",
      formula: `PVI Elev + (g₂/100)(L/2) = ${pviElev.toFixed(2)} + (${g2}/100)(${(L / 2).toFixed(2)})`,
      value: `${pvtElev.toFixed(2)} ft`,
      source: "Section 3.2.1"
    },
    {
      name: "Parabolic Constants (x in ft from PVC)",
      formula: `y(x) = a·x² + b·x + c; a = (g₂ - g₁)/(200L)`,
      value: `a = ${a_ft.toExponential(4)}, b = ${b_ft.toFixed(4)}, c = ${c_ft.toFixed(2)}`,
      source: "Eq. 3.7 - 3.10"
    },
    {
      name: "High / Low Point Location",
      formula: hlFormulaText,
      value: hlStaText,
      source: "Eq. 3.12 - 3.13"
    },
    {
      name: "High / Low Point Elevation",
      formula: "Evaluated y(x_hl) at turning point",
      value: hlElevText,
      source: "Eq. 3.7"
    },
    {
      name: `Elevation at Target Station ${formatStation(evalSta)}`,
      formula: `x = ${x_eval.toFixed(2)} ft from PVC → y(${x_eval.toFixed(2)})`,
      value: `${evalElev.toFixed(2)} ft`,
      source: "Eq. 3.7"
    }
  ];

  document.getElementById("vert-results").innerHTML = `
    <h3 class="section-heading">1. Stopping Sight Distance &amp; Minimum Curve Length</h3>
    ${buildTableHTML(ssdRows)}
    <h3 class="section-heading">2. Curve Stations, Elevations &amp; High/Low Point</h3>
    ${buildTableHTML(elevRows)}
  `;
});

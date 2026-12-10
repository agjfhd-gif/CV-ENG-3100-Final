# CE 3100 Engineering Design Suite

An interactive, client-side web application for Transportation & Highway Engineering calculations built with vanilla HTML, CSS, and JavaScript (zero external dependencies—ready for GitHub Pages).

## Modules Included

1. **Module 1: Horizontal Curves**
   - Forward design from design speed $V$ (AASHTO Table 3.5 $R_v$ lookup or equilibrium formula)
   - Reverse-solving max safe speed $V$ from known radius $R$ or tangent $T$
   - Curve geometry ($D, T, L, LC, M, E$), stationing ($PC, PI, PT$), and lateral sight clearance ($M_s$) for both $SSD \le L$ and $SSD > L$

2. **Module 2: Vertical Curves**
   - AASHTO Tables 3.2/3.3 $K$-value design, SSD formula design (including grade-adjusted & two-way governing downgrades), known curve length $L$, and reverse-solving $L$ & $V$ from field tangent offset $(x, Y)$
   - Flexible reference station/elevation anchoring from **PVI**, **PVC**, or **PVT**

3. **Module 3: Pavement Design (AASHTO 1993)**
   - **Design ESALs from Axle Counts ($W_{18}$):** Single, tandem, and tridem axle load equivalency (4th-power law or custom LEF), directional ($D_D$) and lane ($D_L$) distribution, and compound traffic growth factor ($G_f$)
   - **Structural Number ($SN$) from Layers:** Layer coefficients ($a_i$), thicknesses ($D_i$), drainage coefficients ($m_i$), and target $SN_{\text{req}}$ adequacy check
   - **Flexible Pavement Solver:** Solves either allowable ESALs ($W_{18}$) & design life in years, or reliability $R(\%)$ & $Z_R$
   - **Rigid Pavement Solver:** Iteratively solves the AASHTO 1993 JPCP/JRCP equation for concrete slab thickness $D$
   - Includes dynamic SVG engineering cross-sections and performance diagrams exclusively inside the Pavement Design module

## Deploying to GitHub Pages

1. Push `index.html`, `styles.css`, `app.js`, and `README.md` to the root of your GitHub repository.
2. Go to **Settings &rarr; Pages**, select the `main` branch and `/ (root)` folder, and click **Save**.

# CE 3100 Transportation Engineering Solver

A static web application (HTML/CSS/JS) covering three core CE 3100 modules with step-by-step equation substitution, AASHTO lookup tables, and dynamic SVG diagrams:

1. **Module 1: Horizontal Curves**
   - Forward design from Design Speed ($V$) via AASHTO Table 3.5 or $R_v = \frac{V^2}{15(e + f_s)}$
   - Reverse-solving maximum safe speed from known Radius ($R$) or Tangent ($T$)
   - Stationing ($PC, PI, PT$), curve elements ($D, T, L, LC, M, E$), and lateral sight clearance ($M_s$) for both $SSD \le L$ and $SSD > L$

2. **Module 2: Vertical Curves**
   - Minimum curve length ($L_m$) from AASHTO Tables 3.2/3.3 ($L = K \cdot A$) or SSD equations ($SSD < L$ and $SSD > L$)
   - Automatic two-way governing downgrade check ($G_{\text{gov}} = -\max(|G_1|, |G_2|)$)
   - Flexible starting reference point (**PVI**, **PVC**, or **PVT**), high/low turning point calculation, and reverse-solving $L$ & design speed from field offset ($Y$ at $x$)

3. **Module 3: Pavement Design (AASHTO 1993)**
   - **Design ESALs ($W_{18}$):** Axle-by-axle load counts with automatic 4th-power LEFs (Single 18k, Tandem 33k, Tridem 48k) or AADT/truck-factor method, directional/lane factors ($D_D, D_L$), and compound growth factor ($G_f$)
   - **Flexible Pavement Design:** Layer-by-layer Structural Number ($SN = \sum a_i D_i m_i$), required $SN_{\text{req}}$, allowable ESALs, estimated design life (years), and achieved reliability ($R\%$)
   - **Rigid Pavement (JPCP) Design:** Iterative AASHTO 1993 rigid slab thickness solver ($D$), constructible rounding ($0.5\text{ in}$ / $1.0\text{ in}$), and radius of relative stiffness ($\ell$)

## Deploying to GitHub Pages

1. Create a new repository on GitHub (e.g., `ce3100-transportation-solver`).
2. Upload `index.html`, `styles.css`, `app.js`, and `README.md` to the root of the `main` branch.
3. In the repository, go to **Settings $\rightarrow$ Pages**, select **Deploy from a branch** (`main` / `/ (root)`), and click **Save**.

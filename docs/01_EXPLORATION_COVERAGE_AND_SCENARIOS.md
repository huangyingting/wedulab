# WeduLab (教学工具集) — Exploration Coverage, Reverse Engineering & Scenario Report

## 1. Executive Summary

Using Playwright headless Chromium automation and network/bundle inspection, we systematically explored `https://wedulab.com/` (**WeduLab · 教学工具集 — 交互式教学实验平台**), captured **45 high-resolution screenshots** across desktop (`1440×900`), tablet (`768×1024`), and mobile (`390×844`) viewports, exercised interactive scenarios and edge/error states, and reverse-engineered all **592 static assets** (`83` JavaScript ES module bundles & Web Workers, `37` CSS stylesheets, `29` binary 3D `.glb` models, `129` `.webp`/`.png`/`.jpg`/`.hdr` PBR & DEM textures, `1` `.bin` binary climate grid, and `313` `.woff2`/`.woff`/`.ttf` KaTeX/UI fonts).

---

## 2. Route & Page Exploration Coverage

| # | Route | View / Module | Auth Level (Original) | Auth Level (Clone) | Viewport Coverage | Screenshot Artifact |
|---|-------|---------------|-----------------------|--------------------|-------------------|---------------------|
| 1 | `/` | Home Catalog, Hero, Subject Filters (10 subjects), Changelog Modal, Social QR Section, Feedback Trigger, Language Switcher (7 locales) | Public | Public + Authenticated Workspace Banner | `1440×900`, `768×1024`, `390×844` | `screenshots/01-home-desktop.png`, `02-home-expanded-all-34-labs.png`, `03-home-filter-physics.png`, `06-home-en-locale.png`, `07-home-mobile-390x844.png`, `08-home-tablet-768x1024.png` |
| 2 | `/labs/[slug]` (34 routes) | 34 Interactive 3D/2D Virtual Labs across Physics (8), Geography (5), Biology (6), Chemistry (7), Mathematics (6), History (2) | Public | Public + Optional Authenticated Lab Notes & Scenario Snapshots | `1440×900`, `390×844` | `screenshots/labs/01-volt.png` .. `screenshots/labs/34-atlas.png` |
| 3 | `/admin/analytics` | Traffic Analytics & Feedback Inbox Dashboard (PV/UV trends, 24h/weekday charts, top pages, 10 distribution panels, IP table, feedback list) | Password Session (`/api/v1/analytics/session`) | NextAuth `ADMIN` RBAC Role + Legacy Session API Compatibility | `1440×900` | `screenshots/09-admin-analytics-login.png`, `10-admin-analytics-error-state.png` |
| 4 | `/index.html`, `/volt-lab.html`, `/contour-lab.html`, `/atmos-lab.html`, `/earth-lab.html` | Legacy HTML Path Redirects | Public | Public Redirects to `/`, `/labs/volt`, `/labs/contour`, `/labs/atmos`, `/labs/earth` | `1440×900` | Verified via router map (`gm`) |
| 5 | `/labs/does-not-exist` | 404 / Non-existent Route Status Boundary (`.wl-status`) | Public | Public | `1440×900` | `screenshots/11-error-404-not-found.png` |

---

## 3. Reverse-Engineered Inventory of All 34 Interactive Labs

All 34 live labs (plus the 35th upcoming placeholder card `sci-space` / `StarObserve`) are cataloged below with their exact entry JS bundle, chunk count, 3D `.glb` models, textures/HDR maps, binary datasets, canvases, and interactive controls discovered during Playwright exploration:

### 3.1 Physics (物理 · 8 Labs)

| # | Route | Name (ZH / EN) | Entry Bundle | Chunks | 3D GLB | Textures / HDR | Canvases | Controls / Buttons | Key Capabilities & Scenarios | Screenshot |
|---|-------|----------------|--------------|--------|--------|----------------|----------|--------------------|------------------------------|------------|
| 01 | `/labs/volt` | 电学实验室 / VoltLab | `Page-CCOZf-gp.js` (193.4 KB) | 5 | 0 | 0 | 37 | 30 buttons, 14 inputs | Drag-and-drop circuit building (DC power, switches, resistors, bulbs, rheostats, capacitors, motors, fuses, voltmeters, ammeters, ohmmeters), real-time nodal solver, guided experiment presets, short-circuit & thermal fuse protection | `screenshots/labs/01-volt.png` |
| 02 | `/labs/motion` | 力学与运动 / MotionLab | `Page-VqNMCRya.js` (96.6 KB) + `court-BMCCvysm.js` | 13 | 0 | 46 PBR/HDR | 1 | 33 buttons, 4 inputs | 3D sports & mechanics arena: projectile motion, inclined planes, friction, elastic/inelastic collisions, circular motion, force vector decomposition, real-time kinematic graphs | `screenshots/labs/02-motion.png` |
| 03 | `/labs/machine` | 简单机械 / MachineLab | `Page-DyMs-Cnq.js` (95.5 KB) | 9 | 0 | 46 PBR/HDR | 1 | 37 buttons, 2 inputs | 3D levers, fixed/movable pulley blocks, gear trains, inclined planes, torque balance, mechanical advantage & work efficiency simulation | `screenshots/labs/03-machine.png` |
| 04 | `/labs/float` | 浮力与压强 / FloatLab | `Page-DeOlOdd7.js` (60.8 KB) + `seaWorld-B-M7yRy3.js` + `harborWorld-Dl32MA4J.js` | 13 | 17 GLB (`vessel-C4LcCjah.js`) | 72 PBR + 2 HDR (`sky_harbor`) | 1 | 34 buttons, 2 inputs | Dual 3D worlds (Lab Tank + Harbor Container Ship): Archimedes' principle, spring dynamometer immersion, U-tube manometer, Torricelli barometer, cargo loading & Plimsoll waterline | `screenshots/labs/04-float.png` |
| 05 | `/labs/rocket` | 卫星与发射 / RocketLab | `Page-B2lJL2br.js` (480.3 KB) | 9 | 12 GLB | 39 DEM/Earth/PBR | 1 | 40 buttons, 3 inputs | Full 3D Jiuquan & Dongfeng launch complexes, multi-stage rocket ascent, gravity turn, LEO/MEO/GEO/GTO orbital insertion, Hohmann transfers, telemetry HUD | `screenshots/labs/05-rocket.png` |
| 06 | `/labs/optics` | 几何光学 / OpticsLab | `Page-Dg6HGeQC.js` (105.4 KB) | 9 | 0 | 0 | 2 | 28 buttons, 5 inputs | Ray tracing optical bench: plane/concave/convex mirrors, converging/diverging lenses, Snell's law refraction, total internal reflection, prism dispersion, human eye myopia/hyperopia correction | `screenshots/labs/06-optics.png` |
| 07 | `/labs/waves` | 波与声学 / WaveLab | `Page-Byij-sEw.js` (71.0 KB) | 9 | 0 | 0 | 2 | 33 buttons, 5 inputs | Transverse & longitudinal waves, superposition, standing waves on strings, double-slit interference, diffraction, Doppler effect, WebAudio acoustic synthesizer & oscilloscope | `screenshots/labs/07-waves.png` |
| 08 | `/labs/fields` | 电磁场与感应 / FieldLab | `Page-Dy1mvLMA.js` (141.1 KB) + `field.worker-DHOaPODl.js` | 10 | 0 | 0 | 2 | 34 buttons, 4 inputs | Web Worker accelerated 3D/2D field solver: point charges, dipoles, bar magnets, Oersted wire, solenoids, Lorentz force cyclotron, Faraday electromagnetic induction & AC generator | `screenshots/labs/08-fields.png` |

### 3.2 Geography (地理 · 5 Labs)

| # | Route | Name (ZH / EN) | Entry Bundle | Chunks | 3D GLB | Textures / Binary | Canvases | Controls / Buttons | Key Capabilities & Scenarios | Screenshot |
|---|-------|----------------|--------------|--------|--------|-------------------|----------|--------------------|------------------------------|------------|
| 09 | `/labs/contour` | 等高线地形 / Contour 3D | `Page-B5hhsjVV.js` (69.7 KB) | 4 | 0 | Procedural DEM | 3 | 36 buttons, 3 inputs | Linked 2D contour map & 3D terrain mesh: peaks, ridges, valleys, saddles, cliffs, basins, interactive elevation cross-section profiler, flood water level slider | `screenshots/labs/09-contour.png` |
| 10 | `/labs/atmos` | 大气环流与季风 / AtmosFlow | `Page-C4mCNnfJ.js` (66.0 KB) | 6 | 0 | 6 Earth maps + `climate-Dn10DvAr.bin` | 2 | 30 buttons, 3 inputs | 3D global Hadley/Ferrel/Polar cells, Coriolis deflection, seasonal pressure belts, Asian monsoon wind vectors, sea/land breeze thermal circulation | `screenshots/labs/10-atmos.png` |
| 11 | `/labs/earth` | 地球运动与昼夜四季 / EarthMotion | `Page-hLcwwmFs.js` (60.6 KB) | 6 | 0 | 6 Earth/Cloud/Night maps | 4 | 27 buttons, 3 inputs | Obliquity of the ecliptic (`23°26'`), terminator line, subsolar point migration, solstices/equinoxes, solar altitude & day-length calculator at arbitrary latitude | `screenshots/labs/11-earth.png` |
| 12 | `/labs/drift` | 板块构造与海陆变迁 / TerraDrift | `Page-B5ywNY1d.js` (202.7 KB) + `land-50m-fTrrQOwI.js` | 7 | 0 | Paleo-continent vector/raster | 3 | 25 buttons, 2 inputs | Paleo-continental drift timeline (Pangaea to present), 3D cross-sections of divergent rifts, subduction zones, island arcs, trenches, and continental collision fold mountains | `screenshots/labs/12-drift.png` |
| 13 | `/labs/water` | 水循环与河谷地貌 / WaterCycle | `Page-Cp5YDYOL.js` (146.2 KB) | 7 | 0 | Procedural terrain/water | 1 | 38 buttons, 3 inputs | 3D hydrological cycle (evaporation, transpiration, advection, precipitation, infiltration, runoff) and fluvial geomorphology (V-valleys, alluvial fans, meanders, oxbow lakes, deltas) | `screenshots/labs/13-water.png` |

### 3.3 Biology (生物 · 6 Labs)

| # | Route | Name (ZH / EN) | Entry Bundle | Chunks | Canvases | Controls / Buttons | Key Capabilities & Scenarios | Screenshot |
|---|-------|----------------|--------------|--------|----------|--------------------|------------------------------|------------|
| 14 | `/labs/cell` | 细胞结构 3D / CellLab | `Page-DyP6Ndsv.js` (223.0 KB) | 4 | 2 | 32 buttons, 2 inputs | Explorable 3D animal, plant, and bacterial cells; cutaway cross-sections and organelle inspection (nucleus, mitochondria, chloroplast, ER, Golgi, ribosomes, cell wall/membrane) | `screenshots/labs/14-cell.png` |
| 15 | `/labs/micro` | 虚拟显微镜 / MicroLab | `Page-DOH3Ehsl.js` (320.9 KB) | 6 | 3 | 40 buttons, 4 inputs | 3D optical microscope: revolving nosepiece (`4×`, `10×`, `40×`, `100×`), coarse/fine focus knobs, diaphragm condenser, stage translation, and dual-viewport specimen slide inspection (onion epidermis, blood smear, mitosis, stomata, paramecium) | `screenshots/labs/15-micro.png` |
| 16 | `/labs/pea` | 孟德尔豌豆杂交实验 / PeaLab | `Page-D-WJP1zN.js` (117.2 KB) | 6 | 1 | 37 buttons, 6 inputs | Monohybrid & dihybrid crosses, F1/F2 selfing and test-crosses, interactive Punnett squares, stochastic pollination trials, phenotype/genotype ratio histograms | `screenshots/labs/16-pea.png` |
| 17 | `/labs/atp` | 光合作用与细胞呼吸 / ATPLab | `Page-C0flLY0O.js` (82.3 KB) | 12 | 2 | 23 buttons, 5 inputs | Light reactions (thylakoid electron transport, ATP synthase), Calvin cycle, glycolysis, Krebs cycle, oxidative phosphorylation, and environmental factor curves (light intensity, CO₂, temperature) | `screenshots/labs/17-atp.png` |
| 18 | `/labs/dna` | 基因表达 · 中心法则 / DNALab | `Page-B3emj1UB.js` (61.8 KB) | 10 | 2 | 24 buttons, 5 inputs | 3D semi-conservative DNA replication (helicase, polymerase, Okazaki fragments), RNA transcription, ribosome mRNA translation, tRNA anticodon base-pairing, and point/frameshift mutations | `screenshots/labs/18-dna.png` |
| 19 | `/labs/immune` | 免疫防线与疫苗反应 / ImmuneLab | `Page-C6JlhfJ9.js` (88.8 KB) | 8 | 2 | 28 buttons, 2 inputs | Three lines of immune defense: macrophage phagocytosis, antigen presentation, helper/cytotoxic T cells, B cell plasma differentiation, antibody neutralization, and primary vs secondary memory response after vaccination | `screenshots/labs/19-immune.png` |

### 3.4 Chemistry (化学 · 7 Labs)

| # | Route | Name (ZH / EN) | Entry Bundle | Chunks | Canvases | Controls / Buttons | Key Capabilities & Scenarios | Screenshot |
|---|-------|----------------|--------------|--------|----------|--------------------|------------------------------|------------|
| 20 | `/labs/periodic` | 元素周期表与原子结构 / PeriodicLab | `Page-C-RhUBea.js` (85.9 KB) | 5 | 1 | 28 buttons, 3 inputs | All 118 elements: interactive periodic trends (atomic radius, electronegativity, ionization energy), 3D Bohr shell & electron cloud views, aufbau configuration, physical/chemical properties | `screenshots/labs/20-periodic.png` |
| 21 | `/labs/gas` | 气体制取与检验 / GasLab | `Page-BvFiAqZf.js` (66.9 KB) | 8 | 2 | 24 buttons, 3 inputs | 3D chemical glassware bench: preparation, purification, collection (upward/downward air displacement, water displacement), and splint/limewater testing for O₂, CO₂, H₂, Cl₂, NH₃ | `screenshots/labs/21-gas.png` |
| 22 | `/labs/analysis` | 滴定与溶液配制 / AnalytLab | `Page-f3q7fOfj.js` (121.1 KB) | 8 | 1 | 39 buttons, 5 inputs | Volumetric flask solution preparation & acid-base titration: burette stopcock control, phenolphthalein/methyl orange color transitions, pH titration curves, equivalence point detection | `screenshots/labs/22-analysis.png` |
| 23 | `/labs/mechanism` | 有机反应机理 3D / Mechanism | `Page-D8WmRqxZ.js` (57.4 KB) | 4 | 2 | 33 buttons, 3 inputs | Step-by-step 3D reaction coordinates: SN1, SN2 Walden inversion, E1/E2 elimination, electrophilic addition to alkenes, nucleophilic acyl substitution, transition state energy profiles | `screenshots/labs/23-mechanism.png` |
| 24 | `/labs/vsepr` | 分子构型与晶体结构 / MoleCraft | `Page-B6HAECD1.js` (48.4 KB) | 4 | 1 | 40 buttons, 2 inputs | 3D VSEPR molecular geometry (linear, trigonal planar, tetrahedral, trigonal bipyramidal, octahedral), lone pair repulsion, bond angles, polarity dipoles, and unit cell crystal lattices (NaCl, CsCl, diamond, graphite, FCC/BCC) | `screenshots/labs/24-vsepr.png` |
| 25 | `/labs/orbital` | 原子轨道与杂化 / OrbitalLab | `Page-Z6k32NzP.js` (51.2 KB) | 5 | 4 | 26 buttons, 2 inputs | Quantum probability density clouds ($1s..4f$), nodal surfaces, wave function phase signs, $sp, sp^2, sp^3, sp^3d, sp^3d^2$ hybridization, and $\sigma / \pi$ molecular orbital bonding | `screenshots/labs/25-orbital.png` |
| 26 | `/labs/reaction` | 微观化学反应 / ReactionLab | `Page-CsLARKlh.js` (38.5 KB) | 4 | 2 | 19 buttons, 2 inputs | Sub-microscopic bond breaking & formation animations, collision theory, activation energy barrier, catalyst pathways, and ionic precipitation/redox electron transfer | `screenshots/labs/26-reaction.png` |

### 3.5 Mathematics (数学 · 6 Labs)

| # | Route | Name (ZH / EN) | Entry Bundle | Chunks | Canvases | Controls / Buttons | Key Capabilities & Scenarios | Screenshot |
|---|-------|----------------|--------------|--------|----------|--------------------|------------------------------|------------|
| 27 | `/labs/geo` | 立体几何与截面 / GeoSpace | `Page-DixUQEXA.js` (99.9 KB) | 8 | 3 | 33 buttons, 4 inputs | 3D polyhedra, cylinders, cones, spheres; arbitrary plane slicing with synchronized 2D true-shape cross-section view; polyhedral net unfolding & Dandelin spheres | `screenshots/labs/27-geo.png` |
| 28 | `/labs/conic` | 圆锥曲线探索 / ConicLab | `Page-DvRvYYIn.js` (38.3 KB) | 7 | 3 | 26 buttons, 5 inputs | 3D double-cone intersection + 2D analytic plane: ellipse, hyperbola, parabola focus-directrix definitions, eccentricity slider, optical reflection properties, focal chords | `screenshots/labs/28-conic.png` |
| 29 | `/labs/func` | 函数图像与变换 / FuncLab | `Page-CdYRAv98.js` (32.3 KB) | 6 | 1 | 33 buttons, 6 inputs | Interactive graphing calculator: trigonometric ($A\sin(\omega x + \varphi)$), exponential, logarithmic, power/polynomial functions, parameter sliders, tangent lines, derivatives, Riemann sums | `screenshots/labs/29-func.png` |
| 30 | `/labs/construct` | 尺规作图与几何变换 / ConstructLab | `Page-CenNgypX.js` (30.5 KB) | 7 | 1 | 33 buttons, 2 inputs | Virtual compass & straightedge step-by-step constructions (perpendicular bisector, angle bisector, inscribed/circumscribed circles, regular polygons) and rigid transformations | `screenshots/labs/30-construct.png` |
| 31 | `/labs/pythagoras` | 勾股定理与面积割补 / PythagoLab | `Page-D029-tq0.js` (28.3 KB) | 7 | 1 | 23 buttons, 2 inputs | Animated geometric dissection proofs of $a^2 + b^2 = c^2$: Zhao Shuang弦图, Euclid's windmill proof, Bhaskara's proof, Garfield's trapezoid, and interactive area rearrangement | `screenshots/labs/31-pythagoras.png` |
| 32 | `/labs/wonder` | 数学之美 · 经典曲线 / WonderLab | `Page-DPt5YFcU.js` (30.8 KB) | 7 | 3 | 23 buttons, 3 inputs | Parametric & polar gallery: cycloid & brachistochrone race, epicycloids/hypocycloids, Lissajous figures, Fourier series square/sawtooth synthesis, golden spiral, Mandelbrot/Julia fractals | `screenshots/labs/32-wonder.png` |

### 3.6 History (历史 · 2 Labs)

| # | Route | Name (ZH / EN) | Entry Bundle | Chunks | Textures | Canvases | Controls / Buttons | Key Capabilities & Scenarios | Screenshot |
|---|-------|----------------|--------------|--------|----------|----------|--------------------|------------------------------|------------|
| 33 | `/labs/war` | 历史战争沙盘 / WarTable | `Page-mUWqObpt.js` (193.3 KB) + `land-50m-fTrrQOwI.js` | 7 | 18 Battle DEM/Relief maps (`cannae`, `redcliffs`, `changping`, `guandu`, `waterloo`, etc.) | 1 | 27 buttons, 3 inputs | 3D terrain tactical sandtable: step-by-step troop movements, flanking maneuvers, supply lines, and chronological phases for famous battles (Changping, Guandu, Red Cliffs, Fei River, Cannae, Waterloo) | `screenshots/labs/33-war.png` |
| 34 | `/labs/atlas` | 中外历史时空图 / HistoryAtlas | `Page-D45oeFyS.js` (360.3 KB) | 6 | 1 (`dem-B-4xuj-v.webp`) | 1 | 36 buttons, 3 inputs | Synchronized Chinese & World history timeline + geospatial map: dynastic territories, capitals, Silk Road & Zheng He maritime routes, Age of Discovery, and cross-civilization comparison | `screenshots/labs/34-atlas.png` |

---

## 4. Scenarios & Edge/Error States Exercised

1. **Scenario 1 — Catalog Progressive Disclosure & Subject Filtering (`/`)**:
   - Initially displays 9 featured lab cards with a `展开其余 26 款工具 (共 35 款)` ("Expand remaining 26 tools, 35 total") button.
   - Clicking the expand button reveals all 34 live interactive labs + 1 upcoming `StarObserve` (`敬请期待`) card.
   - Clicking subject filter chips (`全部 35`, `物理 8`, `地理 5`, `生物 6`, `化学 7`, `数学 6`, `历史 2`) dynamically filters the grid and auto-expands matching items.
2. **Scenario 2 — Multi-Locale Switching (7 Languages)**:
   - Tested switching via `.lang-trigger` dropdown and `?lang=` query parameter (`zh-CN`, `zh-Hant`, `ja`, `ko`, `tr`, `es`, `en`).
   - Verified `localStorage["wedulab:locale"]` persistence, `document.documentElement.lang` updates, and localized SEO `<title>` / `<meta>` updates.
3. **Scenario 3 — Changelog Dialog (`v2026.02.27` – `v2026.04.14`)**:
   - Clicking `.changelog-open` opens the modal listing 13 release milestones from 2026-02-27 through 2026-04-14; pressing `Escape` or `.changelog-close` closes it cleanly.
4. **Scenario 4 — Feedback Modal Validation & Rate-Limit Edge Case**:
   - Submitting `< 5` characters triggers client-side validation error `.feedback-error[role="alert"]`: `"请至少填写 5 个字的问题描述。"`.
   - Submitting valid feedback (`POST /api/v1/feedback`) returns `{ id: <integer> }` and displays confirmation status with the feedback ID.
   - HTTP `429` returns localized rate-limit alert `"提交过于频繁，请稍后重试。"`.
5. **Scenario 5 — Admin Analytics Authentication & Error Handling (`/admin/analytics`)**:
   - Unauthenticated access to `/admin/analytics` renders the password gate (`#admin-password`).
   - Submitting an invalid password (`POST /api/v1/analytics/session` -> `401`) renders `.analytics-alert` error state (`"密码错误，请重新输入。"`).
6. **Scenario 6 — Unknown Lab Route 404 State (`/labs/does-not-exist`)**:
   - Navigating to an unknown route renders `.wl-status` (`404` / `"未找到对应页面"` / `"返回工具目录"` link back to `/`).
7. **Scenario 7 — Responsive Viewports (`390×844` Mobile, `768×1024` Tablet, `1440×900` Desktop)**:
   - Verified responsive CSS media queries across Home catalog cards, filter chips, and lab control drawers.

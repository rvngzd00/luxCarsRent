# Design system / implementation contract
Source of truth: `05_WEBSITE_BASE/src/styles/main.css`.
| Token | Value | Role |
|---|---|---|
| Obsidian | #101214 | Page canvas |
| Graphite | #181c1e | Surfaces |
| Warm ivory | #f2f0e9 | Primary text |
| Fog | #a6adb0 | Secondary text |
| Platinum | #d1c5ae | Main action, selection, chapter line |
| Line | #ffffff22 | Quiet boundaries |

Typography: system Arial/Helvetica sans for a dependency-free multilingual base. Hero clamp(48px,7vw,114px) desktop; compact responsive clamp on mobile. Heading tracking −0.055em; compact uppercase tracking .18em for chapter labels. No unlicensed font files; if replacing, choose one approved Latin Extended + Cyrillic family and self-host only with license. Suggested design review: Manrope or Inter via approved OFL source; not bundled.

Spacing: fluid gutter 20–96px; section block spacing 62–118px desktop and 55px mobile. Grid: 1520px max, showroom 0.62:1.8:0.9 columns, direct model rail, main stage and details. Mobile stack with horizontally scrollable model rail. Rectangular primary/outline buttons minimum 48px; focused interactive controls visible. Inputs full-width, explicit labels and no fake submitted state. Use dark native dates, wrap form at narrow widths. Selected states use platinum; errors use muted salmon #ffb5a5 and textual alert. Modal uses native dialog, Esc and focus restoration. Hotspots use numbers with matching keyboard-accessible controls. Loading future: poster remains until real GLB is ready, no blocking full-screen spinner. Empty: no selected profiles or no match message. Motion: quiet short UI transitions, no perpetual decoration, chapter controlled by scroll, reduced motion static selectable chapters. Photography: dark graphite studio, neutral reflection, consistent angle, source and conceptual labels. 3D: correct meter scale, smooth body surfaces, metal/clearcoat, realistic roughness, glass, separate door pivot; no fake depth. Retain generated art only as labeled concept.

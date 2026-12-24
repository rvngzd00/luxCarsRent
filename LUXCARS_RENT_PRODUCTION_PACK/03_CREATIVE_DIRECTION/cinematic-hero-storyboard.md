# Cinematic hero storyboard
Implemented baseline: `src/components/Hero.jsx` + `src/scenes/car.js`. Arrival uses generated editorial photo; as scroll begins it dissolves to a separately produced geometric 3D concept. This is NOT a seamless exact-vehicle sequence; the mismatch is a release blocker. The camera orbit is real 3D projection on Canvas2D, not WebGL, not a rotating flat photo. The demo door is hinged geometry, not an accurate OEM door/cabin.

| Stage | Progress | Baseline | Commercial final |
|---|---:|---|---|
| Arrival | 0.00 | Photoreal generated plate; heading, skip, showroom CTA | Same actual GLB or aligned first render; vehicle front three-quarter, controlled reflections, complete car |
| Reveal | .25 | Geometry yaw ~1.15 rad, zoom .98 | Camera dolly/orbit showing physical weight and shadow, light sweep across actual panels |
| Details | .50 | Side view yaw 1.55, zoom 1.13 | Detail shot via actual model camera/hotspot; contextual verified specs |
| Invitation | .75 | Door angle 1.04 rad; geometry | Proper separate hinge pivot, collision-free swing, interior visible, CTA |
| Journey | 1.00 | Camera zoom 1.25, open door; inquiry CTA | Camera transitions into authentic cabin or aligned cabin image. No fake cabin currently included. |

Native sticky desktop duration 285vh (verify comfortable); mobile static with chapter buttons; reduced-motion static with selectable chapters. Preserve scroll escape. Final camera must use fixed world scale, interpolation, contact shadows, lighting and coherent framing; never rotate a flat PNG. Prefer real approved GLB with door geometry; otherwise render a consistent 24–60-frame sequence from same asset (or licensed scroll video) and label as cinematic, not live 3D. No repeated animation loops when off-screen. If an exact asset is not available, explicitly show the poster and technical demonstration separately instead of disguising the gap.

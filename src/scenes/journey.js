export const stops = [0, 0.3, 0.49, 0.72, 1]
export const chapter = (p) => [0.16, 0.38, 0.6, 0.8].filter((edge) => p >= edge).length
export const cinematic =
  '(min-width: 760px) and (min-height: 610px) and (prefers-reduced-motion: no-preference)'
export const wrapYaw = (yaw) => Math.atan2(Math.sin(yaw), Math.cos(yaw))
// Camera position, target, vertical view angle for a 2:1 frame, then door angle in radians.
const shots = [
  [0, 5.65, 1.52, 6.3, 0, 0.64, 0, 16.8, 0],
  [0.16, 7.7, 1.43, 4.1, 0, 0.68, 0, 18, 0],
  [0.31, 8.6, 1.4, 0.1, 0, 0.68, 0, 19, 0],
  [0.49, 3.54, 0.9, 2.38, 0.8, 0.55, 1.47, 23, 0],
  [0.6, 7.4, 1.68, -1.7, 0.1, 0.76, 0, 23, 0],
  [0.72, 7.3, 1.77, -2.1, 0.2, 0.72, -0.09, 23, 1.01],
  [0.8, 4, 1.47, -1.44, 0.52, 0.76, 0.01, 26, 1.01],
  [0.91, 1.46, 1.07, -0.32, 0.42, 0.8, 0.16, 51, 1.01],
  [1, 0.29, 1.04, -0.37, 0.3, 0.81, 0.63, 47, 1.01],
]
export function tourPose(progress, aspect, stacked = aspect < 1.16) {
  const p = Math.min(1, Math.max(0, progress))
  const i = shots.findIndex((shot, k) => k > 0 && shot[0] >= p)
  const a = shots[i - 1],
    b = shots[i],
    t = (p - a[0]) / (b[0] - a[0])
  const [x, y, z, tx, ty, tz, fov, door] = a.slice(1).map((v, k) => v + (b[k + 1] - v) * t * t * (3 - 2 * t))
  return {
    position: [x, y, z],
    target: [tx, ty, tz],
    fov:
      (360 / Math.PI) *
      Math.atan(Math.tan((fov * Math.PI) / 360) * Math.max(0.94, (stacked ? 2.1 : 2.89) / aspect)),
    door,
  }
}

export function posterPose(index, count, phase, width, height) {
  const mobile = width < 700
  const angle = phase + (index + 0.35) * 2 * Math.PI / count
  const side = Math.cos(angle)
  const rise = Math.sin(angle)
  // Alternate between the inner and outer turns of a continuous two-lap spiral.
  const depth = Math.cos(angle / 2 - 0.7 + index * Math.PI)
  const z = depth * 185
  // Keep the clear space around the text constant through the camera's perspective.
  const distance = 1 - z / 1000
  const radius = mobile
    ? 0.432 + 0.207 * rise ** 2 + 0.154 * rise ** 4
    : 0.382 + 0.024 * depth + 0.1 * rise ** 2
  const bend = mobile ? 0.18 : 0.19 + 0.16 * Math.max(0, side * rise)
  const lift = rise * ((mobile ? 0.302 : 0.324) + 0.008 * depth + bend * side ** 2)
  const inset = mobile ? 0 : 0.012 * Math.max(0, rise) ** 8
  const size = mobile
    ? Math.min(width * 0.19, height * 0.1, 88) * (0.49 + 0.6 * rise ** 4) * (1 + 0.18 * depth * rise ** 2)
    : Math.min(width * 0.091, height * 0.126, 131) * (0.66 + 0.39 * side ** 4) * (1 + depth * 0.34)
  return {
    x: width * side * radius * distance,
    y: height * (side ** 3 * (mobile ? 0.026 : 0.055) - lift - 0.017 + inset) * distance,
    scale: size * distance / 100,
    z, side, rise, depth,
  }
}

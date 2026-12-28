import { BufferGeometry, Float32BufferAttribute } from 'three'

/** Solar Echo's rounded rectangle, with the landing torus's original radii.
 * Revolve around local Z so the existing tilt and raycasts stay in sync.
 */
export function createSolarBand() {
  const radius = 1.62, halfWidth = .393, halfDepth = .36, bevel = .085
  const segments = 128, arcSteps = 7
  const profile = []
  for (let corner = 0; corner < 4; corner++) {
    const radial = corner === 0 || corner === 3 ? 1 : -1
    const axial = corner < 2 ? 1 : -1
    for (let j = 0; j <= arcSteps; j++) {
      const angle = (corner + j / arcSteps) * Math.PI / 2
      const nr = Math.cos(angle), nz = Math.sin(angle)
      // Exact tangent normals keep the long faces planar between the bevels.
      profile.push({
        r: radius + radial * (halfWidth - bevel) + nr * bevel,
        z: axial * (halfDepth - bevel) + nz * bevel, nr, nz,
      })
    }
  }
  const positions: number[] = [], normals: number[] = [], indices: number[] = []
  const count = profile.length
  for (let i = 0; i < segments; i++) {
    const angle = i * 2 * Math.PI / segments
    const x = Math.cos(angle), y = Math.sin(angle)
    for (let j = 0; j < count; j++) {
      const { r, z, nr, nz } = profile[j]
      positions.push(r * x, r * y, z)
      normals.push(nr * x, nr * y, nz)
      const a = i * count + j, b = ((i + 1) % segments) * count + j
      const next = (j + 1) % count - j
      indices.push(a, b, a + next, b, b + next, a + next)
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3))
  geometry.setIndex(indices)
  return geometry
}

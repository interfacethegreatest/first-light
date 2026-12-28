import { expect, it } from 'vitest'
import { Mesh, OrthographicCamera, Raycaster, SphereGeometry, Vector2, Vector3 } from 'three'
import { createSolarBand } from '../src/landing/solar-band'

it('keeps the circular opening, square shoulders and outward winding across both seams', () => {
  const shape = createSolarBand()
  const points = shape.getAttribute('position'), normals = shape.getAttribute('normal')
  const index = shape.getIndex()!
  const radii = Array.from({ length: points.count }, (_, i) => Math.hypot(points.getX(i), points.getY(i)))
  expect(Math.min(...radii)).toBeCloseTo(1.227, 5)
  expect(Math.max(...radii)).toBeCloseTo(2.013, 5)
  shape.computeBoundingBox()
  expect(shape.boundingBox!.max.z).toBeCloseTo(.36)
  expect(shape.boundingBox!.min.z).toBeCloseTo(-.36)
  expect(index.count / 3).toBeLessThanOrEqual(8192)
  const edges = new Map<string,number>()
  let minDot = 1, flat = 0
  for (let i = 0; i < index.count; i += 3) {
    const ids = [index.getX(i), index.getX(i+1), index.getX(i+2)]
    const [a,b,c] = ids.map(id => new Vector3().fromBufferAttribute(points,id))
    const face = b.sub(a).cross(c.sub(a)).normalize()
    if (Math.abs(face.z) > .99999) flat++
    ids.forEach((id,j) => {
      const next = ids[(j+1)%3]
      const edge = [Math.min(id,next),Math.max(id,next)].join(':')
      edges.set(edge, (edges.get(edge) ?? 0) + 1)
      minDot = Math.min(minDot, face.dot(new Vector3().fromBufferAttribute(normals,id)))
    })
  }
  expect([...edges.values()].every(n => n === 2)).toBe(true)
  expect(minDot).toBeGreaterThan(.99)
  expect(flat).toBe(512)
})

it.each([[375,347],[780,488]])('leaves distinct Sun and glass targets at %i × %i', (w,h) => {
  const aspect = w/h, hh = Math.max(2.25, 2.22/aspect)
  const camera = new OrthographicCamera(-hh*aspect,hh*aspect,hh,-hh,.1,30)
  camera.position.z = 8
  camera.updateMatrixWorld()
  const ring = new Mesh(createSolarBand()), sun = new Mesh(new SphereGeometry(.87,48,32))
  ring.rotation.set(.36,-.57,-.39)
  ring.updateMatrixWorld()
  const ray = new Raycaster()
  function pick(x:number,y:number) {
    ray.setFromCamera(new Vector2(x,y),camera)
    return ray.intersectObjects([ring,sun])[0]?.object
  }
  expect(pick(0,0) === sun).toBe(true)
  for (const sign of [1,-1]) {
    const point = new Vector3(sign*1.62,0,.36).applyMatrix4(ring.matrixWorld).project(camera)
    expect(pick(point.x,point.y) === ring).toBe(true)
  }
  expect(pick(.99,.99)).toBeUndefined()
  ring.geometry.computeBoundingSphere()
  expect(ring.geometry.boundingSphere!.radius).toBeLessThan(Math.min(hh,hh*aspect))
})

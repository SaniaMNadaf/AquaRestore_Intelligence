import { Billboard, Environment, Lightformer, OrbitControls, Text } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, type RefObject } from 'react'
import * as THREE from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import {
  LAKE_REFERENCE_SCENE_POSITION,
  OSM_SURROUNDINGS,
  SCENE_DEPTH,
  SCENE_METERS_PER_UNIT,
  SCENE_WIDTH,
  VERTICAL_EXAGGERATION,
  lakeBoundaryCoordinates,
  polygonCenter,
  sceneCoordinates,
  terrainHeight,
  toSceneCoordinates,
  type OSMFeature,
} from '../data/dioramaGeography'

export type DioramaTopic =
  | 'overview'
  | 'lake'
  | 'surroundings'
  | 'water'
  | 'restoration'
  | 'history'

type LakeDioramaProps = {
  activeTopic: DioramaTopic
  onTopicChange: (topic: DioramaTopic) => void
  resetRevision: number
}

type Point = [number, number]
type Bounds = { east: number; north: number; south: number; west: number }

const bounds: Bounds = sceneCoordinates
const waterLevel = 0.24
const apmcFeature = OSM_SURROUNDINGS.features.find(
  (feature) => feature.tags.name === 'APMC yard',
)
const apmcPosition = apmcFeature
  ? toSceneCoordinates(polygonCenter(apmcFeature.coordinates))
  : [0, 0]

const topicFocus: Record<DioramaTopic, { offset: Point3; target: Point3 }> = {
  overview: {
    offset: [9.5, 13.5, 15.8],
    target: [0, 0.12, 0],
  },
  lake: {
    offset: [5.1, 5.7, 8.2],
    target: [LAKE_REFERENCE_SCENE_POSITION[0], 0.2, LAKE_REFERENCE_SCENE_POSITION[1]],
  },
  surroundings: {
    offset: [4.7, 5.6, 6.4],
    target: [apmcPosition[0], 0.17, apmcPosition[1]],
  },
  water: {
    offset: [-4.3, 3.1, 6.2],
    target: [LAKE_REFERENCE_SCENE_POSITION[0], 0.2, LAKE_REFERENCE_SCENE_POSITION[1]],
  },
  restoration: {
    offset: [6.1, 4.9, -7.2],
    target: [LAKE_REFERENCE_SCENE_POSITION[0], 0.2, LAKE_REFERENCE_SCENE_POSITION[1]],
  },
  history: {
    offset: [10, 12, 14],
    target: [0, 0.13, 0],
  },
}

type Point3 = [number, number, number]

function interpolate(a: Point, b: Point, t: number): Point {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
}

function clipSegment(start: Point, end: Point, clipBounds: Bounds) {
  const dx = end[0] - start[0]
  const dy = end[1] - start[1]
  const p = [-dx, dx, -dy, dy]
  const q = [
    start[0] - clipBounds.west,
    clipBounds.east - start[0],
    start[1] - clipBounds.north,
    clipBounds.south - start[1],
  ]
  let t0 = 0
  let t1 = 1

  for (let index = 0; index < 4; index += 1) {
    if (p[index] === 0) {
      if (q[index] < 0) return null
      continue
    }

    const ratio = q[index] / p[index]
    if (p[index] < 0) {
      t0 = Math.max(t0, ratio)
    } else {
      t1 = Math.min(t1, ratio)
    }
    if (t0 > t1) return null
  }

  return [interpolate(start, end, t0), interpolate(start, end, t1)]
}

function clipPolygon(points: Point[], clipBounds: Bounds): Point[] {
  let output = points

  const clipEdge = (
    input: Point[],
    inside: (point: Point) => boolean,
    intersect: (start: Point, end: Point) => Point,
  ) => {
    const clipped: Point[] = []
    for (let index = 0; index < input.length; index += 1) {
      const start = input[index]
      const end = input[(index + 1) % input.length]
      const startInside = inside(start)
      const endInside = inside(end)

      if (startInside && endInside) {
        clipped.push(end)
      } else if (startInside && !endInside) {
        clipped.push(intersect(start, end))
      } else if (!startInside && endInside) {
        clipped.push(intersect(start, end), end)
      }
    }
    return clipped
  }

  output = clipEdge(
    output,
    ([x]) => x >= clipBounds.west,
    (start, end) =>
      interpolate(start, end, (clipBounds.west - start[0]) / (end[0] - start[0])),
  )
  output = clipEdge(
    output,
    ([x]) => x <= clipBounds.east,
    (start, end) =>
      interpolate(start, end, (clipBounds.east - start[0]) / (end[0] - start[0])),
  )
  output = clipEdge(
    output,
    ([, z]) => z >= clipBounds.north,
    (start, end) =>
      interpolate(start, end, (clipBounds.north - start[1]) / (end[1] - start[1])),
  )
  output = clipEdge(
    output,
    ([, z]) => z <= clipBounds.south,
    (start, end) =>
      interpolate(start, end, (clipBounds.south - start[1]) / (end[1] - start[1])),
  )

  return output
}

function featurePoints(feature: OSMFeature): Point[] {
  return feature.coordinates.map((coordinate) => toSceneCoordinates(coordinate))
}

function shapeFromPoints(points: Point[]): THREE.Shape | null {
  if (points.length < 3) return null
  const shape = new THREE.Shape()
  shape.moveTo(points[0][0], -points[0][1])
  points.slice(1).forEach(([x, z]) => shape.lineTo(x, -z))
  shape.closePath()
  return shape
}

function makePolygonGeometry(points: Point[], subdivide = 1) {
  const shape = shapeFromPoints(points)
  if (!shape) return null
  const source = new THREE.ShapeGeometry(shape).toNonIndexed()
  if (subdivide === 1) return source

  const position = source.getAttribute('position')
  const vertices: number[] = []
  const segments = subdivide

  const pointInTriangle = (
    a: THREE.Vector3,
    b: THREE.Vector3,
    c: THREE.Vector3,
    row: number,
    column: number,
  ) =>
    a
      .clone()
      .addScaledVector(b.clone().sub(a), row / segments)
      .addScaledVector(c.clone().sub(a), column / segments)

  for (let triangle = 0; triangle < position.count; triangle += 3) {
    const a = new THREE.Vector3().fromBufferAttribute(position, triangle)
    const b = new THREE.Vector3().fromBufferAttribute(position, triangle + 1)
    const c = new THREE.Vector3().fromBufferAttribute(position, triangle + 2)
    const point = (row: number, column: number) =>
      pointInTriangle(a, b, c, row, column)

    const pushTriangle = (p1: THREE.Vector3, p2: THREE.Vector3, p3: THREE.Vector3) => {
      vertices.push(
        p1.x, p1.y, p1.z,
        p2.x, p2.y, p2.z,
        p3.x, p3.y, p3.z,
      )
    }

    for (let row = 0; row < segments; row += 1) {
      for (let column = 0; row + column < segments; column += 1) {
        const p1 = point(row, column)
        const p2 = point(row + 1, column)
        const p3 = point(row, column + 1)
        pushTriangle(p1, p2, p3)
        if (row + column + 1 < segments) {
          const p4 = point(row + 1, column + 1)
          pushTriangle(p2, p4, p3)
        }
      }
    }
  }

  source.dispose()
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(vertices, 3),
  )
  geometry.computeVertexNormals()
  return geometry
}

function makeTerrainGeometry() {
  const geometry = new THREE.PlaneGeometry(
    SCENE_WIDTH,
    SCENE_DEPTH,
    84,
    84,
  )
  const position = geometry.getAttribute('position')
  const colors: number[] = []
  const low = new THREE.Color('#4f7256')
  const high = new THREE.Color('#b5b08a')

  for (let index = 0; index < position.count; index += 1) {
    const x = position.getX(index)
    const z = -position.getY(index)
    const height = terrainHeight(x, z)
    position.setZ(index, height)

    const patch =
      0.3 +
      (Math.sin(x * 0.42) * Math.cos(z * 0.31) + 1) * 0.16 +
      height * 0.2 + Math.sin(x * 7.1 + z * 3.8) * Math.cos(z * 8.2 - x * 4.3) * 0.035
    const color = low.clone().lerp(high, THREE.MathUtils.clamp(patch, 0, 0.75))
    colors.push(color.r, color.g, color.b)
  }

  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  geometry.rotateX(-Math.PI / 2)
  geometry.computeVertexNormals()
  return geometry
}

function roadWidth(feature: OSMFeature): number {
  const taggedWidth = Number.parseFloat(feature.tags.width ?? '')
  if (Number.isFinite(taggedWidth) && taggedWidth > 0) return taggedWidth

  const lanes = Number.parseFloat(feature.tags.lanes ?? '')
  if (Number.isFinite(lanes) && lanes > 0) return Math.min(lanes * 3.2, 20)

  switch (feature.tags.highway) {
    case 'trunk':
    case 'primary':
      return 14
    case 'secondary':
      return 10
    case 'tertiary':
      return 8
    case 'residential':
    case 'unclassified':
      return 5.5
    case 'service':
      return 3.5
    default:
      return 2.5
  }
}

function roadColor(feature: OSMFeature): THREE.Color {
  const highway = feature.tags.highway
  if (highway === 'trunk' || highway === 'primary') {
    return new THREE.Color('#777267')
  }
  if (highway === 'secondary' || highway === 'tertiary') {
    return new THREE.Color('#918b7b')
  }
  return new THREE.Color('#aaa38f')
}

function makeRibbonGeometry(features: OSMFeature[], waterway = false) {
  const positions: number[] = []
  const colors: number[] = []

  features.forEach((feature) => {
    const points = featurePoints(feature)
    const color = waterway
      ? new THREE.Color('#5d9293')
      : roadColor(feature)
    const width =
      (waterway ? 1.6 : roadWidth(feature)) / SCENE_METERS_PER_UNIT

    for (let index = 0; index < points.length - 1; index += 1) {
      const clipped = clipSegment(points[index], points[index + 1], bounds)
      if (!clipped) continue
      const [start, end] = clipped
      const dx = end[0] - start[0]
      const dz = end[1] - start[1]
      const length = Math.hypot(dx, dz)
      if (length < 0.0001) continue

      const offsetX = (-dz / length) * width * 0.5
      const offsetZ = (dx / length) * width * 0.5
      const startY = terrainHeight(start[0], start[1]) + 0.025
      const endY = terrainHeight(end[0], end[1]) + 0.025
      const quad = [
        [start[0] + offsetX, startY, start[1] + offsetZ],
        [start[0] - offsetX, startY, start[1] - offsetZ],
        [end[0] + offsetX, endY, end[1] + offsetZ],
        [end[0] - offsetX, endY, end[1] - offsetZ],
      ]

      ;[0, 2, 1, 2, 3, 1].forEach((vertexIndex) => {
        positions.push(...quad[vertexIndex])
        colors.push(color.r, color.g, color.b)
      })
    }
  })

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(positions, 3),
  )
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  geometry.computeVertexNormals()
  return geometry
}

function heightForBuilding(feature: OSMFeature) {
  const taggedHeight = Number.parseFloat(feature.tags.height ?? '')
  if (Number.isFinite(taggedHeight) && taggedHeight > 0) {
    return { meters: taggedHeight, source: 'OSM height tag' }
  }

  const levels = Number.parseFloat(feature.tags['building:levels'] ?? '')
  if (Number.isFinite(levels) && levels > 0) {
    return { meters: levels * 3, source: 'OSM levels × 3 m estimate' }
  }

  return { meters: 6, source: 'illustrative 6 m default' }
}

function buildingGeometry(feature: OSMFeature) {
  const clipped = clipPolygon(featurePoints(feature), bounds)
  const shape = shapeFromPoints(clipped)
  if (!shape) return null
  const height = heightForBuilding(feature).meters
  const geometry = new THREE.ExtrudeGeometry(shape, {
    bevelEnabled: false,
    depth: (height / SCENE_METERS_PER_UNIT) * VERTICAL_EXAGGERATION,
    steps: 1,
  })
  geometry.rotateX(-Math.PI / 2)
  const center = polygonCenter(feature.coordinates)
  const [x, z] = toSceneCoordinates(center)
  geometry.translate(0, terrainHeight(x, z) + 0.035, 0)
  return geometry
}

function polygonMaterial(feature: OSMFeature): THREE.MeshStandardMaterial {
  const tags = feature.tags
  if (tags.natural === 'wetland') {
    return new THREE.MeshStandardMaterial({
      color: '#72866b',
      roughness: 0.96,
    })
  }
  if (tags.landuse === 'commercial') {
    return new THREE.MeshStandardMaterial({
      color: '#948b76',
      roughness: 0.94,
    })
  }
  if (tags.landuse === 'garages') {
    return new THREE.MeshStandardMaterial({
      color: '#8d897b',
      roughness: 0.95,
    })
  }
  return new THREE.MeshStandardMaterial({
    color: '#5b8590',
    roughness: 0.75,
  })
}

function pointInPolygon(point: Point, polygon: Point[]) {
  let inside = false
  for (
    let index = 0, previous = polygon.length - 1;
    index < polygon.length;
    previous = index, index += 1
  ) {
    const [x, z] = polygon[index]
    const [previousX, previousZ] = polygon[previous]
    const crosses =
      z > point[1] !== previousZ > point[1] &&
      point[0] <
        ((previousX - x) * (point[1] - z)) / (previousZ - z) + x
    if (crosses) inside = !inside
  }
  return inside
}

function wetlandPlants(): Point3[] {
  const wetland = OSM_SURROUNDINGS.features.find(
    (feature) => feature.tags.natural === 'wetland',
  )
  if (!wetland) return []
  const polygon = clipPolygon(featurePoints(wetland), bounds)
  if (polygon.length < 3) return []

  const minX = Math.min(...polygon.map(([x]) => x))
  const maxX = Math.max(...polygon.map(([x]) => x))
  const minZ = Math.min(...polygon.map(([, z]) => z))
  const maxZ = Math.max(...polygon.map(([, z]) => z))
  const positions: Point3[] = []
  let seed = 731
  const random = () => {
    seed = (seed * 16807) % 2147483647
    return (seed - 1) / 2147483646
  }

  for (let attempts = 0; attempts < 280 && positions.length < 46; attempts += 1) {
    const x = minX + random() * (maxX - minX)
    const z = minZ + random() * (maxZ - minZ)
    if (!pointInPolygon([x, z], polygon)) continue
    positions.push([x, terrainHeight(x, z) + 0.1, z])
  }

  return positions
}

function Terrain() {
  const geometry = useMemo(() => makeTerrainGeometry(), [])

  return (
    <mesh
      castShadow
      geometry={geometry}
      receiveShadow
      rotation={[0, 0, 0]}
    >
      <meshStandardMaterial vertexColors roughness={0.92} />
    </mesh>
  )
}

function LakeWater({ onSelect }: { onSelect: () => void }) {
  const materialRef = useRef<{ value: number } | null>(null)
  const reducedMotion = useRef(false)
  const geometry = useMemo(() => {
    const boundary = lakeBoundaryCoordinates().map((coordinate) =>
      toSceneCoordinates(coordinate),
    )
    return makePolygonGeometry(boundary, 5)
  }, [])
  const material = useMemo(() => {
    const water = new THREE.MeshPhysicalMaterial({
      color: '#235b61',
      roughness: 0.31,
      metalness: 0.24,
      clearcoat: 1,
      clearcoatRoughness: 0.12,
      envMapIntensity: 1.2,
    })

    water.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = { value: 0 }
      materialRef.current = shader.uniforms.uTime
      shader.vertexShader = shader.vertexShader.replace(
        '#include <common>',
        '#include <common>\nuniform float uTime;\nvarying vec2 vLakeUV;',
      )
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         vLakeUV = position.xy;
         float waveA = sin(position.x * 1.7 + uTime * 0.42) * 0.005;
         float waveB = cos(position.y * 1.35 - uTime * 0.3) * 0.004;
         transformed.z += waveA + waveB;`,
      )
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <common>',
        '#include <common>\nuniform float uTime;\nvarying vec2 vLakeUV;',
      ).replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
         float a = sin(vLakeUV.x * 58. + vLakeUV.y * 22. + uTime * 0.8);
         float b = sin(vLakeUV.y * 44. - vLakeUV.x * 29. - uTime * 0.55);
         normal = normalize(normal + vec3(a * 0.085, b * 0.07, 0.));`,
      ).replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         float ripples = sin(vLakeUV.x * 43. + sin(vLakeUV.y * 19.) * 0.8 + uTime * 0.4);
         diffuseColor.rgb *= 0.96 + ripples * 0.025;`,
      )
    }
    water.customProgramCacheKey = () => 'aquarestore-osm-lake-water-v2'
    return water
  }, [])

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    reducedMotion.current = preference.matches
    const updatePreference = () => {
      reducedMotion.current = preference.matches
    }
    preference.addEventListener('change', updatePreference)
    return () => preference.removeEventListener('change', updatePreference)
  }, [])

  useFrame((state) => {
    if (materialRef.current) {
      materialRef.current.value = reducedMotion.current
        ? 0
        : state.clock.elapsedTime
    }
  })

  if (!geometry) return null

  return (
    <mesh
      geometry={geometry}
      material={material}
      onClick={(event) => { event.stopPropagation(); onSelect() }}
      position={[0, waterLevel, 0]}
      rotation={[-Math.PI / 2, 0, 0]}
      receiveShadow
    />
  )
}

function MappedAreas() {
  const areas = useMemo(() => {
    return OSM_SURROUNDINGS.features
      .filter(
        (feature) =>
          feature.kind === 'land' &&
          feature.id !== 'way/28207860' &&
          ['wetland', 'landuse', 'leisure'].some((key) =>
            Boolean(feature.tags[key]),
          ),
      )
      .flatMap((feature) => {
        const clipped = clipPolygon(featurePoints(feature), bounds)
        const geometry = makePolygonGeometry(clipped)
        if (!geometry) return []
        geometry.rotateX(-Math.PI / 2)
        const center = clipped.reduce(
          (sum, [x, z]) => [sum[0] + x, sum[1] + z],
          [0, 0],
        )
        const centerX = center[0] / clipped.length
        const centerZ = center[1] / clipped.length

        return [
          {
            feature,
            geometry,
            material: polygonMaterial(feature),
            position: [
              0,
              terrainHeight(centerX, centerZ) + 0.015,
              0,
            ] as Point3,
          },
        ]
      })
  }, [])

  return (
    <>
      {areas.map(({ feature, geometry, material, position }) => (
        <mesh
          castShadow
          geometry={geometry}
          key={feature.id}
          position={position}
          receiveShadow
        >
          <primitive attach="material" object={material} />
        </mesh>
      ))}
    </>
  )
}

function MappedBuildings() {
  const buildings = useMemo(
    () =>
      OSM_SURROUNDINGS.features.filter(
        (feature) => feature.kind === 'building',
      ),
    [],
  )
  const models = useMemo(
    () =>
      buildings.flatMap((feature) => {
        const geometry = buildingGeometry(feature)
        return geometry ? [{ feature, geometry }] : []
      }),
    [buildings],
  )

  return (
    <>
      {models.map(({ feature, geometry }) => (
        <mesh castShadow geometry={geometry} key={feature.id} receiveShadow>
          <meshStandardMaterial
            color="#c4b79a"
            metalness={0.02}
            roughness={0.86}
          />
        </mesh>
      ))}
    </>
  )
}

function MappedRoads() {
  const roads = useMemo(
    () =>
      makeRibbonGeometry(
        OSM_SURROUNDINGS.features.filter(
          (feature) => feature.kind === 'road',
        ),
      ),
    [],
  )
  const waterways = useMemo(
    () =>
      makeRibbonGeometry(
        OSM_SURROUNDINGS.features.filter(
          (feature) => feature.kind === 'waterway',
        ),
        true,
      ),
    [],
  )

  return (
    <>
      <mesh geometry={roads} receiveShadow>
        <meshStandardMaterial
          roughness={0.94}
          vertexColors
          polygonOffset
          polygonOffsetFactor={-1}
        />
      </mesh>
      <mesh geometry={waterways}>
        <meshStandardMaterial
          color="#5b9294"
          roughness={0.52}
          vertexColors
        />
      </mesh>
    </>
  )
}

function WetlandVegetation() {
  const meshRef = useRef<THREE.InstancedMesh>(null)
  const placements = useMemo(() => wetlandPlants(), [])
  const geometry = useMemo(() => new THREE.IcosahedronGeometry(0.048, 1), [])
  const material = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#667a51', roughness: 0.95 }),
    [],
  )

  useEffect(() => {
    const mesh = meshRef.current
    if (!mesh) return
    const dummy = new THREE.Object3D()

    placements.forEach(([x, y, z], index) => {
      dummy.position.set(x, y, z)
      dummy.rotation.y = index * 2.399
      const scale = 0.72 + ((index * 17) % 7) * 0.09
      dummy.scale.set(scale, scale * 1.7, scale)
      dummy.updateMatrix()
      mesh.setMatrixAt(index, dummy.matrix)
    })
    mesh.instanceMatrix.needsUpdate = true
  }, [placements])

  if (placements.length === 0) return null
  return (
    <instancedMesh
      castShadow
      count={placements.length}
      args={[geometry, material, placements.length]}
      ref={meshRef}
      receiveShadow
    />
  )
}

function MappedLakeOutline() {
  const geometry = useMemo(() => {
    const points = lakeBoundaryCoordinates().map((coordinate) => {
      const [x, z] = toSceneCoordinates(coordinate)
      return new THREE.Vector3(x, waterLevel + 0.008, z)
    })
    const line = new THREE.BufferGeometry().setFromPoints(points)
    return line
  }, [])

  return (
    <lineLoop geometry={geometry}>
      <lineBasicMaterial color="#d4c8a5" linewidth={1} />
    </lineLoop>
  )
}

type CameraRigProps = {
  activeTopic: DioramaTopic
  controls: RefObject<OrbitControlsImpl | null>
  resetRevision: number
  interrupted: RefObject<boolean>
}

function CameraRig({ activeTopic, controls, resetRevision, interrupted }: CameraRigProps) {
  const moving = useRef(true)
  const destination = useRef({
    camera: new THREE.Vector3(),
    target: new THREE.Vector3(),
  })
  const { camera } = useThree()

  useEffect(() => {
    interrupted.current = false
    const focus = topicFocus[activeTopic]
    destination.current.target.set(...focus.target)
    destination.current.camera.set(
      focus.target[0] + focus.offset[0],
      focus.offset[1],
      focus.target[2] + focus.offset[2],
    )
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      camera.position.copy(destination.current.camera)
      controls.current?.target.copy(destination.current.target)
      controls.current?.update()
      moving.current = false
    } else {
      moving.current = true
    }
  }, [activeTopic, camera, controls, resetRevision, interrupted])

  useFrame((_, delta) => {
    if (!moving.current || interrupted.current) return
    const amount = 1 - Math.exp(-2.1 * delta)
    camera.position.lerp(destination.current.camera, amount)

    const orbit = controls.current
    if (orbit) {
      orbit.target.lerp(destination.current.target, amount)
      orbit.update()
    } else {
      camera.lookAt(destination.current.target)
    }

    if (
      camera.position.distanceTo(destination.current.camera) < 0.018 &&
      (!orbit || orbit.target.distanceTo(destination.current.target) < 0.01)
    ) {
      camera.position.copy(destination.current.camera)
      if (orbit) {
        orbit.target.copy(destination.current.target)
        orbit.update()
      }
      moving.current = false
    }
  })

  return null
}

type SceneHotspotProps = {
  active: boolean
  label: string
  onClick: () => void
  position: Point3
}

function SceneHotspot({
  active,
  label,
  onClick,
  position,
}: SceneHotspotProps) {
  return (
    <group position={position}>
      <mesh
        onClick={(event) => {
          event.stopPropagation()
          onClick()
        }}
      >
        <sphereGeometry args={[active ? 0.12 : 0.09, 12, 12]} />
        <meshStandardMaterial
          color={active ? '#e1d2aa' : '#d8c795'}
          emissive="#8e7949"
          emissiveIntensity={active ? 0.5 : 0.2}
          roughness={0.46}
        />
      </mesh>
      <Billboard position={[0, 0.13, 0]}>
      <Text
        anchorX="center"
        anchorY="bottom"
        color="#fffdf5"
        fontSize={0.19}
        outlineColor="#183a31"
        outlineWidth={0.006}
      >
        {label}
      </Text>
      </Billboard>
    </group>
  )
}

function GroundPlate() {
  return (
    <mesh castShadow position={[0, -0.13, 0]} receiveShadow>
      <boxGeometry args={[SCENE_WIDTH + 0.28, 0.38, SCENE_DEPTH + 0.28]} />
      <meshStandardMaterial color="#31443a" roughness={0.82} />
    </mesh>
  )
}

function DioramaScene({
  activeTopic,
  onTopicChange,
  resetRevision,
}: LakeDioramaProps) {
  const controls = useRef<OrbitControlsImpl | null>(null)
  const interrupted = useRef(false)
  const lakePosition: Point3 = [
    LAKE_REFERENCE_SCENE_POSITION[0],
    waterLevel + 0.12,
    LAKE_REFERENCE_SCENE_POSITION[1],
  ]
  const surroundingsPosition: Point3 = [
    apmcPosition[0],
    terrainHeight(apmcPosition[0], apmcPosition[1]) + 0.16,
    apmcPosition[1],
  ]

  return (
    <>
      <color attach="background" args={['#b9c8bd']} />
      <fog attach="fog" args={['#b9c8bd', 35, 68]} />
      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={2.5} color="#fff5df" position={[0, 9, 2]} scale={[14, 12, 1]} rotation-x={Math.PI / 2} />
        <Lightformer form="rect" intensity={1.5} color="#c9e5ef" position={[-8, 4, -4]} scale={[15, 8, 1]} />
      </Environment>
      <hemisphereLight args={['#dfe9df', '#394e3d', 1.05]} />
      <directionalLight
        castShadow
        color="#f2dfbd"
        intensity={2.2}
        position={[-7, 12, 8]}
        shadow-bias={-0.00015}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-left={-10}
        shadow-camera-right={10}
        shadow-camera-top={10}
        shadow-camera-bottom={-10}
      />
      <ambientLight intensity={0.34} />

      <GroundPlate />
      <Terrain />
      <MappedAreas />
      <MappedRoads />
      <LakeWater onSelect={() => onTopicChange('lake')} />
      <MappedLakeOutline />
      <MappedBuildings />
      <WetlandVegetation />

      <SceneHotspot
        active={activeTopic === 'lake'}
        label="Dalavai Lake"
        onClick={() => onTopicChange('lake')}
        position={lakePosition}
      />
      {apmcFeature && (
        <SceneHotspot
          active={activeTopic === 'surroundings'}
          label="APMC yard · OSM land use"
          onClick={() => onTopicChange('surroundings')}
          position={surroundingsPosition}
        />
      )}

      <CameraRig
        activeTopic={activeTopic}
        controls={controls}
        resetRevision={resetRevision}
        interrupted={interrupted}
      />
      <OrbitControls
        ref={controls}
        enableDamping
        dampingFactor={0.08}
        enablePan
        onStart={() => { interrupted.current = true }}
        maxDistance={30}
        maxPolarAngle={Math.PI * 0.47}
        minDistance={4.2}
        makeDefault
        rotateSpeed={0.48}
        zoomSpeed={0.72}
      />
    </>
  )
}

function LakeDiorama({
  activeTopic,
  onTopicChange,
  resetRevision,
}: LakeDioramaProps) {
  return (
    <Canvas
      aria-label="Interactive three-dimensional Dalavai Lake diorama"
      camera={{ position: [9.5, 10.8, 13.5], fov: 36, near: 0.1, far: 80 }}
      className="diorama-canvas"
      dpr={[1, 1.5]}
      fallback={
        <div className="diorama-fallback">
          WebGL is unavailable in this browser. Open the secondary geographic
          map instead.
        </div>
      }
      gl={{ antialias: true, powerPreference: 'high-performance', alpha: false }}
      shadows={{ type: THREE.PCFShadowMap }}
    >
      <DioramaScene
        activeTopic={activeTopic}
        onTopicChange={onTopicChange}
        resetRevision={resetRevision}
      />
    </Canvas>
  )
}

export default LakeDiorama

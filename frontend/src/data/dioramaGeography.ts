import osmCache from './dalavaiOsmFeatures.json'
import { DALAVAI_BOUNDARY } from './dalavaiBoundary'
import { DALAVAI_REFERENCE } from './geography'

export type GeographicCoordinate = [longitude: number, latitude: number]
export type SceneCoordinate = [x: number, z: number]

export type OSMFeature = {
  id: string
  kind: 'building' | 'land' | 'road' | 'water' | 'waterway'
  tags: Record<string, string>
  coordinates: GeographicCoordinate[]
}

type OSMCache = {
  attribution: string
  bounds: { east: number; north: number; south: number; west: number }
  capturedAt: string
  featureCounts: Record<string, number>
  features: OSMFeature[]
  license: string
  source: string
  sourceUrl: string
}

type OSMCacheJSON = Omit<OSMCache, 'features'> & {
  features: Array<{
    id: string
    kind: string
    tags: Record<string, unknown>
    coordinates: number[][]
  }>
}

const featureKinds = new Set<OSMFeature['kind']>([
  'building',
  'land',
  'road',
  'water',
  'waterway',
])
const rawCache = osmCache as unknown as OSMCacheJSON

export const OSM_SURROUNDINGS: OSMCache = {
  ...rawCache,
  features: rawCache.features.flatMap((feature) => {
    if (!featureKinds.has(feature.kind as OSMFeature['kind'])) return []
    const coordinates = feature.coordinates.flatMap((coordinate) => {
      if (
        coordinate.length !== 2 ||
        !Number.isFinite(coordinate[0]) ||
        !Number.isFinite(coordinate[1])
      ) {
        return []
      }
      return [[coordinate[0], coordinate[1]] as GeographicCoordinate]
    })
    const tags = Object.fromEntries(
      Object.entries(feature.tags).filter(
        (entry): entry is [string, string] => typeof entry[1] === 'string',
      ),
    )

    return [
      {
        ...feature,
        kind: feature.kind as OSMFeature['kind'],
        tags,
        coordinates,
      },
    ]
  }),
}
export const SCENE_METERS_PER_UNIT = 180
export const VERTICAL_EXAGGERATION = 4

const METERS_PER_LATITUDE_DEGREE = 111_320
const ORIGIN_LATITUDE =
  (OSM_SURROUNDINGS.bounds.south + OSM_SURROUNDINGS.bounds.north) / 2
const ORIGIN_LONGITUDE =
  (OSM_SURROUNDINGS.bounds.west + OSM_SURROUNDINGS.bounds.east) / 2
const METERS_PER_LONGITUDE_DEGREE =
  METERS_PER_LATITUDE_DEGREE * Math.cos((ORIGIN_LATITUDE * Math.PI) / 180)

export const sceneCoordinates = {
  east: toSceneCoordinates([OSM_SURROUNDINGS.bounds.east, ORIGIN_LATITUDE])[0],
  north: toSceneCoordinates([ORIGIN_LONGITUDE, OSM_SURROUNDINGS.bounds.north])[1],
  south: toSceneCoordinates([ORIGIN_LONGITUDE, OSM_SURROUNDINGS.bounds.south])[1],
  west: toSceneCoordinates([OSM_SURROUNDINGS.bounds.west, ORIGIN_LATITUDE])[0],
}

export const SCENE_WIDTH = sceneCoordinates.east - sceneCoordinates.west
export const SCENE_DEPTH = sceneCoordinates.south - sceneCoordinates.north

export function toSceneCoordinates(
  coordinate: GeographicCoordinate,
): SceneCoordinate {
  const [longitude, latitude] = coordinate
  const x =
    ((longitude - ORIGIN_LONGITUDE) * METERS_PER_LONGITUDE_DEGREE) /
    SCENE_METERS_PER_UNIT
  const z =
    -((latitude - ORIGIN_LATITUDE) * METERS_PER_LATITUDE_DEGREE) /
    SCENE_METERS_PER_UNIT

  return [x, z]
}

export function lakeBoundaryCoordinates(): GeographicCoordinate[] {
  return DALAVAI_BOUNDARY.map(([latitude, longitude]) => [
    longitude,
    latitude,
  ])
}

export function terrainHeight(x: number, z: number): number {
  const lowRelief =
    Math.sin(x * 0.67 + 0.4) * Math.cos(z * 0.43 - 0.2) * 0.025
  const secondaryRelief = Math.sin((x + z) * 0.8) * 0.014

  return 0.1 + lowRelief + secondaryRelief
}

export function polygonCenter(
  coordinates: GeographicCoordinate[],
): GeographicCoordinate {
  const points =
    coordinates.length > 1 &&
    coordinates[0][0] === coordinates[coordinates.length - 1][0] &&
    coordinates[0][1] === coordinates[coordinates.length - 1][1]
      ? coordinates.slice(0, -1)
      : coordinates
  const total = points.reduce(
    (sum, [longitude, latitude]) => [
      sum[0] + longitude,
      sum[1] + latitude,
    ],
    [0, 0],
  )

  return [total[0] / points.length, total[1] / points.length]
}

export const LAKE_REFERENCE_SCENE_POSITION = toSceneCoordinates(
  [DALAVAI_REFERENCE.center[1], DALAVAI_REFERENCE.center[0]],
)

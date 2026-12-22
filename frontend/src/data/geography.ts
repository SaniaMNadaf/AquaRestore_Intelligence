export type JourneyStop = 'india' | 'karnataka' | 'mysuru' | 'lake'
export type MapLayer = 'satellite' | 'street'

export type PlaceAnchor = {
  center: [number, number]
  label: string
  zoom: number
  coordinates: string
  osmUrl: string
}

export const DALAVAI_REFERENCE = {
  center: [12.2539, 76.6549] as [number, number],
  osmWayId: 28207860,
  osmWayUrl: 'https://www.openstreetmap.org/way/28207860',
  mapcartaUrl: 'https://mapcarta.com/W28207860',
  names: ['Dalavai Lake', 'Dalavayi Kere'] as const,
}

export const PLACE_ANCHORS: Record<JourneyStop, PlaceAnchor> = {
  india: {
    center: [22.3511148, 78.6677428],
    label: 'India',
    zoom: 4.5,
    coordinates: '22.3511° N, 78.6677° E',
    osmUrl:
      'https://www.openstreetmap.org/?mlat=22.3511148&mlon=78.6677428#map=5/22.3511/78.6677',
  },
  karnataka: {
    center: [14.9562045, 75.7896741],
    label: 'Karnataka',
    zoom: 7,
    coordinates: '14.9562° N, 75.7897° E',
    osmUrl:
      'https://www.openstreetmap.org/?mlat=14.9562045&mlon=75.7896741#map=7/14.9562/75.7897',
  },
  mysuru: {
    center: [12.3051828, 76.6553609],
    label: 'Mysuru',
    zoom: 13,
    coordinates: '12.3052° N, 76.6554° E',
    osmUrl:
      'https://www.openstreetmap.org/?mlat=12.3051828&mlon=76.6553609#map=13/12.3052/76.6554',
  },
  lake: {
    center: DALAVAI_REFERENCE.center,
    label: 'Dalavai Lake',
    zoom: 16,
    coordinates: '12.2539° N, 76.6549° E',
    osmUrl: DALAVAI_REFERENCE.osmWayUrl,
  },
}

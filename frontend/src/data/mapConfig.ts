export const MAPTILER_KEY = import.meta.env.VITE_MAPTILER_KEY?.trim() ?? ''
export const SATELLITE_AVAILABLE = MAPTILER_KEY.length > 0

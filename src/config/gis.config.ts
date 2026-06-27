/**
 * GIS Configuration for spatial data handling
 * Uses GeoJSON format as the standard for boundaries
 */

export interface GeoJSONPoint {
  type: 'Point';
  coordinates: [number, number]; // [longitude, latitude]
}

export interface GeoJSONPolygon {
  type: 'Polygon';
  coordinates: number[][][]; // Array of linear rings (first is outer, rest are holes)
}

export interface GeoJSONMultiPolygon {
  type: 'MultiPolygon';
  coordinates: number[][][][]; // Array of polygons
}

/**
 * Supported geometry types for boundaries
 */
export type BoundaryGeometry = GeoJSONPolygon | GeoJSONMultiPolygon;

/**
 * Complete GeoJSON Feature for boundaries
 */
export interface BoundaryFeature {
  type: 'Feature';
  geometry: BoundaryGeometry;
  properties?: {
    name?: string;
    description?: string;
    area?: number;
    areaUnit?: string;
    [key: string]: any;
  };
}

/**
 * GeoJSON FeatureCollection for multiple boundaries
 */
export interface BoundaryFeatureCollection {
  type: 'FeatureCollection';
  features: BoundaryFeature[];
}

/**
 * Union type for all supported boundary formats
 */
export type Boundary =
  | BoundaryGeometry
  | BoundaryFeature
  | BoundaryFeatureCollection;

/**
 * Configuration for coordinate reference system
 */
export const GIS_CONFIG = {
  /**
   * Default CRS: WGS 84 (EPSG:4326)
   * This is the standard for GPS coordinates
   */
  DEFAULT_CRS: 'EPSG:4326',

  /**
   * Coordinate order: [longitude, latitude]
   * GeoJSON always uses [lon, lat] order
   */
  COORDINATE_ORDER: ['longitude', 'latitude'] as const,

  /**
   * Precision for coordinates (decimal places)
   */
  COORDINATE_PRECISION: 8, // ~1.1mm precision

  /**
   * Default SRID for PostGIS
   */
  DEFAULT_SRID: 4326,

  /**
   * Validation rules
   */
  VALIDATION: {
    MIN_LATITUDE: -90,
    MAX_LATITUDE: 90,
    MIN_LONGITUDE: -180,
    MAX_LONGITUDE: 180,
    MIN_POLYGON_POINTS: 4, // A polygon needs at least 4 points (first and last are the same)
  },
} as const;

/**
 * Helper function to validate coordinates
 */
export function isValidCoordinate(
  longitude: number,
  latitude: number,
): boolean {
  return (
    longitude >= GIS_CONFIG.VALIDATION.MIN_LONGITUDE &&
    longitude <= GIS_CONFIG.VALIDATION.MAX_LONGITUDE &&
    latitude >= GIS_CONFIG.VALIDATION.MIN_LATITUDE &&
    latitude <= GIS_CONFIG.VALIDATION.MAX_LATITUDE
  );
}

/**
 * Helper function to validate a polygon
 */
export function isValidPolygon(coordinates: number[][][]): boolean {
  if (!coordinates || coordinates.length === 0) return false;

  // Check outer ring
  const outerRing = coordinates[0];
  if (
    !outerRing ||
    outerRing.length < GIS_CONFIG.VALIDATION.MIN_POLYGON_POINTS
  ) {
    return false;
  }

  // Check if first and last points are the same (closed ring)
  const first = outerRing[0];
  const last = outerRing[outerRing.length - 1];
  if (first[0] !== last[0] || first[1] !== last[1]) {
    return false;
  }

  // Validate all coordinates
  for (const ring of coordinates) {
    for (const [lon, lat] of ring) {
      if (!isValidCoordinate(lon, lat)) {
        return false;
      }
    }
  }

  return true;
}

/**
 * Helper to format coordinates to specified precision
 */
export function formatCoordinate(
  value: number,
  precision: number = GIS_CONFIG.COORDINATE_PRECISION,
): number {
  return Number(value.toFixed(precision));
}

/**
 * Helper to create a simple polygon from coordinate pairs
 */
export function createPolygon(coordinates: [number, number][]): GeoJSONPolygon {
  // Ensure the polygon is closed (first point === last point)
  const coords = [...coordinates];
  const first = coords[0];
  const last = coords[coords.length - 1];

  if (first[0] !== last[0] || first[1] !== last[1]) {
    coords.push([...first]);
  }

  return {
    type: 'Polygon',
    coordinates: [coords],
  };
}

/**
 * Helper to create a boundary feature
 */
export function createBoundaryFeature(
  geometry: BoundaryGeometry,
  properties?: BoundaryFeature['properties'],
): BoundaryFeature {
  return {
    type: 'Feature',
    geometry,
    properties: properties || {},
  };
}

/**
 * Type guard to check if a boundary is a Polygon
 */
export function isPolygon(boundary: any): boundary is GeoJSONPolygon {
  return boundary?.type === 'Polygon' && Array.isArray(boundary.coordinates);
}

/**
 * Type guard to check if a boundary is a MultiPolygon
 */
export function isMultiPolygon(boundary: any): boundary is GeoJSONMultiPolygon {
  return (
    boundary?.type === 'MultiPolygon' && Array.isArray(boundary.coordinates)
  );
}

/**
 * Type guard to check if a boundary is a Feature
 */
export function isFeature(boundary: any): boundary is BoundaryFeature {
  return boundary?.type === 'Feature' && boundary.geometry != null;
}

/**
 * Type guard to check if a boundary is a FeatureCollection
 */
export function isFeatureCollection(
  boundary: any,
): boundary is BoundaryFeatureCollection {
  return (
    boundary?.type === 'FeatureCollection' && Array.isArray(boundary.features)
  );
}

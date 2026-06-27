import { Type, Platform, EntityProperty } from '@mikro-orm/core';
import { raw } from '@mikro-orm/knex';
import type { Boundary } from '../../../config/gis.config';
import {
  isPolygon,
  isMultiPolygon,
  isFeature,
  isFeatureCollection,
  BoundaryGeometry,
} from '../../../config/gis.config';

/**
 * Custom MikroORM type for handling GeoJSON to PostGIS geometry conversion
 * Supports Polygon and MultiPolygon geometries
 */
export class GeometryType extends Type<
  Boundary | undefined,
  string | undefined
> {
  /**
   * Convert GeoJSON to PostGIS geometry format (for database storage)
   */
  convertToDatabaseValue(value: Boundary | undefined, platform: Platform): any {
    if (!value) {
      return null;
    }

    let geometry: BoundaryGeometry;

    // Extract geometry from different GeoJSON formats
    if (isFeature(value)) {
      geometry = value.geometry;
    } else if (isFeatureCollection(value)) {
      // For FeatureCollection, use the first feature's geometry
      if (value.features.length === 0) {
        return null;
      }
      geometry = value.features[0].geometry;
    } else if (isPolygon(value) || isMultiPolygon(value)) {
      geometry = value;
    } else if (
      (value as any)?.type === 'Point' &&
      Array.isArray((value as any).coordinates)
    ) {
      // Allow simple GeoJSON Point as well
      // Cast to any here; PostGIS will accept via ST_GeomFromGeoJSON
      geometry = value as any;
    } else {
      return null;
    }

    // Return the GeoJSON string - conversion will happen in convertToDatabaseValueSQL
    return JSON.stringify(geometry);
  }

  /**
   * Convert PostGIS geometry to GeoJSON (when fetching from database)
   */
  convertToJSValue(
    value: string | undefined,
    platform: Platform,
  ): Boundary | undefined {
    if (!value) {
      return undefined;
    }

    // If value is already a parsed object (GeoJSON), return it
    if (typeof value === 'object') {
      return value as Boundary;
    }

    // Parse GeoJSON string to object
    try {
      return JSON.parse(value) as Boundary;
    } catch (error) {
      console.error('Error parsing GeoJSON from database:', error);
      return undefined;
    }
  }

  /**
   * Get the column type for the database
   */
  getColumnType(prop: EntityProperty, platform: Platform): string {
    // Use PostGIS geometry type with SRID 4326 (WGS 84)
    return 'geometry(Geometry, 4326)';
  }

  /**
   * Convert raw database value to JS value
   */
  convertToJSValueSQL(key: string, platform: Platform): string {
    // Use ST_AsGeoJSON to convert PostGIS geometry to GeoJSON
    return `ST_AsGeoJSON(${key})`;
  }

  /**
   * Convert JS value to raw SQL
   */
  convertToDatabaseValueSQL(key: string, platform: Platform): string {
    // Wrap the placeholder in ST_GeomFromGeoJSON function
    return `ST_GeomFromGeoJSON(${key})`;
  }
}

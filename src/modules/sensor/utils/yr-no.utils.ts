import { HttpService } from '@nestjs/axios';
import { Logger } from '@nestjs/common';
import { firstValueFrom } from 'rxjs';

/**
 * Yr.no weather forecast data structure
 */
export interface YrNoForecastResponse {
    properties?: {
        timeseries?: Array<{
            time: string;
            data: {
                instant?: {
                    details?: Record<string, number>;
                };
                next_1_hours?: {
                    summary?: { symbol_code?: string };
                    details?: Record<string, number>;
                };
                next_6_hours?: {
                    summary?: { symbol_code?: string };
                    details?: Record<string, number>;
                };
                next_12_hours?: {
                    summary?: { symbol_code?: string };
                    details?: Record<string, number>;
                };
            };
        }>;
    };
}

/**
 * Yr.no API response with headers
 */
export interface YrNoApiResponse {
    data: YrNoForecastResponse;
    expiresAt?: Date;
    cacheMaxAge?: number;
}

/**
 * Stream mapping from display names to yr.no API paths
 */
export const YR_NO_STREAM_MAPPING: Record<string, string> = {
    'air_pressure_at_sea_level': 'instant.details.air_pressure_at_sea_level',
    'air_temperature': 'instant.details.air_temperature',
    'cloud_area_fraction': 'instant.details.cloud_area_fraction',
    'relative_humidity': 'instant.details.relative_humidity',
    'wind_from_direction': 'instant.details.wind_from_direction',
    'wind_speed': 'instant.details.wind_speed',
    'precipitation_amount_1h': 'next_1_hours.details.precipitation_amount',
    'precipitation_amount_6h': 'next_6_hours.details.precipitation_amount',
    'weather_symbol_1h': 'next_1_hours.summary.symbol_code',
    'weather_symbol_6h': 'next_6_hours.summary.symbol_code',
    'weather_symbol_12h': 'next_12_hours.summary.symbol_code',
};

/**
 * Fetch weather forecast from yr.no API
 */
export async function fetchYrNoForecast(
    lat: number,
    lon: number,
    httpService: HttpService,
    logger: Logger,
): Promise<YrNoApiResponse | null> {
    const API_URL = 'https://api.met.no/weatherapi/locationforecast/2.0/compact';
    const USER_AGENT = 'AgriWeatherTracker/1.0 contact@uncompromised.com';

    try {
        const response = await firstValueFrom(
            httpService.get<YrNoForecastResponse>(API_URL, {
                params: { lat, lon },
                headers: { 'User-Agent': USER_AGENT },
                timeout: 30000,
            }),
        );

        // Extract cache expiry from headers
        const { expiresAt, cacheMaxAge } = extractCacheExpiry(response.headers);

        return {
            data: response.data,
            expiresAt,
            cacheMaxAge,
        };
    } catch (error) {
        logger.error(
            `Failed to fetch yr.no forecast for (${lat}, ${lon}): ${error.message}`,
        );
        return null;
    }
}

/**
 * Extract cache expiry information from HTTP headers
 */
export function extractCacheExpiry(headers: any): {
    expiresAt?: Date;
    cacheMaxAge?: number;
} {
    const result: { expiresAt?: Date; cacheMaxAge?: number } = {};

    // Try Expires header first
    if (headers.expires) {
        const expiresDate = new Date(headers.expires);
        if (!isNaN(expiresDate.getTime())) {
            result.expiresAt = expiresDate;
        }
    }

    // Try Cache-Control max-age
    if (headers['cache-control']) {
        const cacheControl = headers['cache-control'];
        const maxAgeMatch = cacheControl.match(/max-age=(\d+)/);
        if (maxAgeMatch) {
            result.cacheMaxAge = parseInt(maxAgeMatch[1], 10);
        }
    }

    return result;
}

/**
 * Calculate cache TTL in seconds from expiry info
 * Returns TTL in seconds, defaults to 1 hour if no expiry info available
 */
export function calculateCacheTTL(
    expiresAt?: Date,
    cacheMaxAge?: number,
): number {
    // If we have an explicit expiry date, calculate TTL from now
    if (expiresAt) {
        const now = new Date();
        const ttlMs = expiresAt.getTime() - now.getTime();
        const ttlSeconds = Math.floor(ttlMs / 1000);
        // Ensure positive TTL, minimum 60 seconds
        return Math.max(ttlSeconds, 60);
    }

    // If we have max-age, use it
    if (cacheMaxAge) {
        return cacheMaxAge;
    }

    // Default to 1 hour
    return 3600;
}

/**
 * Extract value from nested yr.no data object using dot notation path
 */
export function extractYrNoValue(data: any, path: string): any {
    const parts = path.split('.');
    let current = data;

    for (const part of parts) {
        if (current == null || typeof current !== 'object') {
            return null;
        }
        current = current[part];
    }

    return current;
}

/**
 * Map yr.no stream value for a specific stream name
 */
export function mapYrNoStreamValue(
    timeseriesEntry: any,
    streamName: string,
): number | string | null {
    const path = YR_NO_STREAM_MAPPING[streamName.toLowerCase()];
    if (!path) {
        return null;
    }

    return extractYrNoValue(timeseriesEntry.data, path);
}

/**
 * Normalize coordinates to 3 decimal places for cache key generation
 */
export function normalizeCoordinates(lat: number, lon: number): {
    lat: number;
    lon: number;
} {
    return {
        lat: Math.round(lat * 1000) / 1000,
        lon: Math.round(lon * 1000) / 1000,
    };
}

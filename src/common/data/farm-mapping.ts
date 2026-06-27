/**
 * Farm mapping data - Maps farm names to their IDs and coordinates
 * This data is used across multiple services for matching farms with their location data
 */

export interface FarmMapping {
  name: string;
  id: string;
  latitude: number;
  longitude: number;
}

export const FARM_MAPPINGS: FarmMapping[] = [
  {
    name: 'Sarai',
    id: 'b000e279-19cf-42bd-a54f-562f3a5e21a6',
    latitude: 24.60167,
    longitude: 73.961156,
  },
  {
    name: 'Bujra',
    id: '25c5632d-da3b-4e2d-bb6a-7d8a81c7910e',
    latitude: 24.558538,
    longitude: 73.627047,
  },
  {
    name: 'Gattani',
    id: 'ca941910-c5d1-4374-a3e7-17fe999dd4c2',
    latitude: 24.599405,
    longitude: 73.699784,
  },
  {
    name: 'Bloom',
    id: '0b80c0ec-2e9b-4f94-956d-555a16d32205',
    latitude: 24.625982,
    longitude: 73.656911,
  },
  {
    name: 'Kavita',
    id: '247f9eb4-84bb-4ab9-87dd-940f03069843',
    latitude: 24.67273,
    longitude: 73.654212,
  },
];

/**
 * Get farm mapping by name (case-insensitive)
 */
export function getFarmByName(name: string): FarmMapping | undefined {
  return FARM_MAPPINGS.find(
    (farm) => farm.name.toLowerCase() === name.toLowerCase(),
  );
}

/**
 * Get farm mapping by ID
 */
export function getFarmById(id: string): FarmMapping | undefined {
  return FARM_MAPPINGS.find((farm) => farm.id === id);
}

/**
 * Get all farm names
 */
export function getAllFarmNames(): string[] {
  return FARM_MAPPINGS.map((farm) => farm.name);
}

/**
 * Get all farm IDs
 */
export function getAllFarmIds(): string[] {
  return FARM_MAPPINGS.map((farm) => farm.id);
}

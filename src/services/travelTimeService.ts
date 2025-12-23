import { Location, TravelMode, TravelTimeInfo } from '../models/types';

/**
 * Average speeds for different travel modes (km/h)
 */
const AVERAGE_SPEEDS: Record<TravelMode, number> = {
  [TravelMode.DRIVING]: 60,
  [TravelMode.CYCLING]: 15,
  [TravelMode.BUS]: 30,
  [TravelMode.RIDE]: 50,
};

/**
 * Cost per km for different travel modes
 */
const COST_PER_KM: Record<TravelMode, number> = {
  [TravelMode.DRIVING]: 0.15, // fuel cost
  [TravelMode.CYCLING]: 0,
  [TravelMode.BUS]: 0.05,
  [TravelMode.RIDE]: 0.80,
};

/**
 * Base cost for different travel modes
 */
const BASE_COST: Record<TravelMode, number> = {
  [TravelMode.DRIVING]: 0,
  [TravelMode.CYCLING]: 0,
  [TravelMode.BUS]: 2.50,
  [TravelMode.RIDE]: 5.00,
};

/**
 * Hardcoded distances between common city pairs (km)
 * Format: "origin|destination" -> distance
 */
const HARDCODED_DISTANCES: Record<string, number> = {
  'New York|Boston': 346,
  'Boston|New York': 346,
  'New York|Philadelphia': 151,
  'Philadelphia|New York': 151,
  'New York|Washington DC': 363,
  'Washington DC|New York': 363,
  'Los Angeles|San Francisco': 616,
  'San Francisco|Los Angeles': 616,
  'Los Angeles|San Diego': 193,
  'San Diego|Los Angeles': 193,
  'Chicago|Detroit': 452,
  'Detroit|Chicago': 452,
  'Chicago|Milwaukee': 148,
  'Milwaukee|Chicago': 148,
  'London|Paris': 459,
  'Paris|London': 459,
  'Paris|Amsterdam': 514,
  'Amsterdam|Paris': 514,
  'Berlin|Munich': 586,
  'Munich|Berlin': 586,
};

/**
 * Calculate distance between two locations
 * Uses hardcoded values or estimates based on coordinates
 */
export function calculateDistance(origin: Location, destination: Location): number {
  // Check for hardcoded distance
  const key = `${origin.name}|${destination.name}`;
  if (HARDCODED_DISTANCES[key]) {
    return HARDCODED_DISTANCES[key];
  }

  // If coordinates are available, calculate using Haversine formula
  if (origin.coordinates && destination.coordinates) {
    return haversineDistance(
      origin.coordinates.lat,
      origin.coordinates.lng,
      destination.coordinates.lat,
      destination.coordinates.lng
    );
  }

  // Default fallback: return a random distance between 50-500km
  return Math.floor(Math.random() * 450) + 50;
}

/**
 * Calculate distance using Haversine formula
 */
function haversineDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Earth's radius in km
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function toRad(deg: number): number {
  return deg * (Math.PI / 180);
}

/**
 * Calculate travel time for a specific mode
 */
export function calculateTravelTime(
  distanceKm: number,
  mode: TravelMode
): TravelTimeInfo {
  const speed = AVERAGE_SPEEDS[mode];
  const durationHours = distanceKm / speed;
  const durationMinutes = Math.round(durationHours * 60);
  const estimatedCost = BASE_COST[mode] + (distanceKm * COST_PER_KM[mode]);

  return {
    mode,
    durationMinutes,
    distanceKm,
    estimatedCost: Math.round(estimatedCost * 100) / 100,
  };
}

/**
 * Get all travel options between two locations
 */
export function getAllTravelOptions(
  origin: Location,
  destination: Location
): TravelTimeInfo[] {
  const distance = calculateDistance(origin, destination);

  return Object.values(TravelMode).map((mode) =>
    calculateTravelTime(distance, mode)
  );
}

/**
 * Get travel time for a specific mode between two locations
 */
export function getTravelTimeForMode(
  origin: Location,
  destination: Location,
  mode: TravelMode
): TravelTimeInfo {
  const distance = calculateDistance(origin, destination);
  return calculateTravelTime(distance, mode);
}

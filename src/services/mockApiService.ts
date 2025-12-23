import {
  Location,
  TravelMode,
  TravelTimeInfo,
  TravelTimeRequest,
  TravelTimeResponse,
} from '../models/types';
import { getAllTravelOptions, getTravelTimeForMode } from './travelTimeService';

/**
 * Simulated network delay range (ms)
 */
const MIN_DELAY = 100;
const MAX_DELAY = 500;

/**
 * Simulate network delay
 */
function simulateNetworkDelay(): Promise<void> {
  const delay = Math.floor(Math.random() * (MAX_DELAY - MIN_DELAY)) + MIN_DELAY;
  return new Promise((resolve) => setTimeout(resolve, delay));
}

/**
 * Mock API client for fetching travel times
 * Simulates making API calls to external services like Google Maps, etc.
 */
export class MockApiService {
  private baseUrl: string;

  constructor(baseUrl: string = 'https://api.travel-planner.mock') {
    this.baseUrl = baseUrl;
  }

  /**
   * Fetch travel times for all modes between origin and destination
   */
  async fetchTravelTimes(
    origin: Location,
    destination: Location
  ): Promise<TravelTimeResponse> {
    console.log(
      `[API] Fetching travel times from ${origin.name} to ${destination.name}...`
    );

    // Simulate network delay
    await simulateNetworkDelay();

    // Get travel options using the calculation service
    const travelOptions = getAllTravelOptions(origin, destination);

    console.log(`[API] Received ${travelOptions.length} travel options`);

    return {
      origin,
      destination,
      travelOptions,
    };
  }

  /**
   * Fetch travel time for a specific mode
   */
  async fetchTravelTimeForMode(
    origin: Location,
    destination: Location,
    mode: TravelMode
  ): Promise<TravelTimeInfo> {
    console.log(
      `[API] Fetching ${mode} travel time from ${origin.name} to ${destination.name}...`
    );

    // Simulate network delay
    await simulateNetworkDelay();

    const travelInfo = getTravelTimeForMode(origin, destination, mode);

    console.log(
      `[API] ${mode}: ${travelInfo.durationMinutes} minutes, ${travelInfo.distanceKm} km`
    );

    return travelInfo;
  }

  /**
   * Batch fetch travel times for multiple destinations from a single origin
   */
  async fetchMultipleDestinations(
    origin: Location,
    destinations: Location[]
  ): Promise<TravelTimeResponse[]> {
    console.log(
      `[API] Batch fetching travel times from ${origin.name} to ${destinations.length} destinations...`
    );

    // Make parallel API calls for all destinations
    const promises = destinations.map((destination) =>
      this.fetchTravelTimes(origin, destination)
    );

    const results = await Promise.all(promises);

    console.log(`[API] Batch request completed for ${results.length} routes`);

    return results;
  }

  /**
   * Fetch travel times with multiple origins to a single destination
   * Useful for finding the best starting point
   */
  async fetchFromMultipleSources(
    origins: Location[],
    destination: Location
  ): Promise<TravelTimeResponse[]> {
    console.log(
      `[API] Fetching travel times from ${origins.length} sources to ${destination.name}...`
    );

    // Make parallel API calls for all origins
    const promises = origins.map((origin) =>
      this.fetchTravelTimes(origin, destination)
    );

    const results = await Promise.all(promises);

    console.log(
      `[API] Received travel options from ${results.length} sources`
    );

    return results;
  }

  /**
   * Get the API base URL
   */
  getBaseUrl(): string {
    return this.baseUrl;
  }
}

/**
 * Create a default mock API service instance
 */
export function createMockApiService(baseUrl?: string): MockApiService {
  return new MockApiService(baseUrl);
}

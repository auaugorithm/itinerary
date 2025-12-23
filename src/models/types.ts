/**
 * Available travel modes for getting between destinations
 */
export enum TravelMode {
  DRIVING = 'driving',
  CYCLING = 'cycling',
  BUS = 'bus',
  RIDE = 'ride', // rideshare like Uber/Lyft
}

/**
 * Represents a location (origin or destination)
 */
export interface Location {
  name: string;
  address?: string;
  coordinates?: {
    lat: number;
    lng: number;
  };
}

/**
 * Travel time information for a specific mode
 */
export interface TravelTimeInfo {
  mode: TravelMode;
  durationMinutes: number;
  distanceKm?: number;
  estimatedCost?: number;
}

/**
 * A destination in the trip with arrival information
 */
export interface Destination {
  location: Location;
  travelMode: TravelMode;
  travelTimeMinutes: number;
  arrivalDate: Date;
  departureDate?: Date;
  availableTravelOptions?: TravelTimeInfo[];
}

/**
 * The complete trip itinerary
 */
export interface Trip {
  origin: Location;
  departureDate: Date;
  destinations: Destination[];
}

/**
 * Request for travel time API
 */
export interface TravelTimeRequest {
  origin: Location;
  destination: Location;
  mode?: TravelMode;
}

/**
 * Response from travel time API
 */
export interface TravelTimeResponse {
  origin: Location;
  destination: Location;
  travelOptions: TravelTimeInfo[];
}

/**
 * Configuration for the planner
 */
export interface PlannerConfig {
  useApi: boolean;
  apiBaseUrl?: string;
}

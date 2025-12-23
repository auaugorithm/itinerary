import {
  Location,
  TravelMode,
  Destination,
  Trip,
  PlannerConfig,
  TravelTimeInfo,
} from './models/types';
import { getAllTravelOptions, getTravelTimeForMode } from './services/travelTimeService';
import { MockApiService, createMockApiService } from './services/mockApiService';

/**
 * Input for adding a destination to the trip
 */
export interface DestinationInput {
  location: Location;
  travelMode: TravelMode;
  stayDurationMinutes?: number; // How long to stay at this destination
}

/**
 * Multi-destination trip planner
 * Calculates travel times and arrival dates for multiple destinations
 */
export class MultiDestinationPlanner {
  private config: PlannerConfig;
  private apiService: MockApiService | null = null;

  constructor(config: PlannerConfig = { useApi: false }) {
    this.config = config;
    if (config.useApi) {
      this.apiService = createMockApiService(config.apiBaseUrl);
    }
  }

  /**
   * Plan a trip with multiple destinations
   */
  async planTrip(
    origin: Location,
    departureDate: Date,
    destinationInputs: DestinationInput[]
  ): Promise<Trip> {
    const destinations: Destination[] = [];
    let currentLocation = origin;
    let currentTime = new Date(departureDate);

    for (const input of destinationInputs) {
      const destination = await this.calculateDestination(
        currentLocation,
        input,
        currentTime
      );
      destinations.push(destination);

      // Update current location and time for next leg
      currentLocation = input.location;

      // Calculate departure time from this destination
      if (input.stayDurationMinutes) {
        currentTime = new Date(
          destination.arrivalDate.getTime() + input.stayDurationMinutes * 60 * 1000
        );
        destination.departureDate = currentTime;
      } else {
        // If no stay duration, departure is same as arrival
        currentTime = destination.arrivalDate;
        destination.departureDate = destination.arrivalDate;
      }
    }

    return {
      origin,
      departureDate,
      destinations,
    };
  }

  /**
   * Calculate a single destination with travel time and arrival date
   */
  private async calculateDestination(
    origin: Location,
    input: DestinationInput,
    departureTime: Date
  ): Promise<Destination> {
    let travelTimeInfo: TravelTimeInfo;
    let availableTravelOptions: TravelTimeInfo[] | undefined;

    if (this.config.useApi && this.apiService) {
      // Use API to fetch travel times
      const response = await this.apiService.fetchTravelTimes(
        origin,
        input.location
      );
      availableTravelOptions = response.travelOptions;
      travelTimeInfo =
        response.travelOptions.find((opt) => opt.mode === input.travelMode) ||
        response.travelOptions[0];
    } else {
      // Use local calculation
      travelTimeInfo = getTravelTimeForMode(
        origin,
        input.location,
        input.travelMode
      );
      availableTravelOptions = getAllTravelOptions(origin, input.location);
    }

    // Calculate arrival time
    const arrivalDate = new Date(
      departureTime.getTime() + travelTimeInfo.durationMinutes * 60 * 1000
    );

    return {
      location: input.location,
      travelMode: input.travelMode,
      travelTimeMinutes: travelTimeInfo.durationMinutes,
      arrivalDate,
      availableTravelOptions,
    };
  }

  /**
   * Get all travel options between two locations
   */
  async getTravelOptions(
    origin: Location,
    destination: Location
  ): Promise<TravelTimeInfo[]> {
    if (this.config.useApi && this.apiService) {
      const response = await this.apiService.fetchTravelTimes(
        origin,
        destination
      );
      return response.travelOptions;
    }
    return getAllTravelOptions(origin, destination);
  }

  /**
   * Compare travel options from multiple origins to a single destination
   */
  async compareFromMultipleSources(
    origins: Location[],
    destination: Location
  ): Promise<Map<string, TravelTimeInfo[]>> {
    const results = new Map<string, TravelTimeInfo[]>();

    if (this.config.useApi && this.apiService) {
      const responses = await this.apiService.fetchFromMultipleSources(
        origins,
        destination
      );
      for (const response of responses) {
        results.set(response.origin.name, response.travelOptions);
      }
    } else {
      for (const origin of origins) {
        const options = getAllTravelOptions(origin, destination);
        results.set(origin.name, options);
      }
    }

    return results;
  }

  /**
   * Find the fastest mode of transport for a route
   */
  async findFastestMode(
    origin: Location,
    destination: Location
  ): Promise<TravelTimeInfo> {
    const options = await this.getTravelOptions(origin, destination);
    return options.reduce((fastest, current) =>
      current.durationMinutes < fastest.durationMinutes ? current : fastest
    );
  }

  /**
   * Find the cheapest mode of transport for a route
   */
  async findCheapestMode(
    origin: Location,
    destination: Location
  ): Promise<TravelTimeInfo> {
    const options = await this.getTravelOptions(origin, destination);
    return options.reduce((cheapest, current) =>
      (current.estimatedCost || 0) < (cheapest.estimatedCost || 0)
        ? current
        : cheapest
    );
  }

  /**
   * Format trip itinerary as a readable string
   */
  formatItinerary(trip: Trip): string {
    const lines: string[] = [];
    lines.push('='.repeat(60));
    lines.push('TRIP ITINERARY');
    lines.push('='.repeat(60));
    lines.push(`Origin: ${trip.origin.name}`);
    lines.push(`Departure: ${formatDateTime(trip.departureDate)}`);
    lines.push('');

    trip.destinations.forEach((dest, index) => {
      lines.push(`--- Leg ${index + 1} ---`);
      lines.push(`Destination: ${dest.location.name}`);
      lines.push(`Travel Mode: ${dest.travelMode.toUpperCase()}`);
      lines.push(`Travel Time: ${formatDuration(dest.travelTimeMinutes)}`);
      lines.push(`Arrival: ${formatDateTime(dest.arrivalDate)}`);
      if (dest.departureDate && dest.departureDate > dest.arrivalDate) {
        lines.push(`Departure: ${formatDateTime(dest.departureDate)}`);
      }
      if (dest.availableTravelOptions) {
        lines.push('Available Options:');
        dest.availableTravelOptions.forEach((opt) => {
          lines.push(
            `  - ${opt.mode}: ${formatDuration(opt.durationMinutes)} (${opt.distanceKm?.toFixed(1)} km, $${opt.estimatedCost?.toFixed(2)})`
          );
        });
      }
      lines.push('');
    });

    lines.push('='.repeat(60));
    return lines.join('\n');
  }
}

/**
 * Format a date as a readable string
 */
function formatDateTime(date: Date): string {
  return date.toLocaleString('en-US', {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Format duration in minutes as hours and minutes
 */
function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hours === 0) {
    return `${mins} min`;
  }
  if (mins === 0) {
    return `${hours} hr`;
  }
  return `${hours} hr ${mins} min`;
}

/**
 * Create a planner instance
 */
export function createPlanner(config?: PlannerConfig): MultiDestinationPlanner {
  return new MultiDestinationPlanner(config);
}

import { Location, TravelMode } from './models/types';
import { createPlanner, DestinationInput } from './planner';

// Export all public APIs
export * from './models/types';
export * from './planner';
export * from './services/travelTimeService';
export * from './services/mockApiService';

/**
 * Example usage of the Multi-Destination Planner
 */
async function main() {
  console.log('Multi-Destination Trip Planner\n');

  // Define locations
  const newYork: Location = {
    name: 'New York',
    address: 'New York, NY, USA',
    coordinates: { lat: 40.7128, lng: -74.006 },
  };

  const boston: Location = {
    name: 'Boston',
    address: 'Boston, MA, USA',
    coordinates: { lat: 42.3601, lng: -71.0589 },
  };

  const philadelphia: Location = {
    name: 'Philadelphia',
    address: 'Philadelphia, PA, USA',
    coordinates: { lat: 39.9526, lng: -75.1652 },
  };

  const washingtonDC: Location = {
    name: 'Washington DC',
    address: 'Washington, DC, USA',
    coordinates: { lat: 38.9072, lng: -77.0369 },
  };

  // Example 1: Plan a trip without API (using local calculations)
  console.log('--- Example 1: Local Calculation Mode ---\n');

  const localPlanner = createPlanner({ useApi: false });

  const destinations: DestinationInput[] = [
    {
      location: boston,
      travelMode: TravelMode.DRIVING,
      stayDurationMinutes: 120, // Stay 2 hours in Boston
    },
    {
      location: philadelphia,
      travelMode: TravelMode.BUS,
      stayDurationMinutes: 180, // Stay 3 hours in Philadelphia
    },
    {
      location: washingtonDC,
      travelMode: TravelMode.RIDE,
    },
  ];

  const departureDate = new Date('2024-06-15T08:00:00');
  const trip = await localPlanner.planTrip(newYork, departureDate, destinations);

  console.log(localPlanner.formatItinerary(trip));

  // Example 2: Using API mode (with mocked responses)
  console.log('\n--- Example 2: API Mode ---\n');

  const apiPlanner = createPlanner({
    useApi: true,
    apiBaseUrl: 'https://api.travel-planner.example',
  });

  const apiTrip = await apiPlanner.planTrip(newYork, departureDate, [
    {
      location: boston,
      travelMode: TravelMode.DRIVING,
    },
  ]);

  console.log(apiPlanner.formatItinerary(apiTrip));

  // Example 3: Compare travel options from multiple sources
  console.log('\n--- Example 3: Compare from Multiple Sources ---\n');

  const sources = [newYork, philadelphia, boston];
  const destination = washingtonDC;

  console.log(`Finding best routes to ${destination.name} from multiple cities:\n`);

  const comparison = await localPlanner.compareFromMultipleSources(
    sources,
    destination
  );

  comparison.forEach((options, originName) => {
    console.log(`From ${originName}:`);
    options.forEach((opt) => {
      console.log(
        `  ${opt.mode.padEnd(10)}: ${String(opt.durationMinutes).padStart(4)} min, ${opt.distanceKm?.toFixed(1).padStart(6)} km, $${opt.estimatedCost?.toFixed(2)}`
      );
    });
    console.log('');
  });

  // Example 4: Find fastest and cheapest modes
  console.log('--- Example 4: Find Fastest and Cheapest Modes ---\n');

  const fastest = await localPlanner.findFastestMode(newYork, washingtonDC);
  const cheapest = await localPlanner.findCheapestMode(newYork, washingtonDC);

  console.log(`Route: ${newYork.name} → ${washingtonDC.name}`);
  console.log(
    `Fastest: ${fastest.mode} (${fastest.durationMinutes} min, $${fastest.estimatedCost?.toFixed(2)})`
  );
  console.log(
    `Cheapest: ${cheapest.mode} (${cheapest.durationMinutes} min, $${cheapest.estimatedCost?.toFixed(2)})`
  );
}

// Run the example if this is the main module
main().catch(console.error);

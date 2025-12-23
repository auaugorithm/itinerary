import { Location, TravelMode } from './models/types';
import { createPlanner, DestinationInput, MultiDestinationPlanner } from './planner';
import { calculateDistance, getAllTravelOptions, getTravelTimeForMode } from './services/travelTimeService';

describe('TravelTimeService', () => {
  const newYork: Location = { name: 'New York' };
  const boston: Location = { name: 'Boston' };

  describe('calculateDistance', () => {
    it('should return hardcoded distance for known city pairs', () => {
      const distance = calculateDistance(newYork, boston);
      expect(distance).toBe(346); // Known hardcoded value
    });

    it('should return a fallback distance for unknown city pairs', () => {
      const unknownCity1: Location = { name: 'Unknown City 1' };
      const unknownCity2: Location = { name: 'Unknown City 2' };
      const distance = calculateDistance(unknownCity1, unknownCity2);
      expect(distance).toBeGreaterThanOrEqual(50);
      expect(distance).toBeLessThanOrEqual(500);
    });

    it('should calculate distance using coordinates when available', () => {
      const loc1: Location = {
        name: 'Point A',
        coordinates: { lat: 40.7128, lng: -74.006 },
      };
      const loc2: Location = {
        name: 'Point B',
        coordinates: { lat: 42.3601, lng: -71.0589 },
      };
      const distance = calculateDistance(loc1, loc2);
      expect(distance).toBeGreaterThan(0);
      expect(distance).toBeLessThan(1000);
    });
  });

  describe('getTravelTimeForMode', () => {
    it('should calculate travel time for driving', () => {
      const info = getTravelTimeForMode(newYork, boston, TravelMode.DRIVING);
      expect(info.mode).toBe(TravelMode.DRIVING);
      expect(info.durationMinutes).toBeGreaterThan(0);
      expect(info.distanceKm).toBe(346);
    });

    it('should calculate travel time for cycling', () => {
      const info = getTravelTimeForMode(newYork, boston, TravelMode.CYCLING);
      expect(info.mode).toBe(TravelMode.CYCLING);
      expect(info.durationMinutes).toBeGreaterThan(info.distanceKm! / 60 * 60); // Slower than driving
    });

    it('should include estimated cost', () => {
      const info = getTravelTimeForMode(newYork, boston, TravelMode.RIDE);
      expect(info.estimatedCost).toBeGreaterThan(0);
    });
  });

  describe('getAllTravelOptions', () => {
    it('should return options for all travel modes', () => {
      const options = getAllTravelOptions(newYork, boston);
      expect(options).toHaveLength(4);
      expect(options.map((o) => o.mode)).toContain(TravelMode.DRIVING);
      expect(options.map((o) => o.mode)).toContain(TravelMode.CYCLING);
      expect(options.map((o) => o.mode)).toContain(TravelMode.BUS);
      expect(options.map((o) => o.mode)).toContain(TravelMode.RIDE);
    });
  });
});

describe('MultiDestinationPlanner', () => {
  const newYork: Location = { name: 'New York' };
  const boston: Location = { name: 'Boston' };
  const philadelphia: Location = { name: 'Philadelphia' };

  let planner: MultiDestinationPlanner;

  beforeEach(() => {
    planner = createPlanner({ useApi: false });
  });

  describe('planTrip', () => {
    it('should plan a trip with a single destination', async () => {
      const departureDate = new Date('2024-06-15T08:00:00');
      const destinations: DestinationInput[] = [
        { location: boston, travelMode: TravelMode.DRIVING },
      ];

      const trip = await planner.planTrip(newYork, departureDate, destinations);

      expect(trip.origin).toBe(newYork);
      expect(trip.departureDate).toEqual(departureDate);
      expect(trip.destinations).toHaveLength(1);
      expect(trip.destinations[0].location).toBe(boston);
      expect(trip.destinations[0].travelMode).toBe(TravelMode.DRIVING);
      expect(trip.destinations[0].arrivalDate.getTime()).toBeGreaterThan(
        departureDate.getTime()
      );
    });

    it('should plan a trip with multiple destinations', async () => {
      const departureDate = new Date('2024-06-15T08:00:00');
      const destinations: DestinationInput[] = [
        { location: boston, travelMode: TravelMode.DRIVING, stayDurationMinutes: 60 },
        { location: philadelphia, travelMode: TravelMode.BUS },
      ];

      const trip = await planner.planTrip(newYork, departureDate, destinations);

      expect(trip.destinations).toHaveLength(2);

      // Second destination should depart from first destination
      const firstArrival = trip.destinations[0].arrivalDate;
      const firstDeparture = trip.destinations[0].departureDate!;
      const secondArrival = trip.destinations[1].arrivalDate;

      expect(firstDeparture.getTime()).toBe(firstArrival.getTime() + 60 * 60 * 1000);
      expect(secondArrival.getTime()).toBeGreaterThan(firstDeparture.getTime());
    });

    it('should calculate arrival dates based on travel mode', async () => {
      const departureDate = new Date('2024-06-15T08:00:00');

      const drivingTrip = await planner.planTrip(newYork, departureDate, [
        { location: boston, travelMode: TravelMode.DRIVING },
      ]);

      const cyclingTrip = await planner.planTrip(newYork, departureDate, [
        { location: boston, travelMode: TravelMode.CYCLING },
      ]);

      // Cycling should take longer than driving
      expect(cyclingTrip.destinations[0].arrivalDate.getTime()).toBeGreaterThan(
        drivingTrip.destinations[0].arrivalDate.getTime()
      );
    });
  });

  describe('getTravelOptions', () => {
    it('should return all travel options between locations', async () => {
      const options = await planner.getTravelOptions(newYork, boston);
      expect(options).toHaveLength(4);
    });
  });

  describe('findFastestMode', () => {
    it('should find the fastest travel mode', async () => {
      const fastest = await planner.findFastestMode(newYork, boston);
      expect(fastest.mode).toBe(TravelMode.DRIVING); // Driving is fastest
    });
  });

  describe('findCheapestMode', () => {
    it('should find the cheapest travel mode', async () => {
      const cheapest = await planner.findCheapestMode(newYork, boston);
      expect(cheapest.mode).toBe(TravelMode.CYCLING); // Cycling is free
      expect(cheapest.estimatedCost).toBe(0);
    });
  });

  describe('compareFromMultipleSources', () => {
    it('should compare routes from multiple origins', async () => {
      const origins = [newYork, philadelphia];
      const destination = boston;

      const comparison = await planner.compareFromMultipleSources(origins, destination);

      expect(comparison.size).toBe(2);
      expect(comparison.has('New York')).toBe(true);
      expect(comparison.has('Philadelphia')).toBe(true);
      expect(comparison.get('New York')).toHaveLength(4);
    });
  });

  describe('formatItinerary', () => {
    it('should format the trip itinerary', async () => {
      const departureDate = new Date('2024-06-15T08:00:00');
      const trip = await planner.planTrip(newYork, departureDate, [
        { location: boston, travelMode: TravelMode.DRIVING },
      ]);

      const formatted = planner.formatItinerary(trip);

      expect(formatted).toContain('TRIP ITINERARY');
      expect(formatted).toContain('New York');
      expect(formatted).toContain('Boston');
      expect(formatted).toContain('DRIVING');
    });
  });
});

describe('MultiDestinationPlanner with API mode', () => {
  const newYork: Location = { name: 'New York' };
  const boston: Location = { name: 'Boston' };

  let planner: MultiDestinationPlanner;

  beforeEach(() => {
    planner = createPlanner({ useApi: true });
  });

  it('should plan a trip using API calls', async () => {
    const departureDate = new Date('2024-06-15T08:00:00');
    const trip = await planner.planTrip(newYork, departureDate, [
      { location: boston, travelMode: TravelMode.DRIVING },
    ]);

    expect(trip.destinations).toHaveLength(1);
    expect(trip.destinations[0].availableTravelOptions).toBeDefined();
  });
});

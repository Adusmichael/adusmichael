
import { Corridor, RouteStop } from './types';

export const CORRIDOR_PRICES: Record<Corridor, number> = {
  [Corridor.KUJE_CBD]: 600,
  [Corridor.GWAGWALADA_CBD]: 700,
  [Corridor.NYANYA_CBD]: 600,
  [Corridor.SULEJA_CBD]: 800,
  [Corridor.KUBWA_CBD]: 500,
  [Corridor.AIRPORT_CBD]: 1000,
};

export const PASS_MULTIPLIERS = {
  SINGLE: 1,
  DAILY: 1.8,
  WEEKLY: 10,
  MONTHLY: 35,
};

export const ROUTE_METADATA: Record<string, { start: string, end: string, type: 'Express' | 'City Stops', stops: RouteStop[] }> = {
  [Corridor.KUJE_CBD]: {
    start: 'Kuje Terminal',
    end: 'CBD Central',
    type: 'Express',
    stops: [
      { id: 1, name: 'Kuje Terminal', location: 'Main Gate, Kuje' },
      { id: 2, name: 'Airport Junction', location: 'Along Airport Rd' },
      { id: 3, name: 'City Gate', location: 'National Stadium' },
      { id: 4, name: 'CBD Central', location: 'Central Business District' }
    ]
  },
  [Corridor.AIRPORT_CBD]: {
    start: 'Airport Terminal',
    end: 'CBD Central',
    type: 'Express',
    stops: [
      { id: 1, name: 'Nnamdi Azikiwe Int\'l', location: 'Airport Terminal' },
      { id: 2, name: 'City Gate', location: 'National Stadium' },
      { id: 3, name: 'CBD Central', location: 'Central Business District' }
    ]
  },
  [Corridor.KUBWA_CBD]: {
    start: 'Kubwa Pipeline',
    end: 'CBD Central',
    type: 'City Stops',
    stops: [
      { id: 1, name: 'Kubwa Pipeline', location: 'Main Road' },
      { id: 2, name: 'Gwarimpa Junction', location: 'By the Bridge' },
      { id: 3, name: 'Berger', location: 'Berger Roundabout' },
      { id: 4, name: 'CBD Central', location: 'Central Business District' }
    ]
  },
  'Default': {
    start: 'Central Park',
    end: 'National Museum',
    type: 'City Stops',
    stops: [
      { id: 1, name: 'Central Park', location: 'Central Park' },
      { id: 2, name: 'City Mall', location: 'City Mall' },
      { id: 3, name: 'National Museum', location: 'National Museum' }
    ]
  }
};

export const BUS_STOPS = [
  { name: 'Kuje Terminal', corridor: Corridor.KUJE_CBD },
  { name: 'Berger Roundabout', corridor: Corridor.KUJE_CBD },
  { name: 'CBD Central', corridor: Corridor.KUJE_CBD },
  { name: 'Suleja Main', corridor: Corridor.SULEJA_CBD },
  { name: 'Zuba Interchange', corridor: Corridor.SULEJA_CBD },
  { name: 'Nyanya Bridge', corridor: Corridor.NYANYA_CBD },
  { name: 'Mararaba Boundary', corridor: Corridor.NYANYA_CBD },
];

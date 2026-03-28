
export enum Corridor {
  KUJE_CBD = 'Kuje ↔ CBD',
  GWAGWALADA_CBD = 'Gwagwalada ↔ CBD',
  NYANYA_CBD = 'Nyanya/Mararaba ↔ CBD',
  SULEJA_CBD = 'Suleja ↔ CBD',
  KUBWA_CBD = 'Kubwa ↔ CBD',
  AIRPORT_CBD = 'Airport Road ↔ CBD'
}

export enum PassDuration {
  SINGLE = 'Single Trip',
  DAILY = 'Daily Pass',
  WEEKLY = 'Weekly Pass',
  MONTHLY = 'Monthly Pass'
}

export enum IncidentType {
  BREAKDOWN = 'Breakdown',
  PASSENGER_ISSUE = 'Passenger Issue',
  ACCIDENT = 'Accident',
  DELAY = 'Delay',
  LOST_FOUND = 'Lost & Found'
}

export interface RouteStop {
  id: number;
  name: string;
  location: string;
}

export interface Ticket {
  id: string;
  type: PassDuration;
  corridor: Corridor;
  from: string;
  to: string;
  price: number;
  expiry: Date;
  status: 'paid' | 'validated' | 'used' | 'expired';
  qrCode: string;
  otp: string;
  lastSyncedAt: string;
}

export interface Bus {
  id: string;
  route: Corridor;
  pilot: string;
  lat: number;
  lng: number;
  totalSeats: number;
  occupiedSeats: number;
  eta: number; // minutes
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'alert' | 'info' | 'success';
  time: string;
}

export interface Transaction {
  id: string;
  desc: string;
  corridor?: Corridor;
  amount: number;
  type: 'debit' | 'credit';
  date: string;
}

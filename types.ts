

export enum VehicleType {
  Any = 'Any',
  Sedan = 'Sedan',
  SUV = 'SUV',
  Hatchback = 'Hatchback',
  Motorcycle = 'Motorcycle',
}

export enum ParkingCategory {
  Mall = 'Mall',
  Office = 'Office',
  Theater = 'Theater',
  Public = 'Public',
}

export interface ParkingLocation {
  id: number;
  name: string;
  address: string;
  category: ParkingCategory;
  coords: [number, number];
  pricePerHour: number;
  totalSlots: number;
  availableSlots: number;
  distance: number;
  supportedVehicleTypes: VehicleType[];
}

export interface Booking {
  id: string;
  locationName: string;
  category: ParkingCategory;
  duration: number;
  totalAmount: number;
  date: string;
}

export interface UserStats {
  totalBookings: number;
  activeBookings: number;
  totalSpent: number;
}

export interface PaymentTransaction {
  id: string;
  date: string;
  locationName: string;
  amount: number;
  status: 'Completed' | 'Pending' | 'Failed';
}
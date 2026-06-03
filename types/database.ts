export type UserRole = "customer" | "provider" | "admin";

export type Profile = {
  id: string;
  full_name: string;
  role: UserRole;
  avatar_url?: string | null;
  created_at: string;
};

export type ProviderProfile = {
  id: string;
  user_id: string;
  business_name: string;
  category: string;
  location: string;
  bio: string;
  hourly_rate: number;
  is_verified: boolean;
};

export type BookingStatus = "pending" | "confirmed" | "completed" | "cancelled";

export type Booking = {
  id: string;
  customer_id: string;
  provider_id: string;
  service_id: string;
  booking_date: string;
  status: BookingStatus;
  total_amount: number;
};

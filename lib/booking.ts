export const PLATFORM_FEE_AUD = 3;
export const BOOKING_TIME_ZONE = "Australia/Sydney";

export type BookingSlot = {
  id: string;
  label: string;
  startsAt: string;
};

export const bookingSlots: BookingSlot[] = [
  {
    id: "slot-1",
    label: "Tuesday, 3:00 PM",
    startsAt: "2026-06-02T15:00:00+10:00",
  },
  {
    id: "slot-2",
    label: "Wednesday, 10:00 AM",
    startsAt: "2026-06-03T10:00:00+10:00",
  },
  {
    id: "slot-3",
    label: "Saturday, 1:00 PM",
    startsAt: "2026-06-06T13:00:00+10:00",
  },
];

export function getBookingSlot(slot?: string) {
  if (!slot) {
    return bookingSlots[0];
  }

  return bookingSlots.find((bookingSlot) => bookingSlot.startsAt === slot || bookingSlot.id === slot) ?? bookingSlots[0];
}

export function formatBookingDate(startsAt: string) {
  return new Intl.DateTimeFormat("en-AU", {
    weekday: "long",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    timeZone: BOOKING_TIME_ZONE,
  }).format(new Date(startsAt));
}

export function getBookingTotal(price: number) {
  return price + PLATFORM_FEE_AUD;
}

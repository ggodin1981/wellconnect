import type { Provider } from "@/types/provider";

export const categories = ["Coaching", "Nutrition", "Yoga", "Massage", "Therapy", "Fitness"];

export const providers: Provider[] = [
  {
    id: "maya-santos",
    slug: "maya-santos",
    name: "Maya Santos",
    role: "Holistic Wellness Coach",
    location: "Sydney, AU",
    rating: 4.9,
    price: 75,
    category: "Coaching",
    image: "https://images.unsplash.com/photo-1551836022-deb4988cc6c0?q=80&w=800&auto=format&fit=crop",
    bio: "Maya helps busy professionals build practical wellness routines through mindset, sleep, and stress-management coaching.",
  },
  {
    id: "olivia-chen",
    slug: "olivia-chen",
    name: "Olivia Chen",
    role: "Nutrition Specialist",
    location: "Melbourne, AU",
    rating: 4.8,
    price: 65,
    category: "Nutrition",
    image: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?q=80&w=800&auto=format&fit=crop",
    bio: "Olivia creates simple nutrition plans for sustainable energy, better habits, and long-term health goals.",
  },
  {
    id: "grace-miller",
    slug: "grace-miller",
    name: "Grace Miller",
    role: "Yoga & Mindfulness Trainer",
    location: "Brisbane, AU",
    rating: 5.0,
    price: 55,
    category: "Yoga",
    image: "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?q=80&w=800&auto=format&fit=crop",
    bio: "Grace offers beginner-friendly yoga and mindfulness sessions for balance, mobility, and relaxation.",
  },
];

export const dashboardStats = [
  { label: "Bookings", value: "18" },
  { label: "Revenue", value: "AUD 1.2k" },
  { label: "Reviews", value: "47" },
  { label: "Rating", value: "4.9" },
];

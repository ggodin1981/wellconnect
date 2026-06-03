export type Provider = {
  id: string;
  slug: string;
  name: string;
  role: string;
  location: string;
  rating: number;
  price: number;
  category: string;
  image: string;
  bio: string;
  serviceId?: string;
  serviceName?: string;
  verified?: boolean;
};

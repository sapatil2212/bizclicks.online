import { Briefcase, Building2, Car, Dumbbell, GraduationCap, Hotel, PawPrint, Plane, Scissors, ShoppingBag, Stethoscope, Wrench, type LucideIcon } from "lucide-react";

/**
 * Industries shown in the site's Industries menu: every business category
 * signup offers, plus common ones that sign up as "Other". Each has a page at
 * /industries/<slug>; its copy lives in industry-content.ts. Kept small
 * because the navbar loads it on every page.
 */
export const INDUSTRIES_BASE = "/industries";

export const INDUSTRIES = [
  { slug: "healthcare", name: "Healthcare", desc: "Clinics, hospitals, dental and physiotherapy", icon: Stethoscope },
  { slug: "gyms-and-fitness", name: "Gyms and Fitness", desc: "Gyms, yoga, CrossFit and dance studios", icon: Dumbbell },
  { slug: "salons-and-spas", name: "Salons and Spas", desc: "Salons, spas, barbers and makeup artists", icon: Scissors },
  { slug: "education", name: "Education", desc: "Schools, coaching classes and courses", icon: GraduationCap },
  { slug: "real-estate", name: "Real Estate", desc: "Builders, brokers and property consultants", icon: Building2 },
  { slug: "retail-and-ecommerce", name: "Retail and E-commerce", desc: "Local shops, boutiques and online stores", icon: ShoppingBag },
  { slug: "hotels-and-restaurants", name: "Hotels and Restaurants", desc: "Hotels, resorts, cafes and restaurants", icon: Hotel },
  { slug: "travel-and-events", name: "Travel and Events", desc: "Travel agents, tour and event planners", icon: Plane },
  { slug: "automotive", name: "Automotive", desc: "Car and bike service, garages and dealers", icon: Car },
  { slug: "home-services", name: "Home Services", desc: "Plumbing, electrical, cleaning and repairs", icon: Wrench },
  { slug: "professional-services", name: "Professional Services", desc: "CAs, lawyers, consultants and agencies", icon: Briefcase },
  { slug: "pet-services", name: "Pet Services", desc: "Pet grooming, boarding and training", icon: PawPrint },
] as const satisfies readonly { slug: string; name: string; desc: string; icon: LucideIcon }[];

export type IndustrySlug = (typeof INDUSTRIES)[number]["slug"];

export const industryHref = (slug: IndustrySlug) => `${INDUSTRIES_BASE}/${slug}`;

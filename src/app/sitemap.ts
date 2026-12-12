import { MetadataRoute } from "next";
import { CLINIC_FEATURES, clinicHref } from "@/components/features/clinic/clinic-nav";
import { INDUSTRIES, INDUSTRIES_BASE, industryHref } from "@/components/industries/industry-nav";
import { SITE_URL } from "@/lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = SITE_URL;
  
  const routes = [
    "",
    "/about-us",
    "/contact-us",
    "/privacy-policy",
    "/terms-and-conditions",
    "/refund-policy",
    "/shipping-policy",
    "/features",
    "/pricing",
    "/ai-automation",
    "/shared-team-inbox",
    "/crm",
    "/analytics",
    "/enterprise",
    "/security",
    "/customer-stories",
    "/data-deletion",
    "/whatsapp-broadcast",
    "/qr-codes",
    ...CLINIC_FEATURES.map((f) => clinicHref(f.slug)),
    INDUSTRIES_BASE,
    ...INDUSTRIES.map((i) => industryHref(i.slug)),
    "/integrations",
    "/book-demo",
    "/blog",
    "/careers",
    "/api-docs",
  ];

  return routes.map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date(),
    changeFrequency: "weekly",
    priority: route === "" ? 1.0 : route.includes("-policy") || route.includes("-conditions") ? 0.3 : 0.8,
  }));
}

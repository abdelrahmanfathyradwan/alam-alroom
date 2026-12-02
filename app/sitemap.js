import { categories } from "@/data/properties";
import { getAllProperties } from "@/lib/data";

const SITE_URL = "https://alam-alroom.com";

export default async function sitemap() {
  const properties = await getAllProperties();

  const staticRoutes = [
    { url: `${SITE_URL}/`, changeFrequency: "daily", priority: 1.0 },
    { url: `${SITE_URL}/properties`, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE_URL}/sale`, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE_URL}/rent`, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE_URL}/featured`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_URL}/categories`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_URL}/services`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE_URL}/about`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE_URL}/contact`, changeFrequency: "monthly", priority: 0.7 },
  ];

  const categoryRoutes = categories.map((category) => ({
    url: `${SITE_URL}/categories/${category.slug}`,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  const propertyRoutes = properties.map((property) => ({
    url: `${SITE_URL}/properties/${property.id}`,
    lastModified: property.createdAt ? new Date(property.createdAt) : new Date(),
    changeFrequency: "weekly",
    priority: 0.85,
  }));

  return [...staticRoutes, ...categoryRoutes, ...propertyRoutes];
}

import { cacheTag } from "next/cache";
import { properties as staticProperties } from "@/data/properties";
import {
  mission as staticMission,
  services as staticServices,
  site as staticSite,
  stats as staticStats,
  vision as staticVision,
  whyChoose as staticWhyChoose,
} from "@/data/site";
import { getSupabasePublicClient } from "./supabase/public";

export const defaultHero = {
  eyebrow: "وسيطك العقاري الموثوق في مصر",
  title: "اعثر على العقار الذي",
  highlight: "يليق بطموحك",
  text: "من قلب مرسى مطروح إلى أرقى مواقع مصر، نقدم لك عقارات فاخرة مختارة بعناية واستشارات موثوقة من خبراء يعرفون السوق المصري حق المعرفة.",
};

export function mapRowToProperty(row) {
  return {
    id: row.id,
    reference: row.reference,
    title: row.title,
    purpose: row.purpose,
    type: row.type,
    price: Number(row.price ?? 0),
    area: Number(row.area ?? 0),
    bedrooms: Number(row.bedrooms ?? 0),
    bathrooms: Number(row.bathrooms ?? 0),
    governorate: row.governorate ?? "",
    city: row.city ?? "",
    district: row.district ?? "",
    address: row.address ?? "",
    coordinates:
      row.coordinates && typeof row.coordinates === "object"
        ? {
            lat: Number(row.coordinates.lat ?? 30.0444),
            lng: Number(row.coordinates.lng ?? 31.2357),
          }
        : { lat: 30.0444, lng: 31.2357 },
    description: row.description ?? "",
    features: Array.isArray(row.features) ? row.features : [],
    images:
      Array.isArray(row.images) && row.images.length > 0
        ? row.images
        : ["/images/properties/apartment-building.jpg"],
    featured: Boolean(row.featured),
    createdAt: row.created_at ?? new Date().toISOString().slice(0, 10),
  };
}

export async function getAllProperties() {
  "use cache";
  cacheTag("properties");

  const supabase = getSupabasePublicClient();
  if (!supabase) {
    return staticProperties;
  }

  try {
    const { data, error } = await supabase
      .from("properties")
      .select("*")
      .order("created_at", { ascending: false });

    if (error || !data || data.length === 0) {
      return staticProperties;
    }

    return data.map(mapRowToProperty);
  } catch {
    return staticProperties;
  }
}

export async function getPropertyByIdAsync(id) {
  const all = await getAllProperties();
  return all.find((property) => property.id === id) ?? null;
}

export async function getFeaturedPropertiesAsync() {
  const all = await getAllProperties();
  return all
    .filter((property) => property.featured)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

export async function getPropertiesByPurposeAsync(purpose) {
  const all = await getAllProperties();
  return all
    .filter((property) => property.purpose === purpose)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

export async function getCategoryCountAsync(category) {
  const all = await getAllProperties();
  return all.filter((property) => category.types.includes(property.type)).length;
}

export async function getSimilarPropertiesAsync(property, count = 3) {
  if (!property) return [];
  const all = await getAllProperties();

  return all
    .filter((item) => item.id !== property.id)
    .map((item) => {
      let score = 0;
      if (item.type === property.type) score += 3;
      if (item.city === property.city) score += 2;
      if (item.governorate === property.governorate) score += 1;
      if (item.purpose === property.purpose) score += 1;
      return { item, score };
    })
    .sort(
      (a, b) =>
        b.score - a.score ||
        new Date(b.item.createdAt) - new Date(a.item.createdAt),
    )
    .slice(0, count)
    .map(({ item }) => item);
}

export async function getSiteContent() {
  "use cache";
  cacheTag("site-settings");

  const defaults = {
    site: staticSite,
    hero: defaultHero,
    vision: staticVision,
    mission: staticMission,
    whyChoose: staticWhyChoose,
    stats: staticStats,
    services: staticServices,
  };

  const supabase = getSupabasePublicClient();
  if (!supabase) {
    return defaults;
  }

  try {
    const { data, error } = await supabase
      .from("site_settings")
      .select("data")
      .eq("id", "default")
      .maybeSingle();

    if (error || !data?.data) {
      return defaults;
    }

    const saved = data.data;
    return {
      site: {
        ...defaults.site,
        ...(saved.site ?? {}),
        social: Array.isArray(saved.site?.social)
          ? saved.site.social
          : defaults.site.social,
      },
      hero: { ...defaults.hero, ...(saved.hero ?? {}) },
      vision: saved.vision ?? defaults.vision,
      mission: saved.mission ?? defaults.mission,
      whyChoose: Array.isArray(saved.whyChoose)
        ? saved.whyChoose
        : defaults.whyChoose,
      stats: Array.isArray(saved.stats) ? saved.stats : defaults.stats,
      services: Array.isArray(saved.services)
        ? saved.services
        : defaults.services,
    };
  } catch {
    return defaults;
  }
}

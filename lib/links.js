import { site as defaultSite } from "@/data/site";
import { formatPropertyPrice } from "@/lib/format";

export function buildWhatsAppUrl(
  message = defaultSite.whatsappMessage,
  siteConfig = defaultSite,
) {
  const number = siteConfig?.whatsapp || defaultSite.whatsapp;
  const text = message ?? siteConfig?.whatsappMessage ?? defaultSite.whatsappMessage;
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}

export function buildPropertyWhatsAppUrl(property, siteConfig = defaultSite) {
  const message = [
    "مرحبًا، أنا مهتم بالعقار التالي:",
    property.title,
    `رقم المرجع: ${property.reference}`,
    `السعر: ${formatPropertyPrice(property)}`,
  ].join("\n");

  return buildWhatsAppUrl(message, siteConfig);
}

export function buildMapUrl(coordinates) {
  return `https://www.google.com/maps?q=${coordinates.lat},${coordinates.lng}`;
}

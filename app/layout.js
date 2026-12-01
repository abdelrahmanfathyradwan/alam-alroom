import { Cairo, Tajawal } from "next/font/google";
import Header from "@/components/Header/Header";
import Footer from "@/components/Footer/Footer";
import WhatsAppFloat from "@/components/WhatsAppFloat/WhatsAppFloat";
import { site as staticSite } from "@/data/site";
import { getSiteContent } from "@/lib/data";
import "./globals.css";
import styles from "./layout.module.css";

const cairo = Cairo({
  subsets: ["arabic", "latin"],
  variable: "--font-cairo",
  display: "swap",
});

const tajawal = Tajawal({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "700", "800"],
  variable: "--font-tajawal",
  display: "swap",
});

export const metadata = {
  metadataBase: new URL("https://alamal-realestate.com"),
  title: {
    default: `${staticSite.name} | عقارات فاخرة في مصر`,
    template: `%s | ${staticSite.name}`,
  },
  description: staticSite.description,
  applicationName: staticSite.name,
  keywords: [
    "عقارات مصر",
    "شقق للبيع",
    "فيلات للبيع",
    "شقق للإيجار",
    "مرسى مطروح",
    "عقارات فاخرة",
    "وسيط عقاري",
  ],
  openGraph: {
    type: "website",
    locale: "ar_EG",
    siteName: staticSite.name,
    title: `${staticSite.name} | عقارات فاخرة في مصر`,
    description: staticSite.description,
  },
  twitter: {
    card: "summary_large_image",
    title: `${staticSite.name} | عقارات فاخرة في مصر`,
    description: staticSite.description,
  },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#11171C",
};

export default async function RootLayout({ children }) {
  const { site } = await getSiteContent();

  return (
    <html lang="ar" dir="rtl" className={`${cairo.variable} ${tajawal.variable}`}>
      <body className={styles.body}>
        <a href="#main-content" className={styles.skipLink}>
          تجاوز إلى المحتوى الرئيسي
        </a>
        <Header site={site} />
        <main id="main-content" className={styles.main}>
          {children}
        </main>
        <Footer site={site} />
        <WhatsAppFloat site={site} />
      </body>
    </html>
  );
}

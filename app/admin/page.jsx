import AdminDashboard from "@/components/AdminDashboard/AdminDashboard";
import { getSiteContent } from "@/lib/data";

export const metadata = {
  title: "لوحة إدارة الموقع",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminPage() {
  const defaultSiteContent = await getSiteContent();

  return <AdminDashboard defaultSiteContent={defaultSiteContent} />;
}

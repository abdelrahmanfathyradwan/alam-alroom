"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { properties as staticProperties } from "@/data/properties";
import { formatPropertyPrice } from "@/lib/format";
import { getPurposeLabel, getTypeLabel } from "@/lib/properties";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import shared from "@/styles/shared.module.css";
import PropertyFormModal from "./PropertyFormModal";
import SiteContentEditor from "./SiteContentEditor";
import styles from "./AdminDashboard.module.css";

function mapDbRow(row) {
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
    coordinates: row.coordinates ?? { lat: 30.0444, lng: 31.2357 },
    description: row.description ?? "",
    features: Array.isArray(row.features) ? row.features : [],
    images: Array.isArray(row.images) ? row.images : [],
    featured: Boolean(row.featured),
    createdAt: row.created_at ?? new Date().toISOString().slice(0, 10),
  };
}

export default function AdminDashboard({ defaultSiteContent }) {
  const configured = isSupabaseConfigured();

  const [authLoading, setAuthLoading] = useState(configured);
  const [user, setUser] = useState(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [signingIn, setSigningIn] = useState(false);

  const [activeTab, setActiveTab] = useState("properties");
  const [properties, setProperties] = useState([]);
  const [siteContent, setSiteContent] = useState(defaultSiteContent);
  const [loadingData, setLoadingData] = useState(false);
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState({ type: "", message: "" });
  const [editingProperty, setEditingProperty] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const fetchDashboardData = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    setLoadingData(true);
    try {
      const [{ data: propRows, error: propErr }, { data: siteRow }] =
        await Promise.all([
          supabase
            .from("properties")
            .select("*")
            .order("created_at", { ascending: false }),
          supabase
            .from("site_settings")
            .select("data")
            .eq("id", "default")
            .maybeSingle(),
        ]);

      if (propErr) {
        setNotice({ type: "error", message: propErr.message });
      } else {
        setProperties((propRows ?? []).map(mapDbRow));
      }

      if (siteRow?.data) {
        setSiteContent((prev) => ({
          ...prev,
          ...siteRow.data,
          site: { ...prev.site, ...(siteRow.data.site ?? {}) },
          hero: { ...prev.hero, ...(siteRow.data.hero ?? {}) },
        }));
      }
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    if (!configured) return;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    supabase.auth.getUser().then(({ data }) => {
      setUser(data?.user ?? null);
      setAuthLoading(false);
      if (data?.user) {
        fetchDashboardData();
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      const nextUser = session?.user ?? null;
      setUser(nextUser);
      if (nextUser) {
        fetchDashboardData();
      }
    });

    return () => subscription.unsubscribe();
  }, [configured, fetchDashboardData]);

  const handleLogin = async (e) => {
    e.preventDefault();
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    setSigningIn(true);
    setLoginError("");
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    setSigningIn(false);

    if (error) {
      setLoginError("بيانات الدخول غير صحيحة أو لم يتم تفعيل الحساب.");
    }
  };

  const handleLogout = async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    await supabase.auth.signOut();
    setUser(null);
  };

  const handleDeleteProperty = async (property) => {
    const confirmed = window.confirm(
      `هل أنت متأكد من حذف العقار "${property.title}"؟`,
    );
    if (!confirmed) return;

    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    const { error } = await supabase
      .from("properties")
      .delete()
      .eq("id", property.id);

    if (error) {
      setNotice({ type: "error", message: error.message });
      return;
    }

    await fetch("/api/revalidate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tags: ["properties"] }),
    });

    setNotice({ type: "success", message: "تم حذف العقار بنجاح." });
    fetchDashboardData();
  };

  const handleSeedInitialData = async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    setSeeding(true);
    setNotice({ type: "", message: "" });

    try {
      const rows = staticProperties.map((p) => ({
        id: p.id,
        reference: p.reference,
        title: p.title,
        purpose: p.purpose,
        type: p.type,
        price: p.price,
        area: p.area,
        bedrooms: p.bedrooms,
        bathrooms: p.bathrooms,
        governorate: p.governorate,
        city: p.city,
        district: p.district,
        address: p.address,
        coordinates: p.coordinates,
        description: p.description,
        features: p.features,
        images: p.images,
        featured: Boolean(p.featured),
        created_at: p.createdAt,
        updated_at: new Date().toISOString(),
      }));

      const { error: propErr } = await supabase
        .from("properties")
        .upsert(rows, { onConflict: "id" });
      if (propErr) throw propErr;

      const { error: siteErr } = await supabase.from("site_settings").upsert(
        {
          id: "default",
          data: defaultSiteContent,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "id" },
      );
      if (siteErr) throw siteErr;

      await fetch("/api/revalidate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tags: ["properties", "site-settings"] }),
      });

      setNotice({
        type: "success",
        message: "تم استيراد جميع العقارات والمحتوى الأساسي إلى Supabase بنجاح.",
      });
      fetchDashboardData();
    } catch (err) {
      setNotice({
        type: "error",
        message: err?.message || "تعذر استيراد البيانات الأولية.",
      });
    } finally {
      setSeeding(false);
    }
  };

  const filteredProperties = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return properties;
    return properties.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.reference.toLowerCase().includes(q) ||
        p.city.toLowerCase().includes(q) ||
        p.governorate.toLowerCase().includes(q),
    );
  }, [properties, search]);

  if (!configured) {
    return (
      <div className={styles.page}>
        <div className={shared.container}>
          <div className={styles.setupCard}>
            <h1>إعداد لوحة التحكم (Supabase)</h1>
            <p className={styles.muted}>
              لتفعيل لوحة التحكم، أضف مفاتيح مشروع Supabase في ملف{" "}
              <code>.env.local</code> (وفي إعدادات Environment Variables على
              Vercel):
            </p>
            <pre className={styles.codeBlock}>
              {`NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co\nNEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_ANON_KEY`}
            </pre>
            <p className={styles.muted}>
              ثم نفّذ ملف <code>supabase/schema.sql</code> داخل Supabase SQL
              Editor وأنشئ حساب أدمن من قسم Authentication.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (authLoading) {
    return (
      <div className={styles.page}>
        <div className={shared.container}>
          <div className={styles.loginCard}>
            <p className={styles.muted}>جاري التحقق من الجلسة...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className={styles.page}>
        <div className={shared.container}>
          <form className={styles.loginCard} onSubmit={handleLogin}>
            <h1>تسجيل دخول لوحة التحكم</h1>
            <p className={styles.muted} style={{ marginBottom: 20 }}>
              أدخل بيانات حساب الإدارة للوصول إلى إدارة العقارات والمحتوى.
            </p>

            {loginError && (
              <div className={`${styles.notice} ${styles.noticeError}`}>
                {loginError}
              </div>
            )}

            <div className={styles.formGroup}>
              <label>البريد الإلكتروني</label>
              <input
                type="email"
                className={styles.input}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className={styles.formGroup}>
              <label>كلمة المرور</label>
              <input
                type="password"
                className={styles.input}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <button
              type="submit"
              className={styles.btnPrimary}
              style={{ width: "100%" }}
              disabled={signingIn}
            >
              {signingIn ? "جاري الدخول..." : "دخول"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <div className={shared.container}>
        <div className={styles.topBar}>
          <div className={styles.topBarTitle}>
            <h1>لوحة إدارة الموقع</h1>
            <p>{user.email}</p>
          </div>
          <div className={styles.topBarActions}>
            <Link href="/" className={styles.btnLightOutline}>
              معاينة الموقع
            </Link>
            <button
              type="button"
              className={styles.btnLightOutline}
              onClick={handleLogout}
            >
              تسجيل الخروج
            </button>
          </div>
        </div>

        <div className={styles.tabs}>
          <button
            type="button"
            className={`${styles.tabBtn} ${
              activeTab === "properties" ? styles.tabBtnActive : ""
            }`}
            onClick={() => setActiveTab("properties")}
          >
            إدارة العقارات ({properties.length})
          </button>
          <button
            type="button"
            className={`${styles.tabBtn} ${
              activeTab === "site" ? styles.tabBtnActive : ""
            }`}
            onClick={() => setActiveTab("site")}
          >
            المحتوى الأساسي للموقع
          </button>
        </div>

        {notice.message && (
          <div
            className={`${styles.notice} ${
              notice.type === "error"
                ? styles.noticeError
                : notice.type === "info"
                  ? styles.noticeInfo
                  : styles.noticeSuccess
            }`}
          >
            {notice.message}
          </div>
        )}

        {activeTab === "properties" ? (
          <>
            <div className={styles.toolbar}>
              <input
                type="search"
                className={styles.searchInput}
                placeholder="ابحث بالعنوان أو المرجع أو المدينة..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <div className={styles.inlineRow}>
                {properties.length === 0 && !loadingData && (
                  <button
                    type="button"
                    className={styles.btnSecondary}
                    onClick={handleSeedInitialData}
                    disabled={seeding}
                  >
                    {seeding ? "جاري الاستيراد..." : "استيراد العقارات الافتراضية"}
                  </button>
                )}
                <button
                  type="button"
                  className={styles.btnPrimary}
                  onClick={() => {
                    setEditingProperty(null);
                    setModalOpen(true);
                  }}
                >
                  + إضافة عقار جديد
                </button>
              </div>
            </div>

            {loadingData ? (
              <p className={styles.muted}>جاري تحميل العقارات...</p>
            ) : filteredProperties.length === 0 ? (
              <div className={`${styles.notice} ${styles.noticeInfo}`}>
                لا توجد عقارات في قاعدة البيانات حاليًا. يمكنك إضافة عقار جديد أو
                استيراد العقارات الافتراضية بزر واحد.
              </div>
            ) : (
              <div className={styles.grid}>
                {filteredProperties.map((property) => (
                  <article key={property.id} className={styles.card}>
                    <div className={styles.cardMedia}>
                      <img
                        src={
                          property.images?.[0] ||
                          "/images/properties/apartment-building.jpg"
                        }
                        alt={property.title}
                        className={styles.cardImg}
                      />
                      <div className={styles.badgeRow}>
                        <span className={styles.badge}>
                          {getPurposeLabel(property.purpose)}
                        </span>
                        <span className={styles.badge}>
                          {getTypeLabel(property.type)}
                        </span>
                        {property.featured && (
                          <span className={`${styles.badge} ${styles.badgeGold}`}>
                            مميز
                          </span>
                        )}
                      </div>
                    </div>

                    <div className={styles.cardBody}>
                      <span className={styles.cardRef}>{property.reference}</span>
                      <h2 className={styles.cardTitle}>{property.title}</h2>
                      <div className={styles.cardPrice}>
                        {formatPropertyPrice(property)}
                      </div>
                      <div className={styles.cardMeta}>
                        {property.governorate} - {property.city} • {property.area}{" "}
                        م² • {property.images?.length ?? 0} صور
                      </div>

                      <div className={styles.cardActions}>
                        <button
                          type="button"
                          className={styles.btnSecondary}
                          style={{ flex: 1 }}
                          onClick={() => {
                            setEditingProperty(property);
                            setModalOpen(true);
                          }}
                        >
                          تعديل البيانات والصور
                        </button>
                        <button
                          type="button"
                          className={styles.btnDanger}
                          onClick={() => handleDeleteProperty(property)}
                        >
                          حذف
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </>
        ) : (
          <SiteContentEditor
            initialContent={siteContent}
            onSaved={fetchDashboardData}
          />
        )}

        {modalOpen && (
          <PropertyFormModal
            property={editingProperty}
            onClose={() => setModalOpen(false)}
            onSaved={() => {
              setModalOpen(false);
              setNotice({
                type: "success",
                message: editingProperty
                  ? "تم تحديث بيانات العقار بنجاح."
                  : "تمت إضافة العقار الجديد بنجاح.",
              });
              fetchDashboardData();
            }}
          />
        )}
      </div>
    </div>
  );
}

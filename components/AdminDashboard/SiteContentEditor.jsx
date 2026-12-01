"use client";

import { useState } from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import styles from "./AdminDashboard.module.css";

export default function SiteContentEditor({ initialContent, onSaved }) {
  const [site, setSite] = useState(initialContent.site);
  const [hero, setHero] = useState(initialContent.hero);
  const [vision, setVision] = useState(initialContent.vision);
  const [mission, setMission] = useState(initialContent.mission);
  const [whyText, setWhyText] = useState(
    (initialContent.whyChoose ?? []).join("\n"),
  );
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState({ type: "", message: "" });

  const updateSite = (key, value) => {
    setSite((prev) => ({ ...prev, [key]: value }));
  };

  const updateSocial = (name, href) => {
    setSite((prev) => ({
      ...prev,
      social: (prev.social ?? []).map((item) =>
        item.name === name ? { ...item, href } : item,
      ),
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    setSaving(true);
    setStatus({ type: "", message: "" });

    try {
      const payload = {
        site,
        hero,
        vision,
        mission,
        whyChoose: whyText
          .split("\n")
          .map((line) => line.trim())
          .filter(Boolean),
      };

      const { error } = await supabase.from("site_settings").upsert(
        {
          id: "default",
          data: payload,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "id" },
      );

      if (error) throw error;

      await fetch("/api/revalidate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tags: ["site-settings"] }),
      });

      setStatus({ type: "success", message: "تم حفظ المحتوى الأساسي للموقع بنجاح." });
      onSaved?.();
    } catch (err) {
      setStatus({
        type: "error",
        message: err?.message || "حدث خطأ أثناء حفظ المحتوى.",
      });
    } finally {
      setSaving(false);
    }
  };

  const facebookHref =
    site.social?.find((s) => s.name === "facebook")?.href ?? "";
  const youtubeHref =
    site.social?.find((s) => s.name === "youtube")?.href ?? "";

  return (
    <form className={styles.siteEditorCard} onSubmit={handleSave}>
      {status.message && (
        <div
          className={`${styles.notice} ${
            status.type === "error" ? styles.noticeError : styles.noticeSuccess
          }`}
        >
          {status.message}
        </div>
      )}

      <div className={styles.sectionBox}>
        <h3>الهوية وبيانات التواصل</h3>
        <div className={styles.formGrid}>
          <div className={styles.formGroup}>
            <label>اسم الموقع / المكتب</label>
            <input
              className={styles.input}
              value={site.name ?? ""}
              onChange={(e) => updateSite("name", e.target.value)}
            />
          </div>
          <div className={styles.formGroup}>
            <label>الشعار اللفظي (Tagline)</label>
            <input
              className={styles.input}
              value={site.tagline ?? ""}
              onChange={(e) => updateSite("tagline", e.target.value)}
            />
          </div>
          <div className={styles.formGroup}>
            <label>رقم الهاتف (للاتصال المباشر)</label>
            <input
              className={styles.input}
              value={site.phone ?? ""}
              onChange={(e) => updateSite("phone", e.target.value)}
            />
          </div>
          <div className={styles.formGroup}>
            <label>رقم الهاتف (كما يظهر للزوار)</label>
            <input
              className={styles.input}
              value={site.phoneDisplay ?? ""}
              onChange={(e) => updateSite("phoneDisplay", e.target.value)}
            />
          </div>
          <div className={styles.formGroup}>
            <label>رقم الواتساب (بالصيغة الدولية بدون +)</label>
            <input
              className={styles.input}
              value={site.whatsapp ?? ""}
              onChange={(e) => updateSite("whatsapp", e.target.value)}
            />
          </div>
          <div className={styles.formGroup}>
            <label>البريد الإلكتروني</label>
            <input
              type="email"
              className={styles.input}
              value={site.email ?? ""}
              onChange={(e) => updateSite("email", e.target.value)}
            />
          </div>
          <div className={styles.formGroup}>
            <label>العنوان الكامل</label>
            <input
              className={styles.input}
              value={site.address ?? ""}
              onChange={(e) => updateSite("address", e.target.value)}
            />
          </div>
          <div className={styles.formGroup}>
            <label>العنوان المختصر</label>
            <input
              className={styles.input}
              value={site.addressShort ?? ""}
              onChange={(e) => updateSite("addressShort", e.target.value)}
            />
          </div>
          <div className={styles.formGroup}>
            <label>ساعات العمل</label>
            <input
              className={styles.input}
              value={site.workingHours ?? ""}
              onChange={(e) => updateSite("workingHours", e.target.value)}
            />
          </div>
          <div className={styles.formGroup}>
            <label>ساعات العمل يوم الجمعة</label>
            <input
              className={styles.input}
              value={site.workingHoursFriday ?? ""}
              onChange={(e) => updateSite("workingHoursFriday", e.target.value)}
            />
          </div>
          <div className={styles.formGroup}>
            <label>رابط فيسبوك</label>
            <input
              className={styles.input}
              value={facebookHref}
              onChange={(e) => updateSocial("facebook", e.target.value)}
            />
          </div>
          <div className={styles.formGroup}>
            <label>رابط يوتيوب</label>
            <input
              className={styles.input}
              value={youtubeHref}
              onChange={(e) => updateSocial("youtube", e.target.value)}
            />
          </div>
        </div>

        <div className={styles.formGroup}>
          <label>نبذة تعريفية عن الموقع (الفوتر والوصف العام)</label>
          <textarea
            className={styles.textarea}
            value={site.description ?? ""}
            onChange={(e) => updateSite("description", e.target.value)}
          />
        </div>
      </div>

      <div className={styles.sectionBox}>
        <h3>محتوى الواجهة الرئيسية (Hero)</h3>
        <div className={styles.formGrid}>
          <div className={styles.formGroup}>
            <label>العنوان الفرعي العلوي</label>
            <input
              className={styles.input}
              value={hero.eyebrow ?? ""}
              onChange={(e) => setHero((p) => ({ ...p, eyebrow: e.target.value }))}
            />
          </div>
          <div className={styles.formGroup}>
            <label>العنوان الرئيسي</label>
            <input
              className={styles.input}
              value={hero.title ?? ""}
              onChange={(e) => setHero((p) => ({ ...p, title: e.target.value }))}
            />
          </div>
          <div className={styles.formGroup}>
            <label>الكلمة المميزة باللون الذهبي</label>
            <input
              className={styles.input}
              value={hero.highlight ?? ""}
              onChange={(e) =>
                setHero((p) => ({ ...p, highlight: e.target.value }))
              }
            />
          </div>
        </div>
        <div className={styles.formGroup}>
          <label>النص الترحيبي أسفل العنوان</label>
          <textarea
            className={styles.textarea}
            value={hero.text ?? ""}
            onChange={(e) => setHero((p) => ({ ...p, text: e.target.value }))}
          />
        </div>
      </div>

      <div className={styles.sectionBox}>
        <h3>الرؤية والرسالة والمميزات</h3>
        <div className={styles.formGrid}>
          <div className={styles.formGroup}>
            <label>الرؤية</label>
            <textarea
              className={styles.textarea}
              value={vision}
              onChange={(e) => setVision(e.target.value)}
            />
          </div>
          <div className={styles.formGroup}>
            <label>الرسالة</label>
            <textarea
              className={styles.textarea}
              value={mission}
              onChange={(e) => setMission(e.target.value)}
            />
          </div>
        </div>
        <div className={styles.formGroup}>
          <label>لماذا تختارنا؟ (كل نقطة في سطر منفصل)</label>
          <textarea
            className={styles.textarea}
            value={whyText}
            onChange={(e) => setWhyText(e.target.value)}
          />
        </div>
      </div>

      <div className={styles.modalFooter}>
        <button type="submit" className={styles.btnPrimary} disabled={saving}>
          {saving ? "جاري الحفظ..." : "حفظ المحتوى الأساسي"}
        </button>
      </div>
    </form>
  );
}

"use client";

import { useState } from "react";
import {
  citiesByGovernorate,
  governorates,
  propertyTypes,
  purposes,
} from "@/data/properties";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import styles from "./AdminDashboard.module.css";

function createInitialForm(property) {
  if (property) {
    return {
      ...property,
      coordinates: property.coordinates ?? { lat: 30.0444, lng: 31.2357 },
      features: Array.isArray(property.features) ? property.features : [],
      images: Array.isArray(property.images) ? property.images : [],
    };
  }

  const defaultGov = governorates[0] ?? "القاهرة";
  const defaultCity = citiesByGovernorate[defaultGov]?.[0] ?? "";

  return {
    id: "",
    reference: `AM-${Math.floor(1000 + Math.random() * 9000)}`,
    title: "",
    purpose: "sale",
    type: "apartment",
    price: "",
    area: "",
    bedrooms: 3,
    bathrooms: 2,
    governorate: defaultGov,
    city: defaultCity,
    district: "",
    address: "",
    coordinates: { lat: 30.0444, lng: 31.2357 },
    description: "",
    features: [],
    images: [],
    featured: false,
    createdAt: new Date().toISOString().slice(0, 10),
  };
}

function buildSlugId(title, reference) {
  const cleanRef = (reference || "prop")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `${cleanRef || "prop"}-${Date.now().toString(36)}`;
}

export default function PropertyFormModal({ property, onClose, onSaved }) {
  const isEdit = Boolean(property);
  const [form, setForm] = useState(() => createInitialForm(property));
  const [featureInput, setFeatureInput] = useState("");
  const [imageUrlInput, setImageUrlInput] = useState("");
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const availableCities = citiesByGovernorate[form.governorate] ?? [];

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleGovernorateChange = (gov) => {
    const cities = citiesByGovernorate[gov] ?? [];
    setForm((prev) => ({
      ...prev,
      governorate: gov,
      city: cities.includes(prev.city) ? prev.city : (cities[0] ?? ""),
    }));
  };

  const addFeature = () => {
    const trimmed = featureInput.trim();
    if (!trimmed || form.features.includes(trimmed)) return;
    updateField("features", [...form.features, trimmed]);
    setFeatureInput("");
  };

  const removeFeature = (idx) => {
    updateField(
      "features",
      form.features.filter((_, i) => i !== idx),
    );
  };

  const addImageUrl = () => {
    const trimmed = imageUrlInput.trim();
    if (!trimmed) return;
    updateField("images", [...form.images, trimmed]);
    setImageUrlInput("");
  };

  const handleImageUpload = async (event) => {
    const files = Array.from(event.target.files ?? []);
    if (files.length === 0) return;

    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setError("تعذر الاتصال بـ Supabase.");
      return;
    }

    setUploading(true);
    setError("");

    try {
      const uploadedUrls = [];
      for (const file of files) {
        const ext = file.name.split(".").pop() || "jpg";
        const filePath = `properties/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
        const { error: uploadError } = await supabase.storage
          .from("property-images")
          .upload(filePath, file, { upsert: false });

        if (uploadError) throw uploadError;

        const { data: urlData } = supabase.storage
          .from("property-images")
          .getPublicUrl(filePath);

        if (urlData?.publicUrl) {
          uploadedUrls.push(urlData.publicUrl);
        }
      }

      updateField("images", [...form.images, ...uploadedUrls]);
    } catch (err) {
      setError(err?.message || "حدث خطأ أثناء رفع الصور.");
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  };

  const setAsCover = (idx) => {
    if (idx === 0) return;
    const next = [...form.images];
    const [picked] = next.splice(idx, 1);
    next.unshift(picked);
    updateField("images", next);
  };

  const removeImage = (idx) => {
    updateField(
      "images",
      form.images.filter((_, i) => i !== idx),
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      setError("يرجى إدخال عنوان العقار.");
      return;
    }

    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    setSaving(true);
    setError("");

    try {
      const id = isEdit
        ? form.id
        : form.id.trim() || buildSlugId(form.title, form.reference);

      const payload = {
        id,
        reference: form.reference.trim() || "AM-1000",
        title: form.title.trim(),
        purpose: form.purpose,
        type: form.type,
        price: Number(form.price || 0),
        area: Number(form.area || 0),
        bedrooms: Number(form.bedrooms || 0),
        bathrooms: Number(form.bathrooms || 0),
        governorate: form.governorate,
        city: form.city,
        district: form.district.trim(),
        address: form.address.trim(),
        coordinates: {
          lat: Number(form.coordinates?.lat ?? 30.0444),
          lng: Number(form.coordinates?.lng ?? 31.2357),
        },
        description: form.description.trim(),
        features: form.features,
        images:
          form.images.length > 0
            ? form.images
            : ["/images/properties/apartment-building.jpg"],
        featured: Boolean(form.featured),
        created_at: form.createdAt || new Date().toISOString().slice(0, 10),
        updated_at: new Date().toISOString(),
      };

      const { error: dbError } = isEdit
        ? await supabase.from("properties").update(payload).eq("id", id)
        : await supabase.from("properties").insert(payload);

      if (dbError) throw dbError;

      await fetch("/api/revalidate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tags: ["properties"] }),
      });

      onSaved();
    } catch (err) {
      setError(err?.message || "تعذر حفظ بيانات العقار.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={styles.modalOverlay} role="dialog" aria-modal="true">
      <div className={styles.modal}>
        <div className={styles.modalHeader}>
          <h2>{isEdit ? "تعديل بيانات العقار" : "إضافة عقار جديد"}</h2>
          <button type="button" className={styles.btnSecondary} onClick={onClose}>
            إغلاق
          </button>
        </div>

        {error && (
          <div className={`${styles.notice} ${styles.noticeError}`}>{error}</div>
        )}

        <form onSubmit={handleSubmit}>
          <div className={styles.sectionBox}>
            <h3>البيانات الأساسية والموقع</h3>
            <div className={styles.formGrid}>
              <div className={styles.formGroup}>
                <label>عنوان العقار *</label>
                <input
                  className={styles.input}
                  value={form.title}
                  onChange={(e) => updateField("title", e.target.value)}
                  required
                />
              </div>
              <div className={styles.formGroup}>
                <label>رقم المرجع</label>
                <input
                  className={styles.input}
                  value={form.reference}
                  onChange={(e) => updateField("reference", e.target.value)}
                />
              </div>
              <div className={styles.formGroup}>
                <label>الغرض</label>
                <select
                  className={styles.select}
                  value={form.purpose}
                  onChange={(e) => updateField("purpose", e.target.value)}
                >
                  {purposes.map((p) => (
                    <option key={p.value} value={p.value}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className={styles.formGroup}>
                <label>نوع العقار</label>
                <select
                  className={styles.select}
                  value={form.type}
                  onChange={(e) => updateField("type", e.target.value)}
                >
                  {propertyTypes.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className={styles.formGroup}>
                <label>المحافظة</label>
                <select
                  className={styles.select}
                  value={form.governorate}
                  onChange={(e) => handleGovernorateChange(e.target.value)}
                >
                  {governorates.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
              <div className={styles.formGroup}>
                <label>المدينة</label>
                <select
                  className={styles.select}
                  value={form.city}
                  onChange={(e) => updateField("city", e.target.value)}
                >
                  {availableCities.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div className={styles.formGroup}>
                <label>الحي / المنطقة</label>
                <input
                  className={styles.input}
                  value={form.district}
                  onChange={(e) => updateField("district", e.target.value)}
                />
              </div>
              <div className={styles.formGroup}>
                <label>العنوان التفصيلي</label>
                <input
                  className={styles.input}
                  value={form.address}
                  onChange={(e) => updateField("address", e.target.value)}
                />
              </div>
            </div>

            <label className={styles.checkboxRow}>
              <input
                type="checkbox"
                checked={Boolean(form.featured)}
                onChange={(e) => updateField("featured", e.target.checked)}
              />
              عرض ضمن العقارات المميزة
            </label>
          </div>

          <div className={styles.sectionBox}>
            <h3>الأسعار والمواصفات</h3>
            <div className={styles.formGrid}>
              <div className={styles.formGroup}>
                <label>السعر (جنيه مصري) *</label>
                <input
                  type="number"
                  min="0"
                  className={styles.input}
                  value={form.price}
                  onChange={(e) => updateField("price", e.target.value)}
                  required
                />
              </div>
              <div className={styles.formGroup}>
                <label>المساحة (م²) *</label>
                <input
                  type="number"
                  min="0"
                  className={styles.input}
                  value={form.area}
                  onChange={(e) => updateField("area", e.target.value)}
                  required
                />
              </div>
              <div className={styles.formGroup}>
                <label>غرف النوم</label>
                <input
                  type="number"
                  min="0"
                  className={styles.input}
                  value={form.bedrooms}
                  onChange={(e) => updateField("bedrooms", e.target.value)}
                />
              </div>
              <div className={styles.formGroup}>
                <label>الحمامات</label>
                <input
                  type="number"
                  min="0"
                  className={styles.input}
                  value={form.bathrooms}
                  onChange={(e) => updateField("bathrooms", e.target.value)}
                />
              </div>
            </div>

            <div className={styles.formGroup}>
              <label>المميزات والمواصفات الإضافية</label>
              <div className={styles.inlineRow}>
                <input
                  className={styles.input}
                  placeholder="مثال: تشطيب سوبر لوكس، جراج خاص..."
                  value={featureInput}
                  onChange={(e) => setFeatureInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addFeature();
                    }
                  }}
                />
                <button
                  type="button"
                  className={styles.btnSecondary}
                  onClick={addFeature}
                >
                  إضافة
                </button>
              </div>
              <div className={styles.chipList}>
                {form.features.map((feat, idx) => (
                  <span key={`${feat}-${idx}`} className={styles.chip}>
                    {feat}
                    <button
                      type="button"
                      className={styles.chipRemove}
                      onClick={() => removeFeature(idx)}
                      aria-label={`حذف ${feat}`}
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className={styles.sectionBox}>
            <h3>وصف العقار</h3>
            <div className={styles.formGroup}>
              <textarea
                className={styles.textarea}
                placeholder="اكتب وصفًا تفصيليًا للعقار..."
                value={form.description}
                onChange={(e) => updateField("description", e.target.value)}
              />
            </div>
          </div>

          <div className={styles.sectionBox}>
            <h3>إدارة الصور</h3>
            <div className={styles.formGrid}>
              <div className={styles.formGroup}>
                <label>رفع صور من الجهاز</label>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleImageUpload}
                  disabled={uploading}
                />
                {uploading && <span className={styles.muted}>جاري رفع الصور...</span>}
              </div>
              <div className={styles.formGroup}>
                <label>أو إضافة رابط صورة مباشر</label>
                <div className={styles.inlineRow}>
                  <input
                    className={styles.input}
                    placeholder="https://..."
                    value={imageUrlInput}
                    onChange={(e) => setImageUrlInput(e.target.value)}
                  />
                  <button
                    type="button"
                    className={styles.btnSecondary}
                    onClick={addImageUrl}
                  >
                    إضافة
                  </button>
                </div>
              </div>
            </div>

            {form.images.length > 0 && (
              <div className={styles.imageGrid}>
                {form.images.map((src, idx) => (
                  <div key={`${src}-${idx}`} className={styles.imageThumb}>
                    <img src={src} alt={`صورة العقار ${idx + 1}`} />
                    <div className={styles.imageThumbActions}>
                      {idx === 0 ? (
                        <span style={{ color: "var(--primaryDark)", fontWeight: 700 }}>
                          رئيسية
                        </span>
                      ) : (
                        <button type="button" onClick={() => setAsCover(idx)}>
                          تعيين كرئيسية
                        </button>
                      )}
                      <button
                        type="button"
                        style={{ color: "#b42318" }}
                        onClick={() => removeImage(idx)}
                      >
                        حذف
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className={styles.modalFooter}>
            <button type="button" className={styles.btnSecondary} onClick={onClose}>
              إلغاء
            </button>
            <button
              type="submit"
              className={styles.btnPrimary}
              disabled={saving || uploading}
            >
              {saving ? "جاري الحفظ..." : isEdit ? "حفظ التعديلات" : "إضافة العقار"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

import React, { useEffect, useState, useCallback } from "react";
import {
  Truck,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Settings,
  MapPin,
  Volume2,
  ShieldCheck,
  FileSearch,
  X,
  Lock,
  Save,
} from "lucide-react";
import "./AdminShipperManagePage.css";

const API_BASE = import.meta.env.VITE_API_URL || "https://api.banrao.life";

const VEHICLE_LABELS = {
  MOTORCYCLE: "รถจักรยานยนต์",
  SEDAN: "รถเก๋ง",
  SUV: "รถ SUV",
  VAN_VIP: "รถตู้ VIP",
  VAN_10: "รถตู้ 10 ที่นั่ง",
  PICKUP: "รถกระบะ",
  PICKUP_BOX: "รถกระบะตู้ทึบ",
  TRUCK_6W: "รถบรรทุก 6 ล้อ",
  TRUCK_10W: "รถบรรทุก 10 ล้อ",
  TRAILER: "รถบรรทุกเทรลเลอร์",
};

const LICENSE_LABELS = {
  PERSONAL: "ใบขับขี่ส่วนบุคคล",
  PUBLIC: "ใบขับขี่สาธารณะ",
  T2: "ใบขับขี่ ท.2",
  T3: "ใบขับขี่ ท.3",
  T4: "ใบขับขี่ ท.4",
};

const CHECKLIST_FIELDS = [
  { key: "profile_info", label: "ข้อมูลบุคคล & บัตรประชาชน" },
  { key: "license_image", label: "ใบขับขี่ & วันหมดอายุ" },
  { key: "vehicle_front", label: "ภาพรถด้านหน้า" },
  { key: "vehicle_left", label: "ภาพรถด้านซ้าย" },
  { key: "vehicle_right", label: "ภาพรถด้านขวา" },
  { key: "vehicle_back", label: "ภาพรถด้านหลัง" },
  { key: "tax_doc", label: "ป้ายภาษีรถ & วันหมดอายุ" },
  { key: "prb_doc", label: "เอกสาร พ.ร.บ. & วันหมดอายุ" },
];

const formatThaiDate = (dStr) => {
  if (!dStr) return "-";
  return new Date(dStr).toLocaleDateString("th-TH", {
    timeZone: "Asia/Bangkok",
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

export default function AdminShipperManagePage() {
  const adminData = JSON.parse(
    localStorage.getItem("adminData") || localStorage.getItem("userData") || "{}"
  );
  const adminAccountId = adminData.account_id || adminData.id || "SUPER_ADMIN";

  const [activeTab, setActiveTab] = useState("NEW"); // NEW | RESUBMITTED | ALL | SETTINGS
  const [loading, setLoading] = useState(true);
  const [applications, setApplications] = useState([]);

  // ตั้งค่าราคา & รัศมี & สคริปต์เสียง
  const [settings, setSettings] = useState({
    registration_fee: 3500,
    annual_renewal_fee: 500,
    max_complaints_before_ban: 3,
    max_cancels_per_month: 3,
    cancel_ban_days: 30,
    default_radius_km: 15,
    expiry_alert_days: 30,
  });
  const [radiusRules, setRadiusRules] = useState([]);
  const [voiceGuides, setVoiceGuides] = useState([]);
  const [savingSettings, setSavingSettings] = useState(false);

  // ฟอร์มเพิ่มรัศมีรายพื้นที่ (ต้องใช้ PIN Admin)
  const [radiusForm, setRadiusForm] = useState({
    scope_level: "PROVINCE",
    province_name: "",
    amphoe_name: "",
    tambon_name: "",
    radius_km: 15,
    admin_pin: "",
  });

  // Modal ตรวจเอกสารแบบ Checklist
  const [reviewApp, setReviewApp] = useState(null);
  const [checklist, setChecklist] = useState({});
  const [adminNote, setAdminNote] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadApplications = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/admin/shipper/applications`);
      const d = await res.json();
      if (d.success) setApplications(d.applications || []);
    } catch (err) {
      console.error("Load shipper apps error:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadSettingsAndVoices = useCallback(async () => {
    try {
      const [sRes, vRes] = await Promise.all([
        fetch(`${API_BASE}/api/admin/shipper/settings`).then((r) => r.json()),
        fetch(`${API_BASE}/api/shipper/voice-guides`).then((r) => r.json()),
      ]);
      if (sRes.success) {
        if (sRes.settings) setSettings(sRes.settings);
        setRadiusRules(sRes.radius_rules || []);
      }
      if (vRes.success) setVoiceGuides(vRes.guides || []);
    } catch {}
  }, []);

  useEffect(() => {
    loadApplications();
    loadSettingsAndVoices();
  }, [loadApplications, loadSettingsAndVoices]);

  const openReviewModal = (app) => {
    const existing = app.review_checklist_json || {};
    const init = {};
    CHECKLIST_FIELDS.forEach((f) => {
      init[f.key] = existing[f.key] || { passed: true, note: "" };
    });
    setChecklist(init);
    setAdminNote(app.admin_review_note || "");
    setReviewApp(app);
  };

  const handleReviewSubmit = async (action) => {
    if (!reviewApp) return;
    if (action === "REVISE") {
      const hasFailed = Object.values(checklist).some((c) => !c.passed);
      if (!hasFailed && !adminNote.trim()) {
        return alert("กรุณาติ๊กจุดที่ไม่ผ่านอย่างน้อย 1 จุด หรือระบุหมายเหตุให้ผู้สมัครแก้ไข");
      }
    }
    setSubmittingReview(true);
    try {
      const res = await fetch(
        `${API_BASE}/api/admin/shipper/applications/${reviewApp.shipper_id}/review`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action,
            review_checklist_json: checklist,
            admin_review_note: adminNote,
            admin_account_id: adminAccountId,
          }),
        }
      );
      const d = await res.json();
      if (d.success) {
        alert(
          action === "APPROVE"
            ? "อนุมัติเอกสารแล้ว! สถานะเปลี่ยนเป็นรอผู้สมัครชำระค่าสมัครแรกเข้า"
            : "ส่งกลับแก้ไขพร้อมจุดที่ต้องแก้ไขเรียบร้อยแล้ว"
        );
        setReviewApp(null);
        loadApplications();
      } else {
        alert(d.message || "บันทึกผลตรวจไม่สำเร็จ");
      }
    } catch {
      alert("เกิดข้อผิดพลาดในการเชื่อมต่อ");
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleSaveSettings = async () => {
    setSavingSettings(true);
    try {
      const res = await fetch(`${API_BASE}/api/admin/shipper/settings`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...settings, updated_by: adminAccountId }),
      });
      const d = await res.json();
      if (d.success) alert("บันทึกตั้งค่าราคาและกติกา Shipper เรียบร้อยแล้ว");
      else alert(d.message || "บันทึกไม่สำเร็จ");
    } finally {
      setSavingSettings(false);
    }
  };

  const handleAddRadiusRule = async (e) => {
    e.preventDefault();
    if (!radiusForm.province_name.trim() || !radiusForm.admin_pin.trim()) {
      return alert("กรุณากรอกชื่อจังหวัดและรหัส PIN Admin");
    }
    try {
      const res = await fetch(`${API_BASE}/api/admin/shipper/radius-rules`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...radiusForm,
          admin_account_id: adminAccountId,
        }),
      });
      const d = await res.json();
      if (d.success) {
        alert("บันทึกรัศมีการมองเห็นพื้นที่เรียบร้อยแล้ว");
        setRadiusForm((f) => ({ ...f, admin_pin: "" }));
        loadSettingsAndVoices();
      } else {
        alert(d.message || "บันทึกรัศมีไม่สำเร็จ");
      }
    } catch {
      alert("เกิดข้อผิดพลาดในการเชื่อมต่อ");
    }
  };

  const handleSaveVoiceGuide = async (guide) => {
    try {
      const res = await fetch(`${API_BASE}/api/admin/shipper/voice-guides/${guide.step_key}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          voice_text: guide.voice_text,
          step_title: guide.step_title,
          is_active: true,
        }),
      });
      const d = await res.json();
      if (d.success) alert(`บันทึกเสียงแนะนำขั้น "${guide.step_title}" เรียบร้อยแล้ว`);
    } catch {
      alert("บันทึกสคริปต์เสียงไม่สำเร็จ");
    }
  };

  const newApps = applications.filter(
    (a) => a.approval_status === "PENDING_REVIEW" && a.application_type === "NEW"
  );
  const resubApps = applications.filter(
    (a) => a.approval_status === "PENDING_REVIEW" && a.application_type === "RESUBMITTED"
  );

  const displayedApps =
    activeTab === "NEW" ? newApps : activeTab === "RESUBMITTED" ? resubApps : applications;

  const renderStatusBadge = (status) => {
    const map = {
      PENDING_REVIEW: { text: "รอตรวจสอบเอกสาร", cls: "shp-b-new" },
      NEEDS_REVISION: { text: "ส่งกลับแก้ไข", cls: "shp-b-resub" },
      APPROVED_WAITING_PAYMENT: { text: "ผ่านแล้ว • รอชำระค่าสมัคร", cls: "shp-b-pay" },
      ACTIVE: { text: "เปิดใช้งานรับงานได้", cls: "shp-b-active" },
      SUSPENDED: { text: "ถูกระงับชั่วคราว", cls: "shp-b-ban" },
      BANNED: { text: "ตัดสิทธิ์ถาวร", cls: "shp-b-ban" },
    };
    const item = map[status] || { text: status, cls: "shp-b-new" };
    return <span className={`shp-badge ${item.cls}`}>{item.text}</span>;
  };

  return (
    <div className="shp-page">
      <div className="shp-container">
        {/* ส่วนหัว */}
        <div className="shp-header">
          <div>
            <h1 className="shp-title">
              <Truck color="#34d399" size={22} />
              จัดการระบบ บ้านเรา Shipper (ตรวจเอกสาร / ราคา / รัศมี / เสียงแนะนำ)
            </h1>
            <p className="shp-subtitle">
              แยกคำขอใหม่และคำขอแก้ไขชัดเจน • ตรวจเอกสารแบบ Checklist รายช่อง • ปรับรัศมีพื้นที่ด้วย PIN Admin
            </p>
          </div>
          <button type="button" onClick={loadApplications} className="shp-btn shp-btn-dark">
            <RefreshCw size={14} className={loading ? "shp-spin" : ""} /> รีเฟรชข้อมูล
          </button>
        </div>

        {/* แถบแท็บ */}
        <div className="shp-tabs">
          <button
            type="button"
            onClick={() => setActiveTab("NEW")}
            className={`shp-tab-btn ${activeTab === "NEW" ? "active" : ""}`}
          >
            คำขอใหม่ (รอตรวจ) <span className="shp-tab-count">{newApps.length}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("RESUBMITTED")}
            className={`shp-tab-btn ${activeTab === "RESUBMITTED" ? "active" : ""}`}
          >
            คำขอแก้ไข (ส่งตรวจซ้ำ) <span className="shp-tab-count">{resubApps.length}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("ALL")}
            className={`shp-tab-btn ${activeTab === "ALL" ? "active" : ""}`}
          >
            ผู้ให้บริการทั้งหมด <span className="shp-tab-count">{applications.length}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("SETTINGS")}
            className={`shp-tab-btn ${activeTab === "SETTINGS" ? "active" : ""}`}
          >
            <Settings size={14} /> ตั้งค่าราคา • รัศมี (PIN) • เสียง AI Cyrus
          </button>
        </div>

        {/* ตารางรายการคำขอสมัคร */}
        {activeTab !== "SETTINGS" ? (
          <div className="shp-card">
            <div className="shp-table-wrap">
              <table className="shp-table">
                <thead>
                  <tr>
                    <th>รหัส Shipper / ผู้สมัคร</th>
                    <th>ประเภทรถ / ทะเบียน</th>
                    <th>ใบขับขี่ / ภาษี / พ.ร.บ.</th>
                    <th>ประเภทคำขอ</th>
                    <th>สถานะ</th>
                    <th style={{ textAlign: "right" }}>จัดการ</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan="6" style={{ textAlign: "center", padding: 36, color: "#94a3b8" }}>
                        กำลังโหลดข้อมูลคำขอ...
                      </td>
                    </tr>
                  ) : displayedApps.length === 0 ? (
                    <tr>
                      <td colSpan="6" style={{ textAlign: "center", padding: 36, color: "#64748b" }}>
                        ไม่มีรายการในหมวดหมู่นี้
                      </td>
                    </tr>
                  ) : (
                    displayedApps.map((a) => (
                      <tr key={a.shipper_id}>
                        <td>
                          <div style={{ fontWeight: 800, color: "#fff" }}>{a.full_name}</div>
                          <div style={{ fontSize: 11, color: "#34d399" }}>{a.shipper_code}</div>
                          <div style={{ fontSize: 11, color: "#94a3b8" }}>
                            โทร: {a.phone || "-"} • ปชช: {a.citizen_id}
                          </div>
                        </td>
                        <td>
                          <div style={{ fontWeight: 700 }}>
                            {VEHICLE_LABELS[a.vehicle_type] || a.vehicle_type}
                          </div>
                          <div style={{ fontSize: 11, color: "#94a3b8" }}>
                            {a.vehicle_brand} {a.vehicle_model} ({a.vehicle_reg_year})
                          </div>
                          <div style={{ fontSize: 11, color: "#38bdf8" }}>
                            ทะเบียน: {a.license_plate} {a.license_plate_province}
                          </div>
                        </td>
                        <td style={{ fontSize: 11, lineHeight: 1.6 }}>
                          <div>ใบขับขี่: {LICENSE_LABELS[a.license_type] || a.license_type} (หมด {formatThaiDate(a.license_expiry_date)})</div>
                          <div>ภาษีรถหมด: {formatThaiDate(a.tax_expiry_date)}</div>
                          <div>พ.ร.บ. หมด: {formatThaiDate(a.prb_expiry_date)}</div>
                        </td>
                        <td>
                          {a.application_type === "RESUBMITTED" ? (
                            <span className="shp-badge shp-b-resub">คำขอแก้ไข</span>
                          ) : (
                            <span className="shp-badge shp-b-new">คำขอใหม่</span>
                          )}
                        </td>
                        <td>{renderStatusBadge(a.approval_status)}</td>
                        <td style={{ textAlign: "right" }}>
                          <button
                            type="button"
                            onClick={() => openReviewModal(a)}
                            className="shp-btn shp-btn-indigo"
                          >
                            <FileSearch size={14} /> ตรวจเอกสาร (Checklist)
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          /* แท็บตั้งค่าราคา + รัศมี (PIN) + สคริปต์เสียง AI Cyrus */
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {/* 1. ตั้งค่าราคาและกติกา */}
            <div className="shp-card">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                <div style={{ fontWeight: 800, fontSize: 14, color: "#fff" }}>
                  1. ตั้งค่าสมัครแรกเข้า / ต่ออายุรายปี / กติกาป้องกันการทุจริต
                </div>
                <button
                  type="button"
                  disabled={savingSettings}
                  onClick={handleSaveSettings}
                  className="shp-btn shp-btn-emerald"
                >
                  <Save size={14} /> {savingSettings ? "กำลังบันทึก..." : "บันทึกตั้งค่าทั้งหมด"}
                </button>
              </div>
              <div className="shp-grid-3">
                <div className="shp-field">
                  <label>ค่าสมัครแรกเข้า (บาท)</label>
                  <input
                    type="number"
                    value={settings.registration_fee}
                    onChange={(e) => setSettings((s) => ({ ...s, registration_fee: Number(e.target.value) }))}
                  />
                </div>
                <div className="shp-field">
                  <label>ค่าต่ออายุระบบรายปี (บาท/ปี)</label>
                  <input
                    type="number"
                    value={settings.annual_renewal_fee}
                    onChange={(e) => setSettings((s) => ({ ...s, annual_renewal_fee: Number(e.target.value) }))}
                  />
                </div>
                <div className="shp-field">
                  <label>ร้องเรียนไม่ดีครบ (ครั้ง) ตัดสิทธิ์ถาวร</label>
                  <input
                    type="number"
                    value={settings.max_complaints_before_ban}
                    onChange={(e) => setSettings((s) => ({ ...s, max_complaints_before_ban: Number(e.target.value) }))}
                  />
                </div>
                <div className="shp-field">
                  <label>ยกเลิกงานเกิน (ครั้ง/เดือน) ตัดสิทธิ์</label>
                  <input
                    type="number"
                    value={settings.max_cancels_per_month}
                    onChange={(e) => setSettings((s) => ({ ...s, max_cancels_per_month: Number(e.target.value) }))}
                  />
                </div>
                <div className="shp-field">
                  <label>จำนวนวันระงับสิทธิ์เมื่อยกเลิกเกินเกณฑ์ (วัน)</label>
                  <input
                    type="number"
                    value={settings.cancel_ban_days}
                    onChange={(e) => setSettings((s) => ({ ...s, cancel_ban_days: Number(e.target.value) }))}
                  />
                </div>
                <div className="shp-field">
                  <label>รัศมีการมองเห็นงานเริ่มต้น (กม.)</label>
                  <input
                    type="number"
                    value={settings.default_radius_km}
                    onChange={(e) => setSettings((s) => ({ ...s, default_radius_km: Number(e.target.value) }))}
                  />
                </div>
              </div>
            </div>

            {/* 2. ปรับรัศมีการมองเห็นตามพื้นที่ (บังคับ PIN Admin) */}
            <div className="shp-card">
              <div style={{ fontWeight: 800, fontSize: 14, color: "#fff", marginBottom: 12, display: "flex", alignItems: "center", gap: 6 }}>
                <MapPin size={16} color="#34d399" /> 2. ปรับรัศมีการมองเห็นงานตามพื้นที่ (จังหวัด / อำเภอ / ตำบล — ยืนยันด้วย PIN Admin)
              </div>
              <form onSubmit={handleAddRadiusRule} className="shp-grid-3" style={{ alignItems: "end" }}>
                <div className="shp-field">
                  <label>ระดับพื้นที่</label>
                  <select
                    value={radiusForm.scope_level}
                    onChange={(e) => setRadiusForm((f) => ({ ...f, scope_level: e.target.value }))}
                  >
                    <option value="PROVINCE">ระดับจังหวัด</option>
                    <option value="AMPHOE">ระดับอำเภอ</option>
                    <option value="TAMBON">ระดับตำบล</option>
                  </select>
                </div>
                <div className="shp-field">
                  <label>จังหวัด *</label>
                  <input
                    placeholder="เช่น เพชรบูรณ์"
                    value={radiusForm.province_name}
                    onChange={(e) => setRadiusForm((f) => ({ ...f, province_name: e.target.value }))}
                  />
                </div>
                <div className="shp-field">
                  <label>อำเภอ (ถ้ามี)</label>
                  <input
                    placeholder="เช่น เมืองเพชรบูรณ์"
                    value={radiusForm.amphoe_name}
                    onChange={(e) => setRadiusForm((f) => ({ ...f, amphoe_name: e.target.value }))}
                  />
                </div>
                <div className="shp-field">
                  <label>ตำบล (ถ้ามี)</label>
                  <input
                    placeholder="เช่น นายม"
                    value={radiusForm.tambon_name}
                    onChange={(e) => setRadiusForm((f) => ({ ...f, tambon_name: e.target.value }))}
                  />
                </div>
                <div className="shp-field">
                  <label>รัศมี (กม.) *</label>
                  <input
                    type="number"
                    min="1"
                    max="200"
                    value={radiusForm.radius_km}
                    onChange={(e) => setRadiusForm((f) => ({ ...f, radius_km: Number(e.target.value) }))}
                  />
                </div>
                <div className="shp-field">
                  <label>รหัส PIN Admin *</label>
                  <input
                    type="password"
                    placeholder="กรอก PIN Admin"
                    value={radiusForm.admin_pin}
                    onChange={(e) => setRadiusForm((f) => ({ ...f, admin_pin: e.target.value }))}
                  />
                </div>
                <div>
                  <button type="submit" className="shp-btn shp-btn-emerald" style={{ width: "100%", height: 39 }}>
                    <Lock size={14} /> ยืนยัน PIN บันทึกรัศมี
                  </button>
                </div>
              </form>

              {radiusRules.length > 0 && (
                <div style={{ marginTop: 14, fontSize: 12 }}>
                  <div style={{ color: "#94a3b8", marginBottom: 6 }}>พื้นที่ที่กำหนดรัศมีไว้แล้ว:</div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                    {radiusRules.map((r) => (
                      <span key={r.rule_id} className="shp-badge shp-b-active">
                        {r.province_name} {r.amphoe_name ? `> ${r.amphoe_name}` : ""} {r.tambon_name ? `> ${r.tambon_name}` : ""} : {r.radius_km} กม.
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* 3. แก้ไขสคริปต์เสียงแนะนำ AI Cyrus ทีละขั้นตอน */}
            <div className="shp-card">
              <div style={{ fontWeight: 800, fontSize: 14, color: "#fff", marginBottom: 12, display: "flex", alignItems: "center", gap: 6 }}>
                <Volume2 size={16} color="#38bdf8" /> 3. สคริปต์เสียงแนะนำ AI Cyrus ขั้นตอนสมัคร Shipper
              </div>
              <div className="shp-grid-2">
                {voiceGuides.map((g, idx) => (
                  <div key={g.step_key} className="shp-doc-card">
                    <div style={{ fontWeight: 800, color: "#38bdf8", fontSize: 12 }}>
                      ขั้นที่ {g.step_order}: {g.step_title} ({g.step_key})
                    </div>
                    <div className="shp-field">
                      <textarea
                        rows={3}
                        value={g.voice_text}
                        onChange={(e) => {
                          const val = e.target.value;
                          setVoiceGuides((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, voice_text: val } : item))
                          );
                        }}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSaveVoiceGuide(g)}
                      className="shp-btn shp-btn-indigo"
                    >
                      <Save size={13} /> บันทึกเสียงขั้นนี้
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Modal ตรวจเอกสารแบบ Checklist รายช่อง */}
      {reviewApp && (
        <div className="shp-modal-backdrop">
          <div className="shp-modal-box">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <div style={{ fontSize: 16, fontWeight: 900, color: "#fff" }}>
                  ตรวจเอกสารผู้สมัคร: {reviewApp.full_name} ({reviewApp.shipper_code})
                </div>
                <div style={{ fontSize: 12, color: "#94a3b8" }}>
                  ติ๊กช่องที่ไม่ผ่านพร้อมระบุเหตุผล เพื่อให้ผู้สมัครเห็นจุดแดงและแก้ไขส่งกลับมาได้ทันที
                </div>
              </div>
              <button
                type="button"
                onClick={() => setReviewApp(null)}
                style={{ background: "transparent", border: "none", color: "#94a3b8", cursor: "pointer" }}
              >
                <X size={20} />
              </button>
            </div>

            {/* แสดงภาพเอกสารทั้งหมด + Checklist รายช่อง */}
            <div className="shp-doc-grid">
              {[
                { key: "profile_info", title: "1. รูปโปรไฟล์ & บัตร ปชช.", img: reviewApp.avatar_url, sub: `ปชช: ${reviewApp.citizen_id}` },
                { key: "license_image", title: "2. ใบขับขี่", img: reviewApp.license_image_url, sub: `${LICENSE_LABELS[reviewApp.license_type] || reviewApp.license_type} • หมด ${formatThaiDate(reviewApp.license_expiry_date)}` },
                { key: "vehicle_front", title: "3. ภาพรถด้านหน้า", img: reviewApp.vehicle_img_front, sub: `ทะเบียน ${reviewApp.license_plate}` },
                { key: "vehicle_left", title: "4. ภาพรถด้านซ้าย", img: reviewApp.vehicle_img_left, sub: `${reviewApp.vehicle_brand} ${reviewApp.vehicle_model}` },
                { key: "vehicle_right", title: "5. ภาพรถด้านขวา", img: reviewApp.vehicle_img_right, sub: VEHICLE_LABELS[reviewApp.vehicle_type] || reviewApp.vehicle_type },
                { key: "vehicle_back", title: "6. ภาพรถด้านหลัง", img: reviewApp.vehicle_img_back, sub: `ปี ${reviewApp.vehicle_reg_year}` },
                { key: "tax_doc", title: "7. ป้ายภาษีรถ", img: reviewApp.tax_image_url, sub: `หมดอายุ ${formatThaiDate(reviewApp.tax_expiry_date)}` },
                { key: "prb_doc", title: "8. เอกสาร พ.ร.บ.", img: reviewApp.prb_image_url, sub: `หมดอายุ ${formatThaiDate(reviewApp.prb_expiry_date)}` },
              ].map((doc) => {
                const state = checklist[doc.key] || { passed: true, note: "" };
                return (
                  <div key={doc.key} className={`shp-doc-card ${!state.passed ? "failed" : ""}`}>
                    <div style={{ fontSize: 11, fontWeight: 800, color: "#fff" }}>{doc.title}</div>
                    {doc.img ? (
                      <a href={doc.img} target="_blank" rel="noreferrer">
                        <img src={doc.img} alt={doc.title} />
                      </a>
                    ) : (
                      <div style={{ height: 130, display: "flex", alignItems: "center", justifyContent: "center", background: "#0f172a", borderRadius: 8, color: "#64748b", fontSize: 11 }}>
                        ไม่มีรูปภาพ
                      </div>
                    )}
                    <div style={{ fontSize: 10, color: "#94a3b8" }}>{doc.sub}</div>
                    <div className="shp-check-row">
                      <label style={{ display: "flex", alignItems: "center", gap: 5, cursor: "pointer", color: state.passed ? "#34d399" : "#fb7185" }}>
                        <input
                          type="checkbox"
                          checked={state.passed}
                          onChange={(e) =>
                            setChecklist((prev) => ({
                              ...prev,
                              [doc.key]: { ...state, passed: e.target.checked },
                            }))
                          }
                        />
                        {state.passed ? "ผ่านการตรวจ" : "ไม่ผ่าน (ต้องแก้)"}
                      </label>
                    </div>
                    {!state.passed && (
                      <input
                        placeholder="ระบุจุดที่ต้องแก้ไข..."
                        value={state.note || ""}
                        onChange={(e) =>
                          setChecklist((prev) => ({
                            ...prev,
                            [doc.key]: { ...state, note: e.target.value },
                          }))
                        }
                        style={{ background: "#0f172a", border: "1px solid #e11d48", borderRadius: 6, padding: "5px 8px", color: "#fff", fontSize: 11 }}
                      />
                    )}
                  </div>
                );
              })}
            </div>

            <div className="shp-field">
              <label>หมายเหตุเพิ่มเติมจากเจ้าหน้าที่ถึงผู้สมัคร</label>
              <textarea
                rows={2}
                placeholder="เช่น ภาพใบขับขี่ไม่ชัดเจน กรุณาถ่ายใหม่ในที่สว่าง..."
                value={adminNote}
                onChange={(e) => setAdminNote(e.target.value)}
              />
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, flexWrap: "wrap" }}>
              <button type="button" onClick={() => setReviewApp(null)} className="shp-btn shp-btn-dark">
                ปิดหน้าต่าง
              </button>
              <button
                type="button"
                disabled={submittingReview}
                onClick={() => handleReviewSubmit("REVISE")}
                className="shp-btn shp-btn-rose"
              >
                <XCircle size={15} /> ส่งกลับแก้ไข (มาร์คจุดไม่ผ่าน)
              </button>
              <button
                type="button"
                disabled={submittingReview}
                onClick={() => handleReviewSubmit("APPROVE")}
                className="shp-btn shp-btn-emerald"
              >
                <CheckCircle2 size={15} /> อนุมัติเอกสาร (เปิดให้ชำระค่าสมัคร ฿{Number(settings.registration_fee || 3500).toLocaleString()})
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
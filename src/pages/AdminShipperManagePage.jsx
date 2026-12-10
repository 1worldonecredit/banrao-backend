import React, { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Truck,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Settings,
  MapPin,
  FileSearch,
  X,
  Lock,
  Save,
  ListChecks,
  Plus,
  ExternalLink,
} from "lucide-react";
import "./AdminShipperManagePage.css";
import AdminBenefitPackageEditor from "../components/shipper/AdminBenefitPackageEditor";

const API_BASE = import.meta.env.VITE_API_URL || "https://api.banrao.life";

const OPTION_GROUPS = [
  { key: "LICENSE_TYPE", label: "ประเภทใบขับขี่" },
  { key: "VEHICLE_TYPE", label: "ประเภทรถที่ลงทะเบียน" },
  { key: "VEHICLE_BRAND", label: "ยี่ห้อรถ" },
  { key: "REG_TYPE", label: "ประเภทการจดทะเบียน" },
];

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

const formatLicenseExpiry = (dStr) => {
  if (!dStr) return "-";
  if (String(dStr).slice(0, 10) === "2099-12-31") return "ตลอดชีพ";
  return `หมด ${formatThaiDate(dStr)}`;
};

const calcVehicleAgeText = (regDateStr, regYearFallback) => {
  if (!regDateStr) return regYearFallback ? `ปีจดทะเบียน ${regYearFallback}` : "-";
  const reg = new Date(regDateStr);
  if (Number.isNaN(reg.getTime())) return "-";
  const now = new Date();
  let years = now.getFullYear() - reg.getFullYear();
  let months = now.getMonth() - reg.getMonth();
  if (now.getDate() < reg.getDate()) months -= 1;
  if (months < 0) {
    years -= 1;
    months += 12;
  }
  return years < 0 ? "รถใหม่" : `${years} ปี ${months} เดือน`;
};

export default function AdminShipperManagePage() {
  const adminData = JSON.parse(
    localStorage.getItem("adminData") || localStorage.getItem("userData") || "{}"
  );
  const adminAccountId = adminData.account_id || adminData.id || "SUPER_ADMIN";

  const [activeTab, setActiveTab] = useState("NEW"); // NEW | RESUBMITTED | ALL | OPTIONS | SETTINGS
  const [loading, setLoading] = useState(true);
  const [applications, setApplications] = useState([]);

  const navigate = useNavigate();

  // Master Options (ใบขับขี่ / ประเภทรถ / ยี่ห้อ / จดทะเบียน)
  const [masterOptions, setMasterOptions] = useState([]);
  const [optGroupFilter, setOptGroupFilter] = useState("LICENSE_TYPE");
  const [newOpt, setNewOpt] = useState({
    option_code: "",
    option_label: "",
    service_category: "FOOD_DELIVERY",
    sort_order: 10,
  });

  // ตั้งค่าราคา + ค่าส่งเป็นเมตร + กติกา + รัศมี
  const [settings, setSettings] = useState({
    registration_fee: 3500,
    annual_renewal_fee: 500,
    first_km_base_fee: 25,
    price_per_meter: 0.01,
    eta_buffer_minutes: 5,
    shipper_gp_percent: 15,
    dropoff_confirm_minutes: 10,
    max_complaints_before_ban: 3,
    max_cancels_per_month: 3,
    cancel_ban_days: 30,
   default_radius_km: 15,
    food_radius_km: 5,
    passenger_radius_km: 15,
    freight_radius_km: 30,
    expiry_alert_days: 30,
  });
  const [radiusRules, setRadiusRules] = useState([]);
  const [savingSettings, setSavingSettings] = useState(false);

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

  const loadSettingsAndOptions = useCallback(async () => {
    try {
      const [sRes, oRes] = await Promise.all([
        fetch(`${API_BASE}/api/admin/shipper/settings`).then((r) => r.json()),
        fetch(`${API_BASE}/api/shipper/master-options?include_inactive=true`).then((r) => r.json()),
      ]);
      if (sRes.success) {
        if (sRes.settings) setSettings((prev) => ({ ...prev, ...sRes.settings }));
        setRadiusRules(sRes.radius_rules || []);
      }
      if (oRes.success) setMasterOptions(oRes.options || []);
    } catch {}
  }, []);

  useEffect(() => {
    loadApplications();
    loadSettingsAndOptions();
  }, [loadApplications, loadSettingsAndOptions]);

  const getOptionLabel = (group, code) => {
    const found = masterOptions.find((o) => o.option_group === group && o.option_code === code);
    return found ? found.option_label : code;
  };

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
    } finally {
      setSubmittingReview(false);
    }
  };

  // จัดการ Master Options (เพิ่ม / แก้ไขชื่อ / เปิด-ปิด)
  const handleAddOption = async (e) => {
    e.preventDefault();
    if (!newOpt.option_code.trim() || !newOpt.option_label.trim()) {
      return alert("กรุณากรอกรหัส (ภาษาอังกฤษ) และชื่อตัวเลือก");
    }
    const extraMeta =
      optGroupFilter === "VEHICLE_TYPE" ? { service_category: newOpt.service_category } : {};
    const res = await fetch(`${API_BASE}/api/admin/shipper/master-options`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        option_group: optGroupFilter,
        option_code: newOpt.option_code,
        option_label: newOpt.option_label,
        extra_meta: extraMeta,
        sort_order: Number(newOpt.sort_order) || 10,
      }),
    });
    const d = await res.json();
    if (d.success) {
      setNewOpt({ option_code: "", option_label: "", service_category: "FOOD_DELIVERY", sort_order: 10 });
      loadSettingsAndOptions();
    } else {
      alert(d.message || "เพิ่มตัวเลือกไม่สำเร็จ");
    }
  };

  const handleUpdateOption = async (opt) => {
    const res = await fetch(`${API_BASE}/api/admin/shipper/master-options/${opt.option_id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        option_label: opt.option_label,
        is_active: opt.is_active,
        sort_order: Number(opt.sort_order) || 0,
      }),
    });
    const d = await res.json();
    if (d.success) {
      alert("อัปเดตตัวเลือกเรียบร้อยแล้ว");
      loadSettingsAndOptions();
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
      if (d.success) alert("บันทึกตั้งค่าราคา ค่าส่งเป็นเมตร และกติกาเรียบร้อยแล้ว");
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
    const res = await fetch(`${API_BASE}/api/admin/shipper/radius-rules`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...radiusForm, admin_account_id: adminAccountId }),
    });
    const d = await res.json();
    if (d.success) {
      alert("บันทึกรัศมีการมองเห็นพื้นที่เรียบร้อยแล้ว");
      setRadiusForm((f) => ({ ...f, admin_pin: "" }));
      loadSettingsAndOptions();
    } else {
      alert(d.message || "บันทึกรัศมีไม่สำเร็จ");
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

  const filteredOptions = masterOptions.filter((o) => o.option_group === optGroupFilter);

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
        <div className="shp-header">
          <div>
            <h1 className="shp-title">
              <Truck color="#34d399" size={22} />
              จัดการระบบ บ้านเรา Shipper
            </h1>
            <p className="shp-subtitle">
              ตรวจเอกสาร Checklist แยกคำขอใหม่/แก้ไข • จัดการตัวเลือกทั้งหมดจากฐานข้อมูล • ตั้งค่าส่งเป็นเมตรและรัศมีด้วย PIN (เสียง AI Cyrus จัดการที่ศูนย์กลางหน้าต้อนรับ)
            </p>
          </div>
          <button type="button" onClick={loadApplications} className="shp-btn shp-btn-dark">
            <RefreshCw size={14} className={loading ? "shp-spin" : ""} /> รีเฟรชข้อมูล
          </button>
        </div>

        <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 12 }}>
        <button
          type="button"
          onClick={() => navigate("/shipper-monitor")}
          style={{
            background: "#059669",
            color: "#ffffff",
            border: "none",
            padding: "8px 14px",
            borderRadius: "10px",
            fontWeight: 700,
            fontSize: "13px",
            cursor: "pointer",
          }}
        >
          เปิดแผนที่มอนิเตอร์ & สถิติรายวัน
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
            onClick={() => setActiveTab("OPTIONS")}
            className={`shp-tab-btn ${activeTab === "OPTIONS" ? "active" : ""}`}
          >
            <ListChecks size={14} /> จัดการตัวเลือก (ใบขับขี่/รถ/ยี่ห้อ/จดทะเบียน)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("SETTINGS")}
            className={`shp-tab-btn ${activeTab === "SETTINGS" ? "active" : ""}`}
          >
            <Settings size={14} /> ตั้งค่าราคา • ค่าส่งเป็นเมตร • รัศมี (PIN)
          </button>
        </div>

        {/* แท็บตารางคำขอสมัคร */}
        {(activeTab === "NEW" || activeTab === "RESUBMITTED" || activeTab === "ALL") && (
          <div className="shp-card">
            <div className="shp-table-wrap">
              <table className="shp-table">
                <thead>
                  <tr>
                    <th>รหัส Shipper / ผู้สมัคร</th>
                    <th>ประเภทรถ / อายุรถ / ทะเบียน</th>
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
                            {getOptionLabel("VEHICLE_TYPE", a.vehicle_type)}
                          </div>
                          <div style={{ fontSize: 11, color: "#fbbf24" }}>
                            {a.vehicle_brand} • อายุรถ: {calcVehicleAgeText(a.vehicle_reg_date, a.vehicle_reg_year)}
                          </div>
                          <div style={{ fontSize: 11, color: "#38bdf8" }}>
                            ทะเบียน: {a.license_plate} {a.license_plate_province}
                          </div>
                        </td>
                        <td style={{ fontSize: 11, lineHeight: 1.6 }}>
                          <div>
                            ใบขับขี่: {getOptionLabel("LICENSE_TYPE", a.license_type)} ({formatLicenseExpiry(a.license_expiry_date)})
                          </div>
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
        )}

        {/* แท็บจัดการตัวเลือก Master Options */}
        {activeTab === "OPTIONS" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div className="shp-card">
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 16 }}>
                {OPTION_GROUPS.map((g) => (
                  <button
                    key={g.key}
                    type="button"
                    onClick={() => setOptGroupFilter(g.key)}
                    className={`shp-tab-btn ${optGroupFilter === g.key ? "active" : ""}`}
                    style={{ border: "1px solid #334155" }}
                  >
                    {g.label} ({masterOptions.filter((o) => o.option_group === g.key).length})
                  </button>
                ))}
              </div>

              {/* ฟอร์มเพิ่มตัวเลือกใหม่ */}
              <form onSubmit={handleAddOption} className="shp-grid-3" style={{ alignItems: "end", marginBottom: 18 }}>
                <div className="shp-field">
                  <label>รหัสอ้างอิง (ภาษาอังกฤษ/ตัวเลข) *</label>
                  <input
                    placeholder="เช่น T5 หรือ EV_BIKE"
                    value={newOpt.option_code}
                    onChange={(e) => setNewOpt((p) => ({ ...p, option_code: e.target.value }))}
                  />
                </div>
                <div className="shp-field">
                  <label>ชื่อที่แสดงให้ผู้สมัครเลือก *</label>
                  <input
                    placeholder="เช่น รถจักรยานยนต์ไฟฟ้า"
                    value={newOpt.option_label}
                    onChange={(e) => setNewOpt((p) => ({ ...p, option_label: e.target.value }))}
                  />
                </div>
                {optGroupFilter === "VEHICLE_TYPE" && (
                  <div className="shp-field">
                    <label>หมวดกระดานรับงาน</label>
                    <select
                      value={newOpt.service_category}
                      onChange={(e) => setNewOpt((p) => ({ ...p, service_category: e.target.value }))}
                    >
                      <option value="FOOD_DELIVERY">ส่งอาหาร / สินค้า</option>
                      <option value="PASSENGER">รถโดยสาร</option>
                      <option value="FREIGHT_MOVING">ย้ายของ / ขนส่ง</option>
                    </select>
                  </div>
                )}
                <div className="shp-field">
                  <label>ลำดับแสดงผล</label>
                  <input
                    type="number"
                    value={newOpt.sort_order}
                    onChange={(e) => setNewOpt((p) => ({ ...p, sort_order: e.target.value }))}
                  />
                </div>
                <div>
                  <button type="submit" className="shp-btn shp-btn-emerald" style={{ width: "100%", height: 39 }}>
                    <Plus size={14} /> เพิ่มตัวเลือกใหม่
                  </button>
                </div>
              </form>

              {/* รายการตัวเลือกที่มีอยู่ในฐานข้อมูล */}
              <div className="shp-table-wrap">
                <table className="shp-table">
                  <thead>
                    <tr>
                      <th>รหัส</th>
                      <th>ชื่อที่แสดง (แก้ไขได้)</th>
                      <th style={{ width: 90 }}>ลำดับ</th>
                      <th style={{ width: 120 }}>สถานะ</th>
                      <th style={{ textAlign: "right", width: 130 }}>บันทึก</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredOptions.map((opt) => (
                      <tr key={opt.option_id}>
                        <td style={{ fontFamily: "monospace", color: "#38bdf8", fontWeight: 700 }}>
                          {opt.option_code}
                        </td>
                        <td>
                          <input
                            value={opt.option_label}
                            onChange={(e) => {
                              const val = e.target.value;
                              setMasterOptions((prev) =>
                                prev.map((x) => (x.option_id === opt.option_id ? { ...x, option_label: val } : x))
                              );
                            }}
                            style={{ width: "100%", background: "#020617", border: "1px solid #334155", borderRadius: 8, padding: "6px 10px", color: "#fff", fontSize: 12 }}
                          />
                        </td>
                        <td>
                          <input
                            type="number"
                            value={opt.sort_order}
                            onChange={(e) => {
                              const val = e.target.value;
                              setMasterOptions((prev) =>
                                prev.map((x) => (x.option_id === opt.option_id ? { ...x, sort_order: val } : x))
                              );
                            }}
                            style={{ width: 70, background: "#020617", border: "1px solid #334155", borderRadius: 8, padding: "6px 8px", color: "#fff", fontSize: 12 }}
                          />
                        </td>
                        <td>
                          <label style={{ display: "flex", alignItems: "center", gap: 6, cursor: "pointer", fontSize: 12 }}>
                            <input
                              type="checkbox"
                              checked={Boolean(opt.is_active)}
                              onChange={(e) => {
                                const val = e.target.checked;
                                setMasterOptions((prev) =>
                                  prev.map((x) => (x.option_id === opt.option_id ? { ...x, is_active: val } : x))
                                );
                              }}
                            />
                            {opt.is_active ? "เปิดใช้งาน" : "ปิดซ่อน"}
                          </label>
                        </td>
                        <td style={{ textAlign: "right" }}>
                          <button
                            type="button"
                            onClick={() => handleUpdateOption(opt)}
                            className="shp-btn shp-btn-indigo"
                          >
                            <Save size={13} /> บันทึก
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* แท็บตั้งค่าราคา + ค่าส่งเป็นเมตร + รัศมี (PIN) */}
        {activeTab === "SETTINGS" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div className="shp-card">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                <div style={{ fontWeight: 800, fontSize: 14, color: "#fff" }}>
                  1. ตั้งค่าสมัคร • ค่าส่งแบบละเอียดเป็นเมตร • กติกาป้องกันการทุจริต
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
                  <label>ค่าส่งเริ่มต้น 1 กม. แรก (บาท)</label>
                  <input
                    type="number"
                    step="0.5"
                    value={settings.first_km_base_fee}
                    onChange={(e) => setSettings((s) => ({ ...s, first_km_base_fee: Number(e.target.value) }))}
                  />
                </div>
                <div className="shp-field">
                  <label>ค่าส่งต่อ 1 เมตรถัดไป (บาท/เมตร เช่น 0.01 = 10บ./กม.)</label>
                  <input
                    type="number"
                    step="0.001"
                    value={settings.price_per_meter}
                    onChange={(e) => setSettings((s) => ({ ...s, price_per_meter: Number(e.target.value) }))}
                  />
                </div>
                <div className="shp-field">
                  <label>หัก GP จากค่าส่ง (%)</label>
                  <input
                    type="number"
                    step="0.5"
                    value={settings.shipper_gp_percent}
                    onChange={(e) => setSettings((s) => ({ ...s, shipper_gp_percent: Number(e.target.value) }))}
                  />
                </div>
                <div className="shp-field">
                  <label>บวกเวลาเดินทางเผื่อ ETA (+นาที)</label>
                  <input
                    type="number"
                    value={settings.eta_buffer_minutes}
                    onChange={(e) => setSettings((s) => ({ ...s, eta_buffer_minutes: Number(e.target.value) }))}
                  />
                </div>
                <div className="shp-field">
                  <label>เวลานับถอยหลังให้ลูกค้ากดรับหลังวางของ (นาที)</label>
                  <input
                    type="number"
                    value={settings.dropoff_confirm_minutes}
                    onChange={(e) => setSettings((s) => ({ ...s, dropoff_confirm_minutes: Number(e.target.value) }))}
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

                <div className="shp-field">
                  <label>รัศมีงานส่งอาหาร/สินค้า (กม.)</label>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    value={settings.food_radius_km ?? 5}
                    onChange={(e) => setSettings((s) => ({ ...s, food_radius_km: Number(e.target.value) }))}
                  />
                </div>
                <div className="shp-field">
                  <label>รัศมีรถโดยสาร (กม.)</label>
                  <input
                    type="number"
                    min="1"
                    max="200"
                    value={settings.passenger_radius_km ?? 15}
                    onChange={(e) => setSettings((s) => ({ ...s, passenger_radius_km: Number(e.target.value) }))}
                  />
                </div>
                <div className="shp-field">
                  <label>รัศมีรถขนส่ง/ย้ายของ (กม.)</label>
                  <input
                    type="number"
                    min="1"
                    max="300"
                    value={settings.freight_radius_km ?? 30}
                    onChange={(e) => setSettings((s) => ({ ...s, freight_radius_km: Number(e.target.value) }))}
                  />
                </div>
              </div>
            </div>

            {/* ปรับรัศมีตามพื้นที่ด้วย PIN Admin */}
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
          </div>
        )}
      </div>

        {/* [BLOCK: ADMIN_BENEFIT_PACKAGES] ตั้งค่ารายการของแถม/ชุดอุปกรณ์สำหรับรถ 1 คันแรก */}
<div style={{ marginTop: 14 }}>
  <AdminBenefitPackageEditor
    initialPackages={settings?.benefit_packages_json}
    onSaved={(updatedSettings) => {
      if (typeof setSettings === "function" && updatedSettings) {
        setSettings(updatedSettings);
      }
    }}
  />
</div>

      {/* Modal ตรวจเอกสารแบบ Checklist รายช่อง + แสดงอายุรถและพิกัดรถจริง */}
      {reviewApp && (
        <div className="shp-modal-backdrop">
          <div className="shp-modal-box">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <div style={{ fontSize: 16, fontWeight: 900, color: "#fff" }}>
                  ตรวจเอกสารผู้สมัคร: {reviewApp.full_name} ({reviewApp.shipper_code})
                </div>
                <div style={{ fontSize: 12, color: "#fbbf24", marginTop: 2 }}>
                  อายุรถ: {calcVehicleAgeText(reviewApp.vehicle_reg_date, reviewApp.vehicle_reg_year)} • จดทะเบียนวันที่ {formatThaiDate(reviewApp.vehicle_reg_date)}
                </div>
                {reviewApp.base_lat && reviewApp.base_lng && (
                  <div style={{ fontSize: 11, color: "#38bdf8", marginTop: 2, display: "flex", alignItems: "center", gap: 6 }}>
                    <span>พิกัดรถจริง: {reviewApp.base_address || `${reviewApp.base_lat}, ${reviewApp.base_lng}`}</span>
                    <a
                      href={`https://maps.google.com/?q=${reviewApp.base_lat},${reviewApp.base_lng}`}
                      target="_blank"
                      rel="noreferrer"
                      style={{ color: "#34d399", display: "inline-flex", alignItems: "center", gap: 3 }}
                    >
                      เปิดแผนที่ <ExternalLink size={11} />
                    </a>
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => setReviewApp(null)}
                style={{ background: "transparent", border: "none", color: "#94a3b8", cursor: "pointer" }}
              >
                <X size={20} />
              </button>
            </div>

            <div className="shp-doc-grid">
              {[
                { key: "profile_info", title: "1. รูปโปรไฟล์ & บัตร ปชช.", img: reviewApp.avatar_url, sub: `ปชช: ${reviewApp.citizen_id}` },
               { key: "license_image", title: "2. ใบขับขี่", img: reviewApp.license_image_url, sub: `${getOptionLabel("LICENSE_TYPE", reviewApp.license_type)} • ${formatLicenseExpiry(reviewApp.license_expiry_date)}` },
                { key: "vehicle_front", title: "3. ภาพรถด้านหน้า", img: reviewApp.vehicle_img_front, sub: `ทะเบียน ${reviewApp.license_plate}` },
                { key: "vehicle_left", title: "4. ภาพรถด้านซ้าย", img: reviewApp.vehicle_img_left, sub: `${reviewApp.vehicle_brand}` },
                { key: "vehicle_right", title: "5. ภาพรถด้านขวา", img: reviewApp.vehicle_img_right, sub: getOptionLabel("VEHICLE_TYPE", reviewApp.vehicle_type) },
                { key: "vehicle_back", title: "6. ภาพรถด้านหลัง", img: reviewApp.vehicle_img_back, sub: `อายุรถ ${calcVehicleAgeText(reviewApp.vehicle_reg_date, reviewApp.vehicle_reg_year)}` },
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
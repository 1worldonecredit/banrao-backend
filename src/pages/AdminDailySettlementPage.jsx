import React, { useEffect, useState, useCallback } from "react";
import {
  Calendar,
  Clock,
  CheckCircle2,
  ShieldCheck,
  Printer,
  Settings,
  RefreshCw,
  Store,
  Lock,
  Send,
  X,
  FileText,
  AlertCircle,
} from "lucide-react";
import "./AdminDailySettlementPage.css";

const API_BASE = import.meta.env.VITE_API_URL || "https://api.banrao.life";

const getThaiTodayYMD = () =>
  new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Bangkok" });

const getThaiTomorrowAt0900 = () => {
  const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const ymd = tomorrow.toLocaleDateString("en-CA", { timeZone: "Asia/Bangkok" });
  return { date: ymd, time: "09:00" };
};

const formatThaiDateTime = (isoStr) => {
  if (!isoStr) return "-";
  const d = new Date(isoStr);
  const datePart = d.toLocaleDateString("th-TH", {
    timeZone: "Asia/Bangkok",
    year: "numeric",
    month: "short",
    day: "numeric",
  });
  const timePart = d.toLocaleTimeString("th-TH", {
    timeZone: "Asia/Bangkok",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  return `${datePart} ${timePart} น.`;
};

const formatMoney = (val) =>
  Number(val || 0).toLocaleString("th-TH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

export default function AdminDailySettlementPage() {
  const adminData = JSON.parse(
    localStorage.getItem("adminData") || localStorage.getItem("userData") || "{}"
  );
  const adminAccountId = adminData.account_id || adminData.id || "SUPER_ADMIN";

  const [selectedDate, setSelectedDate] = useState(getThaiTodayYMD());
  const [loading, setLoading] = useState(true);
  const [dailyData, setDailyData] = useState({
    date_th_label: "",
    tax_disclaimer: "",
    grand_total: {},
    shops: [],
  });

  const [settings, setSettings] = useState({
    merchant_delay_days: 1,
    affiliate_delay_days: 3,
    auto_payout_enabled: false,
    village_gp_share_percent: 20,
    shop_referrer_gp_percent: 10,
    village_referrer_gp_percent: 5,
    shop_open_referrer_percent: 10,
    package_village_share_percent: 15,
    package_referrer_percent: 10,
  });

 
  const [savingSettings, setSavingSettings] = useState(false);

  const [approveModalShop, setApproveModalShop] = useState(null);
  const [adminPin, setAdminPin] = useState("");
  const [executeNow, setExecuteNow] = useState(false);
  const [schedDate, setSchedDate] = useState(getThaiTomorrowAt0900().date);
  const [schedTime, setSchedTime] = useState(getThaiTomorrowAt0900().time);
  const [submittingApprove, setSubmittingApprove] = useState(false);

  const [voucherDoc, setVoucherDoc] = useState(null);
  const [loadingVoucher, setLoadingVoucher] = useState(false);

  const fetchSettings = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/api/admin/settlement/settings`);
      const d = await res.json();
       if (d.success && d.settings) {
        setSettings({
          merchant_delay_days: d.settings.merchant_delay_days ?? 1,
          affiliate_delay_days: d.settings.affiliate_delay_days ?? 3,
          auto_payout_enabled: Boolean(d.settings.auto_payout_enabled),
          village_gp_share_percent: Number(d.settings.village_gp_share_percent ?? 20),
          shop_referrer_gp_percent: Number(d.settings.shop_referrer_gp_percent ?? 10),
          village_referrer_gp_percent: Number(d.settings.village_referrer_gp_percent ?? 5),
          shop_open_referrer_percent: Number(d.settings.shop_open_referrer_percent ?? 10),
          package_village_share_percent: Number(d.settings.package_village_share_percent ?? 15),
          package_referrer_percent: Number(d.settings.package_referrer_percent ?? 10),
        });
      }

    } catch {}
  }, []);

 
  const fetchDailyShops = useCallback(async (dateStr) => {
    setLoading(true);
    try {
      const res = await fetch(
        `${API_BASE}/api/admin/settlement/daily-shops?date=${encodeURIComponent(dateStr)}`
      );
      const d = await res.json();
      if (d.success) setDailyData(d);
    } catch (err) {
      console.error("Load daily shops error:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  useEffect(() => {
    fetchDailyShops(selectedDate);
  }, [selectedDate, fetchDailyShops]);

  const handleSaveSettings = async () => {
    setSavingSettings(true);
    try {
      const res = await fetch(`${API_BASE}/api/admin/settlement/settings`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...settings, updated_by: adminAccountId }),
      });
      const d = await res.json();
      if (d.success) alert("บันทึกตั้งค่ารอบการโอนเงินหลักเรียบร้อยแล้ว");
      else alert(d.message || "บันทึกไม่สำเร็จ");
    } catch {
      alert("เกิดข้อผิดพลาดในการเชื่อมต่อเซิร์ฟเวอร์");
    } finally {
      setSavingSettings(false);
    }
  };

  const openApproveModal = (shopRow) => {
    const def = getThaiTomorrowAt0900();
    setApproveModalShop(shopRow);
    setAdminPin("");
    setExecuteNow(false);
    setSchedDate(def.date);
    setSchedTime(def.time);
  };

  const handleConfirmApprove = async (e) => {
    e.preventDefault();
    if (!adminPin.trim()) return alert("กรุณากรอกรหัส PIN Admin เพื่อยืนยันสิทธิ์");
    if (!approveModalShop) return;

    setSubmittingApprove(true);
    try {
      const scheduledIso = executeNow
        ? new Date().toISOString()
        : new Date(`${schedDate}T${schedTime}:00+07:00`).toISOString();

      const res = await fetch(`${API_BASE}/api/admin/settlement/approve-schedule`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sale_date_th: selectedDate,
          shop_id: approveModalShop.shop_id,
          admin_account_id: adminAccountId,
          admin_pin: adminPin.trim(),
          scheduled_payout_at: scheduledIso,
          transfer_mode: executeNow ? "AUTO" : "ADMIN_PIN_SCHEDULED",
          execute_immediately: executeNow,
        }),
      });
      const d = await res.json();
      if (d.success) {
        alert(d.message || "ดำเนินการสำเร็จ");
        setApproveModalShop(null);
        fetchDailyShops(selectedDate);
      } else {
        alert(d.message || "ไม่สามารถดำเนินการได้");
      }
    } catch {
      alert("เกิดข้อผิดพลาดในการเชื่อมต่อเซิร์ฟเวอร์");
    } finally {
      setSubmittingApprove(false);
    }
  };

  const handleOpenVoucher = async (voucherNo) => {
    if (!voucherNo) return;
    setLoadingVoucher(true);
    try {
      const res = await fetch(
        `${API_BASE}/api/accounting/documents/${encodeURIComponent(voucherNo)}`
      );
      const d = await res.json();
      if (d.success && d.document) setVoucherDoc(d.document);
      else alert(d.message || "ไม่พบเอกสารใบสำคัญจ่าย");
    } catch {
      alert("โหลดเอกสารใบสำคัญจ่ายไม่สำเร็จ");
    } finally {
      setLoadingVoucher(false);
    }
  };

  const gt = dailyData.grand_total || {};

  return (
    <div className="ads-page">
      <div className="ads-container">
        {/* ส่วนหัว */}
        <div className="ads-header">
          <div>
            <h1 className="ads-title">
              <Store color="#34d399" size={22} />
              สรุปยอดขายและโอนเงินร้านค้ารายวัน (Settlement &amp; PV)
            </h1>
            <p className="ads-subtitle">
              แยกรายชื่อร้านค้ารายวัน • ลบค่าการตลาดก่อนคิด GP • ไม่หักภาษี ณ ที่จ่าย • ออกใบสำคัญจ่าย (PV) มาตรฐานบัญชีไทย
            </p>
          </div>

          <div className="ads-header-actions">
            <div className="ads-date-box">
              <Calendar size={15} color="#34d399" />
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="ads-date-input"
              />
            </div>
            <button
              type="button"
              onClick={() => fetchDailyShops(selectedDate)}
              className="ads-btn ads-btn-dark"
            >
              <RefreshCw size={14} className={loading ? "ads-spin" : ""} />
              รีเฟรช
            </button>
          </div>
        </div>

        {/* แถบตั้งค่ารอบโอนเงินหลัก */}
        <div className="ads-settings-bar">
          <div className="ads-settings-info">
            <div className="ads-icon-badge">
              <Settings size={18} />
            </div>
            <div>
              <div style={{ fontSize: 13, fontWeight: 800, color: "#fff" }}>
                ตั้งค่ารอบการโอนเงินหลักของระบบ
              </div>
              <div style={{ fontSize: 11, color: "#94a3b8", marginTop: 2 }}>
                กำหนดจำนวนวันพักเงิน (T+N) และเลือกว่าจะให้โอนอัตโนมัติหรือรอ Admin ตรวจด้วย PIN
              </div>
            </div>
          </div>

          <div className="ads-settings-controls">
            <label className="ads-pill-input">
              <span>ร้านค้ารับเงิน (T+):</span>
              <input
                type="number"
                min="0"
                max="30"
                value={settings.merchant_delay_days}
                onChange={(e) =>
                  setSettings((s) => ({ ...s, merchant_delay_days: Number(e.target.value) }))
                }
                className="ads-num-input"
              />
              <span>วัน</span>
            </label>

            <label className="ads-pill-input" style={{ cursor: "pointer" }}>
              <input
                type="checkbox"
                checked={settings.auto_payout_enabled}
                onChange={(e) =>
                  setSettings((s) => ({ ...s, auto_payout_enabled: e.target.checked }))
                }
              />
              <span>เปิดโอนอัตโนมัติเมื่อครบกำหนด</span>
            </label>

            <button
              type="button"
              disabled={savingSettings}
              onClick={handleSaveSettings}
              className="ads-btn ads-btn-emerald"
            >
              {savingSettings ? "กำลังบันทึก..." : "บันทึกตั้งค่าหลัก"}
            </button>
          </div>
        </div>
                
                {/* แผงตั้งค่า % ส่วนแบ่งรายได้ (โอนพร้อมกันครั้งเดียว) */}
        <div className="ads-share-panel">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
            <div>
              <div style={{ fontSize: 13, fontWeight: 800, color: "#fff" }}>
                ตั้งค่า % ส่วนแบ่ง GP และค่าแนะนำ (โอนพร้อมกันในรอบเดียว)
              </div>
              <div style={{ fontSize: 11, color: "#94a3b8", marginTop: 2 }}>
                ส่วนแบ่งหมู่บ้านเข้าบัญชีคณะกรรมการ/ผู้นำชุมชนเท่านั้น • ค่าแนะนำร้าน/หมู่บ้าน/แพ็คเกจเข้าบัญชีส่วนตัวผู้แนะนำ
              </div>
            </div>
            <button
              type="button"
              disabled={savingSettings}
              onClick={handleSaveSettings}
              className="ads-btn ads-btn-emerald"
            >
              {savingSettings ? "กำลังบันทึก..." : "บันทึก % ส่วนแบ่งทั้งหมด"}
            </button>
          </div>

          <div className="ads-share-grid">
            <div className="ads-share-item">
              <div className="ads-share-item-head">
                <span>1. ส่วนแบ่ง GP สินค้าให้หมู่บ้าน</span>
                <span className="ads-share-tag-group">บัญชีผู้นำชุมชน</span>
              </div>
              <div className="ads-share-input-row">
                <span style={{ fontSize: 11, color: "#94a3b8" }}>คิดจากยอด GP สินค้า</span>
                <div>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    max="100"
                    value={settings.village_gp_share_percent}
                    onChange={(e) => setSettings((s) => ({ ...s, village_gp_share_percent: Number(e.target.value) }))}
                  />{" "}
                  %
                </div>
              </div>
            </div>

            <div className="ads-share-item">
              <div className="ads-share-item-head">
                <span>2. แนะนำร้านค้า (จากยอด GP)</span>
                <span className="ads-share-tag-personal">บัญชีส่วนตัว</span>
              </div>
              <div className="ads-share-input-row">
                <span style={{ fontSize: 11, color: "#94a3b8" }}>คิดจากยอด GP สินค้า</span>
                <div>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    max="100"
                    value={settings.shop_referrer_gp_percent}
                    onChange={(e) => setSettings((s) => ({ ...s, shop_referrer_gp_percent: Number(e.target.value) }))}
                  />{" "}
                  %
                </div>
              </div>
            </div>

            <div className="ads-share-item">
              <div className="ads-share-item-head">
                <span>3. แนะนำหมู่บ้าน (จากยอด GP)</span>
                <span className="ads-share-tag-personal">บัญชีส่วนตัว</span>
              </div>
              <div className="ads-share-input-row">
                <span style={{ fontSize: 11, color: "#94a3b8" }}>คิดจากยอด GP หมู่บ้าน</span>
                <div>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    max="100"
                    value={settings.village_referrer_gp_percent}
                    onChange={(e) => setSettings((s) => ({ ...s, village_referrer_gp_percent: Number(e.target.value) }))}
                  />{" "}
                  %
                </div>
              </div>
            </div>

            <div className="ads-share-item">
              <div className="ads-share-item-head">
                <span>4. ค่าแนะนำเปิดร้านค้าใหม่</span>
                <span className="ads-share-tag-personal">บัญชีส่วนตัว</span>
              </div>
              <div className="ads-share-input-row">
                <span style={{ fontSize: 11, color: "#94a3b8" }}>คิดจากค่าเปิดร้าน</span>
                <div>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    max="100"
                    value={settings.shop_open_referrer_percent}
                    onChange={(e) => setSettings((s) => ({ ...s, shop_open_referrer_percent: Number(e.target.value) }))}
                  />{" "}
                  %
                </div>
              </div>
            </div>

            <div className="ads-share-item">
              <div className="ads-share-item-head">
                <span>5. ส่วนแบ่งขายแพ็คเกจให้หมู่บ้าน</span>
                <span className="ads-share-tag-group">บัญชีผู้นำชุมชน</span>
              </div>
              <div className="ads-share-input-row">
                <span style={{ fontSize: 11, color: "#94a3b8" }}>คิดจากยอดแพ็คเกจ</span>
                <div>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    max="100"
                    value={settings.package_village_share_percent}
                    onChange={(e) => setSettings((s) => ({ ...s, package_village_share_percent: Number(e.target.value) }))}
                  />{" "}
                  %
                </div>
              </div>
            </div>

            <div className="ads-share-item">
              <div className="ads-share-item-head">
                <span>6. ค่าแนะนำขายแพ็คเกจ</span>
                <span className="ads-share-tag-personal">บัญชีส่วนตัว</span>
              </div>
              <div className="ads-share-input-row">
                <span style={{ fontSize: 11, color: "#94a3b8" }}>คิดจากยอดแพ็คเกจ</span>
                <div>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    max="100"
                    value={settings.package_referrer_percent}
                    onChange={(e) => setSettings((s) => ({ ...s, package_referrer_percent: Number(e.target.value) }))}
                  />{" "}
                  %
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* การ์ดสรุปยอดรวมทั้งวัน */}
        <div className="ads-stats-grid">
          <div className="ads-stat-card">
            <div className="ads-stat-label">วันที่ขาย (ไทย)</div>
            <div className="ads-stat-val" style={{ fontSize: 15 }}>
              {dailyData.date_th_label || selectedDate}
            </div>
            <div className="ads-stat-sub">
              {gt.shops_count || 0} ร้าน • {gt.total_orders || 0} ออเดอร์
            </div>
          </div>

          <div className="ads-stat-card">
            <div className="ads-stat-label">ยอดขายรวม (Gross)</div>
            <div className="ads-stat-val">฿{formatMoney(gt.gross_sales)}</div>
          </div>

          <div className="ads-stat-card">
            <div className="ads-stat-label text-amber">หักค่าการตลาด (Affiliate)</div>
            <div className="ads-stat-val text-amber">-฿{formatMoney(gt.affiliate_fee_total)}</div>
          </div>

          <div className="ads-stat-card">
            <div className="ads-stat-label text-sky">ฐานคำนวณ GP</div>
            <div className="ads-stat-val text-sky">฿{formatMoney(gt.gp_base_total)}</div>
          </div>

          <div className="ads-stat-card">
            <div className="ads-stat-label text-rose">หัก GP + ค่าบริการระบบ</div>
            <div className="ads-stat-val text-rose">
              -฿{formatMoney(Number(gt.gp_fee_total || 0) + Number(gt.system_fee_total || 0))}
            </div>
          </div>

          <div className="ads-stat-card highlight">
            <div className="ads-stat-label text-emerald">ยอดโอนสุทธิร้านค้า (ไม่หัก WHT)</div>
            <div className="ads-stat-val text-emerald">฿{formatMoney(gt.merchant_net_total)}</div>
          </div>
        </div>

        {/* ตารางแยกรายชื่อร้านค้าประจำวัน */}
        <div className="ads-table-card">
          <div className="ads-table-header">
            <div style={{ fontSize: 13, fontWeight: 800, color: "#fff" }}>
              รายการแยกรายชื่อร้านค้าประจำวันที่ {dailyData.date_th_label || selectedDate}
            </div>
            <div style={{ fontSize: 11, color: "#fbbf24", display: "flex", alignItems: "center", gap: 5 }}>
              <AlertCircle size={13} />
              ไม่หักภาษี ณ ที่จ่าย (ผู้รับเงินยื่นภาษีเอง)
            </div>
          </div>

          <div className="ads-table-wrap">
            <table className="ads-table">
              <thead>
                <tr>
                  <th>ร้านค้า</th>
                  <th className="ads-right">ออเดอร์</th>
                  <th className="ads-right">ยอดขายรวม</th>
                  <th className="ads-right">ลบค่าการตลาด</th>
                  <th className="ads-right">ฐานคิด GP</th>
                  <th className="ads-right">หัก GP + ระบบ</th>
                  <th className="ads-right">ยอดโอนสุทธิ</th>
                  <th className="ads-center">สถานะ / เวลานัดโอน</th>
                  <th className="ads-right">จัดการ</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="9" className="ads-center" style={{ padding: 36, color: "#94a3b8" }}>
                      กำลังโหลดข้อมูลสรุปรายวัน...
                    </td>
                  </tr>
                ) : (dailyData.shops || []).length === 0 ? (
                  <tr>
                    <td colSpan="9" className="ads-center" style={{ padding: 36, color: "#64748b" }}>
                      ไม่พบยอดขายร้านค้าในวันที่เลือก
                    </td>
                  </tr>
                ) : (
                  dailyData.shops.map((s) => {
                    const batch = s.payout_batch;
                    const isPaid = batch?.status === "PAID";
                    const isScheduled = batch?.status === "APPROVED_SCHEDULED";
                    const totalFee = Number(s.gp_fee_total || 0) + Number(s.system_fee_total || 0);

                    return (
                      <tr key={s.shop_id}>
                        <td>
                          <div style={{ fontWeight: 800, color: "#fff" }}>{s.shop_name}</div>
                          <div style={{ fontSize: 11, color: "#94a3b8" }}>
                            {s.shop_phone || "-"} {s.vat_registered ? "• จด VAT" : ""}
                          </div>
                        </td>
                        <td className="ads-right" style={{ fontWeight: 700 }}>{s.total_orders}</td>
                        <td className="ads-right">฿{formatMoney(s.gross_sales)}</td>
                        <td className="ads-right text-amber">-฿{formatMoney(s.affiliate_fee_total)}</td>
                        <td className="ads-right text-sky">฿{formatMoney(s.gp_base_total)}</td>
                        <td className="ads-right text-rose">-฿{formatMoney(totalFee)}</td>
                        <td className="ads-right text-emerald" style={{ fontWeight: 900 }}>
                          ฿{formatMoney(s.merchant_net_total)}
                        </td>
                        <td className="ads-center">
                          {isPaid ? (
                            <div>
                              <span className="ads-badge ads-badge-paid">
                                <CheckCircle2 size={12} /> โอนสำเร็จแล้ว
                              </span>
                              <div style={{ fontSize: 10, color: "#94a3b8", marginTop: 3 }}>
                                {formatThaiDateTime(batch.paid_at)}
                              </div>
                            </div>
                          ) : isScheduled ? (
                            <div>
                              <span className="ads-badge ads-badge-scheduled">
                                <Clock size={12} /> รอโอนอัตโนมัติ
                              </span>
                              <div style={{ fontSize: 10, color: "#fcd34d", marginTop: 3 }}>
                                {formatThaiDateTime(batch.scheduled_payout_at)}
                              </div>
                            </div>
                          ) : (
                            <span className="ads-badge ads-badge-wait">รอ Admin ตรวจสอบ</span>
                          )}
                        </td>
                        <td className="ads-right">
                          {isPaid && batch?.voucher_no ? (
                            <button
                              type="button"
                              disabled={loadingVoucher}
                              onClick={() => handleOpenVoucher(batch.voucher_no)}
                              className="ads-btn ads-btn-indigo"
                            >
                              <Printer size={13} /> พิมพ์ใบสำคัญจ่าย (PV)
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => openApproveModal(s)}
                              className="ads-btn ads-btn-emerald"
                            >
                              <ShieldCheck size={13} />
                              {isScheduled ? "แก้ไขเวลาโอน (PIN)" : "ตั้งเวลาโอน (PIN)"}
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Modal 1: ยืนยัน PIN Admin + ตั้งเวลาโอนล่วงหน้า */}
      {approveModalShop && (
        <div className="ads-modal-backdrop">
          <form onSubmit={handleConfirmApprove} className="ads-modal-dark">
            <div className="ads-modal-head">
              <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Lock size={16} color="#34d399" />
                ยืนยัน PIN Admin ตั้งเวลาโอนเงิน
              </span>
              <button type="button" className="ads-modal-close" onClick={() => setApproveModalShop(null)}>
                <X size={18} />
              </button>
            </div>

            <div className="ads-summary-box">
              <div style={{ fontWeight: 800, color: "#fff" }}>{approveModalShop.shop_name}</div>
              <div className="ads-summary-row">
                <span>ยอดขายวันที่:</span>
                <span>{dailyData.date_th_label || selectedDate}</span>
              </div>
              <div className="ads-summary-row net">
                <span>ยอดโอนสุทธิ (ไม่หัก WHT):</span>
                <span>฿{formatMoney(approveModalShop.merchant_net_total)}</span>
              </div>
            </div>

            <div className="ads-mode-grid">
              <button
                type="button"
                onClick={() => setExecuteNow(false)}
                className={`ads-mode-btn ${!executeNow ? "active-emerald" : ""}`}
              >
                ตั้งเวลาโอนล่วงหน้า
              </button>
              <button
                type="button"
                onClick={() => setExecuteNow(true)}
                className={`ads-mode-btn ${executeNow ? "active-amber" : ""}`}
              >
                โอนเงินเข้ากระเป๋าทันที
              </button>
            </div>

            {!executeNow && (
              <div className="ads-mode-grid">
                <div className="ads-field">
                  <label>วันที่โอน (เวลาไทย)</label>
                  <input type="date" required value={schedDate} onChange={(e) => setSchedDate(e.target.value)} />
                </div>
                <div className="ads-field">
                  <label>เวลาโอน (24 ชม.)</label>
                  <input type="time" required value={schedTime} onChange={(e) => setSchedTime(e.target.value)} />
                </div>
              </div>
            )}

            <div className="ads-field">
              <label>รหัส PIN Admin ผู้อนุมัติ (6 หลัก)</label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={8}
                required
                placeholder="กรอกรหัส PIN Admin..."
                value={adminPin}
                onChange={(e) => setAdminPin(e.target.value)}
                className="ads-pin-input"
              />
            </div>

            <div className="ads-mode-grid">
              <button type="button" onClick={() => setApproveModalShop(null)} className="ads-btn ads-btn-dark">
                ยกเลิก
              </button>
              <button type="submit" disabled={submittingApprove} className="ads-btn ads-btn-emerald">
                <Send size={14} />
                {submittingApprove ? "กำลังดำเนินการ..." : executeNow ? "ยืนยันโอนเงินทันที" : "ยืนยันตั้งเวลาโอน"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal 2: ใบสำคัญจ่าย (PV) รูปแบบเอกสารทางการบัญชีไทย */}
      {voucherDoc && (
        <div className="ads-modal-backdrop">
          <div className="ads-voucher-modal">
            <div className="ads-voucher-topbar no-print">
              <span style={{ fontSize: 13, fontWeight: 800, display: "flex", alignItems: "center", gap: 6 }}>
                <FileText size={15} color="#34d399" />
                เอกสารใบสำคัญจ่าย ({voucherDoc.doc_no})
              </span>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <button type="button" onClick={() => window.print()} className="ads-btn ads-btn-emerald">
                  <Printer size={14} /> พิมพ์ / บันทึก PDF
                </button>
                <button type="button" className="ads-modal-close" onClick={() => setVoucherDoc(null)}>
                  <X size={18} />
                </button>
              </div>
            </div>

            <div id="thai-pv-print-area" className="ads-pv-body">
              {(() => {
                const snap = voucherDoc.snapshot_json || {};
                const bd = snap.breakdown || {};
                const payee = snap.payee || {};
                const payer = snap.payer || {};

                return (
                  <>
                    <div className="ads-pv-header">
                      <div>
                        <div style={{ fontSize: 18, fontWeight: 900 }}>
                          {snap.document_title_th || "ใบสำคัญจ่าย / หลักฐานการโอนเงิน"}
                        </div>
                        <div style={{ fontSize: 11, color: "#475569", marginTop: 2 }}>
                          PAYMENT VOUCHER (เอกสารทางการบัญชีไทย)
                        </div>
                        <div style={{ marginTop: 8, fontWeight: 700 }}>{payer.name}</div>
                        <div style={{ fontSize: 11, color: "#475569" }}>ช่องทางชำระ: {payer.method}</div>
                      </div>
                      <div style={{ textAlign: "right", lineHeight: 1.6 }}>
                        <div style={{ fontWeight: 900, fontSize: 14 }}>เลขที่: {voucherDoc.doc_no}</div>
                        <div>วันที่ออกเอกสาร: {snap.issue_date_th_label}</div>
                        <div>รอบยอดขายวันที่: {snap.sale_date_th_label}</div>
                        <div style={{ fontSize: 10, color: "#64748b" }}>อ้างอิงบัญชี: {payer.ledger_ref}</div>
                      </div>
                    </div>

                    <div className="ads-pv-box">
                      <div style={{ fontWeight: 800 }}>
                        จ่ายให้ (ผู้รับเงิน): {payee.shop_name} ({payee.branch_name || "สำนักงานใหญ่"})
                      </div>
                      <div>ที่อยู่: {payee.address || "-"}</div>
                      <div>
                        เลขประจำตัวผู้เสียภาษี: {payee.tax_id || "-"} &nbsp;|&nbsp; โทร: {payee.phone || "-"}
                      </div>
                    </div>

                    <table className="ads-pv-table">
                      <thead>
                        <tr>
                          <th>รายการ</th>
                          <th className="ads-right" style={{ width: 140 }}>จำนวนเงิน (บาท)</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr>
                          <td>ยอดขายสินค้ารวมประจำวัน ({bd.total_orders || 0} ออเดอร์)</td>
                          <td className="ads-right" style={{ fontWeight: 700 }}>{formatMoney(bd.gross_sales)}</td>
                        </tr>
                        <tr>
                          <td>หัก ค่าการตลาด / ค่าคอมมิชชั่นนักรีวิว (แยกส่วนก่อนคิด GP)</td>
                          <td className="ads-right" style={{ color: "#be123c" }}>-{formatMoney(bd.affiliate_deducted)}</td>
                        </tr>
                        <tr style={{ background: "#f8fafc", fontWeight: 700 }}>
                          <td>ยอดฐานสำหรับคำนวณค่าบริการ GP และระบบ</td>
                          <td className="ads-right">{formatMoney(bd.gp_base_amount)}</td>
                        </tr>
                        <tr>
                          <td>หัก ค่าธรรมเนียม GP แพลตฟอร์ม</td>
                          <td className="ads-right" style={{ color: "#be123c" }}>-{formatMoney(bd.gp_fee)}</td>
                        </tr>
                        <tr>
                          <td>หัก ค่าบริการระบบ (System Fee)</td>
                          <td className="ads-right" style={{ color: "#be123c" }}>-{formatMoney(bd.system_fee)}</td>
                        </tr>
                        <tr>
                          <td>ภาษีเงินได้หัก ณ ที่จ่าย (WHT)</td>
                          <td className="ads-right">0.00</td>
                        </tr>
                        <tr style={{ background: "#ecfdf5", fontWeight: 900, fontSize: 14 }}>
                          <td>ยอดเงินโอนสุทธิเข้ากระเป๋า Banrao Wallet</td>
                          <td className="ads-right" style={{ color: "#065f46" }}>฿{formatMoney(bd.net_payout)}</td>
                        </tr>
                      </tbody>
                    </table>

                    <div className="ads-pv-bahttext">
                      ตัวอักษร: ({bd.net_payout_thai_text || voucherDoc.net_amount_thai_text})
                    </div>

                    <div className="ads-pv-taxnote">
                      <strong>หมายเหตุทางภาษี:</strong> {snap.tax_disclaimer || voucherDoc.tax_note}
                    </div>

                    <div className="ads-pv-signs">
                      <div>
                        <div className="ads-pv-sign-line">({snap.approved_by_admin_id || "ผู้มีอำนาจอนุมัติ"})</div>
                        <div>ผู้อนุมัติจ่ายเงิน / Admin (ยืนยันด้วย PIN)</div>
                      </div>
                      <div>
                        <div className="ads-pv-sign-line">({payee.shop_name})</div>
                        <div>ผู้รับเงิน (โอนเข้ากระเป๋าอัตโนมัติ)</div>
                      </div>
                    </div>
                  </>
                );
              })()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
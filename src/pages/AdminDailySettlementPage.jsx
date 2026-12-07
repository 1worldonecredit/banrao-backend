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

const API_BASE = import.meta.env.VITE_API_URL || "https://api.banrao.life";

// ===== ยูทิลิตี้วันที่และเวลาไทย (Asia/Bangkok พ.ศ. 24 ชม.) =====
const getThaiTodayYMD = () =>
  new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Bangkok" });

const getThaiTomorrowAt0900 = () => {
  const now = new Date();
  const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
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

  // วันที่เลือก (ค่าเริ่มต้น = วันนี้เวลาไทย)
  const [selectedDate, setSelectedDate] = useState(getThaiTodayYMD());
  const [loading, setLoading] = useState(true);
  const [dailyData, setDailyData] = useState({
    date_th_label: "",
    tax_disclaimer: "",
    grand_total: {},
    shops: [],
  });

  // ตั้งค่ารอบโอนเงินหลัก (T+N / Auto)
  const [settings, setSettings] = useState({
    merchant_delay_days: 1,
    affiliate_delay_days: 3,
    auto_payout_enabled: false,
  });
  const [savingSettings, setSavingSettings] = useState(false);

  // Modal อนุมัติ + ยืนยัน PIN + ตั้งเวลาโอนล่วงหน้า
  const [approveModalShop, setApproveModalShop] = useState(null);
  const [adminPin, setAdminPin] = useState("");
  const [executeNow, setExecuteNow] = useState(false);
  const [schedDate, setSchedDate] = useState(getThaiTomorrowAt0900().date);
  const [schedTime, setSchedTime] = useState(getThaiTomorrowAt0900().time);
  const [submittingApprove, setSubmittingApprove] = useState(false);

  // Modal พิมพ์ใบสำคัญจ่าย (PV) รูปแบบบัญชีไทย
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
      if (d.success) {
        setDailyData(d);
      }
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
        body: JSON.stringify({
          ...settings,
          updated_by: adminAccountId,
        }),
      });
      const d = await res.json();
      if (d.success) {
        alert("บันทึกตั้งค่ารอบการโอนเงินหลักเรียบร้อยแล้ว");
      } else {
        alert(d.message || "บันทึกไม่สำเร็จ");
      }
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
      // แปลงวัน-เวลาไทย (+07:00) เป็น ISO String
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
      if (d.success && d.document) {
        setVoucherDoc(d.document);
      } else {
        alert(d.message || "ไม่พบเอกสารใบสำคัญจ่าย");
      }
    } catch {
      alert("โหลดเอกสารใบสำคัญจ่ายไม่สำเร็จ");
    } finally {
      setLoadingVoucher(false);
    }
  };

  const gt = dailyData.grand_total || {};

  return (
    <div className="min-h-screen bg-[#0b1220] text-slate-100 p-4 md:p-6 space-y-5">
      {/* CSS สำหรับสั่งพิมพ์เฉพาะใบสำคัญจ่าย (PV) ให้สวยสะอาดบนกระดาษ A4 */}
      <style>{`
        @media print {
          body * { visibility: hidden !important; }
          #thai-pv-print-area, #thai-pv-print-area * { visibility: visible !important; }
          #thai-pv-print-area {
            position: fixed !important;
            inset: 0 !important;
            width: 100% !important;
            background: #ffffff !important;
            color: #000000 !important;
            padding: 20px !important;
            box-shadow: none !important;
          }
          .no-print { display: none !important; }
        }
      `}</style>

      {/* ส่วนหัว */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-black text-white flex items-center gap-2">
            <Store className="text-emerald-400" size={22} />
            สรุปยอดขายและโอนเงินร้านค้ารายวัน (Settlement & PV)
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            แยกรายชื่อร้านค้ารายวัน • ลบค่าการตลาดก่อนคิด GP • ไม่หักภาษี ณ ที่จ่าย • ออกใบสำคัญจ่าย (PV) มาตรฐานบัญชีไทย
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2">
            <Calendar size={15} className="text-emerald-400" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="bg-transparent text-xs font-bold text-white outline-none"
            />
          </div>
          <button
            type="button"
            onClick={() => fetchDailyShops(selectedDate)}
            className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold flex items-center gap-1.5 border border-slate-700"
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
            รีเฟรช
          </button>
        </div>
      </div>

      {/* แถบตั้งค่ารอบโอนเงินหลัก (T+N / โหมด Auto) */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center">
            <Settings size={18} />
          </div>
          <div>
            <div className="text-xs font-extrabold text-white">ตั้งค่ารอบการโอนเงินหลักของระบบ</div>
            <div className="text-[11px] text-slate-400">
              กำหนดจำนวนวันพักเงิน (T+N) และเลือกว่าจะให้โอนอัตโนมัติหรือรอ Admin ตรวจด้วย PIN
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <label className="flex items-center gap-2 bg-slate-950 border border-slate-800 px-3 py-1.5 rounded-xl">
            <span className="text-slate-400">ร้านค้ารับเงิน (T+):</span>
            <input
              type="number"
              min="0"
              max="30"
              value={settings.merchant_delay_days}
              onChange={(e) =>
                setSettings((s) => ({ ...s, merchant_delay_days: Number(e.target.value) }))
              }
              className="w-14 bg-slate-900 text-center font-black text-emerald-400 rounded-lg py-0.5 border border-slate-700"
            />
            <span className="text-slate-400">วัน</span>
          </label>

          <label className="flex items-center gap-2 bg-slate-950 border border-slate-800 px-3 py-1.5 rounded-xl cursor-pointer">
            <input
              type="checkbox"
              checked={settings.auto_payout_enabled}
              onChange={(e) =>
                setSettings((s) => ({ ...s, auto_payout_enabled: e.target.checked }))
              }
              className="accent-emerald-500"
            />
            <span className="font-bold text-slate-200">เปิดโอนอัตโนมัติเมื่อครบกำหนด</span>
          </label>

          <button
            type="button"
            disabled={savingSettings}
            onClick={handleSaveSettings}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs transition"
          >
            {savingSettings ? "กำลังบันทึก..." : "บันทึกตั้งค่าหลัก"}
          </button>
        </div>
      </div>

      {/* การ์ดสรุปยอดรวมทั้งวัน */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3.5">
          <div className="text-[11px] text-slate-400">วันที่ขาย (ไทย)</div>
          <div className="text-sm font-black text-white mt-1">
            {dailyData.date_th_label || selectedDate}
          </div>
          <div className="text-[11px] text-emerald-400 mt-0.5">
            {gt.shops_count || 0} ร้าน • {gt.total_orders || 0} ออเดอร์
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3.5">
          <div className="text-[11px] text-slate-400">ยอดขายรวม (Gross)</div>
          <div className="text-base font-black text-white mt-1">฿{formatMoney(gt.gross_sales)}</div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3.5">
          <div className="text-[11px] text-amber-400">หักค่าการตลาด (Affiliate)</div>
          <div className="text-base font-black text-amber-300 mt-1">
            -฿{formatMoney(gt.affiliate_fee_total)}
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3.5">
          <div className="text-[11px] text-sky-400">ฐานคำนวณ GP</div>
          <div className="text-base font-black text-sky-300 mt-1">
            ฿{formatMoney(gt.gp_base_total)}
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3.5">
          <div className="text-[11px] text-rose-400">หัก GP + ค่าบริการระบบ</div>
          <div className="text-base font-black text-rose-300 mt-1">
            -฿{formatMoney(Number(gt.gp_fee_total || 0) + Number(gt.system_fee_total || 0))}
          </div>
        </div>

        <div className="bg-emerald-950/50 border border-emerald-700/50 rounded-2xl p-3.5">
          <div className="text-[11px] text-emerald-300">ยอดโอนสุทธิร้านค้า (ไม่หัก WHT)</div>
          <div className="text-base font-black text-emerald-400 mt-1">
            ฿{formatMoney(gt.merchant_net_total)}
          </div>
        </div>
      </div>

      {/* ตารางแยกรายชื่อร้านค้าประจำวัน */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
          <div className="text-xs font-extrabold text-white">
            รายการแยกรายชื่อร้านค้าประจำวันที่ {dailyData.date_th_label || selectedDate}
          </div>
          <div className="text-[11px] text-amber-300/90 flex items-center gap-1">
            <AlertCircle size={13} />
            ไม่หักภาษี ณ ที่จ่าย (ผู้รับเงินยื่นภาษีเอง)
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950/70 text-slate-400 border-b border-slate-800">
              <tr>
                <th className="py-3 px-4">ร้านค้า</th>
                <th className="py-3 px-3 text-right">ออเดอร์</th>
                <th className="py-3 px-3 text-right">ยอดขายรวม</th>
                <th className="py-3 px-3 text-right">ลบค่าการตลาด</th>
                <th className="py-3 px-3 text-right">ฐานคิด GP</th>
                <th className="py-3 px-3 text-right">หัก GP + ระบบ</th>
                <th className="py-3 px-3 text-right">ยอดโอนสุทธิ</th>
                <th className="py-3 px-3 text-center">สถานะ / เวลานัดโอน</th>
                <th className="py-3 px-4 text-right">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {loading ? (
                <tr>
                  <td colSpan="9" className="py-10 text-center text-slate-400">
                    กำลังโหลดข้อมูลสรุปรายวัน...
                  </td>
                </tr>
              ) : (dailyData.shops || []).length === 0 ? (
                <tr>
                  <td colSpan="9" className="py-10 text-center text-slate-500">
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
                    <tr key={s.shop_id} className="hover:bg-slate-800/40 transition">
                      <td className="py-3 px-4">
                        <div className="font-extrabold text-white">{s.shop_name}</div>
                        <div className="text-[10px] text-slate-400">
                          {s.shop_phone || "-"} {s.vat_registered ? "• จด VAT" : ""}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-right font-bold">{s.total_orders}</td>
                      <td className="py-3 px-3 text-right">฿{formatMoney(s.gross_sales)}</td>
                      <td className="py-3 px-3 text-right text-amber-300">
                        -฿{formatMoney(s.affiliate_fee_total)}
                      </td>
                      <td className="py-3 px-3 text-right text-sky-300">
                        ฿{formatMoney(s.gp_base_total)}
                      </td>
                      <td className="py-3 px-3 text-right text-rose-300">
                        -฿{formatMoney(totalFee)}
                      </td>
                      <td className="py-3 px-3 text-right font-black text-emerald-400">
                        ฿{formatMoney(s.merchant_net_total)}
                      </td>
                      <td className="py-3 px-3 text-center">
                        {isPaid ? (
                          <div className="inline-flex flex-col items-center">
                            <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-extrabold flex items-center gap-1">
                              <CheckCircle2 size={11} /> โอนสำเร็จแล้ว
                            </span>
                            <span className="text-[10px] text-slate-400 mt-0.5">
                              {formatThaiDateTime(batch.paid_at)}
                            </span>
                          </div>
                        ) : isScheduled ? (
                          <div className="inline-flex flex-col items-center">
                            <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[10px] font-extrabold flex items-center gap-1">
                              <Clock size={11} /> รอโอนอัตโนมัติ
                            </span>
                            <span className="text-[10px] text-amber-200/80 mt-0.5">
                              {formatThaiDateTime(batch.scheduled_payout_at)}
                            </span>
                          </div>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 text-[10px] font-bold">
                            รอ Admin ตรวจสอบ
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {isPaid && batch?.voucher_no ? (
                            <button
                              type="button"
                              disabled={loadingVoucher}
                              onClick={() => handleOpenVoucher(batch.voucher_no)}
                              className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-[11px] inline-flex items-center gap-1"
                            >
                              <Printer size={13} /> พิมพ์ใบสำคัญจ่าย (PV)
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => openApproveModal(s)}
                              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] inline-flex items-center gap-1"
                            >
                              <ShieldCheck size={13} />
                              {isScheduled ? "แก้ไขเวลาโอน (PIN)" : "ตั้งเวลาโอน (PIN)"}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal 1: Admin ยืนยัน PIN + ตั้งเวลาโอนล่วงหน้า หรือ โอนทันที */}
      {approveModalShop && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleConfirmApprove}
            className="bg-slate-900 border border-slate-700 rounded-2xl max-w-md w-full p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <div className="font-black text-white text-sm flex items-center gap-2">
                <Lock size={16} className="text-emerald-400" />
                ยืนยัน PIN Admin ตั้งเวลาโอนเงิน
              </div>
              <button
                type="button"
                onClick={() => setApproveModalShop(null)}
                className="text-slate-400 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs space-y-1">
              <div className="font-extrabold text-white">{approveModalShop.shop_name}</div>
              <div className="flex justify-between text-slate-400">
                <span>ยอดขายวันที่:</span>
                <span>{dailyData.date_th_label || selectedDate}</span>
              </div>
              <div className="flex justify-between text-emerald-400 font-black text-sm pt-1 border-t border-slate-800">
                <span>ยอดโอนสุทธิ (ไม่หัก WHT):</span>
                <span>฿{formatMoney(approveModalShop.merchant_net_total)}</span>
              </div>
            </div>

            {/* เลือกรูปแบบการโอน */}
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => setExecuteNow(false)}
                className={`py-2.5 rounded-xl font-bold border transition ${
                  !executeNow
                    ? "bg-emerald-600/20 border-emerald-500 text-emerald-300"
                    : "bg-slate-950 border-slate-800 text-slate-400"
                }`}
              >
                ตั้งเวลาโอนล่วงหน้า
              </button>
              <button
                type="button"
                onClick={() => setExecuteNow(true)}
                className={`py-2.5 rounded-xl font-bold border transition ${
                  executeNow
                    ? "bg-amber-600/20 border-amber-500 text-amber-300"
                    : "bg-slate-950 border-slate-800 text-slate-400"
                }`}
              >
                โอนเงินเข้ากระเป๋าทันที
              </button>
            </div>

            {!executeNow && (
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block text-slate-400 mb-1">วันที่โอน (เวลาไทย)</label>
                  <input
                    type="date"
                    required
                    value={schedDate}
                    onChange={(e) => setSchedDate(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white font-bold"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">เวลาโอน (24 ชม.)</label>
                  <input
                    type="time"
                    required
                    value={schedTime}
                    onChange={(e) => setSchedTime(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white font-bold"
                  />
                </div>
              </div>
            )}

            <div className="text-xs">
              <label className="block text-slate-300 font-bold mb-1">
                รหัส PIN Admin ผู้อนุมัติ (6 หลัก)
              </label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={8}
                required
                placeholder="กรอกรหัส PIN Admin..."
                value={adminPin}
                onChange={(e) => setAdminPin(e.target.value)}
                className="w-full bg-slate-950 border border-emerald-600/60 rounded-xl px-3 py-2.5 text-center text-base tracking-[0.4em] font-black text-white outline-none focus:border-emerald-400"
              />
            </div>

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => setApproveModalShop(null)}
                className="flex-1 py-2.5 rounded-xl bg-slate-800 text-slate-300 font-bold text-xs"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                disabled={submittingApprove}
                className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs flex items-center justify-center gap-1.5"
              >
                <Send size={14} />
                {submittingApprove
                  ? "กำลังดำเนินการ..."
                  : executeNow
                  ? "ยืนยันโอนเงินทันที"
                  : "ยืนยันตั้งเวลาโอนอัตโนมัติ"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal 2: ใบสำคัญจ่าย (Payment Voucher - PV) รูปแบบเอกสารทางการบัญชีไทย */}
      {voucherDoc && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white text-slate-900 rounded-2xl max-w-2xl w-full shadow-2xl overflow-hidden my-auto">
            <div className="no-print bg-slate-900 text-white px-4 py-3 flex items-center justify-between">
              <div className="text-xs font-extrabold flex items-center gap-2">
                <FileText size={15} className="text-emerald-400" />
                เอกสารใบสำคัญจ่าย ({voucherDoc.doc_no})
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-extrabold flex items-center gap-1"
                >
                  <Printer size={14} /> พิมพ์ / บันทึก PDF
                </button>
                <button
                  type="button"
                  onClick={() => setVoucherDoc(null)}
                  className="p-1 text-slate-400 hover:text-white"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* พื้นที่เอกสารบัญชีไทยสำหรับสั่งพิมพ์ */}
            <div id="thai-pv-print-area" className="p-6 md:p-8 text-xs space-y-5">
              {(() => {
                const snap = voucherDoc.snapshot_json || {};
                const bd = snap.breakdown || {};
                const payee = snap.payee || {};
                const payer = snap.payer || {};

                return (
                  <>
                    <div className="flex justify-between items-start border-b-2 border-slate-800 pb-4">
                      <div>
                        <div className="text-lg font-black text-slate-900">
                          {snap.document_title_th || "ใบสำคัญจ่าย / หลักฐานการโอนเงิน"}
                        </div>
                        <div className="text-[11px] text-slate-600 mt-0.5">
                          PAYMENT VOUCHER (เอกสารทางการบัญชีไทย)
                        </div>
                        <div className="mt-2 font-bold text-slate-800">{payer.name}</div>
                        <div className="text-[11px] text-slate-600">
                          ช่องทางชำระ: {payer.method}
                        </div>
                      </div>
                      <div className="text-right space-y-1">
                        <div className="font-black text-sm text-slate-900">
                          เลขที่: {voucherDoc.doc_no}
                        </div>
                        <div>วันที่ออกเอกสาร: {snap.issue_date_th_label}</div>
                        <div>รอบยอดขายวันที่: {snap.sale_date_th_label}</div>
                        <div className="text-[10px] text-slate-500">
                          อ้างอิงบัญชี: {payer.ledger_ref}
                        </div>
                      </div>
                    </div>

                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-1">
                      <div className="font-extrabold text-slate-900">
                        จ่ายให้ (ผู้รับเงิน): {payee.shop_name} ({payee.branch_name || "สำนักงานใหญ่"})
                      </div>
                      <div className="text-slate-700">ที่อยู่: {payee.address || "-"}</div>
                      <div className="flex gap-6 text-slate-700">
                        <span>เลขประจำตัวผู้เสียภาษี: {payee.tax_id || "-"}</span>
                        <span>โทร: {payee.phone || "-"}</span>
                      </div>
                    </div>

                    <table className="w-full border-collapse border border-slate-300">
                      <thead>
                        <tr className="bg-slate-100">
                          <th className="border border-slate-300 py-2 px-3 text-left">รายการ</th>
                          <th className="border border-slate-300 py-2 px-3 text-right w-36">
                            จำนวนเงิน (บาท)
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr>
                          <td className="border border-slate-300 py-2 px-3">
                            ยอดขายสินค้ารวมประจำวัน ({bd.total_orders || 0} ออเดอร์)
                          </td>
                          <td className="border border-slate-300 py-2 px-3 text-right font-bold">
                            {formatMoney(bd.gross_sales)}
                          </td>
                        </tr>
                        <tr>
                          <td className="border border-slate-300 py-2 px-3">
                            หัก ค่าการตลาด / ค่าคอมมิชชั่นนักรีวิว (แยกส่วนก่อนคิด GP)
                          </td>
                          <td className="border border-slate-300 py-2 px-3 text-right text-rose-700">
                            -{formatMoney(bd.affiliate_deducted)}
                          </td>
                        </tr>
                        <tr className="bg-slate-50">
                          <td className="border border-slate-300 py-2 px-3 font-bold">
                            ยอดฐานสำหรับคำนวณค่าบริการ GP และระบบ
                          </td>
                          <td className="border border-slate-300 py-2 px-3 text-right font-bold">
                            {formatMoney(bd.gp_base_amount)}
                          </td>
                        </tr>
                        <tr>
                          <td className="border border-slate-300 py-2 px-3">
                            หัก ค่าธรรมเนียม GP แพลตฟอร์ม
                          </td>
                          <td className="border border-slate-300 py-2 px-3 text-right text-rose-700">
                            -{formatMoney(bd.gp_fee)}
                          </td>
                        </tr>
                        <tr>
                          <td className="border border-slate-300 py-2 px-3">
                            หัก ค่าบริการระบบ (System Fee)
                          </td>
                          <td className="border border-slate-300 py-2 px-3 text-right text-rose-700">
                            -{formatMoney(bd.system_fee)}
                          </td>
                        </tr>
                        <tr>
                          <td className="border border-slate-300 py-2 px-3">
                            ภาษีเงินได้หัก ณ ที่จ่าย (WHT)
                          </td>
                          <td className="border border-slate-300 py-2 px-3 text-right">0.00</td>
                        </tr>
                        <tr className="bg-emerald-50 font-black text-sm">
                          <td className="border border-slate-300 py-2.5 px-3">
                            ยอดเงินโอนสุทธิเข้ากระเป๋า Banrao Wallet
                          </td>
                          <td className="border border-slate-300 py-2.5 px-3 text-right text-emerald-800">
                            ฿{formatMoney(bd.net_payout)}
                          </td>
                        </tr>
                      </tbody>
                    </table>

                    <div className="bg-slate-100 border border-slate-300 rounded-lg px-3 py-2 font-bold text-slate-800">
                      ตัวอักษร: ({bd.net_payout_thai_text || voucherDoc.net_amount_thai_text})
                    </div>

                    <div className="text-[11px] text-slate-600 border-l-4 border-amber-500 pl-3 py-1 bg-amber-50">
                      <strong>หมายเหตุทางภาษี:</strong> {snap.tax_disclaimer || voucherDoc.tax_note}
                    </div>

                    <div className="grid grid-cols-2 gap-8 pt-6 text-center text-[11px]">
                      <div>
                        <div className="border-b border-slate-400 pb-6 mb-1 font-bold">
                          ({snap.approved_by_admin_id || "ผู้มีอำนาจอนุมัติ"})
                        </div>
                        <div>ผู้อนุมัติจ่ายเงิน / Admin (ยืนยันด้วย PIN)</div>
                      </div>
                      <div>
                        <div className="border-b border-slate-400 pb-6 mb-1 font-bold">
                          ({payee.shop_name})
                        </div>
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
import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  Vault,
  ShieldCheck,
  AlertTriangle,
  TrendingUp,
  RefreshCw,
  ArrowDownLeft,
  ArrowUpRight,
  Search,
  PlusCircle,
  MinusCircle,
  Wallet,
  Store,
  Bike,
  Megaphone,
  Ticket,
  Percent,
  Cpu,
  X,
  Loader2,
  Calendar,
  Filter,
  ChevronLeft,
  ChevronRight,
  Lock,
} from "lucide-react";

const API_BASE = import.meta.env.VITE_API_URL || "https://api.banrao.life";

const WALLET_META = {
  SYS_ESCROW_POOL: {
    icon: Lock,
    accent: "from-slate-900 via-slate-800 to-emerald-950",
    badge: "bg-amber-500/20 text-amber-300 border-amber-400/30",
    shortLabel: "กองกลางพักเงิน (Escrow)",
    defaultCategory: "ESCROW_HOLD",
  },
  SYS_REV_GP: {
    icon: Percent,
    color: "text-emerald-600 bg-emerald-50 border-emerald-200",
    shortLabel: "GP ร้านค้า",
    defaultCategory: "GP_FEE",
  },
  SYS_REV_SYSTEM_FEE: {
    icon: Cpu,
    color: "text-teal-600 bg-teal-50 border-teal-200",
    shortLabel: "ค่าบริการระบบ",
    defaultCategory: "SYSTEM_FEE",
  },
  SYS_REV_RIDER_FEE: {
    icon: Bike,
    color: "text-indigo-600 bg-indigo-50 border-indigo-200",
    shortLabel: "ส่วนแบ่งไรเดอร์",
    defaultCategory: "RIDER_FEE",
  },
  SYS_REV_ADS: {
    icon: Megaphone,
    color: "text-amber-600 bg-amber-50 border-amber-200",
    shortLabel: "ค่าโฆษณา",
    defaultCategory: "ADS_REVENUE",
  },
  SYS_REV_PARKGATE: {
    icon: Ticket,
    color: "text-purple-600 bg-purple-50 border-purple-200",
    shortLabel: "ขาย Parkgate",
    defaultCategory: "PARKGATE_SALE",
  },
  SYS_REV_SHOP_REG: {
    icon: Store,
    color: "text-sky-600 bg-sky-50 border-sky-200",
    shortLabel: "รายได้/ลงทะเบียนร้านค้า",
    defaultCategory: "SHOP_REG",
  },
  SYS_REV_RIDER_REG: {
    icon: Wallet,
    color: "text-rose-600 bg-rose-50 border-rose-200",
    shortLabel: "ลงทะเบียนคนส่งสินค้า",
    defaultCategory: "RIDER_REG",
  },
};

const CATEGORY_LABELS = {
  ESCROW_HOLD: "รับพักเงิน Escrow",
  ESCROW_REFUND: "คืนเงินลูกค้า",
  ESCROW_RELEASE: "โอนจบงาน Escrow",
  GP_FEE: "ค่า GP ร้านค้า",
  SYSTEM_FEE: "ค่าบริการระบบ",
  RIDER_FEE: "ส่วนแบ่งค่าจัดส่ง",
  ADS_REVENUE: "ค่าโฆษณา",
  PARKGATE_SALE: "ขายแพ็กเกจ Parkgate",
  SHOP_REG: "ลงทะเบียน/ค่าธรรมเนียมร้านค้า",
  RIDER_REG: "ลงทะเบียนไรเดอร์",
  TREASURY_WITHDRAW: "เบิกถอนรายได้บริษัท",
  MANUAL_REVENUE: "บันทึกรายได้ระบบ",
};

function getTodayBangkok() {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Bangkok" });
}

function formatMoney(num) {
  return Number(num || 0).toLocaleString("th-TH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatThaiDateTime(iso) {
  if (!iso) return "-";
  return (
    new Date(iso).toLocaleString("th-TH", {
      timeZone: "Asia/Bangkok",
      dateStyle: "short",
      timeStyle: "short",
    }) + " น."
  );
}

function getAdminAccountId() {
  const keys = ["empData", "adminData", "userData", "banrao_emp"];
  for (const k of keys) {
    try {
      const parsed = JSON.parse(localStorage.getItem(k) || "null");
      if (parsed) {
        return (
          parsed.account_id ||
          parsed.emp_id ||
          parsed.admin_id ||
          parsed.username ||
          parsed.id ||
          "SUPER_ADMIN"
        );
      }
    } catch {
      // ignore
    }
  }
  return "SUPER_ADMIN";
}

export default function SystemWalletsPage() {
  const today = useMemo(() => getTodayBangkok(), []);

  // ข้อมูลภาพรวม
  const [summary, setSummary] = useState(null);
  const [loadingSummary, setLoadingSummary] = useState(true);

  // ตัวกรองตารางเดินบัญชี
  const [selectedWalletCode, setSelectedWalletCode] = useState("");
  const [directionFilter, setDirectionFilter] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(0);
  const pageSize = 30;

  // รายการเดินบัญชี
  const [transactions, setTransactions] = useState([]);
  const [totalTx, setTotalTx] = useState(0);
  const [loadingTx, setLoadingTx] = useState(true);

  // Modal บันทึกรายได้ / เบิกถอนรายได้
  const [recordModal, setRecordModal] = useState(null); // { mode: 'CREDIT' | 'DEBIT', walletCode: string }
  const [formWallet, setFormWallet] = useState("SYS_REV_ADS");
  const [formAmount, setFormAmount] = useState("");
  const [formCounterparty, setFormCounterparty] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const fetchSummary = useCallback(async () => {
    setLoadingSummary(true);
    try {
      const qs = new URLSearchParams();
      if (startDate && endDate) {
        qs.set("start_date", startDate);
        qs.set("end_date", endDate);
      }
      const res = await fetch(
        `${API_BASE}/api/admin/system-wallets/summary${qs.toString() ? `?${qs}` : ""}`
      );
      const data = await res.json();
      if (data.success) {
        setSummary(data);
      }
    } catch (err) {
      console.error("Load system wallets summary error:", err);
    } finally {
      setLoadingSummary(false);
    }
  }, [startDate, endDate]);

  const fetchTransactions = useCallback(async () => {
    setLoadingTx(true);
    try {
      const qs = new URLSearchParams({
        limit: String(pageSize),
        offset: String(page * pageSize),
      });
      if (selectedWalletCode) qs.set("wallet_code", selectedWalletCode);
      if (directionFilter) qs.set("direction", directionFilter);
      if (startDate) qs.set("start_date", startDate);
      if (endDate) qs.set("end_date", endDate);
      if (searchQuery.trim()) qs.set("search", searchQuery.trim());

      const res = await fetch(
        `${API_BASE}/api/admin/system-wallets/transactions?${qs.toString()}`
      );
      const data = await res.json();
      if (data.success) {
        setTransactions(data.transactions || []);
        setTotalTx(data.total || 0);
      }
    } catch (err) {
      console.error("Load system transactions error:", err);
    } finally {
      setLoadingTx(false);
    }
  }, [selectedWalletCode, directionFilter, startDate, endDate, searchQuery, page]);

  useEffect(() => {
    fetchSummary();
  }, [fetchSummary]);

  useEffect(() => {
    fetchTransactions();
  }, [fetchTransactions]);

  const handleRefreshAll = () => {
    fetchSummary();
    fetchTransactions();
  };

  const applyQuickRange = (type) => {
    setPage(0);
    if (type === "ALL") {
      setStartDate("");
      setEndDate("");
      return;
    }
    const now = new Date();
    const endStr = today;
    if (type === "TODAY") {
      setStartDate(endStr);
      setEndDate(endStr);
    } else if (type === "7D") {
      const d = new Date(now.getTime() - 6 * 86400000);
      setStartDate(d.toLocaleDateString("en-CA", { timeZone: "Asia/Bangkok" }));
      setEndDate(endStr);
    } else if (type === "MONTH") {
      setStartDate(`${endStr.slice(0, 7)}-01`);
      setEndDate(endStr);
    }
  };

  const openRecordModal = (mode, walletCode = "SYS_REV_ADS") => {
    const safeWallet =
      walletCode && walletCode !== "SYS_ESCROW_POOL" ? walletCode : "SYS_REV_ADS";
    setFormWallet(safeWallet);
    setFormAmount("");
    setFormCounterparty("");
    setFormDescription("");
    setRecordModal({ mode });
  };

  const handleSubmitRecord = async (e) => {
    e.preventDefault();
    const num = Number(formAmount);
    if (!num || num <= 0) {
      alert("กรุณาระบุจำนวนเงินที่มากกว่า 0");
      return;
    }
    if (!formDescription.trim()) {
      alert("กรุณาระบุรายละเอียดรายการเพื่อเก็บเป็นหลักฐานบัญชี");
      return;
    }

    const meta = WALLET_META[formWallet];
    const category =
      recordModal.mode === "DEBIT"
        ? "TREASURY_WITHDRAW"
        : meta?.defaultCategory || "MANUAL_REVENUE";

    setSubmitting(true);
    try {
      const res = await fetch(`${API_BASE}/api/admin/system-wallets/record`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          wallet_code: formWallet,
          direction: recordModal.mode,
          category,
          amount: num,
          counterparty_name: formCounterparty.trim() || "Super Admin",
          description: formDescription.trim(),
          admin_account_id: getAdminAccountId(),
        }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.message || "บันทึกไม่สำเร็จ");
      setRecordModal(null);
      handleRefreshAll();
    } catch (err) {
      alert("เกิดข้อผิดพลาด: " + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const overview = summary?.overview || {};
  const escrowWallet = summary?.escrow_wallet || null;
  const revenueWallets = summary?.revenue_wallets || [];
  const periodBreakdown = summary?.period_breakdown || [];

  // ยอดรวมช่วงวันที่ที่เลือกของแต่ละกระเป๋า
  const periodInMap = useMemo(() => {
    const map = {};
    periodBreakdown.forEach((row) => {
      if (row.direction === "CREDIT") {
        map[row.wallet_code] = (map[row.wallet_code] || 0) + Number(row.total_amount || 0);
      }
    });
    return map;
  }, [periodBreakdown]);

  const isEscrowBalanced = Number(overview.escrow_reconcile_diff || 0) === 0;
  const totalPages = Math.max(1, Math.ceil(totalTx / pageSize));

  return (
    <div className="p-4 md:p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-700 text-white flex items-center justify-center shadow-md">
              <Vault size={22} />
            </div>
            <div>
              <h1 className="text-xl md:text-2xl font-black text-slate-900">
                กระเป๋าเงินระบบ &amp; กองกลางแพลตฟอร์ม
              </h1>
              <p className="text-xs text-slate-500">
                Super Admin Treasury Ledger • แยกเงินพักกลางลูกค้า (Escrow) ออกจากรายได้บริษัท 100%
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => openRecordModal("CREDIT", selectedWalletCode)}
            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-sm transition"
          >
            <PlusCircle size={15} />
            บันทึกรายได้เข้าระบบ
          </button>
          <button
            type="button"
            onClick={() => openRecordModal("DEBIT", selectedWalletCode)}
            className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-300 text-xs font-extrabold flex items-center gap-1.5 shadow-sm transition"
          >
            <MinusCircle size={15} />
            เบิกถอนรายได้บริษัท
          </button>
          <button
            type="button"
            onClick={handleRefreshAll}
            className="px-3 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center gap-1.5"
          >
            <RefreshCw
              size={14}
              className={loadingSummary || loadingTx ? "animate-spin text-emerald-600" : ""}
            />
            รีเฟรช
          </button>
        </div>
      </div>

      {/* 2 การ์ดหลัก: กองกลาง Escrow vs รายได้สุทธิบริษัท */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* 1. กองกลางพักเงินลูกค้า (SYS_ESCROW_POOL) */}
        <div
          onClick={() => {
            setPage(0);
            setSelectedWalletCode((prev) =>
              prev === "SYS_ESCROW_POOL" ? "" : "SYS_ESCROW_POOL"
            );
          }}
          className={`cursor-pointer rounded-3xl p-5 text-white bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-950 border transition shadow-lg relative overflow-hidden ${
            selectedWalletCode === "SYS_ESCROW_POOL"
              ? "border-amber-400 ring-2 ring-amber-400/40"
              : "border-slate-800 hover:border-emerald-500/50"
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/30 text-amber-300 text-[11px] font-extrabold">
                <Lock size={12} />
                ห้ามเบิกเป็นรายได้บริษัท • SYS_ESCROW_POOL
              </div>
              <h2 className="text-base font-extrabold text-slate-100 mt-2">
                กองกลางพักเงินลูกค้า (Escrow)
              </h2>
            </div>

            {isEscrowBalanced ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[11px] font-extrabold shrink-0">
                <ShieldCheck size={13} />
                บัญชีตรง 100%
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-500/25 border border-rose-400/50 text-rose-200 text-[11px] font-extrabold shrink-0 animate-pulse">
                <AlertTriangle size={13} />
                ส่วนต่าง ฿{formatMoney(overview.escrow_reconcile_diff)}
              </span>
            )}
          </div>

          <div className="mt-4">
            <div className="text-xs text-slate-400">ยอดเงินพักกลางคงเหลือในระบบ</div>
            <div className="text-3xl md:text-4xl font-black text-amber-300 tracking-tight mt-0.5">
              ฿{formatMoney(overview.escrow_balance)}
            </div>
          </div>

          <div className="mt-4 pt-3.5 border-t border-white/10 grid grid-cols-3 gap-2 text-xs">
            <div>
              <div className="text-[10px] text-slate-400">ออเดอร์ค้างพักเงิน</div>
              <div className="font-black text-white">
                {overview.actual_held_orders_count || 0} รายการ (฿
                {formatMoney(overview.actual_held_orders_sum)})
              </div>
            </div>
            <div>
              <div className="text-[10px] text-slate-400">รับพักเข้าสะสม</div>
              <div className="font-extrabold text-emerald-400">
                +฿{formatMoney(escrowWallet?.total_in)}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-slate-400">คืน/โอนออกสะสม</div>
              <div className="font-extrabold text-rose-300">
                -฿{formatMoney(escrowWallet?.total_out)}
              </div>
            </div>
          </div>
        </div>

        {/* 2. รายได้รวมของแพลตฟอร์มทุกหมวด (7 กระเป๋ารายได้) */}
        <div className="rounded-3xl p-5 text-white bg-gradient-to-br from-emerald-800 via-teal-800 to-slate-900 border border-emerald-700/60 shadow-lg flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/15 text-emerald-100 text-[11px] font-extrabold">
                <TrendingUp size={12} />
                PLATFORM REVENUE • 7 หมวดรายได้
              </div>
              <h2 className="text-base font-extrabold text-white mt-2">
                รายได้คงเหลือแพลตฟอร์ม (พร้อมเบิกถอน)
              </h2>
            </div>
            <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-black/20 text-emerald-100">
              {startDate && endDate ? `${startDate} ถึง ${endDate}` : "อัปเดตเรียลไทม์"}
            </span>
          </div>

          <div className="mt-4">
            <div className="text-xs text-emerald-200/90">ยอดรายได้สุทธิคงเหลือรวม 7 กระเป๋า</div>
            <div className="text-3xl md:text-4xl font-black text-white tracking-tight mt-0.5">
              ฿{formatMoney(overview.total_revenue_balance)}
            </div>
          </div>

          <div className="mt-4 pt-3.5 border-t border-white/15 grid grid-cols-2 gap-3 text-xs">
            <div>
              <div className="text-[10px] text-emerald-200/80">รายได้เข้ารวมตลอดกาล (All-Time)</div>
              <div className="font-black text-amber-300 text-sm">
                +฿{formatMoney(overview.total_revenue_all_time)}
              </div>
            </div>
            <div className="text-right">
              <div className="text-[10px] text-emerald-200/80">สถานะการกรองปัจจุบัน</div>
              <div className="font-bold text-white truncate">
                {selectedWalletCode
                  ? WALLET_META[selectedWalletCode]?.shortLabel || selectedWalletCode
                  : "แสดงทุกกระเป๋าเงิน (8 ใบ)"}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* การ์ดแยก 7 กระเป๋ารายได้ (คลิกเพื่อกรองตารางด้านล่างได้ทันที) */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-black text-slate-800 flex items-center gap-2">
            <Wallet size={16} className="text-emerald-600" />
            กระเป๋ารายได้แยกตามแหล่งที่มา (คลิกที่การ์ดเพื่อดูประวัติเฉพาะหมวด)
          </h3>
          {selectedWalletCode && (
            <button
              type="button"
              onClick={() => {
                setPage(0);
                setSelectedWalletCode("");
              }}
              className="text-xs font-bold text-rose-600 hover:underline"
            >
              ล้างตัวกรองกระเป๋า (ดูทั้งหมด)
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {revenueWallets.map((w) => {
            const meta = WALLET_META[w.wallet_code] || {
              icon: Wallet,
              color: "text-slate-600 bg-slate-100 border-slate-200",
              shortLabel: w.wallet_name,
            };
            const Icon = meta.icon;
            const active = selectedWalletCode === w.wallet_code;
            const periodIn = periodInMap[w.wallet_code] || 0;

            return (
              <div
                key={w.wallet_code}
                onClick={() => {
                  setPage(0);
                  setSelectedWalletCode((prev) =>
                    prev === w.wallet_code ? "" : w.wallet_code
                  );
                }}
                className={`cursor-pointer rounded-2xl p-4 bg-white border transition flex flex-col justify-between ${
                  active
                    ? "border-emerald-600 ring-2 ring-emerald-500/25 shadow-md"
                    : "border-slate-200 hover:border-emerald-300 shadow-xs"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className={`p-2 rounded-xl border ${meta.color}`}>
                    <Icon size={17} />
                  </div>
                  <span className="text-[10px] font-mono text-slate-400">
                    {w.wallet_code.replace("SYS_REV_", "")}
                  </span>
                </div>

                <div className="mt-3">
                  <div className="text-xs font-extrabold text-slate-700 line-clamp-1">
                    {w.wallet_name}
                  </div>
                  <div className="text-xl font-black text-slate-900 mt-0.5">
                    ฿{formatMoney(w.balance)}
                  </div>
                </div>

                <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between text-[10px]">
                  <span className="text-slate-500">
                    สะสม: <b className="text-emerald-700">฿{formatMoney(w.total_in)}</b>
                  </span>
                  <span className="font-bold text-teal-700 bg-teal-50 px-1.5 py-0.5 rounded-md">
                    ช่วงนี้ +฿{formatMoney(periodIn)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* แถบตัวกรอง + ตารางประวัติเดินบัญชีระบบ (Append-Only Ledger) */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 space-y-3">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Filter size={16} className="text-emerald-600" />
              <span className="font-black text-sm text-slate-900">
                สมุดบัญชีเดินสะพัดระบบ (Append-Only Ledger)
              </span>
              <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-xs font-extrabold">
                {totalTx.toLocaleString()} รายการ
              </span>
            </div>

            {/* ปุ่มเลือกช่วงเวลาด่วน */}
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              {[
                { id: "ALL", label: "ทั้งหมด" },
                { id: "TODAY", label: "วันนี้" },
                { id: "7D", label: "7 วัน" },
                { id: "MONTH", label: "เดือนนี้" },
              ].map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => applyQuickRange(b.id)}
                  className="px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-emerald-50 hover:border-emerald-300 text-slate-700 font-bold"
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>

          {/* แถวช่องกรองละเอียด */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 text-xs">
            <select
              value={selectedWalletCode}
              onChange={(e) => {
                setPage(0);
                setSelectedWalletCode(e.target.value);
              }}
              className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-bold text-slate-700"
            >
              <option value="">ทุกกระเป๋าเงินระบบ (8 ใบ)</option>
              <option value="SYS_ESCROW_POOL">กองกลางพักเงินลูกค้า (Escrow)</option>
              {revenueWallets.map((w) => (
                <option key={w.wallet_code} value={w.wallet_code}>
                  {w.wallet_name}
                </option>
              ))}
            </select>

            <select
              value={directionFilter}
              onChange={(e) => {
                setPage(0);
                setDirectionFilter(e.target.value);
              }}
              className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-bold text-slate-700"
            >
              <option value="">ทุกทิศทาง (เข้า &amp; ออก)</option>
              <option value="CREDIT">เงินเข้า (+ CREDIT)</option>
              <option value="DEBIT">เงินออก / คืนเงิน (- DEBIT)</option>
            </select>

            <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50">
              <Calendar size={14} className="text-slate-400 shrink-0" />
              <input
                type="date"
                value={startDate}
                onChange={(e) => {
                  setPage(0);
                  setStartDate(e.target.value);
                }}
                className="bg-transparent w-full text-xs font-bold text-slate-700 outline-none"
              />
            </div>

            <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50">
              <Calendar size={14} className="text-slate-400 shrink-0" />
              <input
                type="date"
                value={endDate}
                onChange={(e) => {
                  setPage(0);
                  setEndDate(e.target.value);
                }}
                className="bg-transparent w-full text-xs font-bold text-slate-700 outline-none"
              />
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                setPage(0);
                setSearchQuery(searchInput);
              }}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white focus-within:border-emerald-500"
            >
              <Search size={14} className="text-slate-400 shrink-0" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="ค้นหาออเดอร์ / อ้างอิง / ชื่อ..."
                className="w-full text-xs outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput("");
                    setSearchQuery("");
                    setPage(0);
                  }}
                  className="text-slate-400 hover:text-slate-600"
                >
                  <X size={13} />
                </button>
              )}
            </form>
          </div>
        </div>

        {/* ตารางรายการ */}
        <div className="overflow-x-auto">
          {loadingTx ? (
            <div className="py-16 flex flex-col items-center gap-2 text-slate-400">
              <Loader2 size={28} className="animate-spin text-emerald-600" />
              <span className="text-xs font-bold">กำลังโหลดสมุดบัญชีระบบ...</span>
            </div>
          ) : transactions.length === 0 ? (
            <div className="py-16 text-center text-slate-400 text-xs font-bold">
              ไม่พบรายการเดินบัญชีตามเงื่อนไขที่เลือก
            </div>
          ) : (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-500 font-extrabold border-b border-slate-200">
                  <th className="py-3 px-4">วัน-เวลา</th>
                  <th className="py-3 px-4">กระเป๋า / หมวดหมู่</th>
                  <th className="py-3 px-4">รายละเอียด &amp; อ้างอิง</th>
                  <th className="py-3 px-4">คู่รายการ</th>
                  <th className="py-3 px-4 text-right">จำนวนเงิน</th>
                  <th className="py-3 px-4 text-right">คงเหลือหลังทำรายการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {transactions.map((tx) => {
                  const isCredit = tx.direction === "CREDIT";
                  const isEscrow = tx.wallet_code === "SYS_ESCROW_POOL";
                  return (
                    <tr key={tx.sys_tx_id} className="hover:bg-slate-50/80 transition">
                      <td className="py-3 px-4 whitespace-nowrap text-slate-600 font-medium">
                        {formatThaiDateTime(tx.created_at)}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                              isEscrow
                                ? "bg-slate-900 text-amber-300"
                                : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            }`}
                          >
                            {WALLET_META[tx.wallet_code]?.shortLabel || tx.wallet_name}
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-500 mt-0.5 font-bold">
                          {CATEGORY_LABELS[tx.category] || tx.category}
                        </div>
                      </td>
                      <td className="py-3 px-4 max-w-xs">
                        <div className="font-bold text-slate-800">{tx.description || "-"}</div>
                        <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                          {tx.tx_ref}
                          {tx.order_no ? ` • #${tx.order_no}` : ""}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        <div className="font-bold text-slate-700">
                          {tx.counterparty_name || "-"}
                        </div>
                        {tx.created_by && (
                          <div className="text-[10px] text-slate-400">โดย: {tx.created_by}</div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div
                          className={`inline-flex items-center gap-1 font-black text-sm ${
                            isCredit ? "text-emerald-600" : "text-rose-600"
                          }`}
                        >
                          {isCredit ? (
                            <ArrowDownLeft size={14} />
                          ) : (
                            <ArrowUpRight size={14} />
                          )}
                          {isCredit ? "+" : "-"}฿{formatMoney(tx.amount)}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="font-extrabold text-slate-800">
                          ฿{formatMoney(tx.balance_after)}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          ก่อนหน้า ฿{formatMoney(tx.balance_before)}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination */}
        {totalTx > pageSize && (
          <div className="px-4 py-3 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
            <span>
              หน้า <b>{page + 1}</b> / {totalPages} (ทั้งหมด {totalTx.toLocaleString()} รายการ)
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={page === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                className="p-1.5 rounded-lg border border-slate-200 disabled:opacity-40 hover:bg-slate-50"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                type="button"
                disabled={page + 1 >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="p-1.5 rounded-lg border border-slate-200 disabled:opacity-40 hover:bg-slate-50"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modal บันทึกรายได้เข้าระบบ / เบิกถอนรายได้บริษัท */}
      {recordModal && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => !submitting && setRecordModal(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-md w-full overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className={`px-5 py-4 text-white flex items-center justify-between ${
                recordModal.mode === "CREDIT"
                  ? "bg-gradient-to-r from-emerald-600 to-teal-700"
                  : "bg-gradient-to-r from-slate-900 to-slate-800"
              }`}
            >
              <div className="font-black text-base flex items-center gap-2">
                {recordModal.mode === "CREDIT" ? (
                  <>
                    <PlusCircle size={18} /> บันทึกรายได้เข้าระบบ
                  </>
                ) : (
                  <>
                    <MinusCircle size={18} className="text-amber-300" /> เบิกถอนรายได้แพลตฟอร์ม
                  </>
                )}
              </div>
              <button
                type="button"
                disabled={submitting}
                onClick={() => setRecordModal(null)}
                className="p-1 rounded-full hover:bg-white/15"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmitRecord} className="p-5 space-y-4 text-xs">
              <div>
                <label className="block font-extrabold text-slate-700 mb-1">
                  เลือกกระเป๋ารายได้ (ห้ามยุ่งกับกองกลาง Escrow)
                </label>
                <select
                  value={formWallet}
                  onChange={(e) => setFormWallet(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-bold text-slate-800"
                >
                  {revenueWallets.map((w) => (
                    <option key={w.wallet_code} value={w.wallet_code}>
                      {w.wallet_name} (คงเหลือ ฿{formatMoney(w.balance)})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-extrabold text-slate-700 mb-1">
                  จำนวนเงิน (บาท)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={formAmount}
                  onChange={(e) => setFormAmount(e.target.value)}
                  placeholder="เช่น 1500.00"
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-black text-base text-slate-900"
                />
              </div>

              <div>
                <label className="block font-extrabold text-slate-700 mb-1">
                  {recordModal.mode === "CREDIT"
                    ? "ชื่อผู้ชำระเงิน / ร้านค้า / คู่ค้า"
                    : "บัญชีปลายทาง / ผู้รับเบิก"}
                </label>
                <input
                  type="text"
                  value={formCounterparty}
                  onChange={(e) => setFormCounterparty(e.target.value)}
                  placeholder={
                    recordModal.mode === "CREDIT"
                      ? "เช่น ร้านส้มตำ ยำบ้านนา (ค่าโฆษณาแบนเนอร์)"
                      : "เช่น บัญชีบริษัท Banrao (กสิกรไทย xxx-x-xxxxx-x)"
                  }
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-medium"
                />
              </div>

              <div>
                <label className="block font-extrabold text-slate-700 mb-1">
                  รายละเอียดหลักฐานบัญชี *
                </label>
                <textarea
                  rows={3}
                  required
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder="ระบุเหตุผล เลขใบเสร็จ หรือรอบบัญชีให้ตรวจสอบย้อนหลังได้"
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-medium"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setRecordModal(null)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-300 font-bold text-slate-600 hover:bg-slate-50"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className={`flex-1 py-2.5 rounded-xl font-black text-white flex items-center justify-center gap-1.5 ${
                    recordModal.mode === "CREDIT"
                      ? "bg-emerald-600 hover:bg-emerald-700"
                      : "bg-slate-900 hover:bg-slate-800"
                  }`}
                >
                  {submitting && <Loader2 size={15} className="animate-spin" />}
                  {recordModal.mode === "CREDIT" ? "ยืนยันรับเงินเข้าระบบ" : "ยืนยันเบิกถอนรายได้"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
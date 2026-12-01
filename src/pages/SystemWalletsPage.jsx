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
    color: "#f59e0b",
    bg: "rgba(245, 158, 11, 0.15)",
    shortLabel: "กองกลางพักเงิน (Escrow)",
    defaultCategory: "ESCROW_HOLD",
  },
  SYS_REV_GP: {
    icon: Percent,
    color: "#10b981",
    bg: "rgba(16, 185, 129, 0.16)",
    shortLabel: "GP ร้านค้า",
    defaultCategory: "GP_FEE",
  },
  SYS_REV_SYSTEM_FEE: {
    icon: Cpu,
    color: "#14b8a6",
    bg: "rgba(20, 184, 166, 0.16)",
    shortLabel: "ค่าบริการระบบ",
    defaultCategory: "SYSTEM_FEE",
  },
  SYS_REV_RIDER_FEE: {
    icon: Bike,
    color: "#818cf8",
    bg: "rgba(129, 140, 248, 0.16)",
    shortLabel: "ส่วนแบ่งไรเดอร์",
    defaultCategory: "RIDER_FEE",
  },
  SYS_REV_ADS: {
    icon: Megaphone,
    color: "#fbbf24",
    bg: "rgba(251, 191, 36, 0.16)",
    shortLabel: "ค่าโฆษณา",
    defaultCategory: "ADS_REVENUE",
  },
  SYS_REV_PARKGATE: {
    icon: Ticket,
    color: "#c084fc",
    bg: "rgba(192, 132, 252, 0.16)",
    shortLabel: "ขาย Parkgate",
    defaultCategory: "PARKGATE_SALE",
  },
  SYS_REV_SHOP_REG: {
    icon: Store,
    color: "#38bdf8",
    bg: "rgba(56, 189, 248, 0.16)",
    shortLabel: "รายได้/ลงทะเบียนร้านค้า",
    defaultCategory: "SHOP_REG",
  },
  SYS_REV_RIDER_REG: {
    icon: Wallet,
    color: "#fb7185",
    bg: "rgba(251, 113, 133, 0.16)",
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

const styles = {
  page: {
    padding: "24px",
    maxWidth: "1360px",
    margin: "0 auto",
    color: "#f8fafc",
    fontFamily: "'Prompt', 'Sarabun', sans-serif",
  },
  header: {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "16px",
    marginBottom: "22px",
    padding: "18px 22px",
    borderRadius: "20px",
    background: "rgba(15, 23, 42, 0.82)",
    border: "1px solid rgba(148, 163, 184, 0.22)",
    backdropFilter: "blur(10px)",
  },
  headerLeft: {
    display: "flex",
    alignItems: "center",
    gap: "14px",
  },
  logoBox: {
    width: "46px",
    height: "46px",
    borderRadius: "14px",
    background: "linear-gradient(135deg, #059669, #0d9488)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    color: "#fff",
    boxShadow: "0 8px 20px rgba(5, 150, 105, 0.35)",
    flexShrink: 0,
  },
  title: {
    margin: 0,
    fontSize: "22px",
    fontWeight: 800,
    color: "#ffffff",
    background: "transparent",
  },
  subtitle: {
    margin: "3px 0 0",
    fontSize: "12px",
    color: "#94a3b8",
  },
  btnGroup: {
    display: "flex",
    flexWrap: "wrap",
    gap: "8px",
  },
  btnPrimary: {
    display: "inline-flex",
    alignItems: "center",
    gap: "6px",
    padding: "9px 14px",
    borderRadius: "12px",
    border: "none",
    background: "linear-gradient(135deg, #10b981, #059669)",
    color: "#fff",
    fontSize: "12px",
    fontWeight: 700,
    cursor: "pointer",
  },
  btnGold: {
    display: "inline-flex",
    alignItems: "center",
    gap: "6px",
    padding: "9px 14px",
    borderRadius: "12px",
    border: "1px solid rgba(251, 191, 36, 0.45)",
    background: "rgba(30, 41, 59, 0.95)",
    color: "#fcd34d",
    fontSize: "12px",
    fontWeight: 700,
    cursor: "pointer",
  },
  btnGhost: {
    display: "inline-flex",
    alignItems: "center",
    gap: "6px",
    padding: "9px 14px",
    borderRadius: "12px",
    border: "1px solid rgba(148, 163, 184, 0.3)",
    background: "rgba(30, 41, 59, 0.75)",
    color: "#e2e8f0",
    fontSize: "12px",
    fontWeight: 600,
    cursor: "pointer",
  },
  mainGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))",
    gap: "18px",
    marginBottom: "24px",
  },
  escrowCard: (selected) => ({
    cursor: "pointer",
    borderRadius: "22px",
    padding: "22px",
    background: "linear-gradient(135deg, rgba(15, 23, 42, 0.95), rgba(6, 78, 59, 0.9))",
    border: selected
      ? "2px solid #fbbf24"
      : "1px solid rgba(251, 191, 36, 0.35)",
    boxShadow: "0 12px 30px rgba(0, 0, 0, 0.45)",
    transition: "transform 0.15s ease",
  }),
  revenueCard: {
    borderRadius: "22px",
    padding: "22px",
    background: "linear-gradient(135deg, rgba(6, 95, 70, 0.94), rgba(15, 23, 42, 0.94))",
    border: "1px solid rgba(52, 211, 153, 0.35)",
    boxShadow: "0 12px 30px rgba(0, 0, 0, 0.45)",
    display: "flex",
    flexDirection: "column",
    justifyContent: "space-between",
  },
  cardTopRow: {
    display: "flex",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: "10px",
  },
  pillAmber: {
    display: "inline-flex",
    alignItems: "center",
    gap: "5px",
    padding: "4px 10px",
    borderRadius: "999px",
    background: "rgba(245, 158, 11, 0.18)",
    border: "1px solid rgba(251, 191, 36, 0.35)",
    color: "#fcd34d",
    fontSize: "11px",
    fontWeight: 700,
  },
  pillGreen: {
    display: "inline-flex",
    alignItems: "center",
    gap: "5px",
    padding: "4px 10px",
    borderRadius: "999px",
    background: "rgba(16, 185, 129, 0.2)",
    border: "1px solid rgba(52, 211, 153, 0.45)",
    color: "#6ee7b7",
    fontSize: "11px",
    fontWeight: 700,
  },
  pillRed: {
    display: "inline-flex",
    alignItems: "center",
    gap: "5px",
    padding: "4px 10px",
    borderRadius: "999px",
    background: "rgba(244, 63, 94, 0.22)",
    border: "1px solid rgba(251, 113, 133, 0.5)",
    color: "#fda4af",
    fontSize: "11px",
    fontWeight: 700,
  },
  bigMoneyGold: {
    fontSize: "34px",
    fontWeight: 900,
    color: "#fcd34d",
    margin: "4px 0 0",
    letterSpacing: "-0.5px",
  },
  bigMoneyWhite: {
    fontSize: "34px",
    fontWeight: 900,
    color: "#ffffff",
    margin: "4px 0 0",
    letterSpacing: "-0.5px",
  },
  cardFooter3: {
    marginTop: "18px",
    paddingTop: "14px",
    borderTop: "1px solid rgba(255, 255, 255, 0.12)",
    display: "grid",
    gridTemplateColumns: "repeat(3, 1fr)",
    gap: "10px",
    fontSize: "12px",
  },
  cardFooter2: {
    marginTop: "18px",
    paddingTop: "14px",
    borderTop: "1px solid rgba(255, 255, 255, 0.14)",
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: "12px",
    fontSize: "12px",
  },
  sectionHeader: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: "12px",
  },
  revGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(235px, 1fr))",
    gap: "14px",
    marginBottom: "24px",
  },
  revItemCard: (active) => ({
    cursor: "pointer",
    borderRadius: "18px",
    padding: "16px",
    background: active
      ? "rgba(6, 78, 59, 0.85)"
      : "rgba(15, 23, 42, 0.85)",
    border: active
      ? "2px solid #34d399"
      : "1px solid rgba(148, 163, 184, 0.22)",
    backdropFilter: "blur(8px)",
    display: "flex",
    flexDirection: "column",
    justifyContent: "space-between",
  }),
  ledgerBox: {
    borderRadius: "22px",
    background: "rgba(15, 23, 42, 0.9)",
    border: "1px solid rgba(148, 163, 184, 0.24)",
    overflow: "hidden",
    boxShadow: "0 12px 30px rgba(0, 0, 0, 0.4)",
  },
  filterBar: {
    padding: "16px 20px",
    borderBottom: "1px solid rgba(148, 163, 184, 0.18)",
    display: "flex",
    flexDirection: "column",
    gap: "12px",
  },
  filterGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))",
    gap: "10px",
  },
  input: {
    width: "100%",
    padding: "9px 12px",
    borderRadius: "10px",
    border: "1px solid rgba(148, 163, 184, 0.3)",
    background: "rgba(30, 41, 59, 0.9)",
    color: "#f8fafc",
    fontSize: "12px",
    outline: "none",
    boxSizing: "border-box",
  },
  table: {
    width: "100%",
    borderCollapse: "collapse",
    fontSize: "12px",
  },
  th: {
    textAlign: "left",
    padding: "12px 16px",
    background: "rgba(30, 41, 59, 0.95)",
    color: "#94a3b8",
    fontWeight: 700,
    borderBottom: "1px solid rgba(148, 163, 184, 0.2)",
    whiteSpace: "nowrap",
  },
  td: {
    padding: "12px 16px",
    borderBottom: "1px solid rgba(148, 163, 184, 0.1)",
    verticalAlign: "top",
    color: "#e2e8f0",
  },
  modalOverlay: {
    position: "fixed",
    inset: 0,
    zIndex: 9999,
    background: "rgba(0, 0, 0, 0.72)",
    backdropFilter: "blur(4px)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "16px",
  },
  modalCard: {
    width: "100%",
    maxWidth: "460px",
    borderRadius: "22px",
    background: "#0f172a",
    border: "1px solid rgba(148, 163, 184, 0.3)",
    overflow: "hidden",
    boxShadow: "0 20px 50px rgba(0, 0, 0, 0.6)",
    color: "#f8fafc",
  },
};

export default function SystemWalletsPage() {
  const today = useMemo(() => getTodayBangkok(), []);

  const [summary, setSummary] = useState(null);
  const [loadingSummary, setLoadingSummary] = useState(true);

  const [selectedWalletCode, setSelectedWalletCode] = useState("");
  const [directionFilter, setDirectionFilter] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(0);
  const pageSize = 30;

  const [transactions, setTransactions] = useState([]);
  const [totalTx, setTotalTx] = useState(0);
  const [loadingTx, setLoadingTx] = useState(true);

  const [recordModal, setRecordModal] = useState(null);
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
      if (data.success) setSummary(data);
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
    if (type === "TODAY") {
      setStartDate(today);
      setEndDate(today);
    } else if (type === "7D") {
      const d = new Date(now.getTime() - 6 * 86400000);
      setStartDate(d.toLocaleDateString("en-CA", { timeZone: "Asia/Bangkok" }));
      setEndDate(today);
    } else if (type === "MONTH") {
      setStartDate(`${today.slice(0, 7)}-01`);
      setEndDate(today);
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
    <div style={styles.page}>
      {/* Header */}
      <div style={styles.header}>
        <div style={styles.headerLeft}>
          <div style={styles.logoBox}>
            <Vault size={24} />
          </div>
          <div>
            <h1 style={styles.title}>กระเป๋าเงินระบบ &amp; กองกลางแพลตฟอร์ม</h1>
            <p style={styles.subtitle}>
              Super Admin Treasury Ledger • แยกเงินพักกลางลูกค้า (Escrow) ออกจากรายได้บริษัท 100%
            </p>
          </div>
        </div>

        <div style={styles.btnGroup}>
          <button
            type="button"
            style={styles.btnPrimary}
            onClick={() => openRecordModal("CREDIT", selectedWalletCode)}
          >
            <PlusCircle size={15} /> บันทึกรายได้เข้าระบบ
          </button>
          <button
            type="button"
            style={styles.btnGold}
            onClick={() => openRecordModal("DEBIT", selectedWalletCode)}
          >
            <MinusCircle size={15} /> เบิกถอนรายได้บริษัท
          </button>
          <button type="button" style={styles.btnGhost} onClick={handleRefreshAll}>
            <RefreshCw size={14} /> รีเฟรช
          </button>
        </div>
      </div>

      {/* 2 การ์ดหลัก: กองกลาง Escrow vs รายได้สุทธิบริษัท */}
      <div style={styles.mainGrid}>
        {/* กองกลาง Escrow */}
        <div
          style={styles.escrowCard(selectedWalletCode === "SYS_ESCROW_POOL")}
          onClick={() => {
            setPage(0);
            setSelectedWalletCode((prev) =>
              prev === "SYS_ESCROW_POOL" ? "" : "SYS_ESCROW_POOL"
            );
          }}
        >
          <div style={styles.cardTopRow}>
            <div>
              <span style={styles.pillAmber}>
                <Lock size={12} /> ห้ามเบิกเป็นรายได้บริษัท • SYS_ESCROW_POOL
              </span>
              <div style={{ fontSize: "16px", fontWeight: 700, color: "#f8fafc", marginTop: "10px" }}>
                กองกลางพักเงินลูกค้า (Escrow)
              </div>
            </div>

            {isEscrowBalanced ? (
              <span style={styles.pillGreen}>
                <ShieldCheck size={13} /> บัญชีตรง 100%
              </span>
            ) : (
              <span style={styles.pillRed}>
                <AlertTriangle size={13} /> ส่วนต่าง ฿{formatMoney(overview.escrow_reconcile_diff)}
              </span>
            )}
          </div>

          <div style={{ marginTop: "16px" }}>
            <div style={{ fontSize: "12px", color: "#94a3b8" }}>ยอดเงินพักกลางคงเหลือในระบบ</div>
            <div style={styles.bigMoneyGold}>฿{formatMoney(overview.escrow_balance)}</div>
          </div>

          <div style={styles.cardFooter3}>
            <div>
              <div style={{ fontSize: "11px", color: "#94a3b8" }}>ออเดอร์ค้างพักเงิน</div>
              <div style={{ fontWeight: 700, color: "#fff", marginTop: "2px" }}>
                {overview.actual_held_orders_count || 0} รายการ (฿{formatMoney(overview.actual_held_orders_sum)})
              </div>
            </div>
            <div>
              <div style={{ fontSize: "11px", color: "#94a3b8" }}>รับพักเข้าสะสม</div>
              <div style={{ fontWeight: 700, color: "#34d399", marginTop: "2px" }}>
                +฿{formatMoney(escrowWallet?.total_in)}
              </div>
            </div>
            <div>
              <div style={{ fontSize: "11px", color: "#94a3b8" }}>คืน/โอนออกสะสม</div>
              <div style={{ fontWeight: 700, color: "#fda4af", marginTop: "2px" }}>
                -฿{formatMoney(escrowWallet?.total_out)}
              </div>
            </div>
          </div>
        </div>

        {/* รายได้รวม 7 หมวด */}
        <div style={styles.revenueCard}>
          <div style={styles.cardTopRow}>
            <div>
              <span style={styles.pillGreen}>
                <TrendingUp size={12} /> PLATFORM REVENUE • 7 หมวดรายได้
              </span>
              <div style={{ fontSize: "16px", fontWeight: 700, color: "#ffffff", marginTop: "10px" }}>
                รายได้คงเหลือแพลตฟอร์ม (พร้อมเบิกถอน)
              </div>
            </div>
            <span
              style={{
                fontSize: "11px",
                padding: "4px 10px",
                borderRadius: "999px",
                background: "rgba(0,0,0,0.25)",
                color: "#a7f3d0",
              }}
            >
              {startDate && endDate ? `${startDate} ถึง ${endDate}` : "อัปเดตเรียลไทม์"}
            </span>
          </div>

          <div style={{ marginTop: "16px" }}>
            <div style={{ fontSize: "12px", color: "#a7f3d0" }}>ยอดรายได้สุทธิคงเหลือรวม 7 กระเป๋า</div>
            <div style={styles.bigMoneyWhite}>฿{formatMoney(overview.total_revenue_balance)}</div>
          </div>

          <div style={styles.cardFooter2}>
            <div>
              <div style={{ fontSize: "11px", color: "#a7f3d0" }}>รายได้เข้ารวมตลอดกาล (All-Time)</div>
              <div style={{ fontWeight: 800, color: "#fcd34d", fontSize: "14px", marginTop: "2px" }}>
                +฿{formatMoney(overview.total_revenue_all_time)}
              </div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: "11px", color: "#a7f3d0" }}>ตัวกรองตารางปัจจุบัน</div>
              <div style={{ fontWeight: 700, color: "#fff", marginTop: "2px" }}>
                {selectedWalletCode
                  ? WALLET_META[selectedWalletCode]?.shortLabel || selectedWalletCode
                  : "แสดงทุกกระเป๋าเงิน (8 ใบ)"}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* การ์ดแยก 7 กระเป๋ารายได้ */}
      <div style={styles.sectionHeader}>
        <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "14px", fontWeight: 800 }}>
          <Wallet size={17} color="#34d399" />
          <span>กระเป๋ารายได้แยกตามแหล่งที่มา (คลิกที่การ์ดเพื่อกรองตารางด้านล่าง)</span>
        </div>
        {selectedWalletCode && (
          <button
            type="button"
            onClick={() => {
              setPage(0);
              setSelectedWalletCode("");
            }}
            style={{
              background: "transparent",
              border: "none",
              color: "#fb7185",
              fontSize: "12px",
              fontWeight: 700,
              cursor: "pointer",
              textDecoration: "underline",
            }}
          >
            ล้างตัวกรองกระเป๋า (ดูทั้งหมด)
          </button>
        )}
      </div>

      <div style={styles.revGrid}>
        {revenueWallets.map((w) => {
          const meta = WALLET_META[w.wallet_code] || {
            icon: Wallet,
            color: "#94a3b8",
            bg: "rgba(148,163,184,0.15)",
            shortLabel: w.wallet_name,
          };
          const Icon = meta.icon;
          const active = selectedWalletCode === w.wallet_code;
          const periodIn = periodInMap[w.wallet_code] || 0;

          return (
            <div
              key={w.wallet_code}
              style={styles.revItemCard(active)}
              onClick={() => {
                setPage(0);
                setSelectedWalletCode((prev) =>
                  prev === w.wallet_code ? "" : w.wallet_code
                );
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <div
                  style={{
                    width: "36px",
                    height: "36px",
                    borderRadius: "10px",
                    background: meta.bg,
                    color: meta.color,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Icon size={18} />
                </div>
                <span style={{ fontSize: "10px", fontFamily: "monospace", color: "#64748b" }}>
                  {w.wallet_code.replace("SYS_REV_", "")}
                </span>
              </div>

              <div style={{ marginTop: "12px" }}>
                <div style={{ fontSize: "12px", fontWeight: 700, color: "#cbd5e1" }}>
                  {w.wallet_name}
                </div>
                <div style={{ fontSize: "22px", fontWeight: 900, color: "#ffffff", marginTop: "2px" }}>
                  ฿{formatMoney(w.balance)}
                </div>
              </div>

              <div
                style={{
                  marginTop: "12px",
                  paddingTop: "8px",
                  borderTop: "1px solid rgba(148,163,184,0.14)",
                  display: "flex",
                  justifyContent: "space-between",
                  fontSize: "11px",
                }}
              >
                <span style={{ color: "#94a3b8" }}>
                  สะสม: <b style={{ color: "#34d399" }}>฿{formatMoney(w.total_in)}</b>
                </span>
                <span style={{ color: "#5eead4", fontWeight: 700 }}>
                  ช่วงนี้ +฿{formatMoney(periodIn)}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* สมุดบัญชีเดินสะพัดระบบ (Append-Only Ledger) */}
      <div style={styles.ledgerBox}>
        <div style={styles.filterBar}>
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "10px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <Filter size={16} color="#34d399" />
              <span style={{ fontWeight: 800, fontSize: "14px" }}>
                สมุดบัญชีเดินสะพัดระบบ (Append-Only Ledger)
              </span>
              <span
                style={{
                  padding: "2px 10px",
                  borderRadius: "999px",
                  background: "rgba(51, 65, 85, 0.9)",
                  color: "#cbd5e1",
                  fontSize: "11px",
                  fontWeight: 700,
                }}
              >
                {totalTx.toLocaleString()} รายการ
              </span>
            </div>

            <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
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
                  style={{
                    padding: "5px 11px",
                    borderRadius: "8px",
                    border: "1px solid rgba(148, 163, 184, 0.3)",
                    background: "rgba(30, 41, 59, 0.9)",
                    color: "#e2e8f0",
                    fontSize: "11px",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>

          <div style={styles.filterGrid}>
            <select
              value={selectedWalletCode}
              onChange={(e) => {
                setPage(0);
                setSelectedWalletCode(e.target.value);
              }}
              style={styles.input}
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
              style={styles.input}
            >
              <option value="">ทุกทิศทาง (เข้า &amp; ออก)</option>
              <option value="CREDIT">เงินเข้า (+ CREDIT)</option>
              <option value="DEBIT">เงินออก / คืนเงิน (- DEBIT)</option>
            </select>

            <div style={{ position: "relative" }}>
              <input
                type="date"
                value={startDate}
                onChange={(e) => {
                  setPage(0);
                  setStartDate(e.target.value);
                }}
                style={styles.input}
              />
            </div>

            <div style={{ position: "relative" }}>
              <input
                type="date"
                value={endDate}
                onChange={(e) => {
                  setPage(0);
                  setEndDate(e.target.value);
                }}
                style={styles.input}
              />
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                setPage(0);
                setSearchQuery(searchInput);
              }}
              style={{ display: "flex", gap: "6px" }}
            >
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="ค้นหาออเดอร์ / อ้างอิง / ชื่อ..."
                style={styles.input}
              />
              <button
                type="submit"
                style={{
                  padding: "0 12px",
                  borderRadius: "10px",
                  border: "none",
                  background: "#10b981",
                  color: "#fff",
                  cursor: "pointer",
                }}
              >
                <Search size={14} />
              </button>
            </form>
          </div>
        </div>

        {/* ตารางรายการ */}
        <div style={{ overflowX: "auto" }}>
          {loadingTx ? (
            <div style={{ padding: "50px 0", textAlign: "center", color: "#94a3b8", fontSize: "13px" }}>
              <Loader2 size={24} style={{ marginBottom: "6px" }} />
              <div>กำลังโหลดสมุดบัญชีระบบ...</div>
            </div>
          ) : transactions.length === 0 ? (
            <div style={{ padding: "50px 0", textAlign: "center", color: "#94a3b8", fontSize: "13px" }}>
              ไม่พบรายการเดินบัญชีตามเงื่อนไขที่เลือก
            </div>
          ) : (
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>วัน-เวลา</th>
                  <th style={styles.th}>กระเป๋า / หมวดหมู่</th>
                  <th style={styles.th}>รายละเอียด &amp; อ้างอิง</th>
                  <th style={styles.th}>คู่รายการ</th>
                  <th style={{ ...styles.th, textAlign: "right" }}>จำนวนเงิน</th>
                  <th style={{ ...styles.th, textAlign: "right" }}>คงเหลือหลังทำรายการ</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((tx) => {
                  const isCredit = tx.direction === "CREDIT";
                  const isEscrow = tx.wallet_code === "SYS_ESCROW_POOL";
                  return (
                    <tr key={tx.sys_tx_id}>
                      <td style={{ ...styles.td, whiteSpace: "nowrap", color: "#94a3b8" }}>
                        {formatThaiDateTime(tx.created_at)}
                      </td>
                      <td style={styles.td}>
                        <span
                          style={{
                            display: "inline-block",
                            padding: "2px 9px",
                            borderRadius: "999px",
                            fontSize: "10px",
                            fontWeight: 800,
                            background: isEscrow
                              ? "rgba(245, 158, 11, 0.2)"
                              : "rgba(16, 185, 129, 0.2)",
                            color: isEscrow ? "#fcd34d" : "#6ee7b7",
                          }}
                        >
                          {WALLET_META[tx.wallet_code]?.shortLabel || tx.wallet_name}
                        </span>
                        <div style={{ fontSize: "11px", color: "#94a3b8", marginTop: "4px" }}>
                          {CATEGORY_LABELS[tx.category] || tx.category}
                        </div>
                      </td>
                      <td style={{ ...styles.td, maxWidth: "320px" }}>
                        <div style={{ fontWeight: 700, color: "#f8fafc" }}>{tx.description || "-"}</div>
                        <div style={{ fontSize: "10px", fontFamily: "monospace", color: "#64748b", marginTop: "3px" }}>
                          {tx.tx_ref}
                          {tx.order_no ? ` • #${tx.order_no}` : ""}
                        </div>
                      </td>
                      <td style={styles.td}>
                        <div style={{ fontWeight: 600 }}>{tx.counterparty_name || "-"}</div>
                        {tx.created_by && (
                          <div style={{ fontSize: "10px", color: "#64748b" }}>โดย: {tx.created_by}</div>
                        )}
                      </td>
                      <td style={{ ...styles.td, textAlign: "right", whiteSpace: "nowrap" }}>
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "4px",
                            fontWeight: 800,
                            fontSize: "14px",
                            color: isCredit ? "#34d399" : "#fb7185",
                          }}
                        >
                          {isCredit ? <ArrowDownLeft size={14} /> : <ArrowUpRight size={14} />}
                          {isCredit ? "+" : "-"}฿{formatMoney(tx.amount)}
                        </span>
                      </td>
                      <td style={{ ...styles.td, textAlign: "right", whiteSpace: "nowrap" }}>
                        <div style={{ fontWeight: 700, color: "#ffffff" }}>
                          ฿{formatMoney(tx.balance_after)}
                        </div>
                        <div style={{ fontSize: "10px", color: "#64748b" }}>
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
          <div
            style={{
              padding: "12px 18px",
              borderTop: "1px solid rgba(148,163,184,0.18)",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              fontSize: "12px",
              color: "#94a3b8",
            }}
          >
            <span>
              หน้า <b style={{ color: "#fff" }}>{page + 1}</b> / {totalPages} (ทั้งหมด{" "}
              {totalTx.toLocaleString()} รายการ)
            </span>
            <div style={{ display: "flex", gap: "6px" }}>
              <button
                type="button"
                disabled={page === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                style={styles.btnGhost}
              >
                <ChevronLeft size={15} />
              </button>
              <button
                type="button"
                disabled={page + 1 >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                style={styles.btnGhost}
              >
                <ChevronRight size={15} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modal บันทึกรายได้เข้าระบบ / เบิกถอนรายได้บริษัท */}
      {recordModal && (
        <div style={styles.modalOverlay} onClick={() => !submitting && setRecordModal(null)}>
          <div style={styles.modalCard} onClick={(e) => e.stopPropagation()}>
            <div
              style={{
                padding: "16px 20px",
                background:
                  recordModal.mode === "CREDIT"
                    ? "linear-gradient(135deg, #059669, #0d9488)"
                    : "linear-gradient(135deg, #1e293b, #0f172a)",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <div style={{ fontWeight: 800, fontSize: "15px", display: "flex", alignItems: "center", gap: "8px" }}>
                {recordModal.mode === "CREDIT" ? (
                  <>
                    <PlusCircle size={18} /> บันทึกรายได้เข้าระบบ
                  </>
                ) : (
                  <>
                    <MinusCircle size={18} color="#fcd34d" /> เบิกถอนรายได้แพลตฟอร์ม
                  </>
                )}
              </div>
              <button
                type="button"
                disabled={submitting}
                onClick={() => setRecordModal(null)}
                style={{ background: "transparent", border: "none", color: "#fff", cursor: "pointer" }}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmitRecord} style={{ padding: "20px", display: "flex", flexDirection: "column", gap: "14px" }}>
              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 700, marginBottom: "6px", color: "#cbd5e1" }}>
                  เลือกกระเป๋ารายได้ (ห้ามยุ่งกับกองกลาง Escrow)
                </label>
                <select
                  value={formWallet}
                  onChange={(e) => setFormWallet(e.target.value)}
                  style={styles.input}
                >
                  {revenueWallets.map((w) => (
                    <option key={w.wallet_code} value={w.wallet_code}>
                      {w.wallet_name} (คงเหลือ ฿{formatMoney(w.balance)})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 700, marginBottom: "6px", color: "#cbd5e1" }}>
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
                  style={{ ...styles.input, fontSize: "16px", fontWeight: 800 }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 700, marginBottom: "6px", color: "#cbd5e1" }}>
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
                  style={styles.input}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 700, marginBottom: "6px", color: "#cbd5e1" }}>
                  รายละเอียดหลักฐานบัญชี *
                </label>
                <textarea
                  rows={3}
                  required
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder="ระบุเหตุผล เลขใบเสร็จ หรือรอบบัญชีให้ตรวจสอบย้อนหลังได้"
                  style={styles.input}
                />
              </div>

              <div style={{ display: "flex", gap: "10px", marginTop: "6px" }}>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setRecordModal(null)}
                  style={{ ...styles.btnGhost, flex: 1, justifyContent: "center" }}
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  style={{
                    ...(recordModal.mode === "CREDIT" ? styles.btnPrimary : styles.btnGold),
                    flex: 1,
                    justifyContent: "center",
                  }}
                >
                  {submitting && <Loader2 size={14} />}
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
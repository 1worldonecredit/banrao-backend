import React, { useState, useEffect, useCallback } from "react";
import {
  Store,
  RefreshCw,
  Search,
  Download,
  Eye,
  CheckCircle2,
  XCircle,
  Clock,
  MapPin,
  Phone,
  User,
  X,
  Loader2,
  ExternalLink,
  Ban,
  FileText,
} from "lucide-react";

const API_BASE = import.meta.env.VITE_API_URL || "https://api.banrao.life";

function formatThaiDateTime(iso) {
  if (!iso) return "-";
  try {
    return (
      new Date(iso).toLocaleString("th-TH", {
        timeZone: "Asia/Bangkok",
        dateStyle: "short",
        timeStyle: "short",
      }) + " น."
    );
  } catch {
    return String(iso);
  }
}

function getStatusBadge(rawStatus) {
  const st = String(rawStatus || "").toUpperCase();
  if (["APPROVED", "ACTIVE", "OPEN"].includes(st)) {
    return {
      label: st === "ACTIVE" ? "เปิดใช้งานแล้ว" : "อนุมัติแล้ว",
      bg: "rgba(16, 185, 129, 0.2)",
      border: "rgba(52, 211, 153, 0.45)",
      color: "#6ee7b7",
    };
  }
  if (["PENDING", "WAITING", "REVIEW", "SUBMITTED"].includes(st)) {
    return {
      label: "รออนุมัติ",
      bg: "rgba(245, 158, 11, 0.2)",
      border: "rgba(251, 191, 36, 0.45)",
      color: "#fcd34d",
    };
  }
  if (["REJECTED", "SUSPENDED", "BANNED", "CANCELLED", "INACTIVE"].includes(st)) {
    return {
      label: st === "SUSPENDED" ? "ถูกระงับ" : "ไม่อนุมัติ",
      bg: "rgba(244, 63, 94, 0.2)",
      border: "rgba(251, 113, 133, 0.45)",
      color: "#fda4af",
    };
  }
  return {
    label: st || "ไม่ระบุ",
    bg: "rgba(148, 163, 184, 0.2)",
    border: "rgba(148, 163, 184, 0.4)",
    color: "#cbd5e1",
  };
}

function isImageUrl(val) {
  if (typeof val !== "string") return false;
  return (
    (val.startsWith("http://") || val.startsWith("https://")) &&
    (/\.(jpg|jpeg|png|webp|gif)(\?.*)?$/i.test(val) ||
      val.includes("r2.dev") ||
      val.includes("cloudflare") ||
      val.includes("banrao"))
  );
}

const styles = {
  page: {
    padding: "24px",
    maxWidth: "1400px",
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
    marginBottom: "20px",
    padding: "18px 22px",
    borderRadius: "20px",
    background: "rgba(15, 23, 42, 0.85)",
    border: "1px solid rgba(148, 163, 184, 0.22)",
    backdropFilter: "blur(10px)",
  },
  logoBox: {
    width: "46px",
    height: "46px",
    borderRadius: "14px",
    background: "linear-gradient(135deg, #0ea5e9, #0284c7)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    color: "#fff",
    boxShadow: "0 8px 20px rgba(14, 165, 233, 0.35)",
    flexShrink: 0,
  },
  statGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
    gap: "14px",
    marginBottom: "20px",
  },
  statCard: (active, accent) => ({
    cursor: "pointer",
    borderRadius: "18px",
    padding: "18px",
    background: active ? "rgba(30, 41, 59, 0.96)" : "rgba(15, 23, 42, 0.85)",
    border: active ? `2px solid ${accent}` : "1px solid rgba(148, 163, 184, 0.22)",
    boxShadow: "0 10px 25px rgba(0, 0, 0, 0.35)",
  }),
  box: {
    borderRadius: "22px",
    background: "rgba(15, 23, 42, 0.9)",
    border: "1px solid rgba(148, 163, 184, 0.24)",
    overflow: "hidden",
    boxShadow: "0 12px 30px rgba(0, 0, 0, 0.4)",
  },
  input: {
    padding: "9px 12px",
    borderRadius: "10px",
    border: "1px solid rgba(148, 163, 184, 0.3)",
    background: "rgba(30, 41, 59, 0.9)",
    color: "#f8fafc",
    fontSize: "12px",
    outline: "none",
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
  btnGhost: {
    display: "inline-flex",
    alignItems: "center",
    gap: "6px",
    padding: "9px 14px",
    borderRadius: "12px",
    border: "1px solid rgba(148, 163, 184, 0.3)",
    background: "rgba(30, 41, 59, 0.8)",
    color: "#e2e8f0",
    fontSize: "12px",
    fontWeight: 600,
    cursor: "pointer",
  },
  table: {
    width: "100%",
    borderCollapse: "collapse",
    fontSize: "12px",
  },
  th: {
    textAlign: "left",
    padding: "12px 14px",
    background: "rgba(30, 41, 59, 0.95)",
    color: "#94a3b8",
    fontWeight: 700,
    borderBottom: "1px solid rgba(148, 163, 184, 0.2)",
    whiteSpace: "nowrap",
  },
  td: {
    padding: "12px 14px",
    borderBottom: "1px solid rgba(148, 163, 184, 0.1)",
    verticalAlign: "middle",
    color: "#e2e8f0",
  },
  modalOverlay: {
    position: "fixed",
    inset: 0,
    zIndex: 9999,
    background: "rgba(0, 0, 0, 0.78)",
    backdropFilter: "blur(4px)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "16px",
  },
  modalCard: {
    width: "100%",
    maxWidth: "820px",
    maxHeight: "90vh",
    borderRadius: "22px",
    background: "#0f172a",
    border: "1px solid rgba(148, 163, 184, 0.3)",
    overflow: "hidden",
    display: "flex",
    flexDirection: "column",
    color: "#f8fafc",
    boxShadow: "0 20px 50px rgba(0, 0, 0, 0.65)",
  },
};

export default function ShopRequestsReportPage() {
  const [shops, setShops] = useState([]);
  const [summary, setSummary] = useState({ total: 0, pending: 0, approved: 0, rejected: 0 });
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedShop, setSelectedShop] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);

  const fetchReport = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (statusFilter && statusFilter !== "ALL") qs.set("status", statusFilter);
      if (searchQuery.trim()) qs.set("search", searchQuery.trim());

      const res = await fetch(
        `${API_BASE}/api/admin/shops/requests-report${qs.toString() ? `?${qs}` : ""}`
      );
      const data = await res.json();
      if (data.success) {
        setShops(data.shops || []);
        setSummary(data.summary || { total: 0, pending: 0, approved: 0, rejected: 0 });
      }
    } catch (err) {
      console.error("Load shop requests report error:", err);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, searchQuery]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  const handleUpdateStatus = async (shopId, newStatus) => {
    const label =
      newStatus === "APPROVED"
        ? "อนุมัติเปิดร้านค้า"
        : newStatus === "REJECTED"
        ? "ไม่อนุมัติคำขอนี้"
        : "ระงับการใช้งานร้านค้านี้";
    if (!window.confirm(`ยืนยันการ${label} ใช่หรือไม่?`)) return;

    setUpdatingId(shopId);
    try {
      const res = await fetch(`${API_BASE}/api/admin/shops/${shopId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.message || "อัปเดตสถานะไม่สำเร็จ");
      if (selectedShop && String(selectedShop.shop_id) === String(shopId)) {
        setSelectedShop(data.shop);
      }
      fetchReport();
    } catch (err) {
      alert("เกิดข้อผิดพลาด: " + err.message);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleExportCSV = () => {
    if (!shops.length) {
      alert("ไม่มีข้อมูลสำหรับส่งออก");
      return;
    }
    // รวบรวมทุกคอลัมน์ที่มีจริงในฐานข้อมูล
    const allKeys = Array.from(
      shops.reduce((set, row) => {
        Object.keys(row).forEach((k) => set.add(k));
        return set;
      }, new Set())
    );

    const escapeCsv = (val) => {
      if (val === null || val === undefined) return "";
      const str = typeof val === "object" ? JSON.stringify(val) : String(val);
      return `"${str.replace(/"/g, '""')}"`;
    };

    const csvLines = [
      allKeys.map(escapeCsv).join(","),
      ...shops.map((row) => allKeys.map((k) => escapeCsv(row[k])).join(",")),
    ];

    const blob = new Blob(["\uFEFF" + csvLines.join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `banrao_shop_requests_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div style={styles.page}>
      {/* Header */}
      <div style={styles.header}>
        <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
          <div style={styles.logoBox}>
            <Store size={24} />
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: "22px", fontWeight: 800, color: "#fff" }}>
              รายงานคำขอเปิดร้านค้าทั้งหมด
            </h1>
            <p style={{ margin: "3px 0 0", fontSize: "12px", color: "#94a3b8" }}>
              ดึงข้อมูลครบทุกฟิลด์จากฐานข้อมูล • ตรวจสอบเอกสาร พิกัดร้าน และอนุมัติเปิดร้านได้ทันที
            </p>
          </div>
        </div>

        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          <button type="button" style={styles.btnPrimary} onClick={handleExportCSV}>
            <Download size={15} /> ส่งออก Excel (CSV)
          </button>
          <button type="button" style={styles.btnGhost} onClick={fetchReport}>
            <RefreshCw size={14} /> รีเฟรช
          </button>
        </div>
      </div>

      {/* การ์ดสรุปสถานะ 4 ใบ */}
      <div style={styles.statGrid}>
        <div
          style={styles.statCard(statusFilter === "ALL", "#38bdf8")}
          onClick={() => setStatusFilter("ALL")}
        >
          <div style={{ fontSize: "12px", color: "#94a3b8", fontWeight: 700 }}>คำขอทั้งหมด</div>
          <div style={{ fontSize: "30px", fontWeight: 900, color: "#fff", marginTop: "6px" }}>
            {summary.total}
          </div>
          <div style={{ fontSize: "11px", color: "#38bdf8", marginTop: "4px" }}>ร้านค้าในระบบ</div>
        </div>

        <div
          style={styles.statCard(statusFilter === "PENDING", "#fbbf24")}
          onClick={() => setStatusFilter("PENDING")}
        >
          <div style={{ fontSize: "12px", color: "#fcd34d", fontWeight: 700, display: "flex", alignItems: "center", gap: "6px" }}>
            <Clock size={14} /> รอตรวจสอบ / รออนุมัติ
          </div>
          <div style={{ fontSize: "30px", fontWeight: 900, color: "#fcd34d", marginTop: "6px" }}>
            {summary.pending}
          </div>
          <div style={{ fontSize: "11px", color: "#94a3b8", marginTop: "4px" }}>คลิกเพื่อกรองเฉพาะรออนุมัติ</div>
        </div>

        <div
          style={styles.statCard(statusFilter === "APPROVED", "#34d399")}
          onClick={() => setStatusFilter("APPROVED")}
        >
          <div style={{ fontSize: "12px", color: "#6ee7b7", fontWeight: 700, display: "flex", alignItems: "center", gap: "6px" }}>
            <CheckCircle2 size={14} /> อนุมัติ / เปิดขายแล้ว
          </div>
          <div style={{ fontSize: "30px", fontWeight: 900, color: "#34d399", marginTop: "6px" }}>
            {summary.approved}
          </div>
          <div style={{ fontSize: "11px", color: "#94a3b8", marginTop: "4px" }}>ร้านค้าที่ใช้งานได้</div>
        </div>

        <div
          style={styles.statCard(statusFilter === "REJECTED", "#fb7185")}
          onClick={() => setStatusFilter("REJECTED")}
        >
          <div style={{ fontSize: "12px", color: "#fda4af", fontWeight: 700, display: "flex", alignItems: "center", gap: "6px" }}>
            <XCircle size={14} /> ไม่อนุมัติ / ระงับ
          </div>
          <div style={{ fontSize: "30px", fontWeight: 900, color: "#fb7185", marginTop: "6px" }}>
            {summary.rejected}
          </div>
          <div style={{ fontSize: "11px", color: "#94a3b8", marginTop: "4px" }}>รายการที่ถูกปฏิเสธหรือปิด</div>
        </div>
      </div>

      {/* ตารางรายงาน */}
      <div style={styles.box}>
        <div
          style={{
            padding: "16px 20px",
            borderBottom: "1px solid rgba(148,163,184,0.18)",
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "12px",
          }}
        >
          <div style={{ fontWeight: 800, fontSize: "14px", display: "flex", alignItems: "center", gap: "8px" }}>
            <FileText size={16} color="#38bdf8" />
            รายการคำขอเปิดร้านค้า ({shops.length} รายการ)
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              setSearchQuery(searchInput);
            }}
            style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}
          >
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="ค้นหาชื่อร้าน / เบอร์โทร / ที่อยู่ / เจ้าของ..."
              style={{ ...styles.input, minWidth: "260px" }}
            />
            <button type="submit" style={styles.btnPrimary}>
              <Search size={14} /> ค้นหา
            </button>
            {searchQuery && (
              <button
                type="button"
                style={styles.btnGhost}
                onClick={() => {
                  setSearchInput("");
                  setSearchQuery("");
                }}
              >
                ล้างคำค้น
              </button>
            )}
          </form>
        </div>

        <div style={{ overflowX: "auto" }}>
          {loading ? (
            <div style={{ padding: "50px 0", textAlign: "center", color: "#94a3b8" }}>
              <Loader2 size={24} style={{ marginBottom: "6px" }} />
              <div>กำลังดึงรายงานคำขอเปิดร้านค้า...</div>
            </div>
          ) : shops.length === 0 ? (
            <div style={{ padding: "50px 0", textAlign: "center", color: "#94a3b8" }}>
              ไม่พบคำขอเปิดร้านค้าตามเงื่อนไขที่เลือก
            </div>
          ) : (
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>ร้านค้า</th>
                  <th style={styles.th}>เจ้าของ / ติดต่อ</th>
                  <th style={styles.th}>ที่อยู่ / พิกัด</th>
                  <th style={styles.th}>เวลาเปิด-ปิด / บริการ</th>
                  <th style={styles.th}>วันที่ส่งคำขอ</th>
                  <th style={styles.th}>สถานะ</th>
                  <th style={{ ...styles.th, textAlign: "right" }}>จัดการ</th>
                </tr>
              </thead>
              <tbody>
                {shops.map((s) => {
                  const badge = getStatusBadge(s.status || s.approval_status);
                  const cover = s.cover_image_url || s.logo_url || s.shop_image_url || "";
                  const hasCoords = s.latitude && s.longitude;
                  const stUpper = String(s.status || "").toUpperCase();

                  return (
                    <tr key={s.shop_id}>
                      <td style={styles.td}>
                        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                          {cover ? (
                            <img
                              src={cover}
                              alt={s.shop_name}
                              style={{
                                width: "44px",
                                height: "44px",
                                borderRadius: "10px",
                                objectFit: "cover",
                                border: "1px solid rgba(148,163,184,0.3)",
                                flexShrink: 0,
                              }}
                            />
                          ) : (
                            <div
                              style={{
                                width: "44px",
                                height: "44px",
                                borderRadius: "10px",
                                background: "rgba(51,65,85,0.8)",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                flexShrink: 0,
                              }}
                            >
                              <Store size={18} color="#94a3b8" />
                            </div>
                          )}
                          <div>
                            <div style={{ fontWeight: 800, color: "#fff", fontSize: "13px" }}>
                              {s.shop_name || "-"}
                            </div>
                            <div style={{ fontSize: "11px", color: "#94a3b8" }}>
                              {s.shop_type || s.category || s.shop_type_name || "ไม่ระบุประเภท"}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td style={styles.td}>
                        <div style={{ display: "flex", alignItems: "center", gap: "5px", fontWeight: 600 }}>
                          <User size={13} color="#38bdf8" />
                          {s.owner_name || s.contact_name || s.owner_account_id?.slice(0, 8) || "-"}
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: "5px", color: "#94a3b8", marginTop: "3px" }}>
                          <Phone size={12} />
                          {s.phone || s.shop_phone || s.contact_phone || "-"}
                        </div>
                      </td>

                      <td style={{ ...styles.td, maxWidth: "230px" }}>
                        <div style={{ color: "#cbd5e1", lineHeight: 1.4 }}>
                          {s.address || s.shop_address || "-"}
                        </div>
                        {hasCoords && (
                          <a
                            href={`https://www.google.com/maps?q=${s.latitude},${s.longitude}`}
                            target="_blank"
                            rel="noreferrer"
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "4px",
                              fontSize: "11px",
                              color: "#38bdf8",
                              marginTop: "4px",
                              textDecoration: "none",
                            }}
                          >
                            <MapPin size={12} /> ดูแผนที่ ({Number(s.latitude).toFixed(4)}, {Number(s.longitude).toFixed(4)})
                          </a>
                        )}
                      </td>

                      <td style={styles.td}>
                        <div>
                          {s.open_time || "-"} - {s.close_time || "-"}
                        </div>
                        <div style={{ display: "flex", gap: "4px", flexWrap: "wrap", marginTop: "4px" }}>
                          {s.has_dine_in && (
                            <span style={{ fontSize: "10px", padding: "2px 6px", borderRadius: "6px", background: "rgba(56,189,248,0.18)", color: "#7dd3fc" }}>
                              มีที่นั่งกิน
                            </span>
                          )}
                          {s.has_delivery && (
                            <span style={{ fontSize: "10px", padding: "2px 6px", borderRadius: "6px", background: "rgba(16,185,129,0.18)", color: "#6ee7b7" }}>
                              มีบริการส่ง
                            </span>
                          )}
                        </div>
                      </td>

                      <td style={{ ...styles.td, whiteSpace: "nowrap", color: "#94a3b8" }}>
                        {formatThaiDateTime(s.created_at)}
                      </td>

                      <td style={styles.td}>
                        <span
                          style={{
                            display: "inline-block",
                            padding: "4px 10px",
                            borderRadius: "999px",
                            fontSize: "11px",
                            fontWeight: 700,
                            background: badge.bg,
                            border: `1px solid ${badge.border}`,
                            color: badge.color,
                            whiteSpace: "nowrap",
                          }}
                        >
                          {badge.label}
                        </span>
                      </td>

                      <td style={{ ...styles.td, textAlign: "right", whiteSpace: "nowrap" }}>
                        <div style={{ display: "inline-flex", gap: "6px" }}>
                          <button
                            type="button"
                            onClick={() => setSelectedShop(s)}
                            style={{ ...styles.btnGhost, padding: "6px 10px" }}
                          >
                            <Eye size={13} /> ดูทั้งหมด
                          </button>

                          {!["APPROVED", "ACTIVE"].includes(stUpper) && (
                            <button
                              type="button"
                              disabled={updatingId === s.shop_id}
                              onClick={() => handleUpdateStatus(s.shop_id, "APPROVED")}
                              style={{ ...styles.btnPrimary, padding: "6px 10px" }}
                            >
                              <CheckCircle2 size={13} /> อนุมัติ
                            </button>
                          )}

                          {["PENDING", "WAITING", "REVIEW"].includes(stUpper) && (
                            <button
                              type="button"
                              disabled={updatingId === s.shop_id}
                              onClick={() => handleUpdateStatus(s.shop_id, "REJECTED")}
                              style={{
                                ...styles.btnGhost,
                                padding: "6px 10px",
                                borderColor: "rgba(251,113,133,0.45)",
                                color: "#fda4af",
                              }}
                            >
                              <XCircle size={13} /> ไม่อนุมัติ
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Modal แสดงข้อมูลร้านค้าครบทุกฟิลด์จากฐานข้อมูล */}
      {selectedShop && (
        <div style={styles.modalOverlay} onClick={() => setSelectedShop(null)}>
          <div style={styles.modalCard} onClick={(e) => e.stopPropagation()}>
            <div
              style={{
                padding: "16px 20px",
                background: "linear-gradient(135deg, #0f172a, #1e293b)",
                borderBottom: "1px solid rgba(148,163,184,0.2)",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <div>
                <div style={{ fontSize: "16px", fontWeight: 800, color: "#fff" }}>
                  {selectedShop.shop_name || "รายละเอียดคำขอเปิดร้านค้า"}
                </div>
                <div style={{ fontSize: "11px", color: "#94a3b8", fontFamily: "monospace" }}>
                  ID: {selectedShop.shop_id}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedShop(null)}
                style={{ background: "transparent", border: "none", color: "#cbd5e1", cursor: "pointer" }}
              >
                <X size={20} />
              </button>
            </div>

            <div style={{ padding: "20px", overflowY: "auto", spaceY: "16px" }}>
              {/* แสดงรูปภาพทั้งหมดที่มีในคอลัมน์ */}
              {Object.entries(selectedShop).some(([, v]) => isImageUrl(v)) && (
                <div style={{ marginBottom: "18px" }}>
                  <div style={{ fontSize: "12px", fontWeight: 700, color: "#38bdf8", marginBottom: "8px" }}>
                    รูปภาพและเอกสารแนบ
                  </div>
                  <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
                    {Object.entries(selectedShop)
                      .filter(([, v]) => isImageUrl(v))
                      .map(([k, v]) => (
                        <a
                          key={k}
                          href={v}
                          target="_blank"
                          rel="noreferrer"
                          style={{
                            textDecoration: "none",
                            color: "#94a3b8",
                            fontSize: "10px",
                            textAlign: "center",
                          }}
                        >
                          <img
                            src={v}
                            alt={k}
                            style={{
                              width: "130px",
                              height: "95px",
                              objectFit: "cover",
                              borderRadius: "12px",
                              border: "1px solid rgba(148,163,184,0.3)",
                              display: "block",
                              marginBottom: "4px",
                            }}
                          />
                          {k}
                        </a>
                      ))}
                  </div>
                </div>
              )}

              {/* ตารางแสดงข้อมูลครบทุกคอลัมน์จากฐานข้อมูล */}
              <div style={{ fontSize: "12px", fontWeight: 700, color: "#34d399", marginBottom: "8px" }}>
                ข้อมูลทั้งหมดจากฐานข้อมูล ({Object.keys(selectedShop).length} ฟิลด์)
              </div>
              <div
                style={{
                  borderRadius: "14px",
                  border: "1px solid rgba(148,163,184,0.2)",
                  overflow: "hidden",
                }}
              >
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px" }}>
                  <tbody>
                    {Object.entries(selectedShop).map(([key, val]) => (
                      <tr key={key} style={{ borderBottom: "1px solid rgba(148,163,184,0.1)" }}>
                        <td
                          style={{
                            padding: "8px 12px",
                            width: "34%",
                            background: "rgba(30,41,59,0.65)",
                            color: "#94a3b8",
                            fontFamily: "monospace",
                            fontSize: "11px",
                            verticalAlign: "top",
                          }}
                        >
                          {key}
                        </td>
                        <td style={{ padding: "8px 12px", color: "#f8fafc", wordBreak: "break-word" }}>
                          {val === null || val === undefined || val === "" ? (
                            <span style={{ color: "#64748b" }}>-</span>
                          ) : typeof val === "boolean" ? (
                            val ? "ใช่ (true)" : "ไม่ใช่ (false)"
                          ) : typeof val === "object" ? (
                            <pre style={{ margin: 0, fontSize: "11px", whiteSpace: "pre-wrap" }}>
                              {JSON.stringify(val, null, 2)}
                            </pre>
                          ) : String(val).startsWith("http") ? (
                            <a
                              href={val}
                              target="_blank"
                              rel="noreferrer"
                              style={{ color: "#38bdf8", display: "inline-flex", alignItems: "center", gap: "4px" }}
                            >
                              เปิดลิงก์ <ExternalLink size={12} />
                            </a>
                          ) : (
                            String(val)
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* ปุ่มจัดการท้าย Modal */}
            <div
              style={{
                padding: "14px 20px",
                borderTop: "1px solid rgba(148,163,184,0.2)",
                background: "rgba(15,23,42,0.95)",
                display: "flex",
                justifyContent: "flex-end",
                gap: "8px",
                flexWrap: "wrap",
              }}
            >
              <button
                type="button"
                disabled={updatingId === selectedShop.shop_id}
                onClick={() => handleUpdateStatus(selectedShop.shop_id, "APPROVED")}
                style={styles.btnPrimary}
              >
                <CheckCircle2 size={14} /> อนุมัติเปิดร้าน
              </button>
              <button
                type="button"
                disabled={updatingId === selectedShop.shop_id}
                onClick={() => handleUpdateStatus(selectedShop.shop_id, "REJECTED")}
                style={{
                  ...styles.btnGhost,
                  borderColor: "rgba(251,113,133,0.45)",
                  color: "#fda4af",
                }}
              >
                <XCircle size={14} /> ไม่อนุมัติ
              </button>
              <button
                type="button"
                disabled={updatingId === selectedShop.shop_id}
                onClick={() => handleUpdateStatus(selectedShop.shop_id, "SUSPENDED")}
                style={{
                  ...styles.btnGhost,
                  borderColor: "rgba(251,191,36,0.45)",
                  color: "#fcd34d",
                }}
              >
                <Ban size={14} /> ระงับร้านค้า
              </button>
              <button type="button" onClick={() => setSelectedShop(null)} style={styles.btnGhost}>
                ปิดหน้าต่าง
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
import React, { useState, useEffect, useCallback, useMemo } from "react";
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
  Package,
  BarChart3,
  Map as MapIcon,
  Layers,
  TrendingUp,
  AlertOctagon,
} from "lucide-react";

const API_BASE = import.meta.env.VITE_API_URL || "https://api.banrao.life";

const THAI_MONTHS_SHORT = [
  "ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.",
  "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค.",
];

function formatMoney(num) {
  return Number(num || 0).toLocaleString("th-TH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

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

function formatThaiPeriodLabel(periodKey, periodType) {
  if (!periodKey) return "-";
  const parts = String(periodKey).split("-");
  const yearBE = Number(parts[0]) + 543;
  if (periodType === "yearly") return `ปี พ.ศ. ${yearBE}`;
  if (periodType === "monthly") {
    const mIdx = Number(parts[1]) - 1;
    return `${THAI_MONTHS_SHORT[mIdx] || parts[1]} ${yearBE}`;
  }
  const mIdx = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  return `${day} ${THAI_MONTHS_SHORT[mIdx] || parts[1]} ${yearBE}`;
}

function getStatusBadge(rawStatus) {
  const st = String(rawStatus || "").toUpperCase();
  if (["APPROVED", "ACTIVE", "OPEN"].includes(st)) {
    return {
      label: st === "ACTIVE" ? "เปิดใช้งานแล้ว" : "อนุมัติแล้ว",
      bg: "rgba(16, 185, 129, 0.2)",
      border: "rgba(52, 211, 153, 0.45)",
      color: "#6ee7b7",
      group: "APPROVED",
    };
  }
  if (["PENDING", "WAITING", "REVIEW", "SUBMITTED"].includes(st)) {
    return {
      label: "รออนุมัติ",
      bg: "rgba(245, 158, 11, 0.2)",
      border: "rgba(251, 191, 36, 0.45)",
      color: "#fcd34d",
      group: "PENDING",
    };
  }
  if (["REJECTED", "SUSPENDED", "BANNED", "CANCELLED", "INACTIVE"].includes(st)) {
    return {
      label: st === "SUSPENDED" ? "ถูกระงับ" : "ไม่อนุมัติ",
      bg: "rgba(244, 63, 94, 0.2)",
      border: "rgba(251, 113, 133, 0.45)",
      color: "#fda4af",
      group: "REJECTED",
    };
  }
  return {
    label: st || "ไม่ระบุ",
    bg: "rgba(148, 163, 184, 0.2)",
    border: "rgba(148, 163, 184, 0.4)",
    color: "#cbd5e1",
    group: "OTHER",
  };
}

// ดึงชื่อ จังหวัด / อำเภอ / ตำบล / หมู่บ้าน จากคอลัมน์จริง หรือสกัดจาก address อัตโนมัติ
function extractLocation(shop) {
  const addr = String(shop.address || shop.shop_address || "");
  const pickRegex = (regex) => {
    const m = addr.match(regex);
    return m && m[1] ? m[1].trim() : "";
  };

  const province =
    shop.province ||
    shop.province_name ||
    pickRegex(/(?:จ\.|จังหวัด)\s*([^\s,]+)/) ||
    "ไม่ระบุจังหวัด";
  const district =
    shop.district ||
    shop.amphoe ||
    shop.district_name ||
    pickRegex(/(?:อ\.|อำเภอ)\s*([^\s,]+)/) ||
    "ไม่ระบุอำเภอ";
  const subdistrict =
    shop.subdistrict ||
    shop.tambon ||
    shop.subdistrict_name ||
    pickRegex(/(?:ต\.|ตำบล)\s*([^\s,]+)/) ||
    "ไม่ระบุตำบล";
  const village =
    shop.village_name ||
    shop.village ||
    pickRegex(/(?:หมู่บ้าน|บ้าน)\s*([^\s,]+)/) ||
    "ไม่ระบุหมู่บ้าน";
  const shopType =
    shop.shop_type_name || shop.shop_type || shop.category || "ไม่ระบุประเภทร้าน";

  return { province, district, subdistrict, village, shopType };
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

// สร้าง HTML แผนที่ Leaflet แบบ Interactive (ไม่ต้องลง npm เพิ่ม)
function buildOverviewMapHtml(shopsWithCoords) {
  const markersJson = JSON.stringify(
    shopsWithCoords.map((s) => ({
      name: s.shop_name || "ร้านค้า",
      type: s._loc.shopType,
      status: getStatusBadge(s.status || s.approval_status).label,
      lat: Number(s.latitude),
      lng: Number(s.longitude),
      addr: s.address || s.shop_address || "-",
      sales: formatMoney(s.order_stats?.gross_sales || 0),
      online: s.product_stats?.online || 0,
      offline: s.product_stats?.offline || 0,
    }))
  );

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <style>
    html, body, #map { height: 100%; width: 100%; margin: 0; padding: 0; background: #0f172a; font-family: sans-serif; }
    .popup-title { font-weight: 800; font-size: 13px; color: #0f172a; margin-bottom: 4px; }
    .popup-row { font-size: 11px; color: #334155; margin: 2px 0; }
    .popup-link { display: inline-block; margin-top: 6px; padding: 4px 8px; background: #0284c7; color: #fff; text-decoration: none; border-radius: 6px; font-size: 11px; font-weight: 700; }
  </style>
</head>
<body>
  <div id="map"></div>
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <script>
    const markersData = ${markersJson};
    const defaultCenter = markersData.length > 0 ? [markersData[0].lat, markersData[0].lng] : [15.8700, 100.9925];
    const map = L.map('map').setView(defaultCenter, markersData.length > 0 ? 11 : 6);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© OpenStreetMap'
    }).addTo(map);

    const bounds = [];
    markersData.forEach((m) => {
      if (!isNaN(m.lat) && !isNaN(m.lng)) {
        bounds.push([m.lat, m.lng]);
        const popupHtml =
          '<div class="popup-title">' + m.name + '</div>' +
          '<div class="popup-row"><b>ประเภท:</b> ' + m.type + ' (' + m.status + ')</div>' +
          '<div class="popup-row"><b>สินค้า:</b> ออนไลน์ ' + m.online + ' / ไม่ออนไลน์ ' + m.offline + '</div>' +
          '<div class="popup-row"><b>ยอดขายสะสม:</b> ฿' + m.sales + '</div>' +
          '<div class="popup-row">' + m.addr + '</div>' +
          '<a class="popup-link" target="_blank" href="https://www.google.com/maps?q=' + m.lat + ',' + m.lng + '">เปิดใน Google Maps</a>';
        L.marker([m.lat, m.lng]).addTo(map).bindPopup(popupHtml);
      }
    });
    if (bounds.length > 1) {
      map.fitBounds(bounds, { padding: [40, 40] });
    }
  </script>
</body>
</html>`;
}

const styles = {
  page: {
    padding: "24px",
    maxWidth: "1440px",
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
    marginBottom: "18px",
    padding: "18px 22px",
    borderRadius: "20px",
    background: "rgba(15, 23, 42, 0.88)",
    border: "1px solid rgba(148, 163, 184, 0.24)",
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
    flexShrink: 0,
  },
  tabsBar: {
    display: "flex",
    flexWrap: "wrap",
    gap: "8px",
    marginBottom: "18px",
  },
  tabBtn: (active) => ({
    display: "inline-flex",
    alignItems: "center",
    gap: "7px",
    padding: "10px 16px",
    borderRadius: "14px",
    border: active ? "1px solid #38bdf8" : "1px solid rgba(148,163,184,0.25)",
    background: active
      ? "linear-gradient(135deg, rgba(14,165,233,0.28), rgba(2,132,199,0.22))"
      : "rgba(15,23,42,0.82)",
    color: active ? "#7dd3fc" : "#cbd5e1",
    fontSize: "13px",
    fontWeight: 700,
    cursor: "pointer",
  }),
  statGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
    gap: "14px",
    marginBottom: "18px",
  },
  statCard: (active, accent) => ({
    cursor: "pointer",
    borderRadius: "18px",
    padding: "16px 18px",
    background: active ? "rgba(30, 41, 59, 0.96)" : "rgba(15, 23, 42, 0.86)",
    border: active ? `2px solid ${accent}` : "1px solid rgba(148, 163, 184, 0.22)",
  }),
  box: {
    borderRadius: "20px",
    background: "rgba(15, 23, 42, 0.92)",
    border: "1px solid rgba(148, 163, 184, 0.24)",
    overflow: "hidden",
    marginBottom: "18px",
  },
  input: {
    padding: "9px 12px",
    borderRadius: "10px",
    border: "1px solid rgba(148, 163, 184, 0.3)",
    background: "#1e293b",
    color: "#f8fafc",
    fontSize: "12px",
    outline: "none",
  },
  btnPrimary: {
    display: "inline-flex",
    alignItems: "center",
    gap: "6px",
    padding: "8px 13px",
    borderRadius: "10px",
    border: "none",
    background: "linear-gradient(135deg, #10b981, #059669)",
    color: "#fff",
    fontSize: "12px",
    fontWeight: 700,
    cursor: "pointer",
  },
  btnBlue: {
    display: "inline-flex",
    alignItems: "center",
    gap: "6px",
    padding: "8px 13px",
    borderRadius: "10px",
    border: "none",
    background: "linear-gradient(135deg, #0ea5e9, #0284c7)",
    color: "#fff",
    fontSize: "12px",
    fontWeight: 700,
    cursor: "pointer",
  },
  btnGhost: {
    display: "inline-flex",
    alignItems: "center",
    gap: "6px",
    padding: "8px 13px",
    borderRadius: "10px",
    border: "1px solid rgba(148, 163, 184, 0.3)",
    background: "rgba(30, 41, 59, 0.85)",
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
    background: "#1e293b",
    color: "#94a3b8",
    fontWeight: 700,
    borderBottom: "1px solid rgba(148, 163, 184, 0.2)",
    whiteSpace: "nowrap",
  },
  td: {
    padding: "12px 14px",
    borderBottom: "1px solid rgba(148, 163, 184, 0.12)",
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
    maxWidth: "860px",
    maxHeight: "90vh",
    borderRadius: "22px",
    background: "#0f172a",
    border: "1px solid rgba(148, 163, 184, 0.32)",
    overflow: "hidden",
    display: "flex",
    flexDirection: "column",
    color: "#f8fafc",
  },
};

export default function ShopRequestsReportPage() {
  const [activeTab, setActiveTab] = useState("SHOPS"); // SHOPS | SALES | MAP | AREA
  const [period, setPeriod] = useState("daily"); // daily | monthly | yearly
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const [rawShops, setRawShops] = useState([]);
  const [salesSummary, setSalesSummary] = useState({});
  const [salesByPeriod, setSalesByPeriod] = useState([]);
  const [loading, setLoading] = useState(true);

  // ตัวกรองร้านค้า
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [provinceFilter, setProvinceFilter] = useState("ALL");
  const [districtFilter, setDistrictFilter] = useState("ALL");
  const [subdistrictFilter, setSubdistrictFilter] = useState("ALL");
  const [villageFilter, setVillageFilter] = useState("ALL");
  const [searchInput, setSearchInput] = useState("");

  // Modal รายละเอียดร้านทั้งหมด
  const [selectedShop, setSelectedShop] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);

  // Modal สินค้าในร้าน (ออนไลน์ / ไม่ออนไลน์)
  const [productModalShop, setProductModalShop] = useState(null);
  const [productTab, setProductTab] = useState("ONLINE"); // ONLINE | OFFLINE
  const [shopProducts, setShopProducts] = useState({ online: [], offline: [], loading: false });

  const fetchAnalytics = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ period });
      if (startDate) qs.set("start_date", startDate);
      if (endDate) qs.set("end_date", endDate);

      const res = await fetch(`${API_BASE}/api/admin/shops/analytics-overview?${qs.toString()}`);
      const data = await res.json();
      if (data.success) {
        setRawShops(data.shops || []);
        setSalesSummary(data.sales_summary || {});
        setSalesByPeriod(data.sales_by_period || []);
      }
    } catch (err) {
      console.error("Load shop analytics error:", err);
    } finally {
      setLoading(false);
    }
  }, [period, startDate, endDate]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  // เตรียมข้อมูลพื้นที่และประเภทร้านให้ทุกร้าน
  const shops = useMemo(
    () =>
      rawShops.map((s) => ({
        ...s,
        _loc: extractLocation(s),
        _badge: getStatusBadge(s.status || s.approval_status),
      })),
    [rawShops]
  );

  // ตัวเลือก Dropdown แบบไล่ระดับ จังหวัด -> อำเภอ -> ตำบล -> หมู่บ้าน
  const shopTypeOptions = useMemo(
    () => Array.from(new Set(shops.map((s) => s._loc.shopType))).sort(),
    [shops]
  );
  const provinceOptions = useMemo(
    () => Array.from(new Set(shops.map((s) => s._loc.province))).sort(),
    [shops]
  );
  const districtOptions = useMemo(() => {
    const base = provinceFilter === "ALL" ? shops : shops.filter((s) => s._loc.province === provinceFilter);
    return Array.from(new Set(base.map((s) => s._loc.district))).sort();
  }, [shops, provinceFilter]);
  const subdistrictOptions = useMemo(() => {
    let base = shops;
    if (provinceFilter !== "ALL") base = base.filter((s) => s._loc.province === provinceFilter);
    if (districtFilter !== "ALL") base = base.filter((s) => s._loc.district === districtFilter);
    return Array.from(new Set(base.map((s) => s._loc.subdistrict))).sort();
  }, [shops, provinceFilter, districtFilter]);
  const villageOptions = useMemo(() => {
    let base = shops;
    if (provinceFilter !== "ALL") base = base.filter((s) => s._loc.province === provinceFilter);
    if (districtFilter !== "ALL") base = base.filter((s) => s._loc.district === districtFilter);
    if (subdistrictFilter !== "ALL") base = base.filter((s) => s._loc.subdistrict === subdistrictFilter);
    return Array.from(new Set(base.map((s) => s._loc.village))).sort();
  }, [shops, provinceFilter, districtFilter, subdistrictFilter]);

  // กรองรายชื่อร้านค้า
  const filteredShops = useMemo(() => {
    return shops.filter((s) => {
      if (statusFilter !== "ALL" && s._badge.group !== statusFilter) return false;
      if (typeFilter !== "ALL" && s._loc.shopType !== typeFilter) return false;
      if (provinceFilter !== "ALL" && s._loc.province !== provinceFilter) return false;
      if (districtFilter !== "ALL" && s._loc.district !== districtFilter) return false;
      if (subdistrictFilter !== "ALL" && s._loc.subdistrict !== subdistrictFilter) return false;
      if (villageFilter !== "ALL" && s._loc.village !== villageFilter) return false;
      if (searchInput.trim()) {
        const q = searchInput.trim().toLowerCase();
        const hit = Object.values(s).some(
          (v) => v !== null && v !== undefined && typeof v !== "object" && String(v).toLowerCase().includes(q)
        );
        if (!hit) return false;
      }
      return true;
    });
  }, [
    shops,
    statusFilter,
    typeFilter,
    provinceFilter,
    districtFilter,
    subdistrictFilter,
    villageFilter,
    searchInput,
  ]);

  // สรุปจำนวนร้านตามสถานะ
  const statusCounts = useMemo(() => {
    const c = { total: shops.length, PENDING: 0, APPROVED: 0, REJECTED: 0 };
    shops.forEach((s) => {
      if (c[s._badge.group] !== undefined) c[s._badge.group] += 1;
    });
    return c;
  }, [shops]);

  // สรุปจำนวนร้านแยกตามพื้นที่ (จังหวัด / อำเภอ / ตำบล / หมู่บ้าน)
  const areaBreakdown = useMemo(() => {
    const map = {};
    filteredShops.forEach((s) => {
      const key = `${s._loc.province}|${s._loc.district}|${s._loc.subdistrict}|${s._loc.village}`;
      if (!map[key]) {
        map[key] = {
          province: s._loc.province,
          district: s._loc.district,
          subdistrict: s._loc.subdistrict,
          village: s._loc.village,
          shop_count: 0,
          online_products: 0,
          offline_products: 0,
          gross_sales: 0,
        };
      }
      map[key].shop_count += 1;
      map[key].online_products += s.product_stats?.online || 0;
      map[key].offline_products += s.product_stats?.offline || 0;
      map[key].gross_sales += s.order_stats?.gross_sales || 0;
    });
    return Object.values(map).sort((a, b) => b.shop_count - a.shop_count);
  }, [filteredShops]);

  // ร้านที่มีพิกัดสำหรับแผนที่
  const shopsWithCoords = useMemo(
    () =>
      filteredShops.filter(
        (s) => s.latitude && s.longitude && !isNaN(Number(s.latitude)) && !isNaN(Number(s.longitude))
      ),
    [filteredShops]
  );

  const openProductsModal = async (shop) => {
    setProductModalShop(shop);
    setProductTab("ONLINE");
    setShopProducts({ online: [], offline: [], loading: true });
    try {
      const res = await fetch(`${API_BASE}/api/admin/shops/${shop.shop_id}/products-report`);
      const data = await res.json();
      if (data.success) {
        setShopProducts({
          online: data.online || [],
          offline: data.offline || [],
          loading: false,
        });
      } else {
        setShopProducts({ online: [], offline: [], loading: false });
      }
    } catch {
      setShopProducts({ online: [], offline: [], loading: false });
    }
  };

  const handleUpdateStatus = async (shopId, newStatus) => {
    if (!window.confirm(`ยืนยันเปลี่ยนสถานะร้านค้าเป็น ${newStatus} ใช่หรือไม่?`)) return;
    setUpdatingId(shopId);
    try {
      const res = await fetch(`${API_BASE}/api/admin/shops/${shopId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.message || "อัปเดตไม่สำเร็จ");
      if (selectedShop && String(selectedShop.shop_id) === String(shopId)) {
        setSelectedShop(data.shop);
      }
      fetchAnalytics();
    } catch (err) {
      alert("เกิดข้อผิดพลาด: " + err.message);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleExportCSV = () => {
    if (!filteredShops.length) return alert("ไม่มีข้อมูลสำหรับส่งออก");
    const keys = [
      "shop_id", "shop_name", "status", "phone", "address",
      "latitude", "longitude", "created_at",
    ];
    const header = [
      ...keys,
      "ประเภทร้าน", "จังหวัด", "อำเภอ", "ตำบล", "หมู่บ้าน",
      "สินค้าออนไลน์", "สินค้าไม่ออนไลน์", "ยอดขายสะสม", "ร้านยกเลิก", "ลูกค้ายกเลิก",
    ];
    const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const lines = [
      header.map(esc).join(","),
      ...filteredShops.map((s) =>
        [
          ...keys.map((k) => s[k]),
          s._loc.shopType,
          s._loc.province,
          s._loc.district,
          s._loc.subdistrict,
          s._loc.village,
          s.product_stats?.online || 0,
          s.product_stats?.offline || 0,
          s.order_stats?.gross_sales || 0,
          s.order_stats?.rejected_by_shop_count || 0,
          s.order_stats?.cancelled_by_customer_count || 0,
        ]
          .map(esc)
          .join(",")
      ),
    ];
    const blob = new Blob(["\uFEFF" + lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `banrao_shops_analytics_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div style={styles.page}>
      {/* ล็อกพื้นหลังตาราง Dark Theme ไม่ให้ CSS หลักของโปรเจกต์ทับเป็นสีขาว */}
      <style>{`
        .dark-report-table tbody tr,
        .dark-report-table tbody tr:nth-child(odd) {
          background-color: #0f172a !important;
        }
        .dark-report-table tbody tr:nth-child(even) {
          background-color: #162036 !important;
        }
        .dark-report-table tbody tr:hover {
          background-color: #1e293b !important;
        }
        .dark-report-table tbody td {
          background-color: transparent !important;
          color: #e2e8f0 !important;
        }
      `}</style>

      {/* Header */}
      <div style={styles.header}>
        <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
          <div style={styles.logoBox}>
            <Store size={24} />
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: "21px", fontWeight: 800, color: "#fff" }}>
              ศูนย์รายงานร้านค้า สินค้า ยอดขาย และแผนที่ภาพรวม
            </h1>
            <p style={{ margin: "3px 0 0", fontSize: "12px", color: "#94a3b8" }}>
              ดูสินค้าออนไลน์/ออฟไลน์ • ยอดขายรายวัน/เดือน/ปี (พ.ศ.) • สถิติยกเลิก (ร้าน vs ลูกค้า) • แยกตามพื้นที่
            </p>
          </div>
        </div>

        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          <button type="button" style={styles.btnPrimary} onClick={handleExportCSV}>
            <Download size={14} /> ส่งออก Excel (CSV)
          </button>
          <button type="button" style={styles.btnGhost} onClick={fetchAnalytics}>
            <RefreshCw size={14} /> รีเฟรช
          </button>
        </div>
      </div>

      {/* แถบเลือก 4 แท็บหลัก */}
      <div style={styles.tabsBar}>
        <button type="button" style={styles.tabBtn(activeTab === "SHOPS")} onClick={() => setActiveTab("SHOPS")}>
          <Store size={15} /> รายชื่อร้านค้า &amp; สินค้า ({filteredShops.length})
        </button>
        <button type="button" style={styles.tabBtn(activeTab === "SALES")} onClick={() => setActiveTab("SALES")}>
          <BarChart3 size={15} /> ยอดขาย &amp; การยกเลิก (รายวัน/เดือน/ปี)
        </button>
        <button type="button" style={styles.tabBtn(activeTab === "MAP")} onClick={() => setActiveTab("MAP")}>
          <MapIcon size={15} /> แผนที่ภาพรวมร้านค้า ({shopsWithCoords.length})
        </button>
        <button type="button" style={styles.tabBtn(activeTab === "AREA")} onClick={() => setActiveTab("AREA")}>
          <Layers size={15} /> สรุปตามพื้นที่ (จ./อ./ต./หมู่บ้าน)
        </button>
      </div>

      {/* ===================================================================== */}
      {/* แท็บ 1: รายชื่อร้านค้า & สินค้าในร้าน                                  */}
      {/* ===================================================================== */}
      {activeTab === "SHOPS" && (
        <>
          <div style={styles.statGrid}>
            <div style={styles.statCard(statusFilter === "ALL", "#38bdf8")} onClick={() => setStatusFilter("ALL")}>
              <div style={{ fontSize: "12px", color: "#94a3b8", fontWeight: 700 }}>ร้านค้าทั้งหมด</div>
              <div style={{ fontSize: "28px", fontWeight: 900, color: "#fff", marginTop: "4px" }}>{statusCounts.total}</div>
            </div>
            <div style={styles.statCard(statusFilter === "PENDING", "#fbbf24")} onClick={() => setStatusFilter("PENDING")}>
              <div style={{ fontSize: "12px", color: "#fcd34d", fontWeight: 700 }}>รออนุมัติ</div>
              <div style={{ fontSize: "28px", fontWeight: 900, color: "#fcd34d", marginTop: "4px" }}>{statusCounts.PENDING}</div>
            </div>
            <div style={styles.statCard(statusFilter === "APPROVED", "#34d399")} onClick={() => setStatusFilter("APPROVED")}>
              <div style={{ fontSize: "12px", color: "#6ee7b7", fontWeight: 700 }}>อนุมัติ / เปิดขายแล้ว</div>
              <div style={{ fontSize: "28px", fontWeight: 900, color: "#34d399", marginTop: "4px" }}>{statusCounts.APPROVED}</div>
            </div>
            <div style={styles.statCard(statusFilter === "REJECTED", "#fb7185")} onClick={() => setStatusFilter("REJECTED")}>
              <div style={{ fontSize: "12px", color: "#fda4af", fontWeight: 700 }}>ไม่อนุมัติ / ระงับ</div>
              <div style={{ fontSize: "28px", fontWeight: 900, color: "#fb7185", marginTop: "4px" }}>{statusCounts.REJECTED}</div>
            </div>
          </div>

          {/* ตัวกรองพื้นที่ (จังหวัด -> อำเภอ -> ตำบล -> หมู่บ้าน) + ประเภทร้าน + ค้นหา */}
          <div style={{ ...styles.box, padding: "16px 18px" }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: "10px" }}>
              <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} style={styles.input}>
                <option value="ALL">ทุกประเภทร้าน</option>
                {shopTypeOptions.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>

              <select
                value={provinceFilter}
                onChange={(e) => {
                  setProvinceFilter(e.target.value);
                  setDistrictFilter("ALL");
                  setSubdistrictFilter("ALL");
                  setVillageFilter("ALL");
                }}
                style={styles.input}
              >
                <option value="ALL">ทุกจังหวัด</option>
                {provinceOptions.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>

              <select
                value={districtFilter}
                onChange={(e) => {
                  setDistrictFilter(e.target.value);
                  setSubdistrictFilter("ALL");
                  setVillageFilter("ALL");
                }}
                style={styles.input}
              >
                <option value="ALL">ทุกอำเภอ</option>
                {districtOptions.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>

              <select
                value={subdistrictFilter}
                onChange={(e) => {
                  setSubdistrictFilter(e.target.value);
                  setVillageFilter("ALL");
                }}
                style={styles.input}
              >
                <option value="ALL">ทุกตำบล</option>
                {subdistrictOptions.map((sd) => <option key={sd} value={sd}>{sd}</option>)}
              </select>

              <select value={villageFilter} onChange={(e) => setVillageFilter(e.target.value)} style={styles.input}>
                <option value="ALL">ทุกหมู่บ้าน</option>
                {villageOptions.map((v) => <option key={v} value={v}>{v}</option>)}
              </select>

              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="ค้นหาชื่อร้าน / เบอร์ / ที่อยู่..."
                style={styles.input}
              />
            </div>
          </div>

          {/* ตารางร้านค้า */}
          <div style={styles.box}>
            <div style={{ overflowX: "auto" }}>
              {loading ? (
                <div style={{ padding: "50px 0", textAlign: "center", color: "#94a3b8" }}>
                  <Loader2 size={24} /> <div>กำลังโหลดข้อมูลร้านค้า...</div>
                </div>
              ) : (
                <table className="dark-report-table" style={styles.table}>
                  <thead>
                    <tr>
                      <th style={styles.th}>ร้านค้า / ประเภท</th>
                      <th style={styles.th}>พื้นที่ (หมู่บ้าน/ต./อ./จ.)</th>
                      <th style={styles.th}>สินค้า (ออนไลน์ / ออฟไลน์)</th>
                      <th style={styles.th}>ยอดขาย / การยกเลิก</th>
                      <th style={styles.th}>สถานะ</th>
                      <th style={{ ...styles.th, textAlign: "right" }}>จัดการ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredShops.map((s) => {
                      const cover = s.cover_image_url || s.logo_url || s.shop_image_url || "";
                      return (
                        <tr key={s.shop_id}>
                          <td style={styles.td}>
                            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                              {cover ? (
                                <img
                                  src={cover}
                                  alt={s.shop_name}
                                  style={{ width: "42px", height: "42px", borderRadius: "10px", objectFit: "cover" }}
                                />
                              ) : (
                                <div style={{ width: "42px", height: "42px", borderRadius: "10px", background: "#1e293b", display: "flex", alignItems: "center", justifyContent: "center" }}>
                                  <Store size={18} color="#94a3b8" />
                                </div>
                              )}
                              <div>
                                <div style={{ fontWeight: 800, color: "#fff" }}>{s.shop_name || "-"}</div>
                                <div style={{ fontSize: "11px", color: "#38bdf8" }}>{s._loc.shopType}</div>
                                <div style={{ fontSize: "10px", color: "#94a3b8" }}>{s.phone || s.shop_phone || "-"}</div>
                              </div>
                            </div>
                          </td>

                          <td style={styles.td}>
                            <div style={{ fontSize: "11px", color: "#e2e8f0" }}>
                              {s._loc.village} • {s._loc.subdistrict}
                            </div>
                            <div style={{ fontSize: "11px", color: "#94a3b8" }}>
                              {s._loc.district} • {s._loc.province}
                            </div>
                          </td>

                          <td style={styles.td}>
                            <div style={{ display: "flex", gap: "6px", alignItems: "center", flexWrap: "wrap" }}>
                              <span style={{ padding: "2px 8px", borderRadius: "999px", background: "rgba(16,185,129,0.2)", color: "#6ee7b7", fontSize: "11px", fontWeight: 700 }}>
                                ออนไลน์ {s.product_stats?.online || 0}
                              </span>
                              <span style={{ padding: "2px 8px", borderRadius: "999px", background: "rgba(148,163,184,0.2)", color: "#cbd5e1", fontSize: "11px", fontWeight: 700 }}>
                                ไม่ออนไลน์ {s.product_stats?.offline || 0}
                              </span>
                            </div>
                          </td>

                          <td style={styles.td}>
                            <div style={{ fontWeight: 800, color: "#fcd34d" }}>
                              ฿{formatMoney(s.order_stats?.gross_sales || 0)}
                            </div>
                            <div style={{ fontSize: "10px", color: "#fda4af", marginTop: "2px" }}>
                              ร้านยกเลิก: {s.order_stats?.rejected_by_shop_count || 0} • ลูกค้ายกเลิก: {s.order_stats?.cancelled_by_customer_count || 0}
                            </div>
                          </td>

                          <td style={styles.td}>
                            <span
                              style={{
                                padding: "4px 10px",
                                borderRadius: "999px",
                                fontSize: "11px",
                                fontWeight: 700,
                                background: s._badge.bg,
                                border: `1px solid ${s._badge.border}`,
                                color: s._badge.color,
                              }}
                            >
                              {s._badge.label}
                            </span>
                          </td>

                          <td style={{ ...styles.td, textAlign: "right", whiteSpace: "nowrap" }}>
                            <div style={{ display: "inline-flex", gap: "6px" }}>
                              <button
                                type="button"
                                onClick={() => openProductsModal(s)}
                                style={{ ...styles.btnBlue, padding: "6px 10px" }}
                              >
                                <Package size={13} /> สินค้า ({s.product_stats?.total || 0})
                              </button>
                              <button
                                type="button"
                                onClick={() => setSelectedShop(s)}
                                style={{ ...styles.btnGhost, padding: "6px 10px" }}
                              >
                                <Eye size={13} /> ข้อมูลร้าน
                              </button>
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
        </>
      )}

      {/* ===================================================================== */}
      {/* แท็บ 2: สรุปยอดขาย & การยกเลิก (รายวัน / รายเดือน / รายปี พ.ศ.)        */}
      {/* ===================================================================== */}
      {activeTab === "SALES" && (
        <>
          <div style={{ ...styles.box, padding: "16px 20px", display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "12px" }}>
            <div style={{ display: "flex", gap: "8px" }}>
              {[
                { id: "daily", label: "รายวัน (พ.ศ.)" },
                { id: "monthly", label: "รายเดือน (พ.ศ.)" },
                { id: "yearly", label: "รายปี (พ.ศ.)" },
              ].map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPeriod(p.id)}
                  style={styles.tabBtn(period === p.id)}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
              <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} style={styles.input} />
              <span style={{ color: "#94a3b8", fontSize: "12px" }}>ถึง</span>
              <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} style={styles.input} />
              {(startDate || endDate) && (
                <button type="button" style={styles.btnGhost} onClick={() => { setStartDate(""); setEndDate(""); }}>
                  ล้างวันที่
                </button>
              )}
            </div>
          </div>

          {/* KPI ยอดขาย + การยกเลิก */}
          <div style={styles.statGrid}>
            <div style={styles.statCard(false, "#34d399")}>
              <div style={{ fontSize: "12px", color: "#6ee7b7", fontWeight: 700, display: "flex", alignItems: "center", gap: "6px" }}>
                <TrendingUp size={15} /> ยอดขายรวม (ไม่รวมยกเลิก)
              </div>
              <div style={{ fontSize: "28px", fontWeight: 900, color: "#34d399", marginTop: "6px" }}>
                ฿{formatMoney(salesSummary.gross_sales)}
              </div>
              <div style={{ fontSize: "11px", color: "#94a3b8", marginTop: "4px" }}>
                ออเดอร์ที่เดินรายการ: {salesSummary.active_orders || 0} รายการ
              </div>
            </div>

            <div style={styles.statCard(false, "#fbbf24")}>
              <div style={{ fontSize: "12px", color: "#fcd34d", fontWeight: 700, display: "flex", alignItems: "center", gap: "6px" }}>
                <AlertOctagon size={15} /> ยกเลิกโดยร้านค้า (ไม่รับออเดอร์)
              </div>
              <div style={{ fontSize: "28px", fontWeight: 900, color: "#fcd34d", marginTop: "6px" }}>
                {salesSummary.rejected_by_shop_count || 0} ครั้ง
              </div>
              <div style={{ fontSize: "11px", color: "#94a3b8", marginTop: "4px" }}>
                มูลค่าที่เสียโอกาส: ฿{formatMoney(salesSummary.rejected_by_shop_amount)}
              </div>
            </div>

            <div style={styles.statCard(false, "#fb7185")}>
              <div style={{ fontSize: "12px", color: "#fda4af", fontWeight: 700, display: "flex", alignItems: "center", gap: "6px" }}>
                <XCircle size={15} /> ยกเลิกโดยลูกค้า
              </div>
              <div style={{ fontSize: "28px", fontWeight: 900, color: "#fb7185", marginTop: "6px" }}>
                {salesSummary.cancelled_by_customer_count || 0} ครั้ง
              </div>
              <div style={{ fontSize: "11px", color: "#94a3b8", marginTop: "4px" }}>
                มูลค่าคืนเงินลูกค้า: ฿{formatMoney(salesSummary.cancelled_by_customer_amount)}
              </div>
            </div>
          </div>

          {/* ตารางสรุปยอดขายแยกตามช่วงเวลา (วันที่แบบไทย) */}
          <div style={styles.box}>
            <div style={{ overflowX: "auto" }}>
              <table className="dark-report-table" style={styles.table}>
                <thead>
                  <tr>
                    <th style={styles.th}>วันที่ / ช่วงเวลา (พ.ศ.)</th>
                    <th style={{ ...styles.th, textAlign: "right" }}>ออเดอร์ทั้งหมด</th>
                    <th style={{ ...styles.th, textAlign: "right" }}>ยอดขายรวม</th>
                    <th style={{ ...styles.th, textAlign: "right" }}>ร้านค้ายกเลิก (ครั้ง / บาท)</th>
                    <th style={{ ...styles.th, textAlign: "right" }}>ลูกค้ายกเลิก (ครั้ง / บาท)</th>
                  </tr>
                </thead>
                <tbody>
                  {salesByPeriod.length === 0 ? (
                    <tr>
                      <td colSpan={5} style={{ ...styles.td, textAlign: "center", padding: "40px" }}>
                        ยังไม่มีข้อมูลการขายในช่วงเวลานี้
                      </td>
                    </tr>
                  ) : (
                    salesByPeriod.map((row) => (
                      <tr key={row.period_key}>
                        <td style={{ ...styles.td, fontWeight: 800, color: "#fff" }}>
                          {formatThaiPeriodLabel(row.period_key, period)}
                        </td>
                        <td style={{ ...styles.td, textAlign: "right" }}>{row.total_orders}</td>
                        <td style={{ ...styles.td, textAlign: "right", fontWeight: 800, color: "#34d399" }}>
                          ฿{formatMoney(row.gross_sales)}
                        </td>
                        <td style={{ ...styles.td, textAlign: "right", color: "#fcd34d" }}>
                          {row.rejected_by_shop_count} ครั้ง (฿{formatMoney(row.rejected_by_shop_amount)})
                        </td>
                        <td style={{ ...styles.td, textAlign: "right", color: "#fda4af" }}>
                          {row.cancelled_by_customer_count} ครั้ง (฿{formatMoney(row.cancelled_by_customer_amount)})
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* ===================================================================== */}
      {/* แท็บ 3: แผนที่ภาพรวมร้านค้า (Interactive Leaflet Map)                 */}
      {/* ===================================================================== */}
      {activeTab === "MAP" && (
        <div style={styles.box}>
          <div style={{ padding: "14px 18px", borderBottom: "1px solid rgba(148,163,184,0.2)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ fontWeight: 800, fontSize: "14px" }}>
              แผนที่ปักหมุดร้านค้าภาพรวม ({shopsWithCoords.length} ร้านที่มีพิกัด GPS)
            </div>
            <div style={{ fontSize: "11px", color: "#94a3b8" }}>คลิกที่หมุดเพื่อดูชื่อร้าน ยอดขาย และเปิด Google Maps</div>
          </div>
          <iframe
            title="Banrao Shops Overview Map"
            srcDoc={buildOverviewMapHtml(shopsWithCoords)}
            style={{ width: "100%", height: "540px", border: "none", display: "block" }}
          />
        </div>
      )}

      {/* ===================================================================== */}
      {/* แท็บ 4: สรุปร้านค้าตามพื้นที่ (จังหวัด / อำเภอ / ตำบล / หมู่บ้าน)      */}
      {/* ===================================================================== */}
      {activeTab === "AREA" && (
        <div style={styles.box}>
          <div style={{ overflowX: "auto" }}>
            <table className="dark-report-table" style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>จังหวัด</th>
                  <th style={styles.th}>อำเภอ</th>
                  <th style={styles.th}>ตำบล</th>
                  <th style={styles.th}>หมู่บ้าน</th>
                  <th style={{ ...styles.th, textAlign: "right" }}>จำนวนร้านค้า</th>
                  <th style={{ ...styles.th, textAlign: "right" }}>สินค้าออนไลน์ / ออฟไลน์</th>
                  <th style={{ ...styles.th, textAlign: "right" }}>ยอดขายรวมพื้นที่</th>
                </tr>
              </thead>
              <tbody>
                {areaBreakdown.map((a, idx) => (
                  <tr key={idx}>
                    <td style={{ ...styles.td, fontWeight: 700 }}>{a.province}</td>
                    <td style={styles.td}>{a.district}</td>
                    <td style={styles.td}>{a.subdistrict}</td>
                    <td style={styles.td}>{a.village}</td>
                    <td style={{ ...styles.td, textAlign: "right", fontWeight: 800, color: "#38bdf8" }}>
                      {a.shop_count} ร้าน
                    </td>
                    <td style={{ ...styles.td, textAlign: "right" }}>
                      <span style={{ color: "#6ee7b7" }}>{a.online_products}</span> /{" "}
                      <span style={{ color: "#94a3b8" }}>{a.offline_products}</span>
                    </td>
                    <td style={{ ...styles.td, textAlign: "right", fontWeight: 800, color: "#fcd34d" }}>
                      ฿{formatMoney(a.gross_sales)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* Modal ดูสินค้าในร้าน แยกสถานะ ออนไลน์ vs ไม่ออนไลน์                    */}
      {/* ===================================================================== */}
      {productModalShop && (
        <div style={styles.modalOverlay} onClick={() => setProductModalShop(null)}>
          <div style={styles.modalCard} onClick={(e) => e.stopPropagation()}>
            <div style={{ padding: "16px 20px", background: "#1e293b", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <div style={{ fontSize: "16px", fontWeight: 800 }}>สินค้าในร้าน: {productModalShop.shop_name}</div>
                <div style={{ fontSize: "11px", color: "#94a3b8" }}>
                  ออนไลน์ {shopProducts.online.length} รายการ • ไม่ออนไลน์ {shopProducts.offline.length} รายการ
                </div>
              </div>
              <button type="button" onClick={() => setProductModalShop(null)} style={{ background: "transparent", border: "none", color: "#cbd5e1", cursor: "pointer" }}>
                <X size={20} />
              </button>
            </div>

            <div style={{ padding: "14px 20px", borderBottom: "1px solid rgba(148,163,184,0.18)", display: "flex", gap: "8px" }}>
              <button type="button" style={styles.tabBtn(productTab === "ONLINE")} onClick={() => setProductTab("ONLINE")}>
                สินค้าออนไลน์ ({shopProducts.online.length})
              </button>
              <button type="button" style={styles.tabBtn(productTab === "OFFLINE")} onClick={() => setProductTab("OFFLINE")}>
                สินค้าไม่ออนไลน์ ({shopProducts.offline.length})
              </button>
            </div>

            <div style={{ padding: "18px 20px", overflowY: "auto" }}>
              {shopProducts.loading ? (
                <div style={{ padding: "40px 0", textAlign: "center", color: "#94a3b8" }}>กำลังโหลดสินค้า...</div>
              ) : (productTab === "ONLINE" ? shopProducts.online : shopProducts.offline).length === 0 ? (
                <div style={{ padding: "40px 0", textAlign: "center", color: "#94a3b8" }}>ไม่มีสินค้าในหมวดสถานะนี้</div>
              ) : (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: "12px" }}>
                  {(productTab === "ONLINE" ? shopProducts.online : shopProducts.offline).map((p) => {
                    const img = p.image_url || p.product_image_url || p.thumbnail_url || "";
                    return (
                      <div key={p.product_id || p.id} style={{ borderRadius: "14px", padding: "12px", background: "#162036", border: "1px solid rgba(148,163,184,0.2)" }}>
                        {img && (
                          <img src={img} alt={p.name || p.product_name} style={{ width: "100%", height: "120px", objectFit: "cover", borderRadius: "10px", marginBottom: "8px" }} />
                        )}
                        <div style={{ fontWeight: 700, fontSize: "13px", color: "#fff" }}>
                          {p.product_name || p.name || "-"}
                        </div>
                        <div style={{ fontWeight: 800, fontSize: "14px", color: "#fcd34d", marginTop: "4px" }}>
                          ฿{formatMoney(p.price || p.base_price || 0)}
                        </div>
                        <div style={{ fontSize: "11px", color: productTab === "ONLINE" ? "#6ee7b7" : "#fda4af", marginTop: "4px" }}>
                          {productTab === "ONLINE" ? "● ออนไลน์ (พร้อมขาย)" : "○ ไม่ออนไลน์ (ปิดการขาย)"}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* Modal ดูข้อมูลร้านค้าครบทุกฟิลด์ + อนุมัติ/ไม่อนุมัติ/ระงับ             */}
      {/* ===================================================================== */}
      {selectedShop && (
        <div style={styles.modalOverlay} onClick={() => setSelectedShop(null)}>
          <div style={styles.modalCard} onClick={(e) => e.stopPropagation()}>
            <div style={{ padding: "16px 20px", background: "#1e293b", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <div style={{ fontSize: "16px", fontWeight: 800 }}>{selectedShop.shop_name}</div>
                <div style={{ fontSize: "11px", color: "#94a3b8", fontFamily: "monospace" }}>ID: {selectedShop.shop_id}</div>
              </div>
              <button type="button" onClick={() => setSelectedShop(null)} style={{ background: "transparent", border: "none", color: "#cbd5e1", cursor: "pointer" }}>
                <X size={20} />
              </button>
            </div>

            <div style={{ padding: "18px 20px", overflowY: "auto" }}>
              <table className="dark-report-table" style={styles.table}>
                <tbody>
                  {Object.entries(selectedShop)
                    .filter(([k]) => !k.startsWith("_") && k !== "product_stats" && k !== "order_stats")
                    .map(([key, val]) => (
                      <tr key={key}>
                        <td style={{ ...styles.td, width: "34%", fontFamily: "monospace", color: "#94a3b8" }}>{key}</td>
                        <td style={{ ...styles.td, wordBreak: "break-word" }}>
                          {val === null || val === undefined || val === ""
                            ? "-"
                            : typeof val === "object"
                            ? JSON.stringify(val)
                            : isImageUrl(val) ? (
                              <a href={val} target="_blank" rel="noreferrer" style={{ color: "#38bdf8" }}>
                                เปิดดูรูปภาพ <ExternalLink size={12} />
                              </a>
                            )
                            : String(val)}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>

            <div style={{ padding: "14px 20px", background: "#1e293b", display: "flex", justifyContent: "flex-end", gap: "8px", flexWrap: "wrap" }}>
              <button type="button" disabled={updatingId === selectedShop.shop_id} onClick={() => handleUpdateStatus(selectedShop.shop_id, "APPROVED")} style={styles.btnPrimary}>
                <CheckCircle2 size={14} /> อนุมัติเปิดร้าน
              </button>
              <button type="button" disabled={updatingId === selectedShop.shop_id} onClick={() => handleUpdateStatus(selectedShop.shop_id, "REJECTED")} style={{ ...styles.btnGhost, color: "#fda4af" }}>
                <XCircle size={14} /> ไม่อนุมัติ
              </button>
              <button type="button" disabled={updatingId === selectedShop.shop_id} onClick={() => handleUpdateStatus(selectedShop.shop_id, "SUSPENDED")} style={{ ...styles.btnGhost, color: "#fcd34d" }}>
                <Ban size={14} /> ระงับร้านค้า
              </button>
              <button type="button" onClick={() => setSelectedShop(null)} style={styles.btnGhost}>ปิด</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
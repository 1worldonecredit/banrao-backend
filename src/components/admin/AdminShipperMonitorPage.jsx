import React, { useEffect, useState, useMemo, useCallback } from "react";
import {
  Truck,
  Users,
  Radio,
  PowerOff,
  Clock,
  RefreshCcw,
  MapPin,
  BarChart3,
  Filter,
} from "lucide-react";
import ThaiDatePickerBox from "./ThaiDatePickerBox";
import ShipperDailyStatsSection from "./ShipperDailyStatsSection";
import ShipperFleetMapMonitor from "./ShipperFleetMapMonitor";

const API_BASE = import.meta.env.VITE_API_URL || "https://api.banrao.life";

export default function AdminShipperMonitorPage({ onInspectShipper }) {
  const [loading, setLoading] = useState(true);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [data, setData] = useState({
    summary: {},
    daily_stats: [],
    by_vehicle_type: [],
    locations: [],
    shippers: [],
  });

  const [filterDate, setFilterDate] = useState("");
  const [filterProvince, setFilterProvince] = useState("");
  const [filterAmphoe, setFilterAmphoe] = useState("");
  const [filterVehicleType, setFilterVehicleType] = useState("");
  const [filterOnlineStatus, setFilterOnlineStatus] = useState("");
  const [filterApproval, setFilterApproval] = useState("");

  const loadMonitor = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (filterDate) qs.set("date_ymd", filterDate);
      if (filterProvince) qs.set("province", filterProvince);
      if (filterAmphoe) qs.set("amphoe", filterAmphoe);
      if (filterVehicleType) qs.set("vehicle_type", filterVehicleType);
      if (filterOnlineStatus) qs.set("online_status", filterOnlineStatus);
      if (filterApproval) qs.set("approval_status", filterApproval);

      const res = await fetch(`${API_BASE}/api/admin/shipper/monitor-overview?${qs.toString()}`);
      const json = await res.json();
      if (json.success) {
        setData(json);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [
    filterDate,
    filterProvince,
    filterAmphoe,
    filterVehicleType,
    filterOnlineStatus,
    filterApproval,
  ]);

  useEffect(() => {
    loadMonitor();
  }, [loadMonitor]);

  useEffect(() => {
    if (!autoRefresh) return;
    const t = setInterval(loadMonitor, 15000);
    return () => clearInterval(t);
  }, [autoRefresh, loadMonitor]);

  const provinces = useMemo(() => {
    const set = new Set();
    (data.locations || []).forEach((l) => {
      if (l.province && l.province !== "ไม่ระบุจังหวัด") set.add(l.province);
    });
    return Array.from(set);
  }, [data.locations]);

  const amphoes = useMemo(() => {
    const set = new Set();
    (data.locations || []).forEach((l) => {
      if (!filterProvince || l.province === filterProvince) {
        if (l.amphoe) set.add(l.amphoe);
      }
    });
    return Array.from(set);
  }, [data.locations, filterProvince]);

  const s = data.summary || {};

  const kpiCards = [
    {
      title: "ลงทะเบียนทั้งหมด",
      value: s.total_shippers || 0,
      sub: `สมัครวันนี้: +${s.registered_on_date || 0} คน`,
      bg: "#ffffff",
      border: "#cbd5e1",
      numColor: "#0f172a",
      subColor: "#0369a1",
      icon: <Users size={14} />,
      onClick: () => {
        setFilterOnlineStatus("");
        setFilterApproval("");
      },
    },
    {
      title: "กำลังเปิดรับงาน (Online)",
      value: s.online_now || 0,
      sub: "พร้อมรับออเดอร์ทันที",
      bg: "#ecfdf5",
      border: "#6ee7b7",
      numColor: "#047857",
      subColor: "#047857",
      icon: <Radio size={14} />,
      onClick: () => {
        setFilterApproval("ACTIVE");
        setFilterOnlineStatus("ONLINE");
      },
    },
    {
      title: "ปิดรับงาน (Offline)",
      value: s.offline_now || 0,
      sub: "อนุมัติแล้วแต่พักกะ",
      bg: "#ffffff",
      border: "#cbd5e1",
      numColor: "#1e293b",
      subColor: "#475569",
      icon: <PowerOff size={14} />,
      onClick: () => {
        setFilterApproval("ACTIVE");
        setFilterOnlineStatus("OFFLINE");
      },
    },
    {
      title: "รอตรวจเอกสาร",
      value: s.pending_review || 0,
      sub: "รอ Admin อนุมัติ",
      bg: "#f0f9ff",
      border: "#7dd3fc",
      numColor: "#0369a1",
      subColor: "#0369a1",
      icon: <Clock size={14} />,
      onClick: () => {
        setFilterOnlineStatus("");
        setFilterApproval("PENDING_REVIEW");
      },
    },
    {
      title: "รอชำระค่าสมัคร",
      value: s.waiting_payment || 0,
      sub: "ผ่านตรวจเอกสารแล้ว",
      bg: "#fffbeb",
      border: "#fcd34d",
      numColor: "#b45309",
      subColor: "#b45309",
      icon: <Truck size={14} />,
      onClick: () => {
        setFilterOnlineStatus("");
        setFilterApproval("APPROVED_WAITING_PAYMENT");
      },
    },
  ];

  return (
    <div style={{ maxWidth: 1280, margin: "0 auto", padding: "16px", display: "flex", flexDirection: "column", gap: 16 }}>
      {/* แถบหัวข้อศูนย์มอนิเตอร์ */}
      <div
        style={{
          background: "#0f172a",
          color: "#ffffff",
          borderRadius: 16,
          padding: "16px 20px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 12,
        }}
      >
        <div>
          <div style={{ fontSize: 18, fontWeight: 900, color: "#ffffff", display: "flex", alignItems: "center", gap: 8 }}>
            <MapPin size={20} color="#34d399" />
            ศูนย์มอนิเตอร์ บ้านเรา Shipper (Admin War Room)
          </div>
          <div style={{ fontSize: 12, color: "#e2e8f0", marginTop: 4 }}>
            ติดตามยอดสมัครวันต่อวัน แยกประเภทรถ สถานะเปิด/ปิดรับงาน และพิกัดรถรายจังหวัด/อำเภอ
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <button
            type="button"
            onClick={() => setAutoRefresh((v) => !v)}
            style={{
              padding: "7px 12px",
              borderRadius: 10,
              border: "none",
              fontSize: 12,
              fontWeight: 700,
              cursor: "pointer",
              background: autoRefresh ? "#059669" : "#334155",
              color: "#ffffff",
            }}
          >
            {autoRefresh ? "อัปเดตสดทุก 15 วิ: เปิด" : "อัปเดตสด: ปิด"}
          </button>
          <button
            type="button"
            onClick={loadMonitor}
            style={{
              padding: "7px 12px",
              borderRadius: 10,
              border: "1px solid #475569",
              fontSize: 12,
              fontWeight: 700,
              cursor: "pointer",
              background: "#1e293b",
              color: "#ffffff",
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            <RefreshCcw size={13} /> รีเฟรช
          </button>
        </div>
      </div>

      {/* การ์ดสรุป 5 ช่อง */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
          gap: 12,
        }}
      >
        {kpiCards.map((c) => (
          <div
            key={c.title}
            onClick={c.onClick}
            style={{
              cursor: "pointer",
              background: c.bg,
              border: `1px solid ${c.border}`,
              borderRadius: 14,
              padding: "14px 16px",
              color: "#0f172a",
            }}
          >
            <div style={{ fontSize: 12, fontWeight: 800, color: "#1e293b", display: "flex", alignItems: "center", gap: 6 }}>
              {c.icon} {c.title}
            </div>
            <div style={{ fontSize: 28, fontWeight: 900, color: c.numColor, marginTop: 6, lineHeight: 1.1 }}>
              {c.value}
            </div>
            <div style={{ fontSize: 11, fontWeight: 700, color: c.subColor, marginTop: 6 }}>
              {c.sub}
            </div>
          </div>
        ))}
      </div>

      {/* แถบตัวกรอง พื้นหลังสีขาวทึบ ตัวอักษรสีเข้มชัดเจน */}
      <div
        style={{
          background: "#ffffff",
          border: "1px solid #cbd5e1",
          borderRadius: 14,
          padding: 14,
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
          gap: 10,
          fontSize: 12,
          color: "#0f172a",
        }}
      >
        <div>
          <label
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 4,
              marginBottom: 4,
              fontWeight: 800,
              color: "#0f172a",
              background: "#f1f5f9",
              padding: "2px 8px",
              borderRadius: 6,
            }}
          >
            <Filter size={12} /> วันที่สมัคร (ปฏิทินไทย พ.ศ.)
          </label>
          <ThaiDatePickerBox
            value={filterDate}
            onChange={(ymd) => setFilterDate(ymd)}
            placeholder="เลือกวันที่สมัคร (พ.ศ.)"
          />
        </div>

        <div>
          <label style={{ fontWeight: 800, color: "#0f172a", display: "block", marginBottom: 4 }}>จังหวัด</label>
          <select
            value={filterProvince}
            onChange={(e) => {
              setFilterProvince(e.target.value);
              setFilterAmphoe("");
            }}
            style={{ width: "100%", padding: "8px 10px", borderRadius: 10, border: "1px solid #94a3b8", background: "#ffffff", color: "#0f172a", fontWeight: 700 }}
          >
            <option value="">ทุกจังหวัด</option>
            {provinces.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </div>

        <div>
          <label style={{ fontWeight: 800, color: "#0f172a", display: "block", marginBottom: 4 }}>อำเภอ</label>
          <select
            value={filterAmphoe}
            onChange={(e) => setFilterAmphoe(e.target.value)}
            style={{ width: "100%", padding: "8px 10px", borderRadius: 10, border: "1px solid #94a3b8", background: "#ffffff", color: "#0f172a", fontWeight: 700 }}
          >
            <option value="">ทุกอำเภอ</option>
            {amphoes.map((a) => (
              <option key={a} value={a}>{a}</option>
            ))}
          </select>
        </div>

        <div>
          <label style={{ fontWeight: 800, color: "#0f172a", display: "block", marginBottom: 4 }}>ประเภทรถ</label>
          <select
            value={filterVehicleType}
            onChange={(e) => setFilterVehicleType(e.target.value)}
            style={{ width: "100%", padding: "8px 10px", borderRadius: 10, border: "1px solid #94a3b8", background: "#ffffff", color: "#0f172a", fontWeight: 700 }}
          >
            <option value="">ทุกประเภทรถ</option>
            <option value="MOTORCYCLE">รถจักรยานยนต์</option>
            <option value="SEDAN">รถเก๋ง</option>
            <option value="SUV">รถ SUV</option>
            <option value="VAN_VIP">รถตู้ VIP</option>
            <option value="VAN_10">รถตู้ 10 ที่นั่ง</option>
            <option value="PICKUP">รถกระบะ</option>
            <option value="PICKUP_BOX">รถกระบะตู้ทึบ</option>
            <option value="TRUCK_6W">รถบรรทุก 6 ล้อ</option>
            <option value="TRUCK_10W">รถบรรทุก 10 ล้อ</option>
            <option value="TRAILER">รถเทรลเลอร์</option>
          </select>
        </div>

        <div style={{ display: "flex", alignItems: "flex-end" }}>
          <button
            type="button"
            onClick={() => {
              setFilterDate("");
              setFilterProvince("");
              setFilterAmphoe("");
              setFilterVehicleType("");
              setFilterOnlineStatus("");
              setFilterApproval("");
            }}
            style={{
              width: "100%",
              padding: "9px 12px",
              borderRadius: 10,
              border: "1px solid #cbd5e1",
              background: "#e2e8f0",
              color: "#0f172a",
              fontWeight: 800,
              cursor: "pointer",
            }}
          >
            ล้างตัวกรองทั้งหมด
          </button>
        </div>
      </div>

      {/* โมดูลเสียบ 1: แผนที่มอนิเตอร์รถแยกประเภท + หน้าคนขับ + ชื่อ + เบอร์โทร */}
      <ShipperFleetMapMonitor
        shippers={data.shippers}
        onSelectInspect={onInspectShipper}
      />

      {/* โมดูลเสียบ 2: สถิติรายวัน & สรุปแยกประเภทรถ */}
      <div
        style={{
          background: "#ffffff",
          border: "1px solid #cbd5e1",
          borderRadius: 14,
          padding: 14,
          color: "#0f172a",
        }}
      >
        <div style={{ fontSize: 13, fontWeight: 900, color: "#0f172a", display: "flex", alignItems: "center", gap: 6, marginBottom: 10 }}>
          <BarChart3 size={16} color="#059669" />
          รายงานสรุปยอดรายวันและแยกประเภทรถ
        </div>
        <ShipperDailyStatsSection
          dailyStats={data.daily_stats}
          byVehicleType={data.by_vehicle_type}
          selectedDate={filterDate}
          onSelectDate={setFilterDate}
          selectedVehicleType={filterVehicleType}
          onSelectVehicleType={setFilterVehicleType}
        />
      </div>
    </div>
  );
}
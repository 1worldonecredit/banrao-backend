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

const FALLBACK_VEHICLE_TYPES = [
  { option_code: "MOTORCYCLE", option_label: "รถจักรยานยนต์" },
  { option_code: "SEDAN", option_label: "รถเก๋ง" },
  { option_code: "SUV", option_label: "รถ SUV" },
  { option_code: "VAN_VIP", option_label: "รถตู้ VIP" },
  { option_code: "VAN_10", option_label: "รถตู้ 10 ที่นั่ง" },
  { option_code: "PICKUP", option_label: "รถกระบะ" },
  { option_code: "PICKUP_BOX", option_label: "รถกระบะตู้ทึบ" },
  { option_code: "TRUCK_6W", option_label: "รถบรรทุก 6 ล้อ" },
  { option_code: "TRUCK_10W", option_label: "รถบรรทุก 10 ล้อ" },
  { option_code: "TRAILER", option_label: "รถเทรลเลอร์" },
];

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

  // ข้อมูลพื้นที่มาตรฐานจากตาราง sys_provinces / sys_amphures / sys_tambons
  const [masterProvinces, setMasterProvinces] = useState([]);
  const [masterAmphures, setMasterAmphures] = useState([]);
  const [masterTambons, setMasterTambons] = useState([]);
  const [vehicleTypeOptions, setVehicleTypeOptions] = useState(FALLBACK_VEHICLE_TYPES);

  // รหัสพื้นที่ที่เลือกใน Dropdown
  const [selectedProvinceCode, setSelectedProvinceCode] = useState("");
  const [selectedAmphureCode, setSelectedAmphureCode] = useState("");
  const [selectedTambonId, setSelectedTambonId] = useState("");

  // ค่าตัวกรองที่ส่งไปยัง API
  const [filterDate, setFilterDate] = useState("");
  const [filterProvince, setFilterProvince] = useState("");
  const [filterAmphoe, setFilterAmphoe] = useState("");
  const [filterTambon, setFilterTambon] = useState("");
  const [filterVehicleType, setFilterVehicleType] = useState("");
  const [filterOnlineStatus, setFilterOnlineStatus] = useState("");
  const [filterApproval, setFilterApproval] = useState("");

  // โหลดรายชื่อจังหวัดมาตรฐาน & ประเภทรถจากฐานข้อมูลเมื่อเปิดหน้า
  useEffect(() => {
    fetch(`${API_BASE}/api/sys-provinces`)
      .then((res) => res.json())
      .then((rows) => {
        if (Array.isArray(rows)) {
          setMasterProvinces(
            rows.map((item) => ({
              id: String(item.province_code),
              name_th: item.province_name_th,
            }))
          );
        }
      })
      .catch(() => {});

    fetch(`${API_BASE}/api/shipper/master-options?include_inactive=true`)
      .then((res) => res.json())
      .then((res) => {
        if (res?.success && Array.isArray(res.options)) {
          const vTypes = res.options.filter((o) => o.option_group === "VEHICLE_TYPE");
          if (vTypes.length > 0) {
            setVehicleTypeOptions(vTypes);
          }
        }
      })
      .catch(() => {});
  }, []);

  // โหลดอำเภอจากตาราง sys_amphures เมื่อเลือกจังหวัด
  useEffect(() => {
    setSelectedAmphureCode("");
    setFilterAmphoe("");
    setSelectedTambonId("");
    setFilterTambon("");
    setMasterTambons([]);

    if (!selectedProvinceCode) {
      setMasterAmphures([]);
      return;
    }

    let cancelled = false;
    fetch(`${API_BASE}/api/sys-amphures/${encodeURIComponent(selectedProvinceCode)}`)
      .then((res) => res.json())
      .then((rows) => {
        if (!cancelled && Array.isArray(rows)) {
          setMasterAmphures(
            rows.map((item) => ({
              id: String(item.amphure_code),
              name_th: item.amphure_name_th,
            }))
          );
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [selectedProvinceCode]);

  // โหลดตำบลจากตาราง sys_tambons เมื่อเลือกอำเภอ
  useEffect(() => {
    setSelectedTambonId("");
    setFilterTambon("");

    if (!selectedAmphureCode) {
      setMasterTambons([]);
      return;
    }

    let cancelled = false;
    fetch(`${API_BASE}/api/sys-tambons-with-count/${encodeURIComponent(selectedAmphureCode)}`)
      .then((res) => res.json())
      .then((rows) => {
        if (!cancelled && Array.isArray(rows)) {
          setMasterTambons(
            rows.map((t) => ({
              id: String(t.tambon_id),
              name_th: t.tambon_name_th,
            }))
          );
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [selectedAmphureCode]);

  const loadMonitor = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (filterDate) qs.set("date_ymd", filterDate);
      if (filterProvince) qs.set("province", filterProvince);
      if (filterAmphoe) qs.set("amphoe", filterAmphoe);
      if (filterTambon) qs.set("tambon", filterTambon);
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
    filterTambon,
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

  // กรองตำบลเพิ่มเติมฝั่งหน้าเว็บให้แม่นยำ 100%
  const filteredShippers = useMemo(() => {
    const list = data.shippers || [];
    if (!filterTambon && !selectedTambonId) return list;

    const cleanTam = filterTambon.replace(/^(ตำบล|แขวง)/, "").trim().toLowerCase();
    return list.filter((item) => {
      if (selectedTambonId && item.tambon_id && String(item.tambon_id) === String(selectedTambonId)) {
        return true;
      }
      const hay = [item.tambon, item.tambon_name, item.base_address, item.address]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return cleanTam ? hay.includes(cleanTam) : true;
    });
  }, [data.shippers, filterTambon, selectedTambonId]);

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

  const selectBoxStyle = {
    width: "100%",
    padding: "8px 10px",
    borderRadius: 10,
    border: "1px solid #94a3b8",
    background: "#ffffff",
    color: "#0f172a",
    fontWeight: 700,
  };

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
            ติดตามยอดสมัครวันต่อวัน แยกประเภทรถ สถานะเปิด/ปิดรับงาน และพิกัดรถรายจังหวัด/อำเภอ/ตำบล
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
            <RefreshCcw size={13} className={loading ? "animate-spin" : ""} /> รีเฟรช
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

      {/* แถบตัวกรอง พื้นหลังสีขาวทึบ ตัวอักษรสีเข้มชัดเจน (ดึงจังหวัด/อำเภอ/ตำบลจากตารางมาตรฐาน) */}
      <div
        style={{
          background: "#ffffff",
          border: "1px solid #cbd5e1",
          borderRadius: 14,
          padding: 14,
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))",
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
          <label style={{ fontWeight: 800, color: "#0f172a", display: "block", marginBottom: 4 }}>
            จังหวัด
          </label>
          <select
            value={selectedProvinceCode}
            onChange={(e) => {
              const code = e.target.value;
              setSelectedProvinceCode(code);
              const found = masterProvinces.find((p) => String(p.id) === String(code));
              setFilterProvince(found ? found.name_th : "");
            }}
            style={selectBoxStyle}
          >
            <option value="">ทุกจังหวัด ({masterProvinces.length})</option>
            {masterProvinces.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name_th}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label style={{ fontWeight: 800, color: "#0f172a", display: "block", marginBottom: 4 }}>
            อำเภอ / เขต
          </label>
          <select
            value={selectedAmphureCode}
            disabled={!selectedProvinceCode}
            onChange={(e) => {
              const code = e.target.value;
              setSelectedAmphureCode(code);
              const found = masterAmphures.find((a) => String(a.id) === String(code));
              setFilterAmphoe(found ? found.name_th : "");
            }}
            style={{ ...selectBoxStyle, opacity: !selectedProvinceCode ? 0.6 : 1 }}
          >
            <option value="">
              {selectedProvinceCode ? `ทุกอำเภอ (${masterAmphures.length})` : "-- เลือกจังหวัดก่อน --"}
            </option>
            {masterAmphures.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name_th}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label style={{ fontWeight: 800, color: "#0f172a", display: "block", marginBottom: 4 }}>
            ตำบล / แขวง
          </label>
          <select
            value={selectedTambonId}
            disabled={!selectedAmphureCode}
            onChange={(e) => {
              const tid = e.target.value;
              setSelectedTambonId(tid);
              const found = masterTambons.find((t) => String(t.id) === String(tid));
              setFilterTambon(found ? found.name_th : "");
            }}
            style={{ ...selectBoxStyle, opacity: !selectedAmphureCode ? 0.6 : 1 }}
          >
            <option value="">
              {selectedAmphureCode ? `ทุกตำบล (${masterTambons.length})` : "-- เลือกอำเภอก่อน --"}
            </option>
            {masterTambons.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name_th}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label style={{ fontWeight: 800, color: "#0f172a", display: "block", marginBottom: 4 }}>
            ประเภทรถ
          </label>
          <select
            value={filterVehicleType}
            onChange={(e) => setFilterVehicleType(e.target.value)}
            style={selectBoxStyle}
          >
            <option value="">ทุกประเภทรถ</option>
            {vehicleTypeOptions.map((vt) => (
              <option key={vt.option_code} value={vt.option_code}>
                {vt.option_label}
              </option>
            ))}
          </select>
        </div>

        <div style={{ display: "flex", alignItems: "flex-end" }}>
          <button
            type="button"
            onClick={() => {
              setFilterDate("");
              setSelectedProvinceCode("");
              setFilterProvince("");
              setSelectedAmphureCode("");
              setFilterAmphoe("");
              setSelectedTambonId("");
              setFilterTambon("");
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
        shippers={filteredShippers}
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
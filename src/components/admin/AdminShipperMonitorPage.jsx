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
import ThaiDateTimePicker from "../../components/shop/ThaiDateTimePicker";
import ShipperDailyStatsSection from "../../components/admin/ShipperDailyStatsSection";
import ShipperFleetMapMonitor from "../../components/admin/ShipperFleetMapMonitor";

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

  // ตัวกรองพื้นที่ / วันที่แบบไทย / ประเภทรถ / สถานะรับงาน
  const [filterDate, setFilterDate] = useState("");
  const [filterProvince, setFilterProvince] = useState("");
  const [filterAmphoe, setFilterAmphoe] = useState("");
  const [filterVehicleType, setFilterVehicleType] = useState("");
  const [filterOnlineStatus, setFilterOnlineStatus] = useState(""); // '' | 'ONLINE' | 'OFFLINE'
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

  // รีเฟรชอัตโนมัติทุก 15 วินาที สำหรับทีม Admin เฝ้ามอนิเตอร์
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

  return (
    <div className="max-w-7xl mx-auto p-4 space-y-4">
      {/* แถบหัวข้อศูนย์มอนิเตอร์ Admin */}
      <div className="bg-slate-900 text-white rounded-2xl p-4 flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-base font-black flex items-center gap-2">
            <MapPin className="text-emerald-400" size={20} />
            ศูนย์มอนิเตอร์ บ้านเรา Shipper (Admin War Room)
          </h1>
          <p className="text-xs text-slate-300 mt-0.5">
            ติดตามยอดสมัครวันต่อวัน แยกประเภทรถ สถานะเปิด/ปิดรับงาน และพิกัดรถรายจังหวัด/อำเภอ
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setAutoRefresh((v) => !v)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
              autoRefresh ? "bg-emerald-600 text-white" : "bg-slate-700 text-slate-300"
            }`}
          >
            {autoRefresh ? "อัปเดตสดทุก 15 วิ: เปิด" : "อัปเดตสด: ปิด"}
          </button>
          <button
            type="button"
            onClick={loadMonitor}
            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold flex items-center gap-1"
          >
            <RefreshCcw size={13} className={loading ? "animate-spin" : ""} /> รีเฟรช
          </button>
        </div>
      </div>

      {/* การ์ดสรุปตัวเลขภาพรวม */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <div
          onClick={() => {
            setFilterOnlineStatus("");
            setFilterApproval("");
          }}
          className="cursor-pointer bg-white border border-slate-200 rounded-2xl p-3.5 hover:border-slate-400"
        >
          <div className="text-[11px] font-bold text-slate-500 flex items-center gap-1">
            <Users size={13} /> ลงทะเบียนทั้งหมด
          </div>
          <div className="text-2xl font-black text-slate-900 mt-1">{s.total_shippers || 0}</div>
          <div className="text-[11px] text-sky-700 font-bold mt-0.5">
            สมัครวันนี้: +{s.registered_on_date || 0} คน
          </div>
        </div>

        <div
          onClick={() => {
            setFilterApproval("ACTIVE");
            setFilterOnlineStatus("ONLINE");
          }}
          className="cursor-pointer bg-emerald-50 border border-emerald-200 rounded-2xl p-3.5 hover:border-emerald-500"
        >
          <div className="text-[11px] font-bold text-emerald-800 flex items-center gap-1">
            <Radio size={13} /> กำลังเปิดรับงาน (Online)
          </div>
          <div className="text-2xl font-black text-emerald-700 mt-1">{s.online_now || 0}</div>
          <div className="text-[11px] text-emerald-700 mt-0.5">พร้อมรับออเดอร์ทันที</div>
        </div>

        <div
          onClick={() => {
            setFilterApproval("ACTIVE");
            setFilterOnlineStatus("OFFLINE");
          }}
          className="cursor-pointer bg-white border border-slate-200 rounded-2xl p-3.5 hover:border-slate-400"
        >
          <div className="text-[11px] font-bold text-slate-500 flex items-center gap-1">
            <PowerOff size={13} /> ปิดรับงาน (Offline)
          </div>
          <div className="text-2xl font-black text-slate-700 mt-1">{s.offline_now || 0}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">อนุมัติแล้วแต่พักกะ</div>
        </div>

        <div
          onClick={() => {
            setFilterOnlineStatus("");
            setFilterApproval("PENDING_REVIEW");
          }}
          className="cursor-pointer bg-sky-50 border border-sky-200 rounded-2xl p-3.5 hover:border-sky-500"
        >
          <div className="text-[11px] font-bold text-sky-800 flex items-center gap-1">
            <Clock size={13} /> รอตรวจเอกสาร
          </div>
          <div className="text-2xl font-black text-sky-700 mt-1">{s.pending_review || 0}</div>
          <div className="text-[11px] text-sky-700 mt-0.5">รอ Admin อนุมัติ</div>
        </div>

        <div
          onClick={() => {
            setFilterOnlineStatus("");
            setFilterApproval("APPROVED_WAITING_PAYMENT");
          }}
          className="cursor-pointer bg-amber-50 border border-amber-200 rounded-2xl p-3.5 hover:border-amber-500"
        >
          <div className="text-[11px] font-bold text-amber-800 flex items-center gap-1">
            <Truck size={13} /> รอชำระค่าสมัคร
          </div>
          <div className="text-2xl font-black text-amber-700 mt-1">{s.waiting_payment || 0}</div>
          <div className="text-[11px] text-amber-700 mt-0.5">ผ่านตรวจเอกสารแล้ว</div>
        </div>
      </div>

      {/* แถบตัวกรองพื้นที่ (จังหวัด / อำเภอ / วันที่แบบไทย / ประเภทรถ) */}
      <div className="bg-white border border-slate-200 rounded-2xl p-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 text-xs">
        <div>
          <label className="font-bold text-slate-600 flex items-center gap-1 mb-1">
            <Filter size={12} /> วันที่สมัคร (ปฏิทินไทย พ.ศ.)
          </label>
          <ThaiDateTimePicker
            value={filterDate}
            onChange={(val) => setFilterDate(String(val || "").slice(0, 10))}
            placeholder="เลือกวันที่สมัคร (พ.ศ.)"
          />
        </div>

        <div>
          <label className="font-bold text-slate-600 block mb-1">จังหวัด</label>
          <select
            value={filterProvince}
            onChange={(e) => {
              setFilterProvince(e.target.value);
              setFilterAmphoe("");
            }}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 bg-white"
          >
            <option value="">ทุกจังหวัด</option>
            {provinces.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="font-bold text-slate-600 block mb-1">อำเภอ</label>
          <select
            value={filterAmphoe}
            onChange={(e) => setFilterAmphoe(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 bg-white"
          >
            <option value="">ทุกอำเภอ</option>
            {amphoes.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="font-bold text-slate-600 block mb-1">ประเภทรถ</label>
          <select
            value={filterVehicleType}
            onChange={(e) => setFilterVehicleType(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 bg-white"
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

        <div className="flex items-end">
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
            className="w-full py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold"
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
      <div className="pt-1">
        <div className="text-xs font-black text-slate-700 flex items-center gap-1.5 mb-2">
          <BarChart3 size={15} className="text-emerald-600" />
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
import React, { useState, useMemo } from "react";
import {
  MapPin,
  Phone,
  Truck,
  Layers,
  Radio,
  PowerOff,
  ExternalLink,
  Search,
} from "lucide-react";

const VEHICLE_TYPE_TH = {
  MOTORCYCLE: "รถจักรยานยนต์",
  SEDAN: "รถเก๋ง",
  SUV: "รถ SUV",
  VAN_VIP: "รถตู้ VIP",
  VAN_10: "รถตู้ 10 ที่นั่ง",
  PICKUP: "รถกระบะ",
  PICKUP_BOX: "รถกระบะตู้ทึบ",
  TRUCK_6W: "รถบรรทุก 6 ล้อ",
  TRUCK_10W: "รถบรรทุก 10 ล้อ",
  TRAILER: "รถเทรลเลอร์",
};

function formatThaiDateTime(iso) {
  if (!iso) return "-";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleString("th-TH", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function ShipperFleetMapMonitor({ shippers = [], onSelectInspect }) {
  const [selectedId, setSelectedId] = useState(null);
  const [mapType, setMapType] = useState("m");
  const [quickSearch, setQuickSearch] = useState("");
  const [onlyOnline, setOnlyOnline] = useState(false);

  const filteredList = useMemo(() => {
    return shippers.filter((s) => {
      if (onlyOnline && !s.is_online) return false;
      if (quickSearch.trim()) {
        const q = quickSearch.trim().toLowerCase();
        const hit =
          String(s.full_name || "").toLowerCase().includes(q) ||
          String(s.license_plate || "").toLowerCase().includes(q) ||
          String(s.phone || "").includes(q) ||
          String(s.vehicle_brand || "").toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [shippers, onlyOnline, quickSearch]);

  const focusedShipper = useMemo(() => {
    if (filteredList.length === 0) return null;
    return (
      filteredList.find((x) => String(x.shipper_id) === String(selectedId)) ||
      filteredList.find((x) => x.current_lat && x.current_lng) ||
      filteredList[0]
    );
  }, [filteredList, selectedId]);

  const hasCoords = Boolean(focusedShipper?.current_lat && focusedShipper?.current_lng);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* ฝั่งซ้าย: รายการรถและคนขับ (คลิกเพื่อดูตำแหน่งบนแผนที่ทันที) */}
      <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-3.5 space-y-3 flex flex-col max-h-[680px]">
        <div className="flex items-center justify-between gap-2">
          <div className="text-xs font-black text-slate-900">
            รายการรถในพื้นที่ ({filteredList.length} คัน)
          </div>
          <button
            type="button"
            onClick={() => setOnlyOnline((v) => !v)}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 border ${
              onlyOnline
                ? "bg-emerald-600 text-white border-emerald-600"
                : "bg-slate-50 text-slate-700 border-slate-200"
            }`}
          >
            <Radio size={12} /> {onlyOnline ? "เฉพาะเปิดรับงาน" : "แสดงทุกสถานะ"}
          </button>
        </div>

        <div className="relative">
          <Search size={14} className="absolute left-3 top-2.5 text-slate-400" />
          <input
            value={quickSearch}
            onChange={(e) => setQuickSearch(e.target.value)}
            placeholder="ค้นหาชื่อคนขับ, ทะเบียน, ยี่ห้อ, เบอร์โทร..."
            className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-300 text-xs"
          />
        </div>

        <div className="flex-1 overflow-y-auto space-y-2 pr-1">
          {filteredList.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400">
              ไม่พบรายการรถตามเงื่อนไขที่เลือก
            </div>
          ) : (
            filteredList.map((sp) => {
              const active = String(focusedShipper?.shipper_id) === String(sp.shipper_id);
              return (
                <div
                  key={sp.shipper_id}
                  onClick={() => setSelectedId(sp.shipper_id)}
                  className={`p-3 rounded-xl border cursor-pointer transition space-y-2 ${
                    active
                      ? "bg-emerald-50/80 border-emerald-500 ring-1 ring-emerald-500"
                      : "bg-slate-50/70 border-slate-200 hover:bg-white"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2 py-0.5 rounded-md bg-slate-900 text-white text-[10px] font-extrabold">
                      {VEHICLE_TYPE_TH[sp.vehicle_type] || sp.vehicle_type}
                    </span>
                    {sp.is_online ? (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-ping" />
                        เปิดรับงาน
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full bg-slate-200 text-slate-600 text-[10px] font-bold flex items-center gap-1">
                        <PowerOff size={10} /> ปิดรับงาน
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2.5">
                    <img
                      src={sp.avatar_url || "/profile-img.jpg"}
                      alt={sp.full_name}
                      className="w-11 h-11 rounded-full object-cover border border-emerald-400 shrink-0 bg-white"
                    />
                    <div className="min-w-0 flex-1 text-xs">
                      <div className="font-black text-slate-900 truncate">{sp.full_name}</div>
                      <div className="text-[11px] font-bold text-emerald-700 truncate">
                        {sp.vehicle_brand} • ทะเบียน {sp.license_plate} ({sp.license_plate_province || "-"})
                      </div>
                      <div className="text-[11px] text-slate-600 flex items-center gap-2 mt-0.5">
                        <span className="flex items-center gap-1 font-bold">
                          <Phone size={11} className="text-sky-600" /> {sp.phone || "-"}
                        </span>
                        {sp.amphoe_name && <span>• อ.{sp.amphoe_name}</span>}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* ฝั่งขวา: แผนที่มอนิเตอร์ + การ์ดข้อมูลคนขับและรถแบบเต็ม */}
      <div className="lg:col-span-7 bg-slate-900 text-white rounded-2xl p-4 space-y-3 flex flex-col">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="text-xs font-black text-emerald-400 flex items-center gap-1.5">
            <MapPin size={16} /> แผนที่มอนิเตอร์พิกัดรถแบบเรียลไทม์ (สำหรับทีม Admin)
          </div>
          <button
            type="button"
            onClick={() => setMapType((m) => (m === "m" ? "k" : "m"))}
            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold flex items-center gap-1"
          >
            <Layers size={13} /> {mapType === "m" ? "สลับเป็นดาวเทียม" : "สลับเป็นแผนที่ถนน"}
          </button>
        </div>

        {focusedShipper ? (
          <>
            {/* การ์ดแสดงหน้าคนขับ ชื่อ เบอร์โทร ประเภทรถ ยี่ห้อ ทะเบียน */}
            <div className="bg-slate-800/90 border border-slate-700 rounded-2xl p-3.5 flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-3">
                <img
                  src={focusedShipper.avatar_url || "/profile-img.jpg"}
                  alt={focusedShipper.full_name}
                  className="w-14 h-14 rounded-2xl object-cover border-2 border-emerald-400 bg-white"
                />
                <div className="space-y-0.5 text-xs">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-black text-sm text-white">{focusedShipper.full_name}</span>
                    <span className="px-2 py-0.5 rounded-md bg-emerald-600 text-white text-[10px] font-extrabold">
                      {VEHICLE_TYPE_TH[focusedShipper.vehicle_type] || focusedShipper.vehicle_type}
                    </span>
                  </div>
                  <div className="text-emerald-300 font-bold flex items-center gap-1.5">
                    <Truck size={13} />
                    ยี่ห้อ {focusedShipper.vehicle_brand} • ทะเบียน {focusedShipper.license_plate} ({focusedShipper.license_plate_province})
                  </div>
                  <div className="text-slate-300 flex items-center gap-3 text-[11px]">
                    <a
                      href={`tel:${focusedShipper.phone}`}
                      className="text-sky-300 hover:underline font-bold flex items-center gap-1"
                    >
                      <Phone size={12} /> {focusedShipper.phone || "-"}
                    </a>
                    <span>• สมัครเมื่อ: {formatThaiDateTime(focusedShipper.created_at)}</span>
                  </div>
                </div>
              </div>

              {onSelectInspect && (
                <button
                  type="button"
                  onClick={() => onSelectInspect(focusedShipper)}
                  className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold flex items-center gap-1"
                >
                  ตรวจเอกสาร / จัดการ <ExternalLink size={12} />
                </button>
              )}
            </div>

            {/* พื้นที่แผนที่ */}
            {hasCoords ? (
              <div className="flex-1 min-h-[420px] rounded-xl overflow-hidden border border-slate-700">
                <iframe
                  title="admin-shipper-monitor-map"
                  className="w-full h-full min-h-[420px]"
                  src={`https://maps.google.com/maps?q=${focusedShipper.current_lat},${focusedShipper.current_lng}&t=${mapType}&z=16&output=embed`}
                />
              </div>
            ) : (
              <div className="flex-1 min-h-[360px] rounded-xl border border-dashed border-slate-700 flex flex-col items-center justify-center text-xs text-slate-400 gap-2">
                <MapPin size={28} className="text-slate-500" />
                <div>รถคันนี้ยังไม่มีพิกัด GPS ในระบบ</div>
              </div>
            )}
          </>
        ) : (
          <div className="flex-1 min-h-[400px] flex items-center justify-center text-xs text-slate-400">
            เลือกคันรถทางด้านซ้ายเพื่อมอนิเตอร์บนแผนที่
          </div>
        )}
      </div>
    </div>
  );
}
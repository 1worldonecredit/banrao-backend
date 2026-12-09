import React, { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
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
  const navigate = useNavigate();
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

  const handleOpenManage = (e) => {
    e.stopPropagation();
    try {
      if (focusedShipper) {
        sessionStorage.setItem("inspect_shipper_id", String(focusedShipper.shipper_id || ""));
        sessionStorage.setItem("inspect_shipper_code", String(focusedShipper.shipper_code || ""));
      }
    } catch {
      // ignore
    }
    if (typeof onSelectInspect === "function") {
      onSelectInspect(focusedShipper);
    }
    navigate("/shipper-manage");
  };

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))",
        gap: 14,
      }}
    >
      {/* ฝั่งซ้าย: รายการรถและคนขับ */}
      <div
        style={{
          background: "#ffffff",
          color: "#0f172a",
          border: "1px solid #cbd5e1",
          borderRadius: 14,
          padding: 14,
          display: "flex",
          flexDirection: "column",
          gap: 10,
          maxHeight: 660,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
          <div style={{ fontSize: 13, fontWeight: 900, color: "#0f172a" }}>
            รายการรถในพื้นที่ ({filteredList.length} คัน)
          </div>
          <button
            type="button"
            onClick={() => setOnlyOnline((v) => !v)}
            style={{
              padding: "5px 10px",
              borderRadius: 8,
              border: onlyOnline ? "none" : "1px solid #cbd5e1",
              background: onlyOnline ? "#059669" : "#f1f5f9",
              color: onlyOnline ? "#ffffff" : "#0f172a",
              fontSize: 11,
              fontWeight: 800,
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: 4,
            }}
          >
            <Radio size={12} /> {onlyOnline ? "เฉพาะเปิดรับงาน" : "แสดงทุกสถานะ"}
          </button>
        </div>

        <div style={{ position: "relative" }}>
          <Search size={14} color="#64748b" style={{ position: "absolute", left: 10, top: 10 }} />
          <input
            value={quickSearch}
            onChange={(e) => setQuickSearch(e.target.value)}
            placeholder="ค้นหาชื่อคนขับ, ทะเบียน, ยี่ห้อ, เบอร์โทร..."
            style={{
              width: "100%",
              padding: "8px 10px 8px 30px",
              borderRadius: 10,
              border: "1px solid #94a3b8",
              background: "#ffffff",
              color: "#0f172a",
              fontSize: 12,
              fontWeight: 700,
            }}
          />
        </div>

        <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: 8 }}>
          {filteredList.length === 0 ? (
            <div
              style={{
                padding: "36px 12px",
                textAlign: "center",
                fontSize: 12,
                fontWeight: 700,
                color: "#475569",
                background: "#f8fafc",
                borderRadius: 10,
              }}
            >
              ไม่พบรายการรถตามเงื่อนไขที่เลือก
            </div>
          ) : (
            filteredList.map((sp) => {
              const active = String(focusedShipper?.shipper_id) === String(sp.shipper_id);
              return (
                <div
                  key={sp.shipper_id}
                  onClick={() => setSelectedId(sp.shipper_id)}
                  style={{
                    padding: 12,
                    borderRadius: 12,
                    border: active ? "2px solid #059669" : "1px solid #cbd5e1",
                    background: active ? "#ecfdf5" : "#f8fafc",
                    color: "#0f172a",
                    cursor: "pointer",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      marginBottom: 6,
                    }}
                  >
                    <span
                      style={{
                        padding: "2px 8px",
                        borderRadius: 6,
                        background: "#0f172a",
                        color: "#ffffff",
                        fontSize: 10,
                        fontWeight: 800,
                      }}
                    >
                      {VEHICLE_TYPE_TH[sp.vehicle_type] || sp.vehicle_type}
                    </span>
                    {sp.is_online ? (
                      <span
                        style={{
                          padding: "2px 8px",
                          borderRadius: 999,
                          background: "#d1fae5",
                          color: "#065f46",
                          fontSize: 10,
                          fontWeight: 900,
                        }}
                      >
                        เปิดรับงาน
                      </span>
                    ) : (
                      <span
                        style={{
                          padding: "2px 8px",
                          borderRadius: 999,
                          background: "#e2e8f0",
                          color: "#334155",
                          fontSize: 10,
                          fontWeight: 800,
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 3,
                        }}
                      >
                        <PowerOff size={10} /> ปิดรับงาน
                      </span>
                    )}
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <img
                      src={sp.avatar_url || "/profile-img.jpg"}
                      alt={sp.full_name}
                      style={{
                        width: 44,
                        height: 44,
                        borderRadius: "50%",
                        objectFit: "cover",
                        border: "2px solid #10b981",
                        background: "#ffffff",
                      }}
                    />
                    <div style={{ fontSize: 12, color: "#0f172a" }}>
                      <div style={{ fontWeight: 900 }}>{sp.full_name}</div>
                      <div style={{ fontSize: 11, fontWeight: 800, color: "#047857" }}>
                        {sp.vehicle_brand} • ทะเบียน {sp.license_plate} ({sp.license_plate_province || "-"})
                      </div>
                      <div
                        style={{
                          fontSize: 11,
                          color: "#334155",
                          fontWeight: 700,
                          display: "flex",
                          alignItems: "center",
                          gap: 6,
                          marginTop: 2,
                        }}
                      >
                        <span style={{ display: "inline-flex", alignItems: "center", gap: 3, color: "#0369a1" }}>
                          <Phone size={11} /> {sp.phone || "-"}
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
      <div
        style={{
          background: "#0f172a",
          color: "#ffffff",
          borderRadius: 14,
          padding: 14,
          display: "flex",
          flexDirection: "column",
          gap: 10,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 8,
          }}
        >
          <div
            style={{
              fontSize: 13,
              fontWeight: 900,
              color: "#34d399",
              display: "flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            <MapPin size={16} /> แผนที่มอนิเตอร์พิกัดรถแบบเรียลไทม์ (สำหรับทีม Admin)
          </div>
          <button
            type="button"
            onClick={() => setMapType((m) => (m === "m" ? "k" : "m"))}
            style={{
              padding: "6px 10px",
              borderRadius: 10,
              border: "1px solid #475569",
              background: "#1e293b",
              color: "#ffffff",
              fontSize: 11,
              fontWeight: 700,
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: 4,
            }}
          >
            <Layers size={13} /> {mapType === "m" ? "สลับเป็นดาวเทียม" : "สลับเป็นแผนที่ถนน"}
          </button>
        </div>

        {focusedShipper ? (
          <>
            <div
              style={{
                background: "#1e293b",
                border: "1px solid #334155",
                borderRadius: 12,
                padding: 12,
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: 10,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <img
                  src={focusedShipper.avatar_url || "/profile-img.jpg"}
                  alt={focusedShipper.full_name}
                  style={{
                    width: 52,
                    height: 52,
                    borderRadius: 12,
                    objectFit: "cover",
                    border: "2px solid #34d399",
                    background: "#ffffff",
                  }}
                />
                <div style={{ fontSize: 12, color: "#ffffff" }}>
                  <div style={{ fontWeight: 900, fontSize: 13 }}>
                    {focusedShipper.full_name}{" "}
                    <span
                      style={{
                        padding: "2px 6px",
                        borderRadius: 6,
                        background: "#059669",
                        color: "#ffffff",
                        fontSize: 10,
                      }}
                    >
                      {VEHICLE_TYPE_TH[focusedShipper.vehicle_type] || focusedShipper.vehicle_type}
                    </span>
                  </div>
                  <div
                    style={{
                      color: "#6ee7b7",
                      fontWeight: 800,
                      display: "flex",
                      alignItems: "center",
                      gap: 4,
                      marginTop: 2,
                    }}
                  >
                    <Truck size={13} />
                    ยี่ห้อ {focusedShipper.vehicle_brand} • ทะเบียน {focusedShipper.license_plate} ({focusedShipper.license_plate_province})
                  </div>
                  <div style={{ color: "#e2e8f0", fontSize: 11, marginTop: 2 }}>
                    โทร:{" "}
                    <a
                      href={`tel:${focusedShipper.phone}`}
                      style={{ color: "#7dd3fc", fontWeight: 800, textDecoration: "none" }}
                    >
                      {focusedShipper.phone || "-"}
                    </a>{" "}
                    • สมัครเมื่อ: {formatThaiDateTime(focusedShipper.created_at)}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={handleOpenManage}
                style={{
                  position: "relative",
                  zIndex: 5,
                  padding: "8px 12px",
                  borderRadius: 10,
                  border: "none",
                  background: "#059669",
                  color: "#ffffff",
                  fontSize: 12,
                  fontWeight: 800,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4,
                }}
              >
                ตรวจเอกสาร / จัดการ <ExternalLink size={12} />
              </button>
            </div>

            {hasCoords ? (
              <div style={{ borderRadius: 12, overflow: "hidden", border: "1px solid #334155", minHeight: 380 }}>
                <iframe
                  title="admin-shipper-monitor-map"
                  style={{ width: "100%", height: 380, border: 0 }}
                  src={`https://maps.google.com/maps?q=${focusedShipper.current_lat},${focusedShipper.current_lng}&t=${mapType}&z=16&output=embed`}
                />
              </div>
            ) : (
              <div
                style={{
                  minHeight: 340,
                  borderRadius: 12,
                  border: "1px dashed #475569",
                  background: "#1e293b",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 12,
                  color: "#e2e8f0",
                  gap: 6,
                }}
              >
                <MapPin size={26} color="#94a3b8" />
                <div>รถคันนี้ยังไม่มีพิกัด GPS ในระบบ</div>
              </div>
            )}
          </>
        ) : (
          <div
            style={{
              minHeight: 360,
              borderRadius: 12,
              background: "#1e293b",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 12,
              color: "#e2e8f0",
              fontWeight: 700,
            }}
          >
            เลือกคันรถทางด้านซ้ายเพื่อมอนิเตอร์บนแผนที่
          </div>
        )}
      </div>
    </div>
  );
}
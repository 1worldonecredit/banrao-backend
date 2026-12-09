import React from "react";
import { Calendar, Truck, Radio, PowerOff } from "lucide-react";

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

function toThaiDateLabel(ymd) {
  if (!ymd) return "-";
  const d = new Date(`${ymd}T00:00:00+07:00`);
  if (Number.isNaN(d.getTime())) return ymd;
  return d.toLocaleDateString("th-TH", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export default function ShipperDailyStatsSection({
  dailyStats = [],
  byVehicleType = [],
  selectedDate,
  onSelectDate,
  selectedVehicleType,
  onSelectVehicleType,
}) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 14 }}>
      {/* ตารางยอดลงทะเบียนวันต่อวัน */}
      <div style={{ background: "#ffffff", border: "1px solid #cbd5e1", borderRadius: 12, padding: 14, color: "#0f172a" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
          <div style={{ fontSize: 12, fontWeight: 900, color: "#0f172a", display: "flex", alignItems: "center", gap: 6 }}>
            <Calendar size={15} color="#059669" />
            สถิติผู้ลงทะเบียนรายวัน (14 วันล่าสุด • พ.ศ.)
          </div>
          {selectedDate && (
            <button
              type="button"
              onClick={() => onSelectDate("")}
              style={{ background: "transparent", border: "none", color: "#dc2626", fontSize: 11, fontWeight: 800, cursor: "pointer" }}
            >
              ล้างตัวกรองวันที่
            </button>
          )}
        </div>

        <div style={{ overflowX: "auto", maxHeight: 260 }}>
          <table style={{ width: "100%", fontSize: 12, borderCollapse: "collapse", color: "#0f172a" }}>
            <thead>
              <tr style={{ background: "#f1f5f9", color: "#0f172a", borderBottom: "1px solid #cbd5e1" }}>
                <th style={{ padding: "8px 10px", textAlign: "left", fontWeight: 800 }}>วันที่ (พ.ศ.)</th>
                <th style={{ padding: "8px 10px", textAlign: "right", fontWeight: 800 }}>สมัครใหม่ (คน)</th>
                <th style={{ padding: "8px 10px", textAlign: "right", fontWeight: 800 }}>อนุมัติเปิดรับงาน</th>
              </tr>
            </thead>
            <tbody>
              {dailyStats.length === 0 ? (
                <tr>
                  <td colSpan={3} style={{ padding: 20, textAlign: "center", color: "#475569", fontWeight: 700 }}>
                    ยังไม่มีข้อมูลการสมัครในช่วง 14 วันนี้
                  </td>
                </tr>
              ) : (
                dailyStats.map((row) => {
                  const isPicked = selectedDate === row.reg_date;
                  return (
                    <tr
                      key={row.reg_date}
                      onClick={() => onSelectDate(isPicked ? "" : row.reg_date)}
                      style={{
                        cursor: "pointer",
                        background: isPicked ? "#ecfdf5" : "#ffffff",
                        borderBottom: "1px solid #e2e8f0",
                        fontWeight: isPicked ? 900 : 700,
                      }}
                    >
                      <td style={{ padding: "8px 10px", color: "#0f172a" }}>{toThaiDateLabel(row.reg_date)}</td>
                      <td style={{ padding: "8px 10px", textAlign: "right", color: "#0369a1" }}>{row.total_count}</td>
                      <td style={{ padding: "8px 10px", textAlign: "right", color: "#047857" }}>{row.approved_count}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ตารางแยกตามประเภทรถ + สถานะเปิด/ปิดรับงาน */}
      <div style={{ background: "#ffffff", border: "1px solid #cbd5e1", borderRadius: 12, padding: 14, color: "#0f172a" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
          <div style={{ fontSize: 12, fontWeight: 900, color: "#0f172a", display: "flex", alignItems: "center", gap: 6 }}>
            <Truck size={15} color="#059669" />
            สรุปแยกตามประเภทรถ & สถานะรับงาน
          </div>
          {selectedVehicleType && (
            <button
              type="button"
              onClick={() => onSelectVehicleType("")}
              style={{ background: "transparent", border: "none", color: "#dc2626", fontSize: 11, fontWeight: 800, cursor: "pointer" }}
            >
              แสดงทุกประเภท
            </button>
          )}
        </div>

        <div style={{ overflowX: "auto", maxHeight: 260 }}>
          <table style={{ width: "100%", fontSize: 12, borderCollapse: "collapse", color: "#0f172a" }}>
            <thead>
              <tr style={{ background: "#f1f5f9", color: "#0f172a", borderBottom: "1px solid #cbd5e1" }}>
                <th style={{ padding: "8px 10px", textAlign: "left", fontWeight: 800 }}>ประเภทรถ</th>
                <th style={{ padding: "8px 10px", textAlign: "right", fontWeight: 800 }}>ทั้งหมด</th>
                <th style={{ padding: "8px 10px", textAlign: "right", fontWeight: 800, color: "#047857" }}>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                    <Radio size={11} /> เปิดรับงาน
                  </span>
                </th>
                <th style={{ padding: "8px 10px", textAlign: "right", fontWeight: 800, color: "#334155" }}>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                    <PowerOff size={11} /> ปิดรับงาน
                  </span>
                </th>
              </tr>
            </thead>
            <tbody>
              {byVehicleType.length === 0 ? (
                <tr>
                  <td colSpan={4} style={{ padding: 20, textAlign: "center", color: "#475569", fontWeight: 700 }}>
                    ยังไม่มีข้อมูลรถในระบบ
                  </td>
                </tr>
              ) : (
                byVehicleType.map((v) => {
                  const isPicked = selectedVehicleType === v.vehicle_type;
                  return (
                    <tr
                      key={v.vehicle_type}
                      onClick={() => onSelectVehicleType(isPicked ? "" : v.vehicle_type)}
                      style={{
                        cursor: "pointer",
                        background: isPicked ? "#ecfdf5" : "#ffffff",
                        borderBottom: "1px solid #e2e8f0",
                        fontWeight: isPicked ? 900 : 700,
                      }}
                    >
                      <td style={{ padding: "8px 10px", color: "#0f172a" }}>
                        {VEHICLE_TYPE_TH[v.vehicle_type] || v.vehicle_type}
                      </td>
                      <td style={{ padding: "8px 10px", textAlign: "right", color: "#0f172a" }}>{v.total_count}</td>
                      <td style={{ padding: "8px 10px", textAlign: "right", color: "#047857" }}>{v.online_count}</td>
                      <td style={{ padding: "8px 10px", textAlign: "right", color: "#334155" }}>{v.offline_count}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
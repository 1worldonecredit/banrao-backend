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
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {/* ตารางยอดลงทะเบียนวันต่อวัน (คลิกวันที่เพื่อกรองรายชื่อวันนั้นทันที) */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-black text-slate-900 flex items-center gap-1.5">
            <Calendar size={15} className="text-emerald-600" />
            สถิติผู้ลงทะเบียนรายวัน (14 วันล่าสุด • พ.ศ.)
          </h3>
          {selectedDate && (
            <button
              type="button"
              onClick={() => onSelectDate("")}
              className="text-[11px] font-bold text-rose-600 hover:underline"
            >
              ล้างตัวกรองวันที่
            </button>
          )}
        </div>

        <div className="overflow-x-auto max-h-64">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-600 font-bold border-b">
              <tr>
                <th className="py-2 px-2.5">วันที่ (พ.ศ.)</th>
                <th className="py-2 px-2.5 text-right">สมัครใหม่ (คน)</th>
                <th className="py-2 px-2.5 text-right">อนุมัติเปิดรับงาน</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {dailyStats.length === 0 ? (
                <tr>
                  <td colSpan={3} className="py-6 text-center text-slate-400">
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
                      className={`cursor-pointer transition ${
                        isPicked ? "bg-emerald-50 font-black" : "hover:bg-slate-50"
                      }`}
                    >
                      <td className="py-2 px-2.5 text-slate-800">{toThaiDateLabel(row.reg_date)}</td>
                      <td className="py-2 px-2.5 text-right font-extrabold text-sky-700">
                        {row.total_count}
                      </td>
                      <td className="py-2 px-2.5 text-right font-extrabold text-emerald-700">
                        {row.approved_count}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ตารางแยกตามประเภทรถ + สถานะเปิด/ปิดรับงาน */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-black text-slate-900 flex items-center gap-1.5">
            <Truck size={15} className="text-emerald-600" />
            สรุปแยกตามประเภทรถ & สถานะรับงาน
          </h3>
          {selectedVehicleType && (
            <button
              type="button"
              onClick={() => onSelectVehicleType("")}
              className="text-[11px] font-bold text-rose-600 hover:underline"
            >
              แสดงทุกประเภท
            </button>
          )}
        </div>

        <div className="overflow-x-auto max-h-64">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-600 font-bold border-b">
              <tr>
                <th className="py-2 px-2.5">ประเภทรถ</th>
                <th className="py-2 px-2.5 text-right">ทั้งหมด</th>
                <th className="py-2 px-2.5 text-right text-emerald-700">
                  <span className="inline-flex items-center gap-1">
                    <Radio size={11} /> เปิดรับงาน
                  </span>
                </th>
                <th className="py-2 px-2.5 text-right text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <PowerOff size={11} /> ปิดรับงาน
                  </span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {byVehicleType.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-6 text-center text-slate-400">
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
                      className={`cursor-pointer transition ${
                        isPicked ? "bg-emerald-50 font-black" : "hover:bg-slate-50"
                      }`}
                    >
                      <td className="py-2 px-2.5 text-slate-800">
                        {VEHICLE_TYPE_TH[v.vehicle_type] || v.vehicle_type}
                      </td>
                      <td className="py-2 px-2.5 text-right font-bold">{v.total_count}</td>
                      <td className="py-2 px-2.5 text-right font-extrabold text-emerald-700">
                        {v.online_count}
                      </td>
                      <td className="py-2 px-2.5 text-right font-bold text-slate-500">
                        {v.offline_count}
                      </td>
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
import React, { useState, useMemo } from "react";
import { Calendar, ChevronLeft, ChevronRight, X } from "lucide-react";

const THAI_MONTHS = [
  "มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน",
  "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม",
];

const THAI_DAYS_SHORT = ["อา", "จ", "อ", "พ", "พฤ", "ศ", "ส"];

function formatThaiFull(ymd) {
  if (!ymd) return "";
  const [y, m, d] = String(ymd).split("-").map(Number);
  if (!y || !m || !d) return ymd;
  const beYear = y + 543;
  return `${d} ${THAI_MONTHS[m - 1] || ""} ${beYear}`;
}

export default function ThaiDatePickerBox({
  value = "",
  onChange,
  placeholder = "เลือกวันที่ (พ.ศ.)",
}) {
  const [open, setOpen] = useState(false);

  const initialDate = useMemo(() => {
    if (value) {
      const [y, m] = String(value).split("-").map(Number);
      if (y && m) return new Date(y, m - 1, 1);
    }
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  }, [value]);

  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth()); // 0-11

  const daysMatrix = useMemo(() => {
    const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay(); // 0=Sun
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < firstDayOfMonth; i += 1) {
      cells.push(null);
    }
    for (let day = 1; day <= daysInMonth; day += 1) {
      const mm = String(viewMonth + 1).padStart(2, "0");
      const dd = String(day).padStart(2, "0");
      cells.push({
        day,
        ymd: `${viewYear}-${mm}-${dd}`,
      });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleSelectYmd = (ymd) => {
    onChange?.(ymd);
    setOpen(false);
  };

  const handleToday = () => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    setViewYear(y);
    setViewMonth(now.getMonth());
    handleSelectYmd(`${y}-${m}-${d}`);
  };

  return (
    <div style={{ position: "relative", width: "100%" }}>
      <div
        onClick={() => setOpen((o) => !o)}
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
          padding: "8px 10px",
          borderRadius: 10,
          border: "1px solid #94a3b8",
          background: "#ffffff",
          color: "#0f172a",
          cursor: "pointer",
          fontSize: 12,
          fontWeight: 700,
          minHeight: 36,
        }}
      >
        <span style={{ display: "inline-flex", alignItems: "center", gap: 6, color: value ? "#0f172a" : "#475569" }}>
          <Calendar size={14} color="#059669" />
          {value ? formatThaiFull(value) : placeholder}
        </span>
        {value && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onChange?.("");
            }}
            style={{
              background: "#f1f5f9",
              border: "none",
              borderRadius: 6,
              padding: 2,
              color: "#334155",
              cursor: "pointer",
              display: "inline-flex",
            }}
            title="ล้างวันที่"
          >
            <X size={13} />
          </button>
        )}
      </div>

      {open && (
        <div
          style={{
            position: "absolute",
            top: "100%",
            left: 0,
            marginTop: 6,
            zIndex: 999,
            width: 280,
            background: "#ffffff",
            color: "#0f172a",
            border: "1px solid #cbd5e1",
            borderRadius: 14,
            boxShadow: "0 12px 28px rgba(15, 23, 42, 0.24)",
            padding: 12,
          }}
        >
          {/* หัวปฏิทินไทย พ.ศ. */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: 10,
            }}
          >
            <button
              type="button"
              onClick={handlePrevMonth}
              style={{
                padding: 6,
                borderRadius: 8,
                border: "1px solid #cbd5e1",
                background: "#f8fafc",
                color: "#0f172a",
                cursor: "pointer",
              }}
            >
              <ChevronLeft size={14} />
            </button>
            <div style={{ fontSize: 13, fontWeight: 900, color: "#0f172a" }}>
              {THAI_MONTHS[viewMonth]} พ.ศ. {viewYear + 543}
            </div>
            <button
              type="button"
              onClick={handleNextMonth}
              style={{
                padding: 6,
                borderRadius: 8,
                border: "1px solid #cbd5e1",
                background: "#f8fafc",
                color: "#0f172a",
                cursor: "pointer",
              }}
            >
              <ChevronRight size={14} />
            </button>
          </div>

          {/* ชื่อวัน อา-ส */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 2, marginBottom: 4 }}>
            {THAI_DAYS_SHORT.map((d) => (
              <div
                key={d}
                style={{
                  textAlign: "center",
                  fontSize: 11,
                  fontWeight: 800,
                  color: d === "อา" ? "#dc2626" : "#475569",
                  padding: "4px 0",
                }}
              >
                {d}
              </div>
            ))}
          </div>

          {/* ตารางวันที่ */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 3 }}>
            {daysMatrix.map((cell, idx) => {
              if (!cell) return <div key={`empty-${idx}`} />;
              const isSelected = cell.ymd === value;
              return (
                <button
                  key={cell.ymd}
                  type="button"
                  onClick={() => handleSelectYmd(cell.ymd)}
                  style={{
                    height: 32,
                    borderRadius: 8,
                    border: isSelected ? "none" : "1px solid transparent",
                    background: isSelected ? "#059669" : "#f8fafc",
                    color: isSelected ? "#ffffff" : "#0f172a",
                    fontSize: 12,
                    fontWeight: isSelected ? 900 : 700,
                    cursor: "pointer",
                  }}
                >
                  {cell.day}
                </button>
              );
            })}
          </div>

          {/* ปุ่มด้านล่าง */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              marginTop: 10,
              paddingTop: 8,
              borderTop: "1px solid #e2e8f0",
            }}
          >
            <button
              type="button"
              onClick={() => {
                onChange?.("");
                setOpen(false);
              }}
              style={{
                background: "transparent",
                border: "none",
                color: "#dc2626",
                fontSize: 11,
                fontWeight: 800,
                cursor: "pointer",
              }}
            >
              ล้างค่า
            </button>
            <div style={{ display: "flex", gap: 8 }}>
              <button
                type="button"
                onClick={handleToday}
                style={{
                  background: "#ecfdf5",
                  border: "1px solid #a7f3d0",
                  color: "#047857",
                  borderRadius: 8,
                  padding: "4px 10px",
                  fontSize: 11,
                  fontWeight: 800,
                  cursor: "pointer",
                }}
              >
                วันนี้
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                style={{
                  background: "#e2e8f0",
                  border: "none",
                  color: "#0f172a",
                  borderRadius: 8,
                  padding: "4px 10px",
                  fontSize: 11,
                  fontWeight: 800,
                  cursor: "pointer",
                }}
              >
                ปิด
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
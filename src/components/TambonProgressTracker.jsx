import React, { useEffect, useState, useCallback } from "react";
import {
  CheckCircle2,
  Clock,
  ChevronDown,
  ChevronRight,
  RefreshCw,
  ClipboardCheck,
} from "lucide-react";

const API_URL = import.meta.env.VITE_API_URL || "https://api.banrao.life";

export default function TambonProgressTracker({ tambonId, tambonName }) {
  const [villages, setVillages] = useState([]);
  const [stats, setStats] = useState({ total: 0, registered: 0, unregistered: 0 });
  const [loading, setLoading] = useState(false);

  const [expandedId, setExpandedId] = useState(null);
  const [readinessMap, setReadinessMap] = useState({});
  const [loadingReadinessId, setLoadingReadinessId] = useState(null);

  const loadTambonStatus = useCallback(async () => {
    if (!tambonId) {
      setVillages([]);
      setStats({ total: 0, registered: 0, unregistered: 0 });
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/v3/admin/tambon-status/${tambonId}`);
      const data = await res.json().catch(() => ({}));
      if (data.success && Array.isArray(data.data)) {
        setVillages(data.data);
        setStats({
          total: Number(data.total_villages || 0),
          registered: Number(data.registered_count || 0),
          unregistered: Number(data.unregistered_count || 0),
        });
      }
    } catch (err) {
      console.error("Load tambon status error:", err);
    } finally {
      setLoading(false);
    }
  }, [tambonId]);

  useEffect(() => {
    setExpandedId(null);
    loadTambonStatus();
  }, [loadTambonStatus]);

  const handleToggleVillage = async (v) => {
    if (!v.is_registered) return;
    if (expandedId === v.village_id) {
      setExpandedId(null);
      return;
    }
    setExpandedId(v.village_id);

    // ดึงความคืบหน้า 5 ข้อจาก API เดิม (ถ้ายังไม่เคยโหลด)
    if (!readinessMap[v.village_id]) {
      setLoadingReadinessId(v.village_id);
      try {
        const token = localStorage.getItem("token") || localStorage.getItem("admin_token") || "";
        const headers = token ? { Authorization: `Bearer ${token}` } : {};
        const res = await fetch(`${API_URL}/api/villages/${v.village_id}/registration-readiness`, {
          headers,
        });
        const data = await res.json().catch(() => null);
        if (data?.success) {
          setReadinessMap((prev) => ({ ...prev, [v.village_id]: data }));
        } else {
          setReadinessMap((prev) => ({ ...prev, [v.village_id]: { error: true } }));
        }
      } catch {
        setReadinessMap((prev) => ({ ...prev, [v.village_id]: { error: true } }));
      } finally {
        setLoadingReadinessId(null);
      }
    }
  };

  if (!tambonId) return null;

  return (
    <div
      style={{
        marginTop: "24px",
        background: "#ffffff",
        border: "1px solid #e2e8f0",
        borderRadius: "16px",
        padding: "18px 20px",
        boxShadow: "0 4px 16px rgba(15, 23, 42, 0.06)",
        color: "#0f172a",
      }}
    >
      {/* หัวข้อ + สรุปยอดลงทะเบียนของตำบล */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "12px",
          paddingBottom: "14px",
          borderBottom: "1px solid #e2e8f0",
          marginBottom: "14px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <ClipboardCheck size={20} style={{ color: "#059669" }} />
          <div>
            <div style={{ fontSize: "16px", fontWeight: 800, color: "#0f172a" }}>
              ติดตามสถานะการลงทะเบียน {tambonName ? `ต.${tambonName}` : "ประจำตำบล"}
            </div>
            <div style={{ fontSize: "12px", color: "#64748b", marginTop: "2px" }}>
              คลิกที่หมู่บ้านที่ลงทะเบียนแล้ว เพื่อดูความคืบหน้า 5 ข้อ (0–100%)
            </div>
          </div>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px" }}>
          <span
            style={{
              padding: "6px 12px",
              borderRadius: "999px",
              background: "#ecfdf5",
              border: "1px solid #a7f3d0",
              color: "#047857",
              fontSize: "12px",
              fontWeight: 800,
            }}
          >
            ลงทะเบียนแล้ว {stats.registered} / {stats.total} หมู่บ้าน
          </span>
          <span
            style={{
              padding: "6px 12px",
              borderRadius: "999px",
              background: "#f8fafc",
              border: "1px solid #cbd5e1",
              color: "#475569",
              fontSize: "12px",
              fontWeight: 700,
            }}
          >
            ยังไม่ลงทะเบียน {stats.unregistered} หมู่บ้าน
          </span>
          <button
            type="button"
            onClick={loadTambonStatus}
            title="รีเฟรช"
            style={{
              padding: "7px 9px",
              borderRadius: "8px",
              background: "#f1f5f9",
              border: "1px solid #cbd5e1",
              color: "#334155",
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
            }}
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
          </button>
        </div>
      </div>

      {/* รายการหมู่บ้านในตำบล */}
      {loading ? (
        <div style={{ padding: "24px", textAlign: "center", color: "#64748b", fontSize: "13px" }}>
          กำลังโหลดสถานะหมู่บ้าน...
        </div>
      ) : villages.length === 0 ? (
        <div style={{ padding: "24px", textAlign: "center", color: "#64748b", fontSize: "13px" }}>
          ยังไม่มีรายชื่อหมู่บ้านในตำบลนี้
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
          {villages.map((v) => {
            const isExpanded = expandedId === v.village_id;
            const readiness = readinessMap[v.village_id];
            const isLoadingR = loadingReadinessId === v.village_id;

            return (
              <div
                key={v.village_id}
                style={{
                  borderRadius: "12px",
                  border: v.is_registered ? "1px solid #a7f3d0" : "1px solid #e2e8f0",
                  background: v.is_registered ? "#f0fdf4" : "#f8fafc",
                  overflow: "hidden",
                }}
              >
                <div
                  onClick={() => handleToggleVillage(v)}
                  style={{
                    padding: "11px 14px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "10px",
                    cursor: v.is_registered ? "pointer" : "default",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    {v.is_registered ? (
                      isExpanded ? (
                        <ChevronDown size={16} style={{ color: "#059669" }} />
                      ) : (
                        <ChevronRight size={16} style={{ color: "#059669" }} />
                      )
                    ) : (
                      <Clock size={15} style={{ color: "#94a3b8" }} />
                    )}
                    <span style={{ fontWeight: 800, fontSize: "14px", color: "#0f172a" }}>
                      {v.village_no ? `หมู่ ${v.village_no} ` : ""}
                      {v.village_name}
                    </span>
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    {v.is_registered ? (
                      <>
                        {readiness && !readiness.error && (
                          <span
                            style={{
                              padding: "3px 9px",
                              borderRadius: "999px",
                              background:
                                Number(readiness.completion_percent) >= 100
                                  ? "#059669"
                                  : "#f59e0b",
                              color: "#ffffff",
                              fontSize: "11px",
                              fontWeight: 800,
                            }}
                          >
                            {readiness.completed_steps}/{readiness.total_steps} ข้อ (
                            {readiness.completion_percent}%)
                          </span>
                        )}
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "4px",
                            padding: "3px 10px",
                            borderRadius: "999px",
                            background: "#d1fae5",
                            color: "#065f46",
                            fontSize: "11px",
                            fontWeight: 800,
                          }}
                        >
                          <CheckCircle2 size={12} /> ลงทะเบียนแล้ว
                        </span>
                      </>
                    ) : (
                      <span
                        style={{
                          padding: "3px 10px",
                          borderRadius: "999px",
                          background: "#e2e8f0",
                          color: "#64748b",
                          fontSize: "11px",
                          fontWeight: 700,
                        }}
                      >
                        ยังไม่ลงทะเบียน
                      </span>
                    )}
                  </div>
                </div>

                {/* กล่องความคืบหน้า 5 ข้อ (เหมือนหน้าบ้านเป๊ะ) */}
                {isExpanded && (
                  <div
                    style={{
                      padding: "12px 14px 14px",
                      background: "#ffffff",
                      borderTop: "1px solid #d1fae5",
                    }}
                  >
                    {isLoadingR ? (
                      <div style={{ fontSize: "12px", color: "#64748b" }}>
                        กำลังดึงสถานะความคืบหน้า 5 ข้อ...
                      </div>
                    ) : readiness?.error ? (
                      <div style={{ fontSize: "12px", color: "#dc2626" }}>
                        ไม่สามารถดึงข้อมูลความคืบหน้าได้
                      </div>
                    ) : readiness ? (
                      <>
                        <div style={{ fontSize: "12px", color: "#475569", marginBottom: "10px" }}>
                          ความคืบหน้าข้อมูลหมู่บ้าน:{" "}
                          <strong style={{ color: "#059669" }}>
                            {readiness.completed_steps}/{readiness.total_steps} ข้อ (
                            {readiness.completion_percent}%)
                          </strong>
                        </div>
                        <div
                          style={{
                            display: "grid",
                            gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                            gap: "8px",
                          }}
                        >
                          {(readiness.checklist || []).map((item) => (
                            <div
                              key={item.key || item.step}
                              style={{
                                padding: "10px",
                                borderRadius: "10px",
                                border: item.completed
                                  ? "1px solid #a7f3d0"
                                  : "1px solid #fde68a",
                                background: item.completed ? "#ecfdf5" : "#fffbeb",
                                fontSize: "12px",
                              }}
                            >
                              <div
                                style={{
                                  display: "flex",
                                  justifyContent: "space-between",
                                  fontWeight: 800,
                                  marginBottom: "4px",
                                }}
                              >
                                <span>ข้อ {item.step}</span>
                                <span
                                  style={{
                                    fontSize: "10px",
                                    padding: "1px 7px",
                                    borderRadius: "999px",
                                    background: item.completed ? "#d1fae5" : "#fef3c7",
                                    color: item.completed ? "#065f46" : "#92400e",
                                  }}
                                >
                                  {item.completed ? "ครบแล้ว" : "ยังไม่ครบ"}
                                </span>
                              </div>
                              <div style={{ fontWeight: 700, color: "#1e293b" }}>{item.label}</div>
                              {item.detail && (
                                <div style={{ fontSize: "11px", color: "#64748b", marginTop: "3px" }}>
                                  {item.detail}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </>
                    ) : null}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
import React, { useEffect, useState, useCallback } from "react";
import {
  CheckCircle2,
  Clock,
  ChevronDown,
  ChevronRight,
  RefreshCw,
  ClipboardCheck,
  MapPin,
} from "lucide-react";

const API_URL = import.meta.env.VITE_API_URL || "https://api.banrao.life";

export default function TambonProgressTracker() {
  const [provinces, setProvinces] = useState([]);
  const [amphures, setAmphures] = useState([]);
  const [tambons, setTambons] = useState([]);

  const [selectedProvince, setSelectedProvince] = useState("");
  const [selectedAmphure, setSelectedAmphure] = useState("");
  const [selectedTambon, setSelectedTambon] = useState("");

  const [villages, setVillages] = useState([]);
  const [stats, setStats] = useState({ total: 0, registered: 0, unregistered: 0 });
  const [loading, setLoading] = useState(false);

  const [expandedId, setExpandedId] = useState(null);
  const [readinessMap, setReadinessMap] = useState({});
  const [loadingReadinessId, setLoadingReadinessId] = useState(null);

  // โหลดจังหวัดที่มีข้อมูลหมู่บ้าน
  useEffect(() => {
    fetch(`${API_URL}/api/v3/admin/areas/provinces`)
      .then((r) => r.json())
      .then((d) => {
        if (d.success && Array.isArray(d.data)) {
          setProvinces(d.data);
          // เลือกเพชรบูรณ์ให้อัตโนมัติถ้ามี (หรือจังหวัดแรก)
          const phet = d.data.find((p) => p.province_name_th === "เพชรบูรณ์") || d.data[0];
          if (phet) setSelectedProvince(String(phet.province_id));
        }
      })
      .catch(() => {});
  }, []);

  // โหลดอำเภอเมื่อเปลี่ยนจังหวัด
  useEffect(() => {
    setAmphures([]);
    setSelectedAmphure("");
    setTambons([]);
    setSelectedTambon("");
    if (!selectedProvince) return;

    fetch(`${API_URL}/api/v3/admin/areas/amphures/${selectedProvince}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.success && Array.isArray(d.data)) {
          setAmphures(d.data);
          if (d.data.length > 0) setSelectedAmphure(String(d.data[0].amphure_id));
        }
      })
      .catch(() => {});
  }, [selectedProvince]);

  // โหลดตำบลเมื่อเปลี่ยนอำเภอ
  useEffect(() => {
    setTambons([]);
    setSelectedTambon("");
    if (!selectedAmphure) return;

    fetch(`${API_URL}/api/v3/admin/areas/tambons/${selectedAmphure}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.success && Array.isArray(d.data)) {
          setTambons(d.data);
          if (d.data.length > 0) setSelectedTambon(String(d.data[0].tambon_id));
        }
      })
      .catch(() => {});
  }, [selectedAmphure]);

  // โหลดสถานะหมู่บ้านในตำบลที่เลือก
  const loadTambonStatus = useCallback(async () => {
    if (!selectedTambon) {
      setVillages([]);
      setStats({ total: 0, registered: 0, unregistered: 0 });
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/v3/admin/tambon-status/${selectedTambon}`);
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
  }, [selectedTambon]);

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

  return (
    <div
      style={{
        marginTop: "28px",
        background: "rgba(15, 23, 42, 0.94)",
        border: "1px solid rgba(251, 191, 36, 0.4)",
        borderRadius: "16px",
        padding: "18px 20px",
        boxShadow: "0 12px 30px rgba(0,0,0,0.45)",
        color: "#f8fafc",
      }}
    >
      {/* หัวข้อ + สรุปยอดลงทะเบียน */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "12px",
          paddingBottom: "14px",
          borderBottom: "1px solid rgba(148, 163, 184, 0.25)",
          marginBottom: "14px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <ClipboardCheck size={20} style={{ color: "#34d399" }} />
          <div>
            <div style={{ fontSize: "17px", fontWeight: 800, color: "#fbbf24" }}>
              ติดตามสถานะการลงทะเบียน & ความคืบหน้า 5 ข้อ (รายตำบล)
            </div>
            <div style={{ fontSize: "12px", color: "#cbd5e1", marginTop: "2px" }}>
              เลือกจังหวัด / อำเภอ / ตำบล แล้วคลิกที่หมู่บ้านที่ลงทะเบียนแล้วเพื่อดูความคืบหน้า 5 ข้อ (0–100%)
            </div>
          </div>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px" }}>
          <span
            style={{
              padding: "6px 12px",
              borderRadius: "999px",
              background: "rgba(16, 185, 129, 0.2)",
              border: "1px solid #34d399",
              color: "#6ee7b7",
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
              background: "rgba(51, 65, 85, 0.75)",
              border: "1px solid #64748b",
              color: "#cbd5e1",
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
              background: "rgba(30, 41, 59, 0.9)",
              border: "1px solid rgba(148, 163, 184, 0.4)",
              color: "#f8fafc",
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
            }}
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
          </button>
        </div>
      </div>

      {/* ตัวเลือก จังหวัด -> อำเภอ -> ตำบล */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
          gap: "10px",
          marginBottom: "16px",
        }}
      >
        <div>
          <label style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#cbd5e1", marginBottom: "4px" }}>
            <MapPin size={12} style={{ display: "inline", marginRight: "4px", color: "#34d399" }} />
            จังหวัด
          </label>
          <select
            value={selectedProvince}
            onChange={(e) => setSelectedProvince(e.target.value)}
            style={{
              width: "100%",
              padding: "9px 12px",
              borderRadius: "10px",
              background: "#1e293b",
              border: "1px solid #475569",
              color: "#ffffff",
              fontSize: "13px",
              fontWeight: 700,
            }}
          >
            <option value="">-- เลือกจังหวัด --</option>
            {provinces.map((p) => (
              <option key={p.province_id} value={p.province_id}>
                {p.province_name_th}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#cbd5e1", marginBottom: "4px" }}>
            อำเภอ
          </label>
          <select
            value={selectedAmphure}
            onChange={(e) => setSelectedAmphure(e.target.value)}
            disabled={!selectedProvince}
            style={{
              width: "100%",
              padding: "9px 12px",
              borderRadius: "10px",
              background: "#1e293b",
              border: "1px solid #475569",
              color: "#ffffff",
              fontSize: "13px",
              fontWeight: 700,
            }}
          >
            <option value="">-- เลือกอำเภอ --</option>
            {amphures.map((a) => (
              <option key={a.amphure_id} value={a.amphure_id}>
                {a.amphure_name_th}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#cbd5e1", marginBottom: "4px" }}>
            ตำบล (แสดงยอดลงทะเบียน / ทั้งหมด)
          </label>
          <select
            value={selectedTambon}
            onChange={(e) => setSelectedTambon(e.target.value)}
            disabled={!selectedAmphure}
            style={{
              width: "100%",
              padding: "9px 12px",
              borderRadius: "10px",
              background: "#1e293b",
              border: "1px solid #475569",
              color: "#fbbf24",
              fontSize: "13px",
              fontWeight: 800,
            }}
          >
            <option value="">-- เลือกตำบล --</option>
            {tambons.map((t) => (
              <option key={t.tambon_id} value={t.tambon_id}>
                ต.{t.tambon_name_th} (ลงทะเบียน {t.registered_villages}/{t.total_villages} หมู่บ้าน)
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* รายการหมู่บ้านในตำบล */}
      {!selectedTambon ? (
        <div style={{ padding: "24px", textAlign: "center", color: "#94a3b8", fontSize: "13px" }}>
          กรุณาเลือกตำบลเพื่อดูสถานะการลงทะเบียนของแต่ละหมู่บ้าน
        </div>
      ) : loading ? (
        <div style={{ padding: "24px", textAlign: "center", color: "#94a3b8", fontSize: "13px" }}>
          กำลังโหลดสถานะหมู่บ้าน...
        </div>
      ) : villages.length === 0 ? (
        <div style={{ padding: "24px", textAlign: "center", color: "#94a3b8", fontSize: "13px" }}>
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
                  border: v.is_registered
                    ? "1px solid rgba(52, 211, 153, 0.55)"
                    : "1px solid rgba(148, 163, 184, 0.22)",
                  background: v.is_registered ? "rgba(6, 78, 59, 0.35)" : "rgba(30, 41, 59, 0.55)",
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
                        <ChevronDown size={16} style={{ color: "#34d399" }} />
                      ) : (
                        <ChevronRight size={16} style={{ color: "#34d399" }} />
                      )
                    ) : (
                      <Clock size={15} style={{ color: "#64748b" }} />
                    )}
                    <span
                      style={{
                        fontWeight: 800,
                        fontSize: "14px",
                        color: v.is_registered ? "#ffffff" : "#94a3b8",
                      }}
                    >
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
                                  ? "#10b981"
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
                            background: "rgba(16, 185, 129, 0.25)",
                            border: "1px solid #34d399",
                            color: "#6ee7b7",
                            fontSize: "11px",
                            fontWeight: 800,
                          }}
                        >
                          <CheckCircle2 size={12} /> ลงทะเบียนแล้ว (คลิกดู 5 ข้อ)
                        </span>
                      </>
                    ) : (
                      <span
                        style={{
                          padding: "3px 10px",
                          borderRadius: "999px",
                          background: "rgba(51, 65, 85, 0.7)",
                          color: "#94a3b8",
                          fontSize: "11px",
                          fontWeight: 700,
                        }}
                      >
                        ยังไม่ลงทะเบียน
                      </span>
                    )}
                  </div>
                </div>

                {/* กล่องความคืบหน้า 5 ข้อ */}
                {isExpanded && (
                  <div
                    style={{
                      padding: "12px 14px 14px",
                      background: "rgba(2, 6, 23, 0.72)",
                      borderTop: "1px solid rgba(52, 211, 153, 0.3)",
                    }}
                  >
                    {isLoadingR ? (
                      <div style={{ fontSize: "12px", color: "#94a3b8" }}>
                        กำลังดึงสถานะความคืบหน้า 5 ข้อ...
                      </div>
                    ) : readiness?.error ? (
                      <div style={{ fontSize: "12px", color: "#f87171" }}>
                        ไม่สามารถดึงข้อมูลความคืบหน้าได้
                      </div>
                    ) : readiness ? (
                      <>
                        <div style={{ fontSize: "12px", color: "#cbd5e1", marginBottom: "10px" }}>
                          ความคืบหน้าข้อมูลหมู่บ้าน:{" "}
                          <strong style={{ color: "#34d399" }}>
                            {readiness.completed_steps}/{readiness.total_steps} ข้อ (
                            {readiness.completion_percent}%)
                          </strong>
                        </div>
                        <div
                          style={{
                            display: "grid",
                            gridTemplateColumns: "repeat(auto-fit, minmax(185px, 1fr))",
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
                                  ? "1px solid rgba(52, 211, 153, 0.5)"
                                  : "1px solid rgba(251, 191, 36, 0.45)",
                                background: item.completed
                                  ? "rgba(6, 78, 59, 0.45)"
                                  : "rgba(120, 53, 15, 0.3)",
                                fontSize: "12px",
                              }}
                            >
                              <div
                                style={{
                                  display: "flex",
                                  justifyContent: "space-between",
                                  fontWeight: 800,
                                  marginBottom: "4px",
                                  color: "#f8fafc",
                                }}
                              >
                                <span>ข้อ {item.step}</span>
                                <span
                                  style={{
                                    fontSize: "10px",
                                    padding: "1px 7px",
                                    borderRadius: "999px",
                                    background: item.completed ? "#059669" : "#d97706",
                                    color: "#ffffff",
                                  }}
                                >
                                  {item.completed ? "ครบแล้ว" : "ยังไม่ครบ"}
                                </span>
                              </div>
                              <div style={{ fontWeight: 700, color: "#ffffff" }}>{item.label}</div>
                              {item.detail && (
                                <div style={{ fontSize: "11px", color: "#cbd5e1", marginTop: "3px" }}>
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
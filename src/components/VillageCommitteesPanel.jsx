import React, { useEffect, useState, useCallback } from "react";
import {
  Search,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  MapPin,
  Building2,
  Users,
  RefreshCw,
} from "lucide-react";

const API_URL = import.meta.env.VITE_API_URL || "https://api.banrao.life";

export default function VillageCommitteesPanel() {
  const [villages, setVillages] = useState([]);
  const [totalRegistered, setTotalRegistered] = useState(0);
  const [totalAll, setTotalAll] = useState(0);
  const [totalMatched, setTotalMatched] = useState(0);
  const [onlyRegistered, setOnlyRegistered] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);

  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedVillageId, setExpandedVillageId] = useState(null);

  const loadVillages = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (searchQuery.trim()) qs.set("q", searchQuery.trim());
      qs.set("only_registered", String(onlyRegistered));
      qs.set("page", String(page));
      qs.set("limit", "20");

      const res = await fetch(`${API_URL}/api/v3/admin/villages-committees?${qs.toString()}`);
      const data = await res.json().catch(() => ({}));
      if (data.success && Array.isArray(data.data)) {
        setVillages(data.data);
        setTotalRegistered(Number(data.total_registered_villages || 0));
        setTotalAll(Number(data.total_all_villages || 0));
        setTotalMatched(Number(data.total_matched || 0));
        setTotalPages(Number(data.total_pages || 1));
      }
    } catch (err) {
      console.error("Load villages error:", err);
    } finally {
      setLoading(false);
    }
  }, [searchQuery, onlyRegistered, page]);

  useEffect(() => {
    loadVillages();
  }, [loadVillages]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    setSearchQuery(searchInput.trim());
  };

  const formatAddress = (v) => {
    const parts = [];
    if (v.moo) parts.push(`หมู่ ${v.moo}`);
    if (v.subdistrict) parts.push(`ต.${v.subdistrict}`);
    if (v.district) parts.push(`อ.${v.district}`);
    if (v.province) parts.push(`จ.${v.province}`);
    return parts.length > 0 ? parts.join(" ") : "ยังไม่ระบุพื้นที่";
  };

  return (
    <div style={{ marginTop: "28px" }}>
      {/* หัวข้อส่วนตรวจสอบรายหมู่บ้าน */}
      <div
        style={{
          marginBottom: "14px",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "12px",
        }}
      >
        <div>
          <div style={{ fontSize: "17px", fontWeight: 800, color: "#fbbf24" }}>
            ตรวจสอบคณะกรรมการรายหมู่บ้าน
          </div>
          <div style={{ fontSize: "12px", color: "#cbd5e1", marginTop: "2px" }}>
            คลิกที่แถวหมู่บ้านเพื่อดูว่าหมู่บ้านนั้นมีคณะกรรมการอะไรบ้าง (แบ่งหน้าทีละ 20 หมู่บ้าน)
          </div>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px" }}>
          <button
            type="button"
            onClick={() => {
              setOnlyRegistered(true);
              setPage(1);
            }}
            style={{
              padding: "8px 13px",
              borderRadius: "10px",
              background: onlyRegistered ? "rgba(6, 78, 59, 0.92)" : "rgba(15, 23, 42, 0.85)",
              border: onlyRegistered ? "1.5px solid #34d399" : "1px solid rgba(148, 163, 184, 0.35)",
              color: onlyRegistered ? "#6ee7b7" : "#cbd5e1",
              fontSize: "12px",
              fontWeight: 800,
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            <Building2 size={14} /> ลงทะเบียนแล้ว ({totalRegistered.toLocaleString()})
          </button>

          <button
            type="button"
            onClick={() => {
              setOnlyRegistered(false);
              setPage(1);
            }}
            style={{
              padding: "8px 13px",
              borderRadius: "10px",
              background: !onlyRegistered ? "rgba(30, 58, 138, 0.92)" : "rgba(15, 23, 42, 0.85)",
              border: !onlyRegistered ? "1.5px solid #60a5fa" : "1px solid rgba(148, 163, 184, 0.35)",
              color: !onlyRegistered ? "#bfdbfe" : "#cbd5e1",
              fontSize: "12px",
              fontWeight: 800,
              cursor: "pointer",
            }}
          >
            ทั้งหมดในระบบ ({totalAll.toLocaleString()})
          </button>

          <button
            type="button"
            onClick={loadVillages}
            title="รีเฟรชรายชื่อหมู่บ้าน"
            style={{
              padding: "8px 10px",
              borderRadius: "10px",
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

      {/* ช่องค้นหารายหมู่บ้าน (ต./อ./จ.) */}
      <form
        onSubmit={handleSearchSubmit}
        style={{ display: "flex", gap: "8px", maxWidth: "520px", marginBottom: "14px" }}
      >
        <div style={{ position: "relative", flex: 1 }}>
          <Search
            size={16}
            style={{
              position: "absolute",
              left: "13px",
              top: "50%",
              transform: "translateY(-50%)",
              color: "#94a3b8",
            }}
          />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="ค้นหาหมู่บ้าน, ตำบล, อำเภอ, จังหวัด..."
            style={{
              width: "100%",
              padding: "10px 12px 10px 38px",
              borderRadius: "12px",
              background: "rgba(15, 23, 42, 0.92)",
              border: "1px solid rgba(148, 163, 184, 0.45)",
              color: "#ffffff",
              fontSize: "13px",
              outline: "none",
            }}
          />
        </div>
        <button
          type="submit"
          style={{
            padding: "10px 16px",
            borderRadius: "12px",
            background: "#2563eb",
            border: "none",
            color: "#ffffff",
            fontSize: "13px",
            fontWeight: 700,
            cursor: "pointer",
            whiteSpace: "nowrap",
          }}
        >
          ค้นหา
        </button>
        {searchQuery && (
          <button
            type="button"
            onClick={() => {
              setSearchInput("");
              setSearchQuery("");
              setPage(1);
            }}
            style={{
              padding: "10px 12px",
              borderRadius: "12px",
              background: "rgba(51, 65, 85, 0.9)",
              border: "1px solid #64748b",
              color: "#e2e8f0",
              fontSize: "12px",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            ล้าง
          </button>
        )}
      </form>

      {/* ตารางรายหมู่บ้าน */}
      <div
        style={{
          background: "rgba(15, 23, 42, 0.94)",
          border: "1px solid rgba(148, 163, 184, 0.35)",
          borderRadius: "16px",
          overflowX: "auto",
          boxShadow: "0 12px 30px rgba(0,0,0,0.45)",
        }}
      >
        <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: "14px" }}>
          <thead>
            <tr
              style={{
                background: "rgba(30, 41, 59, 0.98)",
                borderBottom: "1px solid rgba(251, 191, 36, 0.4)",
              }}
            >
              <th style={{ padding: "14px 16px", width: "44px", color: "#fbbf24", fontWeight: 800 }}></th>
              <th style={{ padding: "14px 16px", color: "#fbbf24", fontWeight: 800 }}>หมู่บ้าน</th>
              <th style={{ padding: "14px 16px", color: "#fbbf24", fontWeight: 800 }}>
                พื้นที่ (หมู่ / ตำบล / อำเภอ / จังหวัด)
              </th>
              <th style={{ padding: "14px 16px", textAlign: "right", color: "#fbbf24", fontWeight: 800 }}>
                คณะกรรมการที่เปิดใช้
              </th>
            </tr>
          </thead>
          <tbody>
            {villages.length === 0 ? (
              <tr>
                <td colSpan={4} style={{ padding: "30px 16px", textAlign: "center", color: "#94a3b8" }}>
                  {loading ? "กำลังโหลดข้อมูลหมู่บ้าน..." : "ไม่พบหมู่บ้านที่ตรงกับคำค้นหา"}
                </td>
              </tr>
            ) : (
              villages.map((v) => {
                const isExpanded = expandedVillageId === v.village_id;
                const commList = Array.isArray(v.committees) ? v.committees : [];

                return (
                  <React.Fragment key={v.village_id}>
                    <tr
                      onClick={() => setExpandedVillageId(isExpanded ? null : v.village_id)}
                      style={{
                        borderBottom: "1px solid rgba(148, 163, 184, 0.18)",
                        background: isExpanded ? "rgba(30, 41, 59, 0.85)" : "transparent",
                        cursor: "pointer",
                      }}
                    >
                      <td style={{ padding: "13px 16px", color: "#fbbf24" }}>
                        {isExpanded ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                      </td>
                      <td style={{ padding: "13px 16px", fontWeight: 800, color: "#ffffff" }}>
                        {v.village_name || "(ไม่ระบุชื่อหมู่บ้าน)"}
                      </td>
                      <td style={{ padding: "13px 16px", color: "#e2e8f0", fontSize: "13px" }}>
                        <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                          <MapPin size={14} style={{ color: "#34d399", flexShrink: 0 }} />
                          {formatAddress(v)}
                        </span>
                      </td>
                      <td style={{ padding: "13px 16px", textAlign: "right" }}>
                        <span
                          style={{
                            padding: "4px 11px",
                            borderRadius: "999px",
                            background:
                              v.committee_count > 0
                                ? "rgba(16, 185, 129, 0.2)"
                                : "rgba(100, 116, 139, 0.25)",
                            border:
                              v.committee_count > 0 ? "1px solid #34d399" : "1px solid #64748b",
                            color: v.committee_count > 0 ? "#6ee7b7" : "#cbd5e1",
                            fontSize: "12px",
                            fontWeight: 800,
                          }}
                        >
                          {v.committee_count} ผัง
                        </span>
                      </td>
                    </tr>

                    {isExpanded && (
                      <tr
                        style={{
                          background: "rgba(2, 6, 23, 0.72)",
                          borderBottom: "1px solid rgba(251, 191, 36, 0.25)",
                        }}
                      >
                        <td colSpan={4} style={{ padding: "14px 24px 18px 54px" }}>
                          <div style={{ fontSize: "12px", fontWeight: 800, color: "#fbbf24", marginBottom: "8px" }}>
                            คณะกรรมการใน {v.village_name} ({formatAddress(v)})
                          </div>
                          {commList.length === 0 ? (
                            <div style={{ fontSize: "13px", color: "#94a3b8" }}>
                              ยังไม่มีผังคณะกรรมการในหมู่บ้านนี้
                            </div>
                          ) : (
                            <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                              {commList.map((comm) => (
                                <div
                                  key={comm.committee_id}
                                  style={{
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: "8px",
                                    padding: "7px 12px",
                                    borderRadius: "10px",
                                    background: "rgba(30, 41, 59, 0.9)",
                                    border: "1px solid rgba(148, 163, 184, 0.3)",
                                    fontSize: "13px",
                                  }}
                                >
                                  <span style={{ fontWeight: 800, color: "#ffffff" }}>
                                    {comm.committee_name}
                                  </span>
                                  <span
                                    style={{
                                      padding: "2px 6px",
                                      borderRadius: "6px",
                                      background: "rgba(16, 185, 129, 0.18)",
                                      color: "#6ee7b7",
                                      fontFamily: "monospace",
                                      fontSize: "11px",
                                      fontWeight: 700,
                                    }}
                                  >
                                    {comm.committee_type_code || "CUSTOM"}
                                  </span>
                                  <span
                                    style={{
                                      display: "inline-flex",
                                      alignItems: "center",
                                      gap: "4px",
                                      fontSize: "12px",
                                      color: comm.active_count > 0 ? "#93c5fd" : "#94a3b8",
                                      fontWeight: 700,
                                    }}
                                  >
                                    <Users size={12} /> {comm.active_count} คน
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* แถบเปลี่ยนหน้า */}
      <div
        style={{
          marginTop: "14px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: "10px",
          fontSize: "13px",
          color: "#cbd5e1",
        }}
      >
        <div>
          แสดงหน้า <strong style={{ color: "#fbbf24" }}>{page}</strong> จาก{" "}
          <strong style={{ color: "#fbbf24" }}>{totalPages}</strong> (พบ {totalMatched.toLocaleString()} หมู่บ้าน)
        </div>
        <div style={{ display: "flex", gap: "8px" }}>
          <button
            type="button"
            disabled={page <= 1 || loading}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            style={{
              padding: "8px 14px",
              borderRadius: "10px",
              background: page <= 1 ? "rgba(30, 41, 59, 0.4)" : "rgba(30, 41, 59, 0.95)",
              border: "1px solid rgba(148, 163, 184, 0.4)",
              color: page <= 1 ? "#64748b" : "#ffffff",
              cursor: page <= 1 ? "not-allowed" : "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: "4px",
              fontWeight: 700,
            }}
          >
            <ChevronLeft size={15} /> ก่อนหน้า
          </button>
          <button
            type="button"
            disabled={page >= totalPages || loading}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            style={{
              padding: "8px 14px",
              borderRadius: "10px",
              background: page >= totalPages ? "rgba(30, 41, 59, 0.4)" : "rgba(30, 41, 59, 0.95)",
              border: "1px solid rgba(148, 163, 184, 0.4)",
              color: page >= totalPages ? "#64748b" : "#ffffff",
              cursor: page >= totalPages ? "not-allowed" : "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: "4px",
              fontWeight: 700,
            }}
          >
            ถัดไป <ChevronRight size={15} />
          </button>
        </div>
      </div>
    </div>
  );
}
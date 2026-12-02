import React, { useEffect, useState, useCallback } from "react";
import {
  Plus,
  Pencil,
  Trash2,
  Search,
  RefreshCw,
  FolderTree,
  X,
  Check,
  ChevronDown,
  ChevronRight,
  MapPin,
  Building2,
  Users,
  ChevronLeft,
} from "lucide-react";

const API_URL = import.meta.env.VITE_API_URL || "https://api.banrao.life";

export default function CommitteeTabsAdmin() {
  const [villages, setVillages] = useState([]);
  const [totalRegistered, setTotalRegistered] = useState(0);
  const [totalMatched, setTotalMatched] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);

  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedVillageId, setExpandedVillageId] = useState(null);
  const [feedback, setFeedback] = useState(null);

  // ฟอร์มสร้างผังใหม่
  const [showCreate, setShowCreate] = useState(false);
  const [scope, setScope] = useState("ALL"); // 'ALL' | 'VILLAGE'
  const [villageId, setVillageId] = useState("");
  const [selectedVillageLabel, setSelectedVillageLabel] = useState("");
  const [committeeName, setCommitteeName] = useState("");
  const [committeeTypeCode, setCommitteeTypeCode] = useState("CUSTOM");
  const [description, setDescription] = useState("");
  const [savingCreate, setSavingCreate] = useState(false);

  // ฟอร์มแก้ไขผัง
  const [editingRow, setEditingRow] = useState(null);
  const [editName, setEditName] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editTypeCode, setEditTypeCode] = useState("CUSTOM");
  const [savingEdit, setSavingEdit] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (searchQuery.trim()) qs.set("q", searchQuery.trim());
      qs.set("page", String(page));
      qs.set("limit", "20");

      const res = await fetch(`${API_URL}/api/v3/admin/villages-committees?${qs.toString()}`);
      const data = await res.json().catch(() => ({}));
      if (data.success && Array.isArray(data.data)) {
        setVillages(data.data);
        setTotalRegistered(Number(data.total_registered_villages || 0));
        setTotalMatched(Number(data.total_matched || 0));
        setTotalPages(Number(data.total_pages || 1));
      } else {
        setFeedback({ type: "error", text: data.message || "โหลดข้อมูลไม่สำเร็จ" });
      }
    } catch (err) {
      setFeedback({ type: "error", text: err.message });
    } finally {
      setLoading(false);
    }
  }, [searchQuery, page]);

  useEffect(() => {
    loadData();
  }, [loadData]);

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
    return parts.length > 0 ? parts.join(" ") : "ยังไม่ระบุตำบล/อำเภอ/จังหวัด";
  };

  const openCreateForAll = () => {
    setScope("ALL");
    setVillageId("");
    setSelectedVillageLabel("");
    setCommitteeName("");
    setCommitteeTypeCode("CUSTOM");
    setDescription("");
    setShowCreate(true);
  };

  const openCreateForVillage = (v) => {
    setScope("VILLAGE");
    setVillageId(v.village_id);
    setSelectedVillageLabel(`${v.village_name} (${formatAddress(v)})`);
    setCommitteeName("");
    setCommitteeTypeCode("CUSTOM");
    setDescription("");
    setShowCreate(true);
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!committeeName.trim()) return;
    setSavingCreate(true);
    setFeedback(null);
    try {
      const url =
        scope === "VILLAGE"
          ? `${API_URL}/api/v3/committees`
          : `${API_URL}/api/v3/admin/committees/bulk`;
      const body =
        scope === "VILLAGE"
          ? {
              village_id: villageId.trim(),
              committee_name: committeeName.trim(),
              description: description.trim(),
              committee_type_code: committeeTypeCode.trim() || "CUSTOM",
            }
          : {
              scope: "ALL",
              committee_name: committeeName.trim(),
              description: description.trim(),
              committee_type_code: committeeTypeCode.trim() || "CUSTOM",
            };

      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        setFeedback({ type: "error", text: data.message || "สร้างผังไม่สำเร็จ" });
        return;
      }

      setFeedback({ type: "success", text: data.message || "สร้างผังสำเร็จ" });
      setShowCreate(false);
      await loadData();
    } catch (err) {
      setFeedback({ type: "error", text: err.message });
    } finally {
      setSavingCreate(false);
    }
  };

  const openEdit = (comm, village) => {
    setEditingRow({ ...comm, village_name: village.village_name });
    setEditName(comm.committee_name || "");
    setEditDesc(comm.description || "");
    setEditTypeCode(comm.committee_type_code || "CUSTOM");
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingRow || !editName.trim()) return;
    setSavingEdit(true);
    setFeedback(null);
    try {
      const res = await fetch(`${API_URL}/api/v3/committees/${editingRow.committee_id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          village_id: editingRow.village_id,
          committee_name: editName.trim(),
          description: editDesc.trim(),
          committee_type_code: editTypeCode.trim() || "CUSTOM",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        setFeedback({ type: "error", text: data.message || "แก้ไขผังไม่สำเร็จ" });
        return;
      }
      setFeedback({ type: "success", text: data.message || "แก้ไขข้อมูลผังสำเร็จ" });
      setEditingRow(null);
      await loadData();
    } catch (err) {
      setFeedback({ type: "error", text: err.message });
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDelete = async (comm, village) => {
    const ok = window.confirm(
      `ยืนยันลบ/ยุบผัง "${comm.committee_name}" ของ "${village.village_name}"?\nระบบจะถอดตำแหน่งในผังและปรับสิทธิ์ผู้ใช้งานอัตโนมัติ`
    );
    if (!ok) return;
    setFeedback(null);
    try {
      const qs = comm.village_id ? `?village_id=${encodeURIComponent(comm.village_id)}` : "";
      const res = await fetch(`${API_URL}/api/v3/committees/${comm.committee_id}${qs}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        setFeedback({ type: "error", text: data.message || "ลบผังไม่สำเร็จ" });
        return;
      }
      setFeedback({ type: "success", text: data.message || "ลบผังเรียบร้อยแล้ว" });
      await loadData();
    } catch (err) {
      setFeedback({ type: "error", text: err.message });
    }
  };

  return (
    <div
      style={{
        padding: "20px",
        maxWidth: "1240px",
        margin: "0 auto",
        color: "#f8fafc",
        fontFamily: "'Prompt', sans-serif",
      }}
    >
      {/* แถบหัวข้อหลัก (ใช้ div แทน h1 เพื่อไม่ให้โดน CSS สีขาวจาก AdminLayout ทับ) */}
      <div
        style={{
          background: "linear-gradient(135deg, rgba(15, 23, 42, 0.96), rgba(6, 78, 59, 0.92))",
          border: "1px solid rgba(251, 191, 36, 0.45)",
          borderRadius: "18px",
          padding: "18px 22px",
          marginBottom: "16px",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "12px",
          boxShadow: "0 10px 28px rgba(0,0,0,0.45)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <div
            style={{
              width: "44px",
              height: "44px",
              borderRadius: "12px",
              background: "rgba(16, 185, 129, 0.2)",
              border: "1px solid rgba(52, 211, 153, 0.5)",
              color: "#6ee7b7",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            <FolderTree size={22} />
          </div>
          <div>
            <div style={{ fontSize: "20px", fontWeight: 800, color: "#fbbf24", background: "transparent" }}>
              จัดการประเภทผังคณะทำงาน (Tab หน้าชุมชน)
            </div>
            <div style={{ marginTop: "3px", fontSize: "13px", color: "#e2e8f0" }}>
              ค้นหาตามหมู่บ้าน / ตำบล / อำเภอ / จังหวัด แล้วคลิกที่ชื่อหมู่บ้านเพื่อดูและจัดการผังของหมู่บ้านนั้น
            </div>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <button
            type="button"
            onClick={loadData}
            title="รีเฟรชข้อมูล"
            style={{
              padding: "10px 12px",
              borderRadius: "12px",
              background: "rgba(30, 41, 59, 0.9)",
              border: "1px solid rgba(148, 163, 184, 0.4)",
              color: "#f8fafc",
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
            }}
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          </button>

          <button
            type="button"
            onClick={openCreateForAll}
            style={{
              padding: "10px 18px",
              borderRadius: "12px",
              background: "linear-gradient(135deg, #10b981, #059669)",
              border: "1px solid #6ee7b7",
              color: "#ffffff",
              fontSize: "14px",
              fontWeight: 800,
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              boxShadow: "0 4px 14px rgba(16, 185, 129, 0.4)",
            }}
          >
            <Plus size={17} /> เพิ่มผังใหม่
          </button>
        </div>
      </div>

      {/* แถบสรุปยอดลงทะเบียน + ช่องค้นหา */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "12px",
          marginBottom: "16px",
        }}
      >
        {/* การ์ดสรุปยอด */}
        <div style={{ display: "flex", flexWrap: "wrap", gap: "10px" }}>
          <div
            style={{
              padding: "10px 16px",
              borderRadius: "12px",
              background: "rgba(15, 23, 42, 0.92)",
              border: "1px solid rgba(251, 191, 36, 0.45)",
              display: "flex",
              alignItems: "center",
              gap: "8px",
              fontSize: "13px",
              fontWeight: 700,
            }}
          >
            <Building2 size={16} style={{ color: "#fbbf24" }} />
            <span style={{ color: "#cbd5e1" }}>หมู่บ้านที่ลงทะเบียนแล้ว:</span>
            <span style={{ color: "#fbbf24", fontSize: "15px", fontWeight: 800 }}>
              {totalRegistered.toLocaleString()} หมู่บ้าน
            </span>
          </div>

          {searchQuery && (
            <div
              style={{
                padding: "10px 16px",
                borderRadius: "12px",
                background: "rgba(6, 78, 59, 0.75)",
                border: "1px solid rgba(52, 211, 153, 0.5)",
                fontSize: "13px",
                fontWeight: 700,
                color: "#a7f3d0",
              }}
            >
              พบตามคำค้นหา: {totalMatched.toLocaleString()} หมู่บ้าน
            </div>
          )}
        </div>

        {/* ฟอร์มค้นหา */}
        <form onSubmit={handleSearchSubmit} style={{ display: "flex", gap: "8px", flex: "1 1 320px", maxWidth: "480px" }}>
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
              placeholder="ค้นหาชื่อหมู่บ้าน, ตำบล, อำเภอ, จังหวัด หรือชื่อผัง..."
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
      </div>

      {/* แถบแจ้งเตือน */}
      {feedback && (
        <div
          style={{
            padding: "12px 16px",
            borderRadius: "12px",
            marginBottom: "16px",
            fontSize: "13px",
            fontWeight: 700,
            background: feedback.type === "success" ? "rgba(6, 78, 59, 0.92)" : "rgba(127, 29, 29, 0.92)",
            border: feedback.type === "success" ? "1px solid #34d399" : "1px solid #f87171",
            color: "#ffffff",
          }}
        >
          {feedback.text}
        </div>
      )}

      {/* ตารางรายหมู่บ้าน (คลิกที่แถวเพื่อกางดูผัง) */}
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
              <th style={{ padding: "14px 16px", color: "#fbbf24", fontWeight: 800 }}>พื้นที่ (ตำบล / อำเภอ / จังหวัด)</th>
              <th style={{ padding: "14px 16px", textAlign: "center", color: "#fbbf24", fontWeight: 800 }}>ผังที่เปิดใช้งาน</th>
              <th style={{ padding: "14px 16px", textAlign: "right", color: "#fbbf24", fontWeight: 800 }}>จัดการ</th>
            </tr>
          </thead>
          <tbody>
            {villages.length === 0 ? (
              <tr>
                <td colSpan={5} style={{ padding: "36px 16px", textAlign: "center", color: "#94a3b8" }}>
                  {loading ? "กำลังโหลดข้อมูลหมู่บ้าน..." : "ไม่พบหมู่บ้านที่ตรงกับคำค้นหา"}
                </td>
              </tr>
            ) : (
              villages.map((v) => {
                const isExpanded = expandedVillageId === v.village_id;
                const commList = Array.isArray(v.committees) ? v.committees : [];

                return (
                  <React.Fragment key={v.village_id}>
                    {/* แถวหมู่บ้าน */}
                    <tr
                      onClick={() => setExpandedVillageId(isExpanded ? null : v.village_id)}
                      style={{
                        borderBottom: "1px solid rgba(148, 163, 184, 0.18)",
                        background: isExpanded ? "rgba(30, 41, 59, 0.85)" : "transparent",
                        cursor: "pointer",
                        transition: "background 0.15s",
                      }}
                    >
                      <td style={{ padding: "14px 16px", color: "#fbbf24" }}>
                        {isExpanded ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                      </td>
                      <td style={{ padding: "14px 16px", fontWeight: 800, color: "#ffffff" }}>
                        {v.village_name || "(ไม่ระบุชื่อหมู่บ้าน)"}
                      </td>
                      <td style={{ padding: "14px 16px", color: "#cbd5e1", fontSize: "13px" }}>
                        <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                          <MapPin size={14} style={{ color: "#34d399", flexShrink: 0 }} />
                          {formatAddress(v)}
                        </span>
                      </td>
                      <td style={{ padding: "14px 16px", textAlign: "center" }}>
                        <span
                          style={{
                            padding: "4px 11px",
                            borderRadius: "999px",
                            background:
                              v.committee_count > 0 ? "rgba(16, 185, 129, 0.2)" : "rgba(100, 116, 139, 0.25)",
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
                      <td
                        style={{ padding: "14px 16px", textAlign: "right", whiteSpace: "nowrap" }}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => openCreateForVillage(v)}
                          style={{
                            padding: "7px 12px",
                            borderRadius: "9px",
                            background: "rgba(16, 185, 129, 0.22)",
                            border: "1px solid #34d399",
                            color: "#6ee7b7",
                            cursor: "pointer",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "5px",
                            fontSize: "12px",
                            fontWeight: 700,
                          }}
                        >
                          <Plus size={14} /> เพิ่มผังหมู่บ้านนี้
                        </button>
                      </td>
                    </tr>

                    {/* แถวกางรายละเอียดผังของหมู่บ้านนั้น */}
                    {isExpanded && (
                      <tr style={{ background: "rgba(2, 6, 23, 0.72)", borderBottom: "1px solid rgba(251, 191, 36, 0.25)" }}>
                        <td colSpan={5} style={{ padding: "16px 24px 20px 54px" }}>
                          <div style={{ fontSize: "12px", fontWeight: 800, color: "#fbbf24", marginBottom: "10px" }}>
                            รายการผังที่เปิดใช้งานใน {v.village_name} ({commList.length} ผัง)
                          </div>

                          {commList.length === 0 ? (
                            <div style={{ fontSize: "13px", color: "#94a3b8", padding: "8px 0" }}>
                              ยังไม่มีผังคณะทำงานในหมู่บ้านนี้ — กดปุ่ม "เพิ่มผังหมู่บ้านนี้" เพื่อเริ่มต้น
                            </div>
                          ) : (
                            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                              {commList.map((comm) => (
                                <div
                                  key={comm.committee_id}
                                  style={{
                                    display: "flex",
                                    flexWrap: "wrap",
                                    alignItems: "center",
                                    justifyContent: "space-between",
                                    gap: "10px",
                                    padding: "11px 14px",
                                    borderRadius: "12px",
                                    background: "rgba(30, 41, 59, 0.85)",
                                    border: "1px solid rgba(148, 163, 184, 0.25)",
                                  }}
                                >
                                  <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "10px" }}>
                                    <span style={{ fontWeight: 800, color: "#ffffff", fontSize: "14px" }}>
                                      {comm.committee_name}
                                    </span>
                                    <span
                                      style={{
                                        padding: "2px 8px",
                                        borderRadius: "6px",
                                        background: "rgba(16, 185, 129, 0.18)",
                                        border: "1px solid rgba(52, 211, 153, 0.4)",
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
                                      <Users size={13} />
                                      {comm.active_count > 0 ? `มีคณะทำงาน ${comm.active_count} คน` : "ยังไม่จัดตั้งคน"}
                                    </span>
                                    {comm.description && (
                                      <span style={{ fontSize: "12px", color: "#94a3b8" }}>
                                        — {comm.description}
                                      </span>
                                    )}
                                  </div>

                                  <div style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}>
                                    <button
                                      type="button"
                                      onClick={() => openEdit(comm, v)}
                                      style={{
                                        padding: "6px 10px",
                                        borderRadius: "8px",
                                        background: "rgba(37, 99, 235, 0.25)",
                                        border: "1px solid #60a5fa",
                                        color: "#93c5fd",
                                        cursor: "pointer",
                                        display: "inline-flex",
                                        alignItems: "center",
                                        gap: "4px",
                                        fontSize: "12px",
                                        fontWeight: 700,
                                      }}
                                    >
                                      <Pencil size={12} /> แก้ไข
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDelete(comm, v)}
                                      style={{
                                        padding: "6px 10px",
                                        borderRadius: "8px",
                                        background: "rgba(225, 29, 72, 0.25)",
                                        border: "1px solid #fb7185",
                                        color: "#fda4af",
                                        cursor: "pointer",
                                        display: "inline-flex",
                                        alignItems: "center",
                                        gap: "4px",
                                        fontSize: "12px",
                                        fontWeight: 700,
                                      }}
                                    >
                                      <Trash2 size={12} /> ลบ
                                    </button>
                                  </div>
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

      {/* แถบเปลี่ยนหน้า (Pagination) */}
      <div
        style={{
          marginTop: "16px",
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
          <strong style={{ color: "#fbbf24" }}>{totalPages}</strong> (ทั้งหมด {totalMatched.toLocaleString()} หมู่บ้าน)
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

      {/* Modal สร้างผังใหม่ */}
      {showCreate && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 9999,
            background: "rgba(0,0,0,0.75)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
          }}
        >
          <form
            onSubmit={handleCreate}
            style={{
              background: "#0f172a",
              border: "1px solid rgba(251, 191, 36, 0.5)",
              borderRadius: "18px",
              maxWidth: "460px",
              width: "100%",
              padding: "20px",
              color: "#f8fafc",
              display: "flex",
              flexDirection: "column",
              gap: "12px",
              boxShadow: "0 20px 45px rgba(0,0,0,0.65)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ fontWeight: 800, fontSize: "16px", color: "#fbbf24" }}>
                เพิ่มผังคณะทำงานใหม่
              </div>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                style={{ background: "transparent", border: "none", color: "#94a3b8", cursor: "pointer" }}
              >
                <X size={20} />
              </button>
            </div>

            {selectedVillageLabel ? (
              <div
                style={{
                  padding: "10px 12px",
                  borderRadius: "10px",
                  background: "rgba(6, 78, 59, 0.45)",
                  border: "1px solid #34d399",
                  fontSize: "12px",
                  color: "#a7f3d0",
                  fontWeight: 700,
                }}
              >
                เพิ่มเฉพาะหมู่บ้าน: {selectedVillageLabel}
              </div>
            ) : (
              <>
                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#cbd5e1", marginBottom: "5px" }}>
                    ขอบเขตการเพิ่มผัง
                  </label>
                  <select
                    value={scope}
                    onChange={(e) => setScope(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "10px 12px",
                      borderRadius: "10px",
                      background: "#1e293b",
                      border: "1px solid #475569",
                      color: "#ffffff",
                      fontSize: "13px",
                      fontWeight: 700,
                    }}
                  >
                    <option value="ALL">เพิ่มให้ทุกหมู่บ้านในระบบพร้อมกัน</option>
                    <option value="VILLAGE">เพิ่มเฉพาะหมู่บ้าน (ระบุ UUID หมู่บ้าน)</option>
                  </select>
                </div>

                {scope === "VILLAGE" && (
                  <div>
                    <label style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#cbd5e1", marginBottom: "5px" }}>
                      Village UUID *
                    </label>
                    <input
                      type="text"
                      required
                      value={villageId}
                      onChange={(e) => setVillageId(e.target.value)}
                      placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
                      style={{
                        width: "100%",
                        padding: "10px 12px",
                        borderRadius: "10px",
                        background: "#1e293b",
                        border: "1px solid #475569",
                        color: "#ffffff",
                        fontSize: "13px",
                        fontFamily: "monospace",
                      }}
                    />
                  </div>
                )}
              </>
            )}

            <div>
              <label style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#cbd5e1", marginBottom: "5px" }}>
                ชื่อผัง (Tab) *
              </label>
              <input
                type="text"
                required
                value={committeeName}
                onChange={(e) => setCommitteeName(e.target.value)}
                placeholder="เช่น คณะกรรมการประปาหมู่บ้าน, คณะกรรมการสตรี"
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  borderRadius: "10px",
                  background: "#1e293b",
                  border: "1px solid #475569",
                  color: "#ffffff",
                  fontSize: "14px",
                  fontWeight: 700,
                }}
              />
            </div>

            <div>
              <label style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#cbd5e1", marginBottom: "5px" }}>
                รหัสประเภทงาน
              </label>
              <input
                type="text"
                value={committeeTypeCode}
                onChange={(e) => setCommitteeTypeCode(e.target.value.toUpperCase())}
                placeholder="WATER / CUSTOM"
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  borderRadius: "10px",
                  background: "#1e293b",
                  border: "1px solid #475569",
                  color: "#6ee7b7",
                  fontSize: "13px",
                  fontFamily: "monospace",
                }}
              />
            </div>

            <div>
              <label style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#cbd5e1", marginBottom: "5px" }}>
                คำอธิบายหน้าที่
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="รายละเอียดหน้าที่ของคณะทำงาน..."
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  borderRadius: "10px",
                  background: "#1e293b",
                  border: "1px solid #475569",
                  color: "#ffffff",
                  fontSize: "13px",
                }}
              />
            </div>

            <button
              type="submit"
              disabled={savingCreate}
              style={{
                width: "100%",
                padding: "12px",
                borderRadius: "12px",
                background: "linear-gradient(135deg, #10b981, #059669)",
                border: "none",
                color: "#ffffff",
                fontSize: "14px",
                fontWeight: 800,
                cursor: "pointer",
              }}
            >
              {savingCreate ? "กำลังบันทึก..." : "ยืนยันสร้างผัง"}
            </button>
          </form>
        </div>
      )}

      {/* Modal แก้ไขผัง */}
      {editingRow && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 9999,
            background: "rgba(0,0,0,0.75)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
          }}
        >
          <form
            onSubmit={handleSaveEdit}
            style={{
              background: "#0f172a",
              border: "1px solid #60a5fa",
              borderRadius: "18px",
              maxWidth: "460px",
              width: "100%",
              padding: "20px",
              color: "#f8fafc",
              display: "flex",
              flexDirection: "column",
              gap: "12px",
              boxShadow: "0 20px 45px rgba(0,0,0,0.65)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ fontWeight: 800, fontSize: "16px", color: "#93c5fd" }}>
                แก้ไขผังคณะทำงาน ({editingRow.village_name})
              </div>
              <button
                type="button"
                onClick={() => setEditingRow(null)}
                style={{ background: "transparent", border: "none", color: "#94a3b8", cursor: "pointer" }}
              >
                <X size={20} />
              </button>
            </div>

            <div>
              <label style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#cbd5e1", marginBottom: "5px" }}>
                ชื่อผัง (Tab) *
              </label>
              <input
                type="text"
                required
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  borderRadius: "10px",
                  background: "#1e293b",
                  border: "1px solid #475569",
                  color: "#ffffff",
                  fontSize: "14px",
                  fontWeight: 700,
                }}
              />
            </div>

            <div>
              <label style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#cbd5e1", marginBottom: "5px" }}>
                รหัสประเภทงาน
              </label>
              <input
                type="text"
                value={editTypeCode}
                onChange={(e) => setEditTypeCode(e.target.value.toUpperCase())}
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  borderRadius: "10px",
                  background: "#1e293b",
                  border: "1px solid #475569",
                  color: "#6ee7b7",
                  fontSize: "13px",
                  fontFamily: "monospace",
                }}
              />
            </div>

            <div>
              <label style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#cbd5e1", marginBottom: "5px" }}>
                คำอธิบายหน้าที่
              </label>
              <textarea
                rows={3}
                value={editDesc}
                onChange={(e) => setEditDesc(e.target.value)}
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  borderRadius: "10px",
                  background: "#1e293b",
                  border: "1px solid #475569",
                  color: "#ffffff",
                  fontSize: "13px",
                }}
              />
            </div>

            <button
              type="submit"
              disabled={savingEdit}
              style={{
                width: "100%",
                padding: "12px",
                borderRadius: "12px",
                background: "linear-gradient(135deg, #2563eb, #1d4ed8)",
                border: "none",
                color: "#ffffff",
                fontSize: "14px",
                fontWeight: 800,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "6px",
              }}
            >
              <Check size={16} /> {savingEdit ? "กำลังบันทึก..." : "บันทึกการแก้ไข"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
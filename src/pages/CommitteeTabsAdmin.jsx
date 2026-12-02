import React, { useEffect, useState, useCallback } from "react";
import { Plus, Pencil, Trash2, Search, RefreshCw, FolderTree, X, Check } from "lucide-react";
import VillageCommitteesPanel from "../components/VillageCommitteesPanel";
import TambonProgressTracker from "../components/TambonProgressTracker";

const API_URL = import.meta.env.VITE_API_URL || "https://api.banrao.life";

export default function CommitteeTabsAdmin() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [feedback, setFeedback] = useState(null);

  // ฟอร์มสร้างผังใหม่
  const [showCreate, setShowCreate] = useState(false);
  const [scope, setScope] = useState("ALL"); // 'ALL' | 'VILLAGE'
  const [villageId, setVillageId] = useState("");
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

  const loadCommittees = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (searchText.trim()) qs.set("q", searchText.trim());
      const res = await fetch(`${API_URL}/api/v3/admin/committees?${qs.toString()}`);
      const data = await res.json().catch(() => ({}));
      if (data.success && Array.isArray(data.data)) {
        setItems(data.data);
      }
    } catch (err) {
      setFeedback({ type: "error", text: err.message });
    } finally {
      setLoading(false);
    }
  }, [searchText]);

  useEffect(() => {
    loadCommittees();
  }, [loadCommittees]);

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
      setCommitteeName("");
      setDescription("");
      setVillageId("");
      setShowCreate(false);
      await loadCommittees();
    } catch (err) {
      setFeedback({ type: "error", text: err.message });
    } finally {
      setSavingCreate(false);
    }
  };

  const openEdit = (row) => {
    setEditingRow(row);
    setEditName(row.committee_name || "");
    setEditDesc(row.description || "");
    setEditTypeCode(row.committee_type_code || "CUSTOM");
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
      await loadCommittees();
    } catch (err) {
      setFeedback({ type: "error", text: err.message });
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDelete = async (row) => {
    const ok = window.confirm(
      `ยืนยันลบ/ยุบผัง "${row.committee_name}" (${row.village_name || row.village_id})?\nระบบจะถอดตำแหน่งในผังและปรับสิทธิ์ผู้ใช้งานอัตโนมัติ`
    );
    if (!ok) return;
    setFeedback(null);
    try {
      const qs = row.village_id ? `?village_id=${encodeURIComponent(row.village_id)}` : "";
      const res = await fetch(`${API_URL}/api/v3/committees/${row.committee_id}${qs}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        setFeedback({ type: "error", text: data.message || "ลบผังไม่สำเร็จ" });
        return;
      }
      setFeedback({ type: "success", text: data.message || "ลบผังเรียบร้อยแล้ว" });
      await loadCommittees();
    } catch (err) {
      setFeedback({ type: "error", text: err.message });
    }
  };

  return (
    <div
      style={{
        padding: "20px",
        maxWidth: "1200px",
        margin: "0 auto",
        color: "#f8fafc",
        fontFamily: "'Prompt', sans-serif",
      }}
    >
      {/* แถบหัวข้อหลัก */}
      <div
        style={{
          background: "linear-gradient(135deg, rgba(15, 23, 42, 0.94), rgba(6, 78, 59, 0.92))",
          border: "1px solid rgba(251, 191, 36, 0.45)",
          borderRadius: "18px",
          padding: "18px 22px",
          marginBottom: "18px",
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
            <div style={{ margin: 0, fontSize: "20px", fontWeight: 800, color: "#fbbf24" }}>
              จัดการประเภทผังคณะทำงาน (Tab หน้าชุมชน)
            </div>
            <div style={{ margin: "3px 0 0", fontSize: "13px", color: "#e2e8f0" }}>
              เพิ่ม แก้ไข หรือยุบผังจากหลังบ้าน — หน้าบ้านผู้ใช้งานจะเห็นเฉพาะ Dropdown เลือกดูผัง
            </div>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <button
            type="button"
            onClick={loadCommittees}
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
            onClick={() => setShowCreate(true)}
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

      {/* ช่องค้นหา */}
      <div style={{ position: "relative", maxWidth: "420px", marginBottom: "16px" }}>
        <Search
          size={16}
          style={{
            position: "absolute",
            left: "14px",
            top: "50%",
            transform: "translateY(-50%)",
            color: "#94a3b8",
          }}
        />
        <input
          type="text"
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          placeholder="ค้นหาชื่อผัง หรือชื่อหมู่บ้าน..."
          style={{
            width: "100%",
            padding: "11px 14px 11px 38px",
            borderRadius: "12px",
            background: "rgba(15, 23, 42, 0.92)",
            border: "1px solid rgba(148, 163, 184, 0.45)",
            color: "#ffffff",
            fontSize: "14px",
            outline: "none",
          }}
        />
      </div>

      {/* ตารางรายการผังเดิม */}
      <div
        style={{
          background: "rgba(15, 23, 42, 0.92)",
          border: "1px solid rgba(148, 163, 184, 0.35)",
          borderRadius: "16px",
          overflowX: "auto",
          boxShadow: "0 12px 30px rgba(0,0,0,0.45)",
          color: "#f3e6c3",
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
              <th style={{ padding: "14px 16px", color: "#fbbf24", fontWeight: 800 }}>ชื่อผัง (Tab)</th>
              <th style={{ padding: "14px 16px", color: "#fbbf24", fontWeight: 800 }}>หมู่บ้าน</th>
              <th style={{ padding: "14px 16px", color: "#fbbf24", fontWeight: 800 }}>รหัสประเภท</th>
              <th style={{ padding: "14px 16px", color: "#fbbf24", fontWeight: 800 }}>คำอธิบาย</th>
              <th style={{ padding: "14px 16px", textAlign: "right", color: "#fbbf24", fontWeight: 800 }}>จัดการ</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr>
                <td colSpan={5} style={{ padding: "36px 16px", textAlign: "center", color: "#94a3b8" }}>
                  {loading ? "กำลังโหลดข้อมูล..." : "ไม่พบรายการผังคณะทำงาน"}
                </td>
              </tr>
            ) : (
              items.map((row) => (
                <tr
                  key={row.committee_id}
                  style={{
                    borderBottom: "1px solid rgba(148, 163, 184, 0.18)",
                    color: "#f1f5f9",
                  }}
                >
                  <td style={{ padding: "13px 16px", fontWeight: 800, color: "#ffffff" }}>
                    {row.committee_name}
                  </td>
                  <td style={{ padding: "13px 16px", color: "#cbd5e1" }}>
                    {row.village_name || row.village_id}
                  </td>
                  <td style={{ padding: "13px 16px" }}>
                    <span
                      style={{
                        padding: "3px 9px",
                        borderRadius: "8px",
                        background: "rgba(16, 185, 129, 0.18)",
                        border: "1px solid rgba(52, 211, 153, 0.4)",
                        color: "#6ee7b7",
                        fontFamily: "monospace",
                        fontSize: "12px",
                        fontWeight: 700,
                      }}
                    >
                      {row.committee_type_code || "CUSTOM"}
                    </span>
                  </td>
                  <td style={{ padding: "13px 16px", color: "#cbd5e1", maxWidth: "280px" }}>
                    {row.description || "-"}
                  </td>
                  <td style={{ padding: "13px 16px", textAlign: "right", whiteSpace: "nowrap" }}>
                    <div style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}>
                      <button
                        type="button"
                        onClick={() => openEdit(row)}
                        title="แก้ไขผัง"
                        style={{
                          padding: "7px 11px",
                          borderRadius: "9px",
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
                        <Pencil size={13} /> แก้ไข
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDelete(row)}
                        title="ลบ/ยุบผัง"
                        style={{
                          padding: "7px 11px",
                          borderRadius: "9px",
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
                        <Trash2 size={13} /> ลบ
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* ส่วนตรวจสอบรายหมู่บ้าน (แยกไฟล์ไว้ใน src/components/VillageCommitteesPanel.jsx) */}
      <VillageCommitteesPanel />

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

            <div>
              <label style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#cbd5e1", marginBottom: "5px" }}>
                ชื่อผัง (Tab) *
              </label>
              <input
                type="text"
                required
                value={committeeName}
                onChange={(e) => setCommitteeName(e.target.value)}
                placeholder="เช่น คณะกรรมการสตรี, กองทุนสวัสดิการ"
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
                placeholder="CUSTOM"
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
                แก้ไขผังคณะทำงาน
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

      <TambonProgressTracker />
    </div>
  );
}
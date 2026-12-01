import React, { useEffect, useState, useCallback } from "react";
import { Plus, Pencil, Trash2, Search, RefreshCw, FolderTree, X, Check } from "lucide-react";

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
    <div className="p-4 sm:p-6 max-w-6xl mx-auto space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
            <FolderTree size={20} />
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-extrabold text-slate-900">
              จัดการประเภทผังคณะทำงาน (Tab หน้าชุมชน)
            </h1>
            <p className="text-xs text-slate-500">
              เพิ่ม แก้ไข หรือยุบผังจากหลังบ้าน — หน้าบ้านผู้ใช้งานจะเห็นเฉพาะ Dropdown เลือกดูผัง
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadCommittees}
            className="p-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700"
            title="รีเฟรช"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          </button>
          <button
            type="button"
            onClick={() => setShowCreate(true)}
            className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-extrabold flex items-center gap-1.5 shadow-sm"
          >
            <Plus size={16} /> เพิ่มผังใหม่
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded-xl text-xs sm:text-sm font-bold border ${
            feedback.type === "success"
              ? "bg-emerald-50 text-emerald-800 border-emerald-200"
              : "bg-red-50 text-red-700 border-red-200"
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* ช่องค้นหา */}
      <div className="relative max-w-md">
        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          placeholder="ค้นหาชื่อผัง หรือชื่อหมู่บ้าน..."
          className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-white border border-slate-300 text-sm outline-none focus:border-emerald-600"
        />
      </div>

      {/* ตารางรายการผัง */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-xs">
        <table className="w-full text-left border-collapse text-xs sm:text-sm">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
              <th className="py-3 px-4">ชื่อผัง (Tab)</th>
              <th className="py-3 px-4">หมู่บ้าน</th>
              <th className="py-3 px-4">รหัสประเภท</th>
              <th className="py-3 px-4">คำอธิบาย</th>
              <th className="py-3 px-4 text-right">จัดการ</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-10 text-center text-slate-400 text-xs">
                  {loading ? "กำลังโหลดข้อมูล..." : "ไม่พบรายการผังคณะทำงาน"}
                </td>
              </tr>
            ) : (
              items.map((row) => (
                <tr key={row.committee_id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4 font-extrabold text-slate-900">{row.committee_name}</td>
                  <td className="py-3 px-4 text-slate-700">{row.village_name || row.village_id}</td>
                  <td className="py-3 px-4 font-mono text-xs text-slate-500">
                    {row.committee_type_code || "CUSTOM"}
                  </td>
                  <td className="py-3 px-4 text-slate-600 max-w-xs truncate">{row.description || "-"}</td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEdit(row)}
                        className="p-2 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-600 hover:text-white transition"
                        title="แก้ไขผัง"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(row)}
                        className="p-2 rounded-lg bg-red-50 text-red-600 hover:bg-red-600 hover:text-white transition"
                        title="ลบ/ยุบผัง"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Modal สร้างผังใหม่ */}
      {showCreate && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form onSubmit={handleCreate} className="bg-white rounded-2xl max-w-md w-full p-5 space-y-3.5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <div className="font-extrabold text-slate-900">เพิ่มผังคณะทำงานใหม่</div>
              <button type="button" onClick={() => setShowCreate(false)} className="p-1 text-slate-400">
                <X size={18} />
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">ขอบเขตการเพิ่มผัง</label>
              <select
                value={scope}
                onChange={(e) => setScope(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-300 text-xs font-bold bg-white"
              >
                <option value="ALL">เพิ่มให้ทุกหมู่บ้านในระบบพร้อมกัน</option>
                <option value="VILLAGE">เพิ่มเฉพาะหมู่บ้าน (ระบุ UUID หมู่บ้าน)</option>
              </select>
            </div>

            {scope === "VILLAGE" && (
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Village UUID *</label>
                <input
                  type="text"
                  required
                  value={villageId}
                  onChange={(e) => setVillageId(e.target.value)}
                  placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
                  className="w-full p-2.5 rounded-xl border border-slate-300 text-xs font-mono"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">ชื่อผัง (Tab) *</label>
              <input
                type="text"
                required
                value={committeeName}
                onChange={(e) => setCommitteeName(e.target.value)}
                placeholder="เช่น คณะกรรมการสตรี, กองทุนสวัสดิการ"
                className="w-full p-2.5 rounded-xl border border-slate-300 text-sm font-bold"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">รหัสประเภทงาน</label>
              <input
                type="text"
                value={committeeTypeCode}
                onChange={(e) => setCommitteeTypeCode(e.target.value.toUpperCase())}
                placeholder="CUSTOM"
                className="w-full p-2.5 rounded-xl border border-slate-300 text-xs font-mono uppercase"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">คำอธิบายหน้าที่</label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="รายละเอียดหน้าที่ของคณะทำงาน..."
                className="w-full p-2.5 rounded-xl border border-slate-300 text-xs"
              />
            </div>

            <button
              type="submit"
              disabled={savingCreate}
              className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-extrabold"
            >
              {savingCreate ? "กำลังบันทึก..." : "ยืนยันสร้างผัง"}
            </button>
          </form>
        </div>
      )}

      {/* Modal แก้ไขผัง */}
      {editingRow && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form onSubmit={handleSaveEdit} className="bg-white rounded-2xl max-w-md w-full p-5 space-y-3.5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <div className="font-extrabold text-slate-900">แก้ไขผังคณะทำงาน</div>
              <button type="button" onClick={() => setEditingRow(null)} className="p-1 text-slate-400">
                <X size={18} />
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">ชื่อผัง (Tab) *</label>
              <input
                type="text"
                required
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-300 text-sm font-bold"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">รหัสประเภทงาน</label>
              <input
                type="text"
                value={editTypeCode}
                onChange={(e) => setEditTypeCode(e.target.value.toUpperCase())}
                className="w-full p-2.5 rounded-xl border border-slate-300 text-xs font-mono uppercase"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">คำอธิบายหน้าที่</label>
              <textarea
                rows={3}
                value={editDesc}
                onChange={(e) => setEditDesc(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-300 text-xs"
              />
            </div>

            <button
              type="submit"
              disabled={savingEdit}
              className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-extrabold flex items-center justify-center gap-1.5"
            >
              <Check size={16} /> {savingEdit ? "กำลังบันทึก..." : "บันทึกการแก้ไข"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
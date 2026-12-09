import React, { useState, useEffect } from "react";
import { Gift, Plus, Trash2, Save } from "lucide-react";

const API_BASE = import.meta.env.VITE_API_URL || "https://api.banrao.life";

const CATEGORY_TABS = [
  { key: "FOOD_DELIVERY", label: "รถส่งอาหาร (มอเตอร์ไซค์)" },
  { key: "PASSENGER", label: "รถโดยสาร / แท็กซี่" },
  { key: "FREIGHT_MOVING", label: "รถขนส่ง / กระบะ / บรรทุก" },
];

export default function AdminBenefitPackageEditor({ initialPackages, onSaved }) {
  const [activeTab, setActiveTab] = useState("FOOD_DELIVERY");
  const [packages, setPackages] = useState({
    FOOD_DELIVERY: {
      title: "ชุดอุปกรณ์ไรเดอร์ส่งอาหาร บ้านเรา (สำหรับรถ 1 คันแรก)",
      items: [
        { name: "กล่องใส่อาหารร้อน-เย็น", qty: 1, unit: "ใบ" },
        { name: "เสื้อระบบบ้านเรา", qty: 2, unit: "ตัว" },
      ],
    },
    PASSENGER: {
      title: "ชุดอุปกรณ์ผู้ขับรถโดยสาร/แท็กซี่ บ้านเรา (สำหรับรถ 1 คันแรก)",
      items: [
        { name: "เสื้อระบบบ้านเรา", qty: 2, unit: "ตัว" },
        { name: "ป้ายสัญลักษณ์รถบ้านเรา", qty: 1, unit: "ชุด" },
      ],
    },
    FREIGHT_MOVING: {
      title: "ชุดอุปกรณ์รถขนส่ง บ้านเรา (สำหรับรถ 1 คันแรก)",
      items: [
        { name: "เสื้อระบบบ้านเรา", qty: 2, unit: "ตัว" },
        { name: "สายรัด/อุปกรณ์ยึดสัมภาระ", qty: 1, unit: "ชุด" },
      ],
    },
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (initialPackages && typeof initialPackages === "object" && Object.keys(initialPackages).length > 0) {
      setPackages((prev) => ({ ...prev, ...initialPackages }));
    }
  }, [initialPackages]);

  const currentPkg = packages[activeTab] || { title: "", items: [] };

  const updateTitle = (val) => {
    setPackages((prev) => ({
      ...prev,
      [activeTab]: { ...currentPkg, title: val },
    }));
  };

  const updateItem = (idx, field, val) => {
    const nextItems = currentPkg.items.map((it, i) =>
      i === idx ? { ...it, [field]: field === "qty" ? Number(val || 1) : val } : it
    );
    setPackages((prev) => ({
      ...prev,
      [activeTab]: { ...currentPkg, items: nextItems },
    }));
  };

  const addItem = () => {
    setPackages((prev) => ({
      ...prev,
      [activeTab]: {
        ...currentPkg,
        items: [...currentPkg.items, { name: "", qty: 1, unit: "ชิ้น" }],
      },
    }));
  };

  const removeItem = (idx) => {
    setPackages((prev) => ({
      ...prev,
      [activeTab]: {
        ...currentPkg,
        items: currentPkg.items.filter((_, i) => i !== idx),
      },
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch(`${API_BASE}/api/admin/shipper/benefit-packages`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ benefit_packages_json: packages }),
      });
      const json = await res.json();
      if (!json.success) {
        alert(json.message || "บันทึกชุดอุปกรณ์ไม่สำเร็จ");
        return;
      }
      alert("บันทึกรายการชุดอุปกรณ์สำหรับรถ 1 คันแรกเรียบร้อยแล้ว");
      onSaved?.(json.settings);
    } catch {
      alert("เชื่อมต่อระบบไม่สำเร็จ");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3 text-slate-900">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="text-sm font-black flex items-center gap-2 text-emerald-800">
          <Gift size={18} className="text-emerald-600" />
          ตั้งค่ารายการของแถม / ชุดอุปกรณ์ต้อนรับ (สำหรับรถ 1 คันแรก)
        </div>
        <button
          type="button"
          disabled={saving}
          onClick={handleSave}
          className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Save size={14} /> {saving ? "กำลังบันทึก..." : "บันทึกชุดอุปกรณ์"}
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {CATEGORY_TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setActiveTab(t.key)}
            className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border cursor-pointer ${
              activeTab === t.key
                ? "bg-slate-900 text-white border-slate-900"
                : "bg-slate-50 text-slate-700 border-slate-300"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div>
        <label className="text-xs font-bold text-slate-700">ชื่อชุดสิทธิประโยชน์ที่แสดงหน้าชำระเงิน</label>
        <input
          value={currentPkg.title || ""}
          onChange={(e) => updateTitle(e.target.value)}
          className="w-full mt-1 rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold bg-white text-slate-900"
        />
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-slate-700">รายการอุปกรณ์ที่จะได้รับ</span>
          <button
            type="button"
            onClick={addItem}
            className="px-2.5 py-1 rounded-lg bg-sky-600 text-white text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
          >
            <Plus size={13} /> เพิ่มรายการ
          </button>
        </div>

        {currentPkg.items.map((it, idx) => (
          <div key={idx} className="grid grid-cols-12 gap-2 items-center">
            <input
              placeholder="ชื่ออุปกรณ์ เช่น กล่องใส่อาหารร้อน-เย็น"
              value={it.name}
              onChange={(e) => updateItem(idx, "name", e.target.value)}
              className="col-span-6 rounded-xl border border-slate-300 px-2.5 py-1.5 text-xs font-bold bg-white text-slate-900"
            />
            <input
              type="number"
              min={1}
              value={it.qty}
              onChange={(e) => updateItem(idx, "qty", e.target.value)}
              className="col-span-2 rounded-xl border border-slate-300 px-2 py-1.5 text-xs font-bold text-center bg-white text-slate-900"
            />
            <input
              placeholder="หน่วย (ใบ/ตัว)"
              value={it.unit}
              onChange={(e) => updateItem(idx, "unit", e.target.value)}
              className="col-span-3 rounded-xl border border-slate-300 px-2 py-1.5 text-xs font-bold bg-white text-slate-900"
            />
            <button
              type="button"
              onClick={() => removeItem(idx)}
              className="col-span-1 p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 flex items-center justify-center cursor-pointer"
            >
              <Trash2 size={14} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
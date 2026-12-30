import React, { useEffect, useState, useCallback } from "react";
import { Store, Tag, Plus, Edit3, Check, X, Power } from "lucide-react";

const API_URL = import.meta.env.VITE_API_URL || "https://api.banrao.life";

export default function AdminShopCategoriesPage() {
  const [shopTypes, setShopTypes] = useState([]);
  const [selectedShopType, setSelectedShopType] = useState(null);
  const [categories, setCategories] = useState([]);
  const [loadingTypes, setLoadingTypes] = useState(true);
  const [loadingCats, setLoadingCats] = useState(false);

  // ฟอร์มเพิ่ม/แก้ไข ประเภทร้านค้า
  const [newShopTypeName, setNewShopTypeName] = useState("");
  const [newShopTypeOrder, setNewShopTypeOrder] = useState(0);
  const [editingTypeId, setEditingTypeId] = useState(null);
  const [editTypeName, setEditTypeName] = useState("");
  const [editTypeOrder, setEditTypeOrder] = useState(0);

  // ฟอร์มเพิ่ม/แก้ไข ประเภทสินค้า
  const [newCatName, setNewCatName] = useState("");
  const [newCatOrder, setNewCatOrder] = useState(0);
  const [editingCatId, setEditingCatId] = useState(null);
  const [editCatName, setEditCatName] = useState("");
  const [editCatOrder, setEditCatOrder] = useState(0);

  const loadShopTypes = useCallback(async () => {
    setLoadingTypes(true);
    try {
      const res = await fetch(`${API_URL}/api/admin/shop-types`);
      const data = await res.json();
      if (data.success) {
        const items = data.items || [];
        setShopTypes(items);
        setSelectedShopType((prev) => {
          if (prev) return items.find((x) => x.shop_type_id === prev.shop_type_id) || items[0] || null;
          return items[0] || null;
        });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingTypes(false);
    }
  }, []);

  const loadCategories = useCallback(async (shopTypeId) => {
    if (!shopTypeId) {
      setCategories([]);
      return;
    }
    setLoadingCats(true);
    try {
      const res = await fetch(`${API_URL}/api/admin/product-categories?shop_type_id=${shopTypeId}`);
      const data = await res.json();
      if (data.success) setCategories(data.items || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingCats(false);
    }
  }, []);

  useEffect(() => {
    loadShopTypes();
  }, [loadShopTypes]);

  useEffect(() => {
    loadCategories(selectedShopType?.shop_type_id);
  }, [selectedShopType?.shop_type_id, loadCategories]);

  // --- จัดการประเภทร้านค้า ---
  const handleAddShopType = async (e) => {
    e.preventDefault();
    if (!newShopTypeName.trim()) return;
    const res = await fetch(`${API_URL}/api/admin/shop-types`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name_th: newShopTypeName.trim(), sort_order: Number(newShopTypeOrder) || 0 }),
    }).then((r) => r.json());
    if (res.success) {
      setNewShopTypeName("");
      setNewShopTypeOrder(0);
      loadShopTypes();
    } else alert(res.message || "เพิ่มไม่สำเร็จ");
  };

  const handleSaveShopType = async (id) => {
    if (!editTypeName.trim()) return;
    const res = await fetch(`${API_URL}/api/admin/shop-types/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name_th: editTypeName.trim(), sort_order: Number(editTypeOrder) || 0 }),
    }).then((r) => r.json());
    if (res.success) {
      setEditingTypeId(null);
      loadShopTypes();
    } else alert(res.message || "แก้ไขไม่สำเร็จ");
  };

  const handleToggleShopType = async (id) => {
    await fetch(`${API_URL}/api/admin/shop-types/${id}/toggle`, { method: "PATCH" });
    loadShopTypes();
  };

  // --- จัดการประเภทสินค้า ---
  const handleAddCategory = async (e) => {
    e.preventDefault();
    if (!selectedShopType || !newCatName.trim()) return;
    const res = await fetch(`${API_URL}/api/admin/product-categories`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        shop_type_id: selectedShopType.shop_type_id,
        name_th: newCatName.trim(),
        sort_order: Number(newCatOrder) || 0,
      }),
    }).then((r) => r.json());
    if (res.success) {
      setNewCatName("");
      setNewCatOrder(0);
      loadCategories(selectedShopType.shop_type_id);
    } else alert(res.message || "เพิ่มไม่สำเร็จ");
  };

  const handleSaveCategory = async (id) => {
    if (!editCatName.trim()) return;
    const res = await fetch(`${API_URL}/api/admin/product-categories/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name_th: editCatName.trim(), sort_order: Number(editCatOrder) || 0 }),
    }).then((r) => r.json());
    if (res.success) {
      setEditingCatId(null);
      loadCategories(selectedShopType.shop_type_id);
    } else alert(res.message || "แก้ไขไม่สำเร็จ");
  };

  const handleToggleCategory = async (id) => {
    await fetch(`${API_URL}/api/admin/product-categories/${id}/toggle`, { method: "PATCH" });
    loadCategories(selectedShopType.shop_type_id);
  };

  return (
    <div style={{ padding: "20px", maxWidth: "1300px", margin: "0 auto", color: "#0f172a" }}>
      <h2 style={{ margin: "0 0 16px 0", fontSize: "22px", fontWeight: 800 }}>
        จัดการประเภทร้านค้า และประเภทสินค้า
      </h2>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(360px, 1fr))", gap: "20px" }}>
        {/* ฝั่งซ้าย: ประเภทร้านค้า */}
        <div style={{ background: "#fff", borderRadius: "16px", padding: "18px", border: "1px solid #e2e8f0", boxShadow: "0 4px 16px rgba(0,0,0,0.05)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "14px" }}>
            <Store size={20} color="#059669" />
            <h3 style={{ margin: 0, fontSize: "16px", fontWeight: 800 }}>1. ประเภทร้านค้า ({shopTypes.length})</h3>
          </div>

          <form onSubmit={handleAddShopType} style={{ display: "flex", gap: "8px", marginBottom: "14px" }}>
            <input
              type="text"
              placeholder="เพิ่มประเภทร้านค้าใหม่ เช่น ร้านกาแฟ / คาเฟ่"
              value={newShopTypeName}
              onChange={(e) => setNewShopTypeName(e.target.value)}
              style={{ flex: 1, padding: "9px 12px", borderRadius: "10px", border: "1px solid #cbd5e1", fontSize: "13px" }}
            />
            <input
              type="number"
              placeholder="ลำดับ"
              value={newShopTypeOrder}
              onChange={(e) => setNewShopTypeOrder(e.target.value)}
              style={{ width: "68px", padding: "9px 8px", borderRadius: "10px", border: "1px solid #cbd5e1", fontSize: "13px" }}
            />
            <button
              type="submit"
              style={{ background: "#059669", color: "#fff", border: "none", borderRadius: "10px", padding: "0 14px", fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", gap: "4px" }}
            >
              <Plus size={16} /> เพิ่ม
            </button>
          </form>

          {loadingTypes ? (
            <div style={{ color: "#64748b", padding: "20px", textAlign: "center" }}>กำลังโหลด...</div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "8px", maxHeight: "65vh", overflowY: "auto" }}>
              {shopTypes.map((t) => {
                const isSelected = selectedShopType?.shop_type_id === t.shop_type_id;
                const isEditing = editingTypeId === t.shop_type_id;
                return (
                  <div
                    key={t.shop_type_id}
                    onClick={() => !isEditing && setSelectedShopType(t)}
                    style={{
                      display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px",
                      padding: "10px 12px", borderRadius: "12px", cursor: "pointer",
                      background: isSelected ? "#ecfdf5" : "#f8fafc",
                      border: isSelected ? "2px solid #059669" : "1px solid #e2e8f0",
                      opacity: t.is_active ? 1 : 0.55,
                    }}
                  >
                    {isEditing ? (
                      <div style={{ display: "flex", gap: "6px", flex: 1 }} onClick={(e) => e.stopPropagation()}>
                        <input value={editTypeName} onChange={(e) => setEditTypeName(e.target.value)} style={{ flex: 1, padding: "6px 8px", borderRadius: "8px", border: "1px solid #94a3b8" }} />
                        <input type="number" value={editTypeOrder} onChange={(e) => setEditTypeOrder(e.target.value)} style={{ width: "60px", padding: "6px", borderRadius: "8px", border: "1px solid #94a3b8" }} />
                        <button type="button" onClick={() => handleSaveShopType(t.shop_type_id)} style={{ background: "#059669", color: "#fff", border: "none", borderRadius: "8px", padding: "6px 8px", cursor: "pointer" }}><Check size={14} /></button>
                        <button type="button" onClick={() => setEditingTypeId(null)} style={{ background: "#e2e8f0", border: "none", borderRadius: "8px", padding: "6px 8px", cursor: "pointer" }}><X size={14} /></button>
                      </div>
                    ) : (
                      <>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 700, fontSize: "14px" }}>{t.name_th}</div>
                          <div style={{ fontSize: "11px", color: "#64748b" }}>
                            ID: {t.shop_type_id} • ลำดับ: {t.sort_order} • {t.is_active ? "เปิดใช้งาน" : "ปิดใช้งาน"}
                          </div>
                        </div>
                        <div style={{ display: "flex", gap: "6px", shrink: 0 }} onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            onClick={() => { setEditingTypeId(t.shop_type_id); setEditTypeName(t.name_th); setEditTypeOrder(t.sort_order); }}
                            style={{ padding: "6px 8px", borderRadius: "8px", border: "1px solid #cbd5e1", background: "#fff", cursor: "pointer" }}
                            title="แก้ไข"
                          >
                            <Edit3 size={14} color="#2563eb" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleShopType(t.shop_type_id)}
                            style={{ padding: "6px 8px", borderRadius: "8px", border: "1px solid #cbd5e1", background: t.is_active ? "#fef2f2" : "#ecfdf5", cursor: "pointer" }}
                            title={t.is_active ? "ปิดใช้งาน" : "เปิดใช้งาน"}
                          >
                            <Power size={14} color={t.is_active ? "#dc2626" : "#059669"} />
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* ฝั่งขวา: ประเภทสินค้าของประเภทร้านที่เลือก */}
        <div style={{ background: "#fff", borderRadius: "16px", padding: "18px", border: "1px solid #e2e8f0", boxShadow: "0 4px 16px rgba(0,0,0,0.05)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "14px" }}>
            <Tag size={20} color="#2563eb" />
            <h3 style={{ margin: 0, fontSize: "16px", fontWeight: 800 }}>
              2. ประเภทสินค้า {selectedShopType ? `— ${selectedShopType.name_th}` : ""} ({categories.length})
            </h3>
          </div>

          {!selectedShopType ? (
            <div style={{ color: "#64748b", padding: "30px", textAlign: "center" }}>เลือกประเภทร้านค้าทางฝั่งซ้ายก่อน</div>
          ) : (
            <>
              <form onSubmit={handleAddCategory} style={{ display: "flex", gap: "8px", marginBottom: "14px" }}>
                <input
                  type="text"
                  placeholder={`เพิ่มประเภทสินค้าใน "${selectedShopType.name_th}"...`}
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  style={{ flex: 1, padding: "9px 12px", borderRadius: "10px", border: "1px solid #cbd5e1", fontSize: "13px" }}
                />
                <input
                  type="number"
                  placeholder="ลำดับ"
                  value={newCatOrder}
                  onChange={(e) => setNewCatOrder(e.target.value)}
                  style={{ width: "68px", padding: "9px 8px", borderRadius: "10px", border: "1px solid #cbd5e1", fontSize: "13px" }}
                />
                <button
                  type="submit"
                  style={{ background: "#2563eb", color: "#fff", border: "none", borderRadius: "10px", padding: "0 14px", fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", gap: "4px" }}
                >
                  <Plus size={16} /> เพิ่ม
                </button>
              </form>

              {loadingCats ? (
                <div style={{ color: "#64748b", padding: "20px", textAlign: "center" }}>กำลังโหลด...</div>
              ) : categories.length === 0 ? (
                <div style={{ color: "#94a3b8", padding: "30px", textAlign: "center", background: "#f8fafc", borderRadius: "12px", border: "1px dashed #cbd5e1" }}>
                  ยังไม่มีประเภทสินค้าในหมวดนี้ — พิมพ์เพิ่มด้านบนได้เลย
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "8px", maxHeight: "65vh", overflowY: "auto" }}>
                  {categories.map((c) => {
                    const isEditing = editingCatId === c.category_id;
                    return (
                      <div
                        key={c.category_id}
                        style={{
                          display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px",
                          padding: "10px 12px", borderRadius: "12px", background: "#f8fafc",
                          border: "1px solid #e2e8f0", opacity: c.is_active ? 1 : 0.55,
                        }}
                      >
                        {isEditing ? (
                          <div style={{ display: "flex", gap: "6px", flex: 1 }}>
                            <input value={editCatName} onChange={(e) => setEditCatName(e.target.value)} style={{ flex: 1, padding: "6px 8px", borderRadius: "8px", border: "1px solid #94a3b8" }} />
                            <input type="number" value={editCatOrder} onChange={(e) => setEditCatOrder(e.target.value)} style={{ width: "60px", padding: "6px", borderRadius: "8px", border: "1px solid #94a3b8" }} />
                            <button type="button" onClick={() => handleSaveCategory(c.category_id)} style={{ background: "#2563eb", color: "#fff", border: "none", borderRadius: "8px", padding: "6px 8px", cursor: "pointer" }}><Check size={14} /></button>
                            <button type="button" onClick={() => setEditingCatId(null)} style={{ background: "#e2e8f0", border: "none", borderRadius: "8px", padding: "6px 8px", cursor: "pointer" }}><X size={14} /></button>
                          </div>
                        ) : (
                          <>
                            <div>
                              <div style={{ fontWeight: 700, fontSize: "14px" }}>{c.name_th}</div>
                              <div style={{ fontSize: "11px", color: "#64748b" }}>
                                ลำดับ: {c.sort_order} • {c.is_active ? "เปิดใช้งาน" : "ปิดใช้งาน"}
                              </div>
                            </div>
                            <div style={{ display: "flex", gap: "6px" }}>
                              <button
                                type="button"
                                onClick={() => { setEditingCatId(c.category_id); setEditCatName(c.name_th); setEditCatOrder(c.sort_order); }}
                                style={{ padding: "6px 8px", borderRadius: "8px", border: "1px solid #cbd5e1", background: "#fff", cursor: "pointer" }}
                              >
                                <Edit3 size={14} color="#2563eb" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleToggleCategory(c.category_id)}
                                style={{ padding: "6px 8px", borderRadius: "8px", border: "1px solid #cbd5e1", background: c.is_active ? "#fef2f2" : "#ecfdf5", cursor: "pointer" }}
                              >
                                <Power size={14} color={c.is_active ? "#dc2626" : "#059669"} />
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

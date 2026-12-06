import React, { useState, useEffect, useMemo } from 'react';
import {
  ShieldCheck, Save, CheckSquare, Square, RefreshCw, Search,
  FolderOpen, ChevronDown, ChevronRight, Users, Building2
} from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'https://api.banrao.life';

const PERM_COLS = [
  { key: 'can_view', label: 'ดู (View)', color: '#0284c7' },
  { key: 'can_create', label: 'เพิ่ม (Create)', color: '#059669' },
  { key: 'can_edit', label: 'แก้ไข (Edit)', color: '#d97706' },
  { key: 'can_delete', label: 'ลบ (Delete)', color: '#dc2626' },
  { key: 'can_approve', label: 'อนุมัติ (Approve)', color: '#7c3aed' }
];

const PermissionMatrix = () => {
  const [targetMode, setTargetMode] = useState('TIER');
  const [apps, setApps] = useState([]);
  const [tiers, setTiers] = useState([]);
  const [orgs, setOrgs] = useState([]);
  const [depts, setDepts] = useState([]);
  const [positions, setPositions] = useState([]);

  const [selectedApp, setSelectedApp] = useState('BANRAO_WEB');
  const [selectedTier, setSelectedTier] = useState('CITIZEN_FREE');
  const [selectedOrg, setSelectedOrg] = useState('');
  const [selectedDept, setSelectedDept] = useState('');
  const [selectedPos, setSelectedPos] = useState('');

  const [matrixRows, setMatrixRows] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [collapsedGroups, setCollapsedGroups] = useState({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([
      fetch(`${API_URL}/api/admin/org-structure/overview`).then((r) => r.json()),
      fetch(`${API_URL}/api/admin/user-tiers`).then((r) => r.json())
    ])
      .then(([orgData, tierData]) => {
        if (orgData.success) {
          setApps(orgData.apps || []);
          setOrgs(orgData.organizations || []);
          setDepts(orgData.departments || []);
          setPositions(orgData.positions || []);
        }
        if (tierData.success) {
          setTiers(tierData.data || []);
          if (tierData.data?.length > 0) setSelectedTier(tierData.data[0].tier_code);
        }
      })
      .catch((err) => console.error('Load metadata error:', err));
  }, []);

  const fetchMatrix = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ app_code: selectedApp });
      if (targetMode === 'TIER') {
        if (selectedTier) params.append('tier_code', selectedTier);
      } else {
        if (selectedOrg) params.append('org_id', selectedOrg);
        if (selectedDept) params.append('dept_id', selectedDept);
        if (selectedPos) params.append('position_id', selectedPos);
      }

      const res = await fetch(`${API_URL}/api/admin/permission-matrix?${params.toString()}`);
      const data = await res.json();
      if (data.success) {
        // ตัดแถวเมนูที่ซ้ำกันออก (ยึด route_path + group_name ไม่ให้แสดงซ้ำ)
        const raw = data.data || [];
        const uniqueMap = new Map();
        for (const row of raw) {
          if (row.menu_active === false) continue;
          const key = `${row.group_name || ''}|${row.route_path || row.menu_id}`;
          if (!uniqueMap.has(key)) {
            uniqueMap.set(key, { ...row });
          } else {
            const ex = uniqueMap.get(key);
            uniqueMap.set(key, {
              ...ex,
              can_view: Boolean(ex.can_view || row.can_view),
              can_create: Boolean(ex.can_create || row.can_create),
              can_edit: Boolean(ex.can_edit || row.can_edit),
              can_delete: Boolean(ex.can_delete || row.can_delete),
              can_approve: Boolean(ex.can_approve || row.can_approve)
            });
          }
        }
        setMatrixRows(Array.from(uniqueMap.values()));
      }
    } catch (err) {
      alert('โหลดตารางสิทธิ์ไม่สำเร็จ: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMatrix();
  }, [targetMode, selectedApp, selectedTier, selectedOrg, selectedDept, selectedPos]);

  const filteredOrgs = orgs.filter((o) => !o.app_code || o.app_code === selectedApp);
  const filteredDepts = selectedOrg ? depts.filter((d) => String(d.org_id) === String(selectedOrg)) : depts;
  const filteredPositions = positions.filter((p) => {
    if (selectedDept) return String(p.dept_id) === String(selectedDept);
    if (selectedOrg) return String(p.org_id) === String(selectedOrg);
    return true;
  });

  const groupedMenus = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return matrixRows.reduce((acc, row) => {
      if (q) {
        const name = String(row.menu_name || '').toLowerCase();
        const route = String(row.route_path || '').toLowerCase();
        if (!name.includes(q) && !route.includes(q)) return acc;
      }
      const gKey = row.group_name || 'เมนูทั่วไป';
      if (!acc[gKey]) acc[gKey] = [];
      acc[gKey].push(row);
      return acc;
    }, {});
  }, [matrixRows, searchTerm]);

  const toggleAllGroupsCollapse = (collapse) => {
    const next = {};
    Object.keys(groupedMenus).forEach((k) => { next[k] = collapse; });
    setCollapsedGroups(next);
  };

  const toggleCell = (menuId, field) => {
    setMatrixRows((prev) =>
      prev.map((row) => {
        if (row.menu_id !== menuId) return row;
        const nextVal = !row[field];
        const autoView = field !== 'can_view' && nextVal ? true : row.can_view;
        return { ...row, [field]: nextVal, can_view: field === 'can_view' ? nextVal : autoView };
      })
    );
  };

  const toggleRowAll = (menuId) => {
    setMatrixRows((prev) =>
      prev.map((row) => {
        if (row.menu_id !== menuId) return row;
        const allChecked = row.can_view && row.can_create && row.can_edit && row.can_delete && row.can_approve;
        const nextVal = !allChecked;
        return { ...row, can_view: nextVal, can_create: nextVal, can_edit: nextVal, can_delete: nextVal, can_approve: nextVal };
      })
    );
  };

  const toggleGroupAll = (groupName) => {
    const items = groupedMenus[groupName] || [];
    const allGroupChecked = items.every((r) => r.can_view && r.can_create && r.can_edit && r.can_delete && r.can_approve);
    const nextVal = !allGroupChecked;
    const ids = new Set(items.map((r) => r.menu_id));
    setMatrixRows((prev) =>
      prev.map((row) =>
        ids.has(row.menu_id)
          ? { ...row, can_view: nextVal, can_create: nextVal, can_edit: nextVal, can_delete: nextVal, can_approve: nextVal }
          : row
      )
    );
  };

  const setAllMatrix = (value) => {
    setMatrixRows((prev) =>
      prev.map((row) => ({ ...row, can_view: value, can_create: value, can_edit: value, can_delete: value, can_approve: value }))
    );
  };

  const handleSaveMatrix = async () => {
    setSaving(true);
    try {
      const payload = {
        app_code: selectedApp,
        org_id: targetMode === 'ORG' ? (selectedOrg || null) : null,
        dept_id: targetMode === 'ORG' ? (selectedDept || null) : null,
        position_id: targetMode === 'ORG' ? (selectedPos || null) : null,
        tier_code: targetMode === 'TIER' ? (selectedTier || null) : null,
        permissions: matrixRows
      };
      const res = await fetch(`${API_URL}/api/admin/permission-matrix/save`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (data.success) alert('✅ ' + data.message);
      else alert('❌ ' + data.message);
    } catch (err) {
      alert('❌ บันทึกไม่สำเร็จ: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  const selectStyle = {
    width: '100%', padding: '9px 12px', borderRadius: '10px',
    border: '1px solid #cbd5e1', backgroundColor: '#ffffff',
    fontSize: '13px', fontWeight: 600, color: '#1e293b', boxSizing: 'border-box', outline: 'none'
  };

  return (
    <div style={{ maxWidth: '1150px', margin: '0 auto', padding: '24px 16px' }}>
      <div style={{
        backgroundColor: 'rgba(255, 255, 255, 0.92)',
        backdropFilter: 'blur(16px)',
        borderRadius: '24px',
        padding: '24px',
        boxShadow: '0 10px 35px rgba(0, 0, 0, 0.12)',
        border: '1px solid rgba(255, 255, 255, 0.6)',
        color: '#1e293b'
      }}>
        {/* Header */}
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '14px', paddingBottom: '16px', marginBottom: '16px', borderBottom: '1px solid #e2e8f0' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div style={{ width: '48px', height: '48px', borderRadius: '14px', background: 'linear-gradient(135deg, #4f46e5, #7c3aed)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ffffff' }}>
              <ShieldCheck size={24} />
            </div>
            <div>
              <div style={{ fontSize: '20px', fontWeight: 800, color: '#0f172a' }}>กำหนดสิทธิ์การใช้งาน (Permission Matrix)</div>
              <div style={{ fontSize: '12px', color: '#64748b' }}>แสดงเฉพาะเมนูที่เปิดใช้งาน (ตัดรายการซ้ำซ้อนออกอัตโนมัติ)</div>
            </div>
          </div>
          <button onClick={handleSaveMatrix} disabled={saving || loading} style={{ padding: '10px 20px', borderRadius: '12px', border: 'none', background: saving ? '#94a3b8' : 'linear-gradient(135deg, #059669, #10b981)', color: '#ffffff', fontWeight: 800, fontSize: '13px', cursor: saving ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Save size={16} /> {saving ? 'กำลังบันทึก...' : 'บันทึกตารางสิทธิ์นี้'}
          </button>
        </div>

        {/* โหมด */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '14px' }}>
          <button type="button" onClick={() => setTargetMode('TIER')} style={{ padding: '8px 16px', borderRadius: '10px', border: 'none', fontWeight: 800, fontSize: '13px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', backgroundColor: targetMode === 'TIER' ? '#2563eb' : '#e2e8f0', color: targetMode === 'TIER' ? '#ffffff' : '#334155' }}>
            <Users size={15} /> ระดับประชาชน / แพ็กเกจ (Tier)
          </button>
          <button type="button" onClick={() => setTargetMode('ORG')} style={{ padding: '8px 16px', borderRadius: '10px', border: 'none', fontWeight: 800, fontSize: '13px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', backgroundColor: targetMode === 'ORG' ? '#2563eb' : '#e2e8f0', color: targetMode === 'ORG' ? '#ffffff' : '#334155' }}>
            <Building2 size={15} /> โครงสร้างองค์กร (หน่วยงาน → ตำแหน่ง)
          </button>
        </div>

        {/* ตัวกรอง */}
        <div style={{ backgroundColor: '#f8fafc', padding: '14px', borderRadius: '14px', border: '1px solid #e2e8f0', marginBottom: '14px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '10px' }}>
          <div>
            <label style={{ fontSize: '11px', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>1. แอปพลิเคชัน</label>
            <select value={selectedApp} onChange={(e) => { setSelectedApp(e.target.value); setSelectedOrg(''); setSelectedDept(''); setSelectedPos(''); }} style={selectStyle}>
              {apps.map((a) => <option key={a.app_code} value={a.app_code}>{a.app_name}</option>)}
            </select>
          </div>

          {targetMode === 'TIER' ? (
            <div style={{ gridColumn: 'span 2' }}>
              <label style={{ fontSize: '11px', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>2. ระดับผู้ใช้งาน / แพ็กเกจ</label>
              <select value={selectedTier} onChange={(e) => setSelectedTier(e.target.value)} style={selectStyle}>
                {tiers.map((t) => <option key={t.tier_code} value={t.tier_code}>{t.tier_name}</option>)}
              </select>
            </div>
          ) : (
            <>
              <div>
                <label style={{ fontSize: '11px', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>2. หน่วยงาน</label>
                <select value={selectedOrg} onChange={(e) => { setSelectedOrg(e.target.value); setSelectedDept(''); setSelectedPos(''); }} style={selectStyle}>
                  <option value="">-- ทุกหน่วยงาน --</option>
                  {filteredOrgs.map((o) => <option key={o.org_id} value={o.org_id}>{o.org_name}</option>)}
                </select>
              </div>
              <div>
                <label style={{ fontSize: '11px', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>3. แผนก</label>
                <select value={selectedDept} onChange={(e) => { setSelectedDept(e.target.value); setSelectedPos(''); }} style={selectStyle}>
                  <option value="">-- ทุกแผนก --</option>
                  {filteredDepts.map((d) => <option key={d.department_id} value={d.department_id}>{d.department_name}</option>)}
                </select>
              </div>
              <div>
                <label style={{ fontSize: '11px', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>4. ตำแหน่ง</label>
                <select value={selectedPos} onChange={(e) => setSelectedPos(e.target.value)} style={selectStyle}>
                  <option value="">-- ทุกตำแหน่ง --</option>
                  {filteredPositions.map((p) => <option key={p.position_id} value={p.position_id}>{p.position_name}</option>)}
                </select>
              </div>
            </>
          )}
        </div>

        {/* ค้นหา + ปุ่มลัด */}
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '10px', marginBottom: '14px' }}>
          <div style={{ position: 'relative', flex: '1 1 240px', maxWidth: '340px' }}>
            <Search size={14} color="#64748b" style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)' }} />
            <input type="text" placeholder="ค้นหาชื่อเมนู หรือ Route..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} style={{ ...selectStyle, paddingLeft: '32px', fontWeight: 500 }} />
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
            <button type="button" onClick={() => toggleAllGroupsCollapse(false)} style={{ padding: '6px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#ffffff', color: '#334155', fontSize: '12px', fontWeight: 700, cursor: 'pointer' }}>กางทั้งหมด</button>
            <button type="button" onClick={() => toggleAllGroupsCollapse(true)} style={{ padding: '6px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#ffffff', color: '#334155', fontSize: '12px', fontWeight: 700, cursor: 'pointer' }}>พับทั้งหมด</button>
            <button type="button" onClick={() => setAllMatrix(true)} style={{ padding: '6px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#ffffff', color: '#059669', fontSize: '12px', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}><CheckSquare size={13} /> ติ๊กหมด</button>
            <button type="button" onClick={() => setAllMatrix(false)} style={{ padding: '6px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#ffffff', color: '#dc2626', fontSize: '12px', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}><Square size={13} /> ล้างหมด</button>
            <button type="button" onClick={fetchMatrix} style={{ padding: '6px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#ffffff', color: '#334155', fontSize: '12px', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}><RefreshCw size={13} /> รีโหลด</button>
          </div>
        </div>

        {/* ตาราง */}
        {loading ? (
          <div style={{ padding: '40px', textAlign: 'center', color: '#64748b' }}>กำลังโหลดตารางสิทธิ์...</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {Object.entries(groupedMenus).map(([groupName, items]) => {
              const isCollapsed = !!collapsedGroups[groupName];
              const allGroupChecked = items.every((r) => r.can_view && r.can_create && r.can_edit && r.can_delete && r.can_approve);
              return (
                <div key={groupName} style={{ backgroundColor: '#ffffff', borderRadius: '14px', border: '1px solid #cbd5e1', overflow: 'hidden' }}>
                  <div style={{ padding: '11px 15px', background: 'linear-gradient(90deg, #eff6ff, #f8fafc)', borderBottom: isCollapsed ? 'none' : '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                    <div onClick={() => setCollapsedGroups((prev) => ({ ...prev, [groupName]: !prev[groupName] }))} style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', flex: 1 }}>
                      {isCollapsed ? <ChevronRight size={17} color="#64748b" /> : <ChevronDown size={17} color="#2563eb" />}
                      <FolderOpen size={17} color="#2563eb" />
                      <span style={{ fontWeight: 800, fontSize: '14px', color: '#1e3a8a' }}>{groupName}</span>
                      <span style={{ padding: '2px 8px', borderRadius: '999px', backgroundColor: '#dbeafe', color: '#1e40af', fontSize: '11px', fontWeight: 700 }}>{items.length} เมนู</span>
                    </div>
                    <button type="button" onClick={() => toggleGroupAll(groupName)} style={{ padding: '4px 10px', borderRadius: '8px', border: '1px solid #93c5fd', backgroundColor: allGroupChecked ? '#2563eb' : '#ffffff', color: allGroupChecked ? '#ffffff' : '#1d4ed8', fontSize: '11px', fontWeight: 700, cursor: 'pointer' }}>
                      {allGroupChecked ? '✓ เลือกทั้งกรุ๊ปแล้ว' : 'เลือกทั้งกรุ๊ป'}
                    </button>
                  </div>

                  {!isCollapsed && (
                    <div style={{ overflowX: 'auto' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                        <thead>
                          <tr style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569' }}>
                            <th style={{ padding: '9px 14px', textAlign: 'left' }}>ชื่อเมนู / เส้นทาง</th>
                            {PERM_COLS.map((col) => (
                              <th key={col.key} style={{ padding: '9px 8px', textAlign: 'center', color: col.color, fontWeight: 800 }}>{col.label}</th>
                            ))}
                            <th style={{ padding: '9px 8px', textAlign: 'center' }}>ทั้งแถว</th>
                          </tr>
                        </thead>
                        <tbody>
                          {items.map((row) => {
                            const allRowChecked = row.can_view && row.can_create && row.can_edit && row.can_delete && row.can_approve;
                            return (
                              <tr key={row.menu_id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                                <td style={{ padding: '10px 14px' }}>
                                  <div style={{ fontWeight: 700, color: '#0f172a' }}>{row.menu_name}</div>
                                  <div style={{ fontSize: '11px', fontFamily: 'monospace', color: '#4338ca' }}>{row.route_path}</div>
                                </td>
                                {PERM_COLS.map((col) => (
                                  <td key={col.key} style={{ padding: '10px 8px', textAlign: 'center' }}>
                                    <input type="checkbox" checked={Boolean(row[col.key])} onChange={() => toggleCell(row.menu_id, col.key)} style={{ width: '17px', height: '17px', margin: 0, cursor: 'pointer', accentColor: '#2563eb' }} />
                                  </td>
                                ))}
                                <td style={{ padding: '10px 8px', textAlign: 'center' }}>
                                  <button type="button" onClick={() => toggleRowAll(row.menu_id)} style={{ padding: '3px 9px', borderRadius: '6px', border: '1px solid #cbd5e1', backgroundColor: allRowChecked ? '#dbeafe' : '#f8fafc', color: allRowChecked ? '#1d4ed8' : '#64748b', fontSize: '11px', fontWeight: 700, cursor: 'pointer' }}>
                                    {allRowChecked ? 'ครบ' : 'เลือก'}
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default PermissionMatrix;
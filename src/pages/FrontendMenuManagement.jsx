import React, { useState, useEffect, useMemo } from 'react';
import {
  Layers, Plus, Edit3, Save, X, Shield, Search,
  Eye, EyeOff, FolderPlus, ListTree, Users, AppWindow
} from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'https://api.banrao.life';

const VISIBILITY_RULES = [
  { value: 'MATRIX', label: '🛡️ ตามตารางสิทธิ์ Matrix / Tier', bg: '#e0f2fe', color: '#0369a1' },
  { value: 'ALL', label: '🌐 ทุกคนเห็น (ไม่ต้องเช็กสิทธิ์)', bg: '#dcfce7', color: '#15803d' },
  { value: 'COMMITTEE_ROLE', label: '👥 เฉพาะตำแหน่ง/กรรมการที่เลือก', bg: '#fef3c7', color: '#b45309' },
  { value: 'VILLAGE_COMMITTEE_ACTIVE', label: '🏘️ เฉพาะหมู่บ้านที่เปิดผังนี้', bg: '#f3e8ff', color: '#7e22ce' },
  { value: 'HAS_WALLET', label: '💳 เฉพาะคนที่มีกระเป๋าเงิน (Active)', bg: '#ccfbf1', color: '#0f766e' },
  { value: 'HAS_SHOP', label: '🏪 เฉพาะคนที่มีร้านค้า', bg: '#ffedd5', color: '#c2410c' }
];

const COMMITTEE_TYPES = [
  { value: '', label: '-- ไม่เจาะจงผัง (เช็กทุกผัง) --' },
  { value: 'LEADER', label: 'LEADER (ผังผู้นำชุมชน / ผู้ใหญ่บ้าน)' },
  { value: 'WATER', label: 'WATER (ผังคณะกรรมการประปาหมู่บ้าน)' },
  { value: 'FUND', label: 'FUND (ผังกองทุนหมู่บ้าน)' },
  { value: 'WELFARE', label: 'WELFARE (ผังสวัสดิการชุมชน)' }
];

const FrontendMenuManagement = () => {
  const [activeTab, setActiveTab] = useState('menus');
  const [loading, setLoading] = useState(true);

  const [apps, setApps] = useState([]);
  const [groups, setGroups] = useState([]);
  const [menus, setMenus] = useState([]);
  const [organizations, setOrganizations] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [positions, setPositions] = useState([]);

  const [selectedApp, setSelectedApp] = useState('');
  const [filterGroupId, setFilterGroupId] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [hideInactive, setHideInactive] = useState(true);

  const [modalOrgId, setModalOrgId] = useState('');
  const [modalDeptId, setModalDeptId] = useState('');

  const [groupModalOpen, setGroupModalOpen] = useState(false);
  const [editingGroupId, setEditingGroupId] = useState(null);
  const [groupForm, setGroupForm] = useState({ app_code: '', group_name: '', display_order: 1, is_active: true });

  const [menuModalOpen, setMenuModalOpen] = useState(false);
  const [editingMenuId, setEditingMenuId] = useState(null);
  const [menuForm, setMenuForm] = useState({
    app_code: '',
    group_id: '',
    menu_name: '',
    route_path: '',
    icon_name: 'Activity',
    display_order: 1,
    is_active: true,
    visibility_rule: 'MATRIX',
    required_committee_type: '',
    selected_roles: []
  });

  const fetchOverview = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/admin/frontend-menus/overview`);
      const data = await res.json();
      if (data.success) {
        const fetchedApps = data.apps || [];
        setApps(fetchedApps);
        setGroups(data.groups || []);
        setMenus(data.menus || []);
        setOrganizations(data.organizations || []);
        setDepartments(data.departments || []);
        setPositions(data.positions || []);
        setSelectedApp((prev) => prev || fetchedApps[0]?.app_code || '');
      }
    } catch (err) {
      alert('โหลดข้อมูลไม่สำเร็จ: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOverview();
  }, []);

  const appGroups = useMemo(
    () => groups.filter((g) => (g.app_code || 'BANRAO_WEB') === selectedApp),
    [groups, selectedApp]
  );

  const appMenus = useMemo(
    () => menus.filter((m) => (m.app_code || 'BANRAO_WEB') === selectedApp),
    [menus, selectedApp]
  );

  // กรองเมนูให้สะอาด ไม่ซ้ำซ้อน ค้นหาง่าย
  const filteredMenus = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return appMenus.filter((m) => {
      if (hideInactive && m.is_active === false) return false;
      if (filterGroupId !== 'ALL' && String(m.group_id) !== String(filterGroupId)) return false;
      if (q) {
        const name = String(m.menu_name || '').toLowerCase();
        const route = String(m.route_path || m.path || '').toLowerCase();
        const grp = String(m.group_name || '').toLowerCase();
        if (!name.includes(q) && !route.includes(q) && !grp.includes(q)) return false;
      }
      return true;
    });
  }, [appMenus, hideInactive, filterGroupId, searchTerm]);

  // ตัดชื่อตำแหน่งที่ซ้ำกันออก
  const getUniqueRoleLabels = (rawRoles) => {
    const arr = Array.isArray(rawRoles) ? rawRoles : [];
    const labels = arr.map((r) => {
      const posObj = positions.find((p) => String(p.position_id) === String(r) || p.position_name === r);
      return posObj ? posObj.position_name : String(r);
    });
    return Array.from(new Set(labels.filter(Boolean)));
  };

  // ==========================
  // จัดการกรุ๊ปเมนู
  // ==========================
  const openAddGroup = () => {
    setEditingGroupId(null);
    setGroupForm({ app_code: selectedApp, group_name: '', display_order: appGroups.length + 1, is_active: true });
    setGroupModalOpen(true);
  };

  const openEditGroup = (g) => {
    setEditingGroupId(g.group_id);
    setGroupForm({
      app_code: g.app_code || selectedApp,
      group_name: g.group_name || '',
      display_order: g.display_order || 1,
      is_active: g.is_active !== false
    });
    setGroupModalOpen(true);
  };

  const handleSaveGroup = async (e) => {
    e.preventDefault();
    const url = editingGroupId
      ? `${API_URL}/api/admin/frontend-menu-groups/${editingGroupId}`
      : `${API_URL}/api/admin/frontend-menu-groups`;
    try {
      const res = await fetch(url, {
        method: editingGroupId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(groupForm)
      });
      const data = await res.json();
      if (data.success) {
        setGroupModalOpen(false);
        fetchOverview();
      } else {
        alert('❌ ' + data.message);
      }
    } catch (err) {
      alert('❌ บันทึกไม่สำเร็จ: ' + err.message);
    }
  };

  const handleToggleGroupActive = async (g) => {
    try {
      const res = await fetch(`${API_URL}/api/admin/frontend-menu-groups/${g.group_id}/toggle`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_active: g.is_active === false })
      });
      const data = await res.json();
      if (data.success) fetchOverview();
    } catch {
      alert('❌ เปลี่ยนสถานะกรุ๊ปไม่สำเร็จ');
    }
  };

  // ==========================
  // จัดการเมนูย่อย
  // ==========================
  const openAddMenu = () => {
    setEditingMenuId(null);
    setModalOrgId('');
    setModalDeptId('');
    const activeGroups = appGroups.filter((g) => g.is_active !== false);
    setMenuForm({
      app_code: selectedApp,
      group_id: activeGroups[0]?.group_id || appGroups[0]?.group_id || '',
      menu_name: '',
      route_path: '',
      icon_name: 'Activity',
      display_order: appMenus.length + 1,
      is_active: true,
      visibility_rule: 'MATRIX',
      required_committee_type: '',
      selected_roles: []
    });
    setMenuModalOpen(true);
  };

  const openEditMenu = (m) => {
    setEditingMenuId(m.menu_id);
    setModalOrgId('');
    setModalDeptId('');
    const uniqueRoles = getUniqueRoleLabels(m.selected_roles);
    setMenuForm({
      app_code: m.app_code || selectedApp,
      group_id: m.group_id || '',
      menu_name: m.menu_name || '',
      route_path: m.route_path || m.path || '',
      icon_name: m.icon_name || 'Activity',
      display_order: m.display_order || 1,
      is_active: m.is_active !== false,
      visibility_rule: m.visibility_rule || (uniqueRoles.length > 0 ? 'COMMITTEE_ROLE' : 'MATRIX'),
      required_committee_type: m.required_committee_type || '',
      selected_roles: uniqueRoles
    });
    setMenuModalOpen(true);
  };

  // เก็บเป็นชื่อตำแหน่ง (ไม่ซ้ำ) เพื่อให้ตรงกับ /api/sidebar-menus/:accountId 100%
  const toggleRoleSelection = (posName) => {
    setMenuForm((prev) => {
      const exists = prev.selected_roles.includes(posName);
      return {
        ...prev,
        selected_roles: exists
          ? prev.selected_roles.filter((r) => r !== posName)
          : [...prev.selected_roles, posName]
      };
    });
  };

  const handleSaveMenu = async (e) => {
    e.preventDefault();
    const url = editingMenuId
      ? `${API_URL}/api/admin/frontend-menus/${editingMenuId}`
      : `${API_URL}/api/admin/frontend-menus`;
    try {
      const res = await fetch(url, {
        method: editingMenuId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...menuForm,
          selected_roles: menuForm.visibility_rule === 'COMMITTEE_ROLE' ? menuForm.selected_roles : []
        })
      });
      const data = await res.json();
      if (data.success) {
        setMenuModalOpen(false);
        fetchOverview();
        window.dispatchEvent(new Event('menuUpdated'));
      } else {
        alert('❌ ' + data.message);
      }
    } catch (err) {
      alert('❌ บันทึกไม่สำเร็จ: ' + err.message);
    }
  };

  const handleToggleMenuActive = async (m) => {
    try {
      const res = await fetch(`${API_URL}/api/admin/frontend-menus/${m.menu_id}/toggle`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_active: m.is_active === false })
      });
      const data = await res.json();
      if (data.success) {
        fetchOverview();
        window.dispatchEvent(new Event('menuUpdated'));
      }
    } catch {
      alert('❌ เปลี่ยนสถานะเมนูไม่สำเร็จ');
    }
  };

  const inputStyle = {
    width: '100%', padding: '10px 12px', borderRadius: '10px',
    border: '1px solid #cbd5e1', backgroundColor: '#ffffff',
    fontSize: '13px', color: '#1e293b', boxSizing: 'border-box', outline: 'none'
  };

  const modalAppGroups = groups.filter(
    (g) => (g.app_code || 'BANRAO_WEB') === menuForm.app_code && g.is_active !== false
  );
  const modalOrgs = organizations.filter((o) => !o.app_code || o.app_code === menuForm.app_code);
  const modalDepts = modalOrgId ? departments.filter((d) => String(d.org_id) === String(modalOrgId)) : [];
  const modalFilteredPositions = positions.filter((p) => {
    if (modalDeptId) return String(p.dept_id) === String(modalDeptId);
    if (modalOrgId) return String(p.org_id) === String(modalOrgId);
    return false;
  });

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
        <div style={{
          display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between',
          gap: '16px', paddingBottom: '18px', marginBottom: '18px',
          borderBottom: '1px solid #e2e8f0'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div style={{
              width: '48px', height: '48px', borderRadius: '14px',
              background: 'linear-gradient(135deg, #2563eb, #4f46e5)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ffffff', flexShrink: 0
            }}>
              <Layers size={24} />
            </div>
            <div>
              <div style={{ fontSize: '20px', fontWeight: 800, color: '#0f172a' }}>
                จัดการกรุ๊ปและเมนู (Master Menus)
              </div>
              <div style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>
                ตั้งค่าเมนูและกฎการแสดงผล Sidebar ให้ตรงกับระบบ Login ในหน้าเดียว
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '10px' }}>
            <button onClick={openAddGroup} style={{ padding: '9px 14px', borderRadius: '10px', border: '1px solid #cbd5e1', backgroundColor: '#ffffff', color: '#334155', fontWeight: 700, fontSize: '13px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <FolderPlus size={15} /> เพิ่มกรุ๊ป
            </button>
            <button onClick={openAddMenu} style={{ padding: '9px 16px', borderRadius: '10px', border: 'none', background: 'linear-gradient(135deg, #2563eb, #4f46e5)', color: '#ffffff', fontWeight: 700, fontSize: '13px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Plus size={15} /> เพิ่มเมนูใหม่
            </button>
          </div>
        </div>

        {/* แถบเลือกแอป + แท็บ */}
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '12px', marginBottom: '16px' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '12px', fontWeight: 800, color: '#1e3a8a', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
              <AppWindow size={16} color="#2563eb" /> แอป:
            </span>
            {apps.map((app) => {
              const active = selectedApp === app.app_code;
              return (
                <button
                  key={app.app_code}
                  type="button"
                  onClick={() => { setSelectedApp(app.app_code); setFilterGroupId('ALL'); }}
                  style={{
                    padding: '7px 12px', borderRadius: '10px', fontSize: '12px', fontWeight: 700, cursor: 'pointer',
                    border: active ? '1.5px solid #2563eb' : '1px solid #cbd5e1',
                    backgroundColor: active ? '#eff6ff' : '#ffffff',
                    color: active ? '#1d4ed8' : '#475569'
                  }}
                >
                  {app.app_name}
                </button>
              );
            })}
          </div>

          <div style={{ display: 'flex', gap: '8px' }}>
            <button onClick={() => setActiveTab('menus')} style={{ padding: '8px 16px', borderRadius: '10px', border: 'none', fontWeight: 700, fontSize: '13px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', backgroundColor: activeTab === 'menus' ? '#2563eb' : '#e2e8f0', color: activeTab === 'menus' ? '#ffffff' : '#475569' }}>
              <ListTree size={15} /> เมนูย่อย ({filteredMenus.length})
            </button>
            <button onClick={() => setActiveTab('groups')} style={{ padding: '8px 16px', borderRadius: '10px', border: 'none', fontWeight: 700, fontSize: '13px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', backgroundColor: activeTab === 'groups' ? '#2563eb' : '#e2e8f0', color: activeTab === 'groups' ? '#ffffff' : '#475569' }}>
              <Layers size={15} /> กรุ๊ปเมนู ({appGroups.length})
            </button>
          </div>
        </div>

        {loading ? (
          <div style={{ padding: '40px', textAlign: 'center', color: '#64748b' }}>กำลังโหลดข้อมูล...</div>
        ) : activeTab === 'menus' ? (
          <div>
            {/* แถบค้นหา + กรองกรุ๊ปแบบ Dropdown (แทนปุ่มที่ล้นจอ) */}
            <div style={{
              display: 'grid', gridTemplateColumns: 'minmax(200px, 1.4fr) minmax(180px, 1fr) auto',
              gap: '10px', alignItems: 'center', marginBottom: '14px',
              backgroundColor: '#f8fafc', padding: '12px', borderRadius: '14px', border: '1px solid #e2e8f0'
            }}>
              <div style={{ position: 'relative' }}>
                <Search size={15} color="#64748b" style={{ position: 'absolute', left: '11px', top: '50%', transform: 'translateY(-50%)' }} />
                <input
                  type="text"
                  placeholder="ค้นหาชื่อเมนู หรือ Route (เช่น /water, /profile)..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  style={{ ...inputStyle, paddingLeft: '34px' }}
                />
              </div>

              <select value={filterGroupId} onChange={(e) => setFilterGroupId(e.target.value)} style={inputStyle}>
                <option value="ALL">-- ทุกกรุ๊ปเมนู ({appMenus.length}) --</option>
                {appGroups.map((g) => (
                  <option key={g.group_id} value={g.group_id}>
                    {g.group_name} {g.is_active === false ? '(ปิด)' : ''}
                  </option>
                ))}
              </select>

              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 700, color: '#334155', cursor: 'pointer', whiteSpace: 'nowrap' }}>
                <input
                  type="checkbox"
                  checked={hideInactive}
                  onChange={(e) => setHideInactive(e.target.checked)}
                  style={{ width: '16px', height: '16px', margin: 0, accentColor: '#2563eb' }}
                />
                ซ่อนเมนูที่ปิดไว้
              </label>
            </div>

            <div style={{ overflowX: 'auto', backgroundColor: '#ffffff', borderRadius: '14px', border: '1px solid #e2e8f0' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                <thead>
                  <tr style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0', textAlign: 'left', color: '#475569' }}>
                    <th style={{ padding: '11px 14px' }}>ลำดับ</th>
                    <th style={{ padding: '11px 14px' }}>ชื่อเมนู / กรุ๊ป</th>
                    <th style={{ padding: '11px 14px' }}>เส้นทาง (Route)</th>
                    <th style={{ padding: '11px 14px' }}>กฎการแสดงผล / สิทธิ์</th>
                    <th style={{ padding: '11px 14px', textAlign: 'center' }}>สถานะ</th>
                    <th style={{ padding: '11px 14px', textAlign: 'right' }}>แก้ไข</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredMenus.map((m) => {
                    const uniqueRoles = getUniqueRoleLabels(m.selected_roles);
                    const ruleKey = m.visibility_rule || (uniqueRoles.length > 0 ? 'COMMITTEE_ROLE' : 'MATRIX');
                    const ruleObj = VISIBILITY_RULES.find((r) => r.value === ruleKey) || VISIBILITY_RULES[0];
                    return (
                      <tr key={m.menu_id} style={{ borderBottom: '1px solid #f1f5f9', opacity: m.is_active === false ? 0.5 : 1 }}>
                        <td style={{ padding: '11px 14px', fontWeight: 700, color: '#64748b' }}>#{m.display_order || 0}</td>
                        <td style={{ padding: '11px 14px' }}>
                          <div style={{ fontWeight: 700, color: '#0f172a' }}>{m.menu_name}</div>
                          <div style={{ fontSize: '11px', color: '#64748b' }}>📁 {m.group_name || 'ไม่ระบุกรุ๊ป'}</div>
                        </td>
                        <td style={{ padding: '11px 14px', fontFamily: 'monospace', color: '#4338ca', fontWeight: 600 }}>
                          {m.route_path || m.path}
                        </td>
                        <td style={{ padding: '11px 14px' }}>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', alignItems: 'center' }}>
                            <span style={{ padding: '3px 9px', borderRadius: '999px', backgroundColor: ruleObj.bg, color: ruleObj.color, fontSize: '11px', fontWeight: 700 }}>
                              {ruleObj.label}
                            </span>
                            {m.required_committee_type && (
                              <span style={{ padding: '3px 8px', borderRadius: '999px', backgroundColor: '#e2e8f0', color: '#334155', fontSize: '10px', fontWeight: 800 }}>
                                ผัง: {m.required_committee_type}
                              </span>
                            )}
                            {ruleKey === 'COMMITTEE_ROLE' && uniqueRoles.map((label, i) => (
                              <span key={i} style={{ padding: '2px 8px', borderRadius: '999px', backgroundColor: '#dcfce7', color: '#15803d', fontSize: '11px', fontWeight: 700 }}>
                                {label}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td style={{ padding: '11px 14px', textAlign: 'center' }}>
                          <button
                            onClick={() => handleToggleMenuActive(m)}
                            style={{
                              padding: '4px 10px', borderRadius: '8px', border: 'none', cursor: 'pointer',
                              fontSize: '11px', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '4px',
                              backgroundColor: m.is_active !== false ? '#d1fae5' : '#fee2e2',
                              color: m.is_active !== false ? '#047857' : '#b91c1c'
                            }}
                          >
                            {m.is_active !== false ? <><Eye size={12} /> เปิด</> : <><EyeOff size={12} /> ปิด</>}
                          </button>
                        </td>
                        <td style={{ padding: '11px 14px', textAlign: 'right' }}>
                          <button onClick={() => openEditMenu(m)} style={{ background: 'none', border: 'none', color: '#2563eb', cursor: 'pointer' }} title="แก้ไข">
                            <Edit3 size={16} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '14px' }}>
            {appGroups.map((g) => {
              const count = appMenus.filter((m) => m.group_id === g.group_id).length;
              return (
                <div key={g.group_id} style={{
                  backgroundColor: '#ffffff', borderRadius: '14px', padding: '16px',
                  border: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  opacity: g.is_active === false ? 0.55 : 1
                }}>
                  <div>
                    <div style={{ fontSize: '11px', fontWeight: 700, color: '#64748b' }}>ลำดับที่ {g.display_order || 1}</div>
                    <div style={{ fontSize: '15px', fontWeight: 800, color: '#0f172a', margin: '3px 0' }}>{g.group_name}</div>
                    <div style={{ fontSize: '12px', color: '#4f46e5', fontWeight: 600 }}>มีเมนูย่อย {count} รายการ</div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <button onClick={() => handleToggleGroupActive(g)} style={{ padding: '5px 10px', borderRadius: '8px', border: 'none', cursor: 'pointer', fontSize: '11px', fontWeight: 700, backgroundColor: g.is_active !== false ? '#d1fae5' : '#fee2e2', color: g.is_active !== false ? '#047857' : '#b91c1c' }}>
                      {g.is_active !== false ? 'เปิด' : 'ปิด'}
                    </button>
                    <button onClick={() => openEditGroup(g)} style={{ padding: '7px', borderRadius: '8px', border: '1px solid #e2e8f0', backgroundColor: '#f8fafc', color: '#2563eb', cursor: 'pointer' }}>
                      <Edit3 size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal เพิ่ม/แก้ไข กรุ๊ปเมนู */}
      {groupModalOpen && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15, 23, 42, 0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '16px' }}>
          <form onSubmit={handleSaveGroup} style={{ backgroundColor: '#ffffff', borderRadius: '20px', width: '100%', maxWidth: '420px', overflow: 'hidden' }}>
            <div style={{ backgroundColor: '#2563eb', color: '#ffffff', padding: '15px 18px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontWeight: 800, fontSize: '15px' }}>{editingGroupId ? 'แก้ไขกรุ๊ปเมนู' : 'เพิ่มกรุ๊ปเมนูใหม่'}</span>
              <button type="button" onClick={() => setGroupModalOpen(false)} style={{ background: 'none', border: 'none', color: '#ffffff', cursor: 'pointer' }}><X size={18} /></button>
            </div>
            <div style={{ padding: '18px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ fontSize: '12px', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '5px' }}>แอปพลิเคชัน *</label>
                <select required value={groupForm.app_code} onChange={(e) => setGroupForm({ ...groupForm, app_code: e.target.value })} style={inputStyle}>
                  {apps.map((a) => <option key={a.app_code} value={a.app_code}>{a.app_name}</option>)}
                </select>
              </div>
              <div>
                <label style={{ fontSize: '12px', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '5px' }}>ชื่อกรุ๊ปเมนู *</label>
                <input required type="text" value={groupForm.group_name} onChange={(e) => setGroupForm({ ...groupForm, group_name: e.target.value })} style={inputStyle} />
              </div>
              <div>
                <label style={{ fontSize: '12px', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '5px' }}>ลำดับการแสดงผล</label>
                <input type="number" value={groupForm.display_order} onChange={(e) => setGroupForm({ ...groupForm, display_order: e.target.value })} style={inputStyle} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '6px' }}>
                <button type="button" onClick={() => setGroupModalOpen(false)} style={{ padding: '9px 16px', borderRadius: '10px', border: '1px solid #cbd5e1', backgroundColor: '#ffffff', color: '#334155', fontWeight: 700, cursor: 'pointer' }}>ยกเลิก</button>
                <button type="submit" style={{ padding: '9px 18px', borderRadius: '10px', border: 'none', backgroundColor: '#2563eb', color: '#ffffff', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Save size={15} /> บันทึก
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Modal เพิ่ม/แก้ไข เมนูย่อย */}
      {menuModalOpen && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15, 23, 42, 0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '16px' }}>
          <form onSubmit={handleSaveMenu} style={{ backgroundColor: '#ffffff', borderRadius: '20px', width: '100%', maxWidth: '600px', maxHeight: '92vh', overflowY: 'auto' }}>
            <div style={{ backgroundColor: '#2563eb', color: '#ffffff', padding: '15px 18px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'sticky', top: 0, zIndex: 10 }}>
              <span style={{ fontWeight: 800, fontSize: '15px' }}>{editingMenuId ? 'แก้ไขเมนูย่อย' : 'สร้างเมนูย่อยใหม่'}</span>
              <button type="button" onClick={() => setMenuModalOpen(false)} style={{ background: 'none', border: 'none', color: '#ffffff', cursor: 'pointer' }}><X size={18} /></button>
            </div>
            <div style={{ padding: '18px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ fontSize: '12px', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '5px' }}>แอปพลิเคชัน *</label>
                  <select required value={menuForm.app_code} onChange={(e) => { setMenuForm({ ...menuForm, app_code: e.target.value, group_id: '' }); setModalOrgId(''); setModalDeptId(''); }} style={inputStyle}>
                    {apps.map((a) => <option key={a.app_code} value={a.app_code}>{a.app_name}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: '12px', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '5px' }}>กรุ๊ปเมนู *</label>
                  <select required value={menuForm.group_id} onChange={(e) => setMenuForm({ ...menuForm, group_id: e.target.value })} style={inputStyle}>
                    <option value="">-- เลือกกรุ๊ปเมนู --</option>
                    {modalAppGroups.map((g) => <option key={g.group_id} value={g.group_id}>{g.group_name}</option>)}
                  </select>
                </div>
              </div>

              <div>
                <label style={{ fontSize: '12px', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '5px' }}>ชื่อเมนู *</label>
                <input required type="text" value={menuForm.menu_name} onChange={(e) => setMenuForm({ ...menuForm, menu_name: e.target.value })} style={inputStyle} />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 80px', gap: '10px' }}>
                <div>
                  <label style={{ fontSize: '12px', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '5px' }}>เส้นทาง (Route) *</label>
                  <input required type="text" value={menuForm.route_path} onChange={(e) => setMenuForm({ ...menuForm, route_path: e.target.value })} style={inputStyle} />
                </div>
                <div>
                  <label style={{ fontSize: '12px', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '5px' }}>ไอคอน (Lucide)</label>
                  <input type="text" value={menuForm.icon_name} onChange={(e) => setMenuForm({ ...menuForm, icon_name: e.target.value })} style={inputStyle} />
                </div>
                <div>
                  <label style={{ fontSize: '12px', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '5px' }}>ลำดับ</label>
                  <input type="number" value={menuForm.display_order} onChange={(e) => setMenuForm({ ...menuForm, display_order: e.target.value })} style={inputStyle} />
                </div>
              </div>

              {/* กฎการแสดงผล Sidebar */}
              <div style={{ backgroundColor: '#f8fafc', padding: '14px', borderRadius: '14px', border: '1px solid #e2e8f0' }}>
                <div style={{ fontSize: '13px', fontWeight: 800, color: '#1e3a8a', marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Shield size={15} /> เงื่อนไขการแสดงเมนูใน Sidebar
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '10px' }}>
                  <div>
                    <label style={{ fontSize: '11px', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '4px' }}>กฎการแสดงผล (Visibility Rule)</label>
                    <select value={menuForm.visibility_rule} onChange={(e) => setMenuForm({ ...menuForm, visibility_rule: e.target.value })} style={inputStyle}>
                      {VISIBILITY_RULES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
                    </select>
                  </div>
                  {(menuForm.visibility_rule === 'COMMITTEE_ROLE' || menuForm.visibility_rule === 'VILLAGE_COMMITTEE_ACTIVE') && (
                    <div>
                      <label style={{ fontSize: '11px', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '4px' }}>ผังคณะกรรมการที่บังคับ</label>
                      <select value={menuForm.required_committee_type} onChange={(e) => setMenuForm({ ...menuForm, required_committee_type: e.target.value })} style={inputStyle}>
                        {COMMITTEE_TYPES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
                      </select>
                    </div>
                  )}
                </div>

                {/* แสดงช่องเลือกตำแหน่งเฉพาะตอนเลือกกฎ COMMITTEE_ROLE */}
                {menuForm.visibility_rule === 'COMMITTEE_ROLE' && (
                  <div style={{ marginTop: '10px', paddingTop: '10px', borderTop: '1px dashed #cbd5e1' }}>
                    {menuForm.selected_roles.length > 0 && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '10px', padding: '8px', backgroundColor: '#ffffff', borderRadius: '10px', border: '1px solid #dbeafe' }}>
                        {menuForm.selected_roles.map((r, i) => (
                          <span key={i} style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '3px 9px', borderRadius: '999px', backgroundColor: '#dbeafe', color: '#1e40af', fontSize: '11px', fontWeight: 700 }}>
                            {r}
                            <button type="button" onClick={() => toggleRoleSelection(r)} style={{ background: 'none', border: 'none', color: '#1e40af', cursor: 'pointer', padding: 0, display: 'flex' }}><X size={12} /></button>
                          </span>
                        ))}
                      </div>
                    )}

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '10px' }}>
                      <select value={modalOrgId} onChange={(e) => { setModalOrgId(e.target.value); setModalDeptId(''); }} style={inputStyle}>
                        <option value="">-- เลือกหน่วยงานเพื่อเพิ่มตำแหน่ง --</option>
                        {modalOrgs.map((o) => <option key={o.org_id} value={o.org_id}>{o.org_name}</option>)}
                      </select>
                      <select value={modalDeptId} onChange={(e) => setModalDeptId(e.target.value)} disabled={!modalOrgId} style={{ ...inputStyle, opacity: !modalOrgId ? 0.6 : 1 }}>
                        <option value="">-- ทุกแผนก --</option>
                        {modalDepts.map((d) => <option key={d.department_id} value={d.department_id}>{d.department_name}</option>)}
                      </select>
                    </div>

                      {modalOrgId && (
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(155px, 1fr))', gap: '6px' }}>
                        {modalFilteredPositions.map((pos) => {
                          const checked = menuForm.selected_roles.includes(pos.position_name);
                          return (
                            <label
                              key={pos.position_id}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '6px',
                                padding: '7px 9px',
                                borderRadius: '8px',
                                border: checked ? '1.5px solid #2563eb' : '1px solid #cbd5e1',
                                backgroundColor: checked ? '#eff6ff' : '#ffffff',
                                color: checked ? '#1e40af' : '#0f172a',
                                fontSize: '12px',
                                fontWeight: checked ? 700 : 600,
                                cursor: 'pointer'
                              }}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleRoleSelection(pos.position_name)}
                                style={{ width: '15px', height: '15px', margin: 0, accentColor: '#2563eb', cursor: 'pointer' }}
                              />
                              <span style={{ color: checked ? '#1e40af' : '#0f172a' }}>{pos.position_name}</span>
                            </label>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '4px' }}>
                <button type="button" onClick={() => setMenuModalOpen(false)} style={{ padding: '9px 16px', borderRadius: '10px', border: '1px solid #cbd5e1', backgroundColor: '#ffffff', color: '#334155', fontWeight: 700, cursor: 'pointer' }}>ยกเลิก</button>
                <button type="submit" style={{ padding: '9px 20px', borderRadius: '10px', border: 'none', backgroundColor: '#2563eb', color: '#ffffff', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Save size={15} /> บันทึกข้อมูล
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default FrontendMenuManagement;
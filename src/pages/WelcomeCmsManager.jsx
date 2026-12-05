import React, { useState, useEffect, useRef } from 'react';
import {
  Image as ImageIcon, Volume2, Trash2, Save,
  Upload, Sparkles, Bell, Code2, RefreshCw, Play, Square, Calendar, X
} from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'https://api.banrao.life';

// =========================================================================
// 🔧 แก้ชื่อ Route อัปโหลดรูปขึ้น Cloudflare R2 ให้ตรงกับที่มีใน banrao_api/server.js
// (ค้นหาคำว่า upload หรือ PutObjectCommand ใน server.js แล้วนำมาใส่ตรงนี้ครับ)
// =========================================================================
const R2_UPLOAD_ENDPOINT = '/api/upload-image';

const THAI_MONTHS = [
  { value: 1, label: 'ม.ค.' },
  { value: 2, label: 'ก.พ.' },
  { value: 3, label: 'มี.ค.' },
  { value: 4, label: 'เม.ย.' },
  { value: 5, label: 'พ.ค.' },
  { value: 6, label: 'มิ.ย.' },
  { value: 7, label: 'ก.ค.' },
  { value: 8, label: 'ส.ค.' },
  { value: 9, label: 'ก.ย.' },
  { value: 10, label: 'ต.ค.' },
  { value: 11, label: 'พ.ย.' },
  { value: 12, label: 'ธ.ค.' }
];

const CURRENT_BE_YEAR = new Date().getFullYear() + 543;
const BE_YEARS = Array.from({ length: 8 }, (_, i) => CURRENT_BE_YEAR - 1 + i);
const DAYS = Array.from({ length: 31 }, (_, i) => i + 1);

// ตัวช่วยแปลง ISO Date -> ข้อความวันที่ไทย (เช่น 5 ธ.ค. 2569)
const formatThaiDate = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const day = d.getDate();
  const month = THAI_MONTHS[d.getMonth()]?.label || '';
  const yearBE = d.getFullYear() + 543;
  return `${day} ${month} ${yearBE}`;
};

// คอมโพเนนต์เลือกวันที่แบบไทย (วัน / เดือนไทย / ปี พ.ศ.)
const ThaiDatePicker = ({ label, value, onChange, defaultTime = '00:00' }) => {
  const parsed = value ? new Date(value) : null;
  const isValid = parsed && !Number.isNaN(parsed.getTime());

  const day = isValid ? parsed.getDate() : '';
  const month = isValid ? parsed.getMonth() + 1 : '';
  const yearBE = isValid ? parsed.getFullYear() + 543 : '';

  const updateDate = (nextDay, nextMonth, nextYearBE) => {
    if (!nextDay && !nextMonth && !nextYearBE) {
      onChange('');
      return;
    }
    const d = Number(nextDay) || 1;
    const m = Number(nextMonth) || 1;
    const yAD = (Number(nextYearBE) || CURRENT_BE_YEAR) - 543;
    const pad = (n) => String(n).padStart(2, '0');
    onChange(`${yAD}-${pad(m)}-${pad(d)}T${defaultTime}:00+07:00`);
  };

  const selectStyle = {
    flex: '1 1 0',
    minWidth: 0,
    padding: '9px 6px',
    borderRadius: '10px',
    border: '1px solid #cbd5e1',
    fontSize: '13px',
    color: '#0f172a',
    backgroundColor: '#ffffff',
    outline: 'none'
  };

  return (
    <div style={{ minWidth: 0 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '5px', gap: '6px' }}>
        <label style={{ fontSize: '12px', fontWeight: 700, color: '#334155', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
          <Calendar size={13} color="#2563eb" /> {label}
        </label>
        {isValid && (
          <button
            type="button"
            onClick={() => onChange('')}
            style={{
              background: 'none', border: 'none', color: '#dc2626',
              fontSize: '11px', fontWeight: 700, cursor: 'pointer',
              display: 'inline-flex', alignItems: 'center', gap: '2px', padding: 0
            }}
          >
            <X size={12} /> ล้าง
          </button>
        )}
      </div>
      <div style={{ display: 'flex', gap: '6px', width: '100%' }}>
        <select value={day} onChange={(e) => updateDate(e.target.value, month, yearBE)} style={selectStyle}>
          <option value="">วัน</option>
          {DAYS.map((d) => <option key={d} value={d}>{d}</option>)}
        </select>
        <select value={month} onChange={(e) => updateDate(day, e.target.value, yearBE)} style={{ ...selectStyle, flex: '1.3 1 0' }}>
          <option value="">เดือน</option>
          {THAI_MONTHS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
        </select>
        <select value={yearBE} onChange={(e) => updateDate(day, month, e.target.value)} style={{ ...selectStyle, flex: '1.2 1 0' }}>
          <option value="">พ.ศ.</option>
          {BE_YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
        </select>
      </div>
    </div>
  );
};

const PAGE_APIS = [
  { method: 'GET', path: '/api/admin/welcome-cms/overview', desc: 'ดึงข้อมูลทั้งหมด (สไลด์ + Popup + สคริปต์เสียง Cyrus)' },
  { method: 'POST', path: '/api/admin/welcome-slides', desc: 'เพิ่มสไลด์ Infographic หน้าต้อนรับใหม่' },
  { method: 'PUT', path: '/api/admin/welcome-slides/:id', desc: 'แก้ไขสไลด์หน้าต้อนรับ' },
  { method: 'DELETE', path: '/api/admin/welcome-slides/:id', desc: 'ลบสไลด์หน้าต้อนรับ' },
  { method: 'POST', path: '/api/admin/welcome-popups', desc: 'เพิ่ม Popup ข่าวสารอัปเดตใหม่' },
  { method: 'PUT', path: '/api/admin/welcome-popups/:id', desc: 'แก้ไข Popup ข่าวสารอัปเดต' },
  { method: 'DELETE', path: '/api/admin/welcome-popups/:id', desc: 'ลบ Popup ข่าวสารอัปเดต' },
  { method: 'PUT', path: '/api/admin/cyrus-scripts/:id', desc: 'แก้ไขสคริปต์คำพูดและความเร็วเสียง AI Cyrus' },
  { method: 'GET', path: '/api/public/tts?text=...', desc: 'ทดสอบฟังเสียงพูดภาษาไทยของ AI Cyrus' },
  { method: 'POST', path: R2_UPLOAD_ENDPOINT, desc: 'อัปโหลดรูปภาพ Infographic / Popup ขึ้น Cloudflare R2' }
];

const WelcomeCmsManager = () => {
  const [activeTab, setActiveTab] = useState('slides');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingField, setUploadingField] = useState(null);

  const [slides, setSlides] = useState([]);
  const [popups, setPopups] = useState([]);
  const [scripts, setScripts] = useState([]);

  const emptySlide = {
    slide_id: null,
    campaign_code: 'DEFAULT',
    title: '',
    subtitle: '',
    speech_text: '',
    image_url: '',
    duration_sec: 8,
    display_order: 1,
    is_active: true,
    start_date: '',
    end_date: ''
  };
  const [slideForm, setSlideForm] = useState(emptySlide);

  const emptyPopup = {
    popup_id: null,
    title: '',
    content: '',
    speech_text: '',
    image_url: '',
    action_label: 'ไปหน้าร้านค้าชุมชน',
    action_url: '/shop',
    is_active: true,
    start_date: '',
    end_date: ''
  };
  const [popupForm, setPopupForm] = useState(emptyPopup);

  const [playingId, setPlayingId] = useState(null);
  const audioRef = useRef(null);

  const fetchOverview = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/admin/welcome-cms/overview`);
      const data = await res.json();
      if (data.success) {
        setSlides(data.slides || []);
        setPopups(data.popups || []);
        setScripts(data.scripts || []);
      }
    } catch (err) {
      console.error('Load Welcome CMS error:', err);
      alert('โหลดข้อมูลไม่สำเร็จ: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOverview();
    return () => {
      if (audioRef.current) audioRef.current.pause();
    };
  }, []);

  const testSpeak = (id, text, rate = 1.10) => {
    if (!text || !text.trim()) return alert('กรุณากรอกข้อความเสียงพูดก่อนทดสอบครับ');

    if (playingId === id && audioRef.current) {
      audioRef.current.pause();
      setPlayingId(null);
      return;
    }

    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }

    const thaiText = String(text)
      .replace(/\bCyrus\b/gi, 'ไซรัส')
      .replace(/\bAI\b/gi, 'เอไอ')
      .replace(/\bProfile\b/gi, 'โปรไฟล์');

    const audio = new Audio(`${API_URL}/api/public/tts?text=${encodeURIComponent(thaiText)}`);
    audio.playbackRate = Number(rate) || 1.10;
    audioRef.current = audio;

    audio.onplay = () => setPlayingId(id);
    audio.onended = () => setPlayingId(null);
    audio.onerror = () => setPlayingId(null);
    audio.play().catch(() => setPlayingId(null));
  };

  const handleUploadR2 = async (file, targetType) => {
    if (!file) return;
    setUploadingField(targetType);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('image', file);
      formData.append('folder', 'welcome-cms');

      const res = await fetch(`${API_URL}${R2_UPLOAD_ENDPOINT}`, {
        method: 'POST',
        body: formData
      });

      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        throw new Error(`ไม่พบ API อัปโหลดที่ ${R2_UPLOAD_ENDPOINT} (HTTP ${res.status})`);
      }

      const data = await res.json();
      const uploadedUrl = data.url || data.imageUrl || data.fileUrl || data.data?.url;

      if (!res.ok || !uploadedUrl) {
        throw new Error(data.message || 'ไม่พบลิงก์รูปภาพที่ส่งกลับจากเซิร์ฟเวอร์');
      }

      if (targetType === 'slide') {
        setSlideForm((prev) => ({ ...prev, image_url: uploadedUrl }));
      } else {
        setPopupForm((prev) => ({ ...prev, image_url: uploadedUrl }));
      }
      alert('✅ อัปโหลดรูปขึ้น R2 สำเร็จแล้วครับ');
    } catch (err) {
      alert('❌ อัปโหลดรูปไม่สำเร็จ: ' + err.message + '\n(สามารถวางลิงก์รูป R2 โดยตรงในช่อง URL ได้เช่นกัน)');
    } finally {
      setUploadingField(null);
    }
  };

  const handleSaveSlide = async (e) => {
    e.preventDefault();
    if (!slideForm.title.trim() || !slideForm.speech_text.trim()) {
      return alert('กรุณากรอกหัวข้อและคำพูดของ AI Cyrus ให้ครบ');
    }
    setSaving(true);
    try {
      const isEdit = Boolean(slideForm.slide_id);
      const url = isEdit
        ? `${API_URL}/api/admin/welcome-slides/${slideForm.slide_id}`
        : `${API_URL}/api/admin/welcome-slides`;

      const res = await fetch(url, {
        method: isEdit ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...slideForm,
          start_date: slideForm.start_date || null,
          end_date: slideForm.end_date || null
        })
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.message);
      setSlideForm(emptySlide);
      await fetchOverview();
      alert('✅ บันทึกสไลด์เรียบร้อยแล้ว');
    } catch (err) {
      alert('❌ บันทึกไม่สำเร็จ: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSlide = async (id) => {
    if (!window.confirm('ยืนยันการลบสไลด์นี้?')) return;
    try {
      await fetch(`${API_URL}/api/admin/welcome-slides/${id}`, { method: 'DELETE' });
      await fetchOverview();
    } catch (err) {
      alert('ลบไม่สำเร็จ: ' + err.message);
    }
  };

  const handleSavePopup = async (e) => {
    e.preventDefault();
    if (!popupForm.title.trim() || !popupForm.speech_text.trim()) {
      return alert('กรุณากรอกหัวข้อและคำพูดของ Popup ให้ครบ');
    }
    setSaving(true);
    try {
      const isEdit = Boolean(popupForm.popup_id);
      const url = isEdit
        ? `${API_URL}/api/admin/welcome-popups/${popupForm.popup_id}`
        : `${API_URL}/api/admin/welcome-popups`;

      const res = await fetch(url, {
        method: isEdit ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...popupForm,
          start_date: popupForm.start_date || null,
          end_date: popupForm.end_date || null
        })
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.message);
      setPopupForm(emptyPopup);
      await fetchOverview();
      alert('✅ บันทึก Popup ข่าวสารเรียบร้อยแล้ว');
    } catch (err) {
      alert('❌ บันทึกไม่สำเร็จ: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDeletePopup = async (id) => {
    if (!window.confirm('ยืนยันการลบ Popup นี้?')) return;
    try {
      await fetch(`${API_URL}/api/admin/welcome-popups/${id}`, { method: 'DELETE' });
      await fetchOverview();
    } catch (err) {
      alert('ลบไม่สำเร็จ: ' + err.message);
    }
  };

  const handleSaveScript = async (script) => {
    setSaving(true);
    try {
      const res = await fetch(`${API_URL}/api/admin/cyrus-scripts/${script.script_id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          speech_text: script.speech_text,
          speech_rate: Number(script.speech_rate) || 1.10,
          is_active: script.is_active
        })
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.message);
      alert(`✅ บันทึกสคริปต์ [${script.step_key}] เรียบร้อยแล้ว`);
      await fetchOverview();
    } catch (err) {
      alert('❌ บันทึกไม่สำเร็จ: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  const styles = {
    page: {
      width: '100%',
      maxWidth: '100%',
      boxSizing: 'border-box',
      overflowX: 'hidden',
      padding: '16px',
      fontFamily: "'Prompt', sans-serif",
      color: '#0f172a'
    },
    card: {
      width: '100%',
      maxWidth: '100%',
      boxSizing: 'border-box',
      backgroundColor: '#ffffff',
      borderRadius: '16px',
      border: '1px solid #e2e8f0',
      padding: '16px',
      marginBottom: '16px',
      boxShadow: '0 4px 14px rgba(15, 23, 42, 0.04)'
    },
    input: {
      width: '100%',
      maxWidth: '100%',
      minWidth: 0,
      boxSizing: 'border-box',
      padding: '10px 12px',
      borderRadius: '10px',
      border: '1px solid #cbd5e1',
      fontSize: '14px',
      color: '#0f172a',
      backgroundColor: '#ffffff',
      outline: 'none'
    },
    label: {
      display: 'block',
      fontSize: '12px',
      fontWeight: 700,
      color: '#334155',
      marginBottom: '5px'
    },
    grid2: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
      gap: '12px',
      width: '100%',
      boxSizing: 'border-box'
    },
    btnPrimary: {
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '6px',
      padding: '10px 16px',
      borderRadius: '10px',
      border: 'none',
      backgroundColor: '#2563eb',
      color: '#ffffff',
      fontWeight: 700,
      fontSize: '13px',
      cursor: 'pointer'
    },
    btnOutline: {
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '6px',
      padding: '8px 12px',
      borderRadius: '10px',
      border: '1px solid #cbd5e1',
      backgroundColor: '#f8fafc',
      color: '#1e293b',
      fontWeight: 700,
      fontSize: '12px',
      cursor: 'pointer'
    }
  };


return (
    <div style={styles.page}>
      {/* Header (ใช้ div แทน h1 เพื่อไม่ให้โดน Global CSS พื้นหลังสีขาวของหลังบ้าน) */}
      <div style={{
        ...styles.card,
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '12px',
        background: 'linear-gradient(135deg, #1e3a8a 0%, #2563eb 100%)',
        color: '#ffffff',
        border: 'none'
      }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ margin: 0, fontSize: '18px', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '8px', color: '#ffffff' }}>
            <Sparkles size={20} /> จัดการหน้าต้อนรับ & เสียง AI Cyrus
          </div>
          <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: '#dbeafe' }}>
            ตั้งค่าสไลด์ Infographic (R2), Popup ข่าวสารเทศกาล และสคริปต์คำพูด AI Cyrus ได้ทันทีโดยไม่ต้องแก้โค้ด
          </p>
        </div>
        <button
          type="button"
          onClick={fetchOverview}
          style={{
            ...styles.btnOutline,
            backgroundColor: 'rgba(255,255,255,0.16)',
            color: '#ffffff',
            borderColor: 'rgba(255,255,255,0.35)'
          }}
        >
          <RefreshCw size={14} /> รีโหลดข้อมูล
        </button>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '16px' }}>
        {[
          { key: 'slides', label: `สไลด์หน้าต้อนรับ (${slides.length})`, icon: <ImageIcon size={15} /> },
          { key: 'popups', label: `Popup ข่าวสาร (${popups.length})`, icon: <Bell size={15} /> },
          { key: 'scripts', label: `สคริปต์เสียง AI Cyrus (${scripts.length})`, icon: <Volume2 size={15} /> }
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '10px 14px',
              borderRadius: '12px',
              border: activeTab === tab.key ? 'none' : '1px solid #cbd5e1',
              backgroundColor: activeTab === tab.key ? '#2563eb' : '#ffffff',
              color: activeTab === tab.key ? '#ffffff' : '#334155',
              fontWeight: 700,
              fontSize: '13px',
              cursor: 'pointer'
            }}
          >
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>

      {loading && (
        <div style={{ ...styles.card, textAlign: 'center', color: '#64748b', fontWeight: 700 }}>
          กำลังโหลดข้อมูลจากฐานข้อมูล...
        </div>
      )}

      {/* ==================== TAB 1: SLIDES ==================== */}
      {!loading && activeTab === 'slides' && (
        <div>
          <form onSubmit={handleSaveSlide} style={styles.card}>
            <div style={{ fontSize: '15px', fontWeight: 800, color: '#1e3a8a', marginBottom: '12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
              <span>{slideForm.slide_id ? `✏️ แก้ไขสไลด์ #${slideForm.slide_id}` : '➕ เพิ่มสไลด์ Infographic หน้าต้อนรับ'}</span>
              {slideForm.slide_id && (
                <button type="button" onClick={() => setSlideForm(emptySlide)} style={styles.btnOutline}>
                  ยกเลิกการแก้ไข
                </button>
              )}
            </div>

            <div style={styles.grid2}>
              <div>
                <label style={styles.label}>รหัสเทศกาล / แคมเปญ</label>
                <input
                  value={slideForm.campaign_code}
                  onChange={(e) => setSlideForm({ ...slideForm, campaign_code: e.target.value.toUpperCase() })}
                  placeholder="DEFAULT, NEW_YEAR, SONGKRAN"
                  style={styles.input}
                />
              </div>
              <div>
                <label style={styles.label}>หัวข้อสไลด์ *</label>
                <input
                  required
                  value={slideForm.title}
                  onChange={(e) => setSlideForm({ ...slideForm, title: e.target.value })}
                  placeholder="เช่น ยินดีต้อนรับสู่ระบบบ้านเรา"
                  style={styles.input}
                />
              </div>
            </div>

            <div style={{ marginTop: '12px' }}>
              <label style={styles.label}>คำอธิบายสั้นๆ (Subtitle)</label>
              <input
                value={slideForm.subtitle}
                onChange={(e) => setSlideForm({ ...slideForm, subtitle: e.target.value })}
                placeholder="ข้อความรองแสดงบนหน้าจอ"
                style={styles.input}
              />
            </div>

            <div style={{ marginTop: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '5px', flexWrap: 'wrap', gap: '6px' }}>
                <label style={{ ...styles.label, marginBottom: 0 }}>คำพูด AI Cyrus ประจำสไลด์นี้ *</label>
                <button
                  type="button"
                  onClick={() => testSpeak('form-slide', slideForm.speech_text)}
                  style={{ ...styles.btnOutline, padding: '4px 10px', color: '#059669', borderColor: '#6ee7b7' }}
                >
                  {playingId === 'form-slide' ? <Square size={12} /> : <Play size={12} />} ทดสอบฟังเสียง
                </button>
              </div>
              <textarea
                required
                rows={3}
                value={slideForm.speech_text}
                onChange={(e) => setSlideForm({ ...slideForm, speech_text: e.target.value })}
                placeholder="ข้อความที่ AI Cyrus จะพูดเมื่อแสดงภาพนี้"
                style={{ ...styles.input, resize: 'vertical' }}
              />
            </div>

            <div style={{ marginTop: '12px' }}>
              <label style={styles.label}>รูปภาพ Infographic (Cloudflare R2 URL)</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
                <input
                  value={slideForm.image_url}
                  onChange={(e) => setSlideForm({ ...slideForm, image_url: e.target.value })}
                  placeholder="https://... หรือกดปุ่มอัปโหลดขึ้น R2"
                  style={{ ...styles.input, flex: '1 1 220px' }}
                />
                <label style={{ ...styles.btnOutline, cursor: 'pointer', backgroundColor: '#eff6ff', borderColor: '#93c5fd', color: '#1d4ed8', whiteSpace: 'nowrap' }}>
                  <Upload size={14} /> {uploadingField === 'slide' ? 'กำลังอัปโหลด...' : 'อัปโหลดขึ้น R2'}
                  <input
                    type="file"
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={(e) => handleUploadR2(e.target.files?.[0], 'slide')}
                  />
                </label>
              </div>
              {slideForm.image_url && (
                <img
                  src={slideForm.image_url}
                  alt="preview"
                  style={{ marginTop: '10px', maxWidth: '100%', maxHeight: '160px', borderRadius: '10px', objectFit: 'cover', border: '1px solid #cbd5e1' }}
                />
              )}
            </div>

            <div style={{ ...styles.grid2, marginTop: '12px' }}>
              <div>
                <label style={styles.label}>ลำดับการแสดงผล</label>
                <input
                  type="number"
                  value={slideForm.display_order}
                  onChange={(e) => setSlideForm({ ...slideForm, display_order: Number(e.target.value) })}
                  style={styles.input}
                />
              </div>
              <div>
                <label style={styles.label}>เวลาแสดงเมื่อปิดเสียง (วินาที)</label>
                <input
                  type="number"
                  value={slideForm.duration_sec}
                  onChange={(e) => setSlideForm({ ...slideForm, duration_sec: Number(e.target.value) })}
                  style={styles.input}
                />
              </div>
              <ThaiDatePicker
                label="เริ่มแสดง (พ.ศ. - ไม่บังคับ)"
                value={slideForm.start_date}
                onChange={(val) => setSlideForm({ ...slideForm, start_date: val })}
                defaultTime="00:00"
              />
              <ThaiDatePicker
                label="สิ้นสุดการแสดง (พ.ศ. - ไม่บังคับ)"
                value={slideForm.end_date}
                onChange={(val) => setSlideForm({ ...slideForm, end_date: val })}
                defaultTime="23:59"
              />
            </div>

            <div style={{ marginTop: '14px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '13px', fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap' }}>
                <input
                  type="checkbox"
                  checked={slideForm.is_active}
                  onChange={(e) => setSlideForm({ ...slideForm, is_active: e.target.checked })}
                  style={{ width: '18px', height: '18px', margin: 0, flexShrink: 0 }}
                />
                <span>เปิดใช้งานสไลด์นี้</span>
              </label>
              <button type="submit" disabled={saving} style={styles.btnPrimary}>
                <Save size={15} /> {saving ? 'กำลังบันทึก...' : 'บันทึกสไลด์'}
              </button>
            </div>
          </form>

          <div style={styles.card}>
            <div style={{ fontSize: '14px', fontWeight: 800, marginBottom: '12px' }}>รายการสไลด์ทั้งหมด ({slides.length})</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {slides.map((s) => (
                <div key={s.slide_id} style={{
                  border: '1px solid #e2e8f0', borderRadius: '12px', padding: '12px',
                  display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center', justifyContent: 'space-between',
                  backgroundColor: s.is_active ? '#ffffff' : '#f8fafc'
                }}>
                  <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flex: '1 1 240px', minWidth: 0 }}>
                    {s.image_url ? (
                      <img src={s.image_url} alt={s.title} style={{ width: '64px', height: '64px', borderRadius: '10px', objectFit: 'cover', flexShrink: 0 }} />
                    ) : (
                      <div style={{ width: '64px', height: '64px', borderRadius: '10px', backgroundColor: '#e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, color: '#64748b' }}>
                        <ImageIcon size={22} />
                      </div>
                    )}
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ fontSize: '13px', fontWeight: 800, wordBreak: 'break-word' }}>
                        #{s.display_order} [{s.campaign_code}] {s.title}
                      </div>
                      <div style={{ fontSize: '12px', color: '#475569', marginTop: '3px', wordBreak: 'break-word' }}>
                        🎙️ “{s.speech_text}”
                      </div>
                      <div style={{ fontSize: '11px', marginTop: '4px', color: s.is_active ? '#059669' : '#94a3b8', fontWeight: 700 }}>
                        {s.is_active ? '● เปิดใช้งาน' : '○ ปิดใช้งาน'}
                        {(s.start_date || s.end_date) && (
                          <span style={{ color: '#2563eb', marginLeft: '8px' }}>
                            📅 {formatThaiDate(s.start_date) || 'ไม่จำกัด'} - {formatThaiDate(s.end_date) || 'ไม่จำกัด'}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    <button type="button" onClick={() => testSpeak(`slide-${s.slide_id}`, s.speech_text)} style={styles.btnOutline}>
                      {playingId === `slide-${s.slide_id}` ? <Square size={13} /> : <Volume2 size={13} />} ฟัง
                    </button>
                    <button type="button" onClick={() => setSlideForm(s)} style={styles.btnOutline}>แก้ไข</button>
                    <button type="button" onClick={() => handleDeleteSlide(s.slide_id)} style={{ ...styles.btnOutline, color: '#dc2626', borderColor: '#fecaca' }}>
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 2: POPUPS ==================== */}
      {!loading && activeTab === 'popups' && (
        <div>
          <form onSubmit={handleSavePopup} style={styles.card}>
            <div style={{ fontSize: '15px', fontWeight: 800, color: '#1e3a8a', marginBottom: '12px', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
              <span>{popupForm.popup_id ? `✏️ แก้ไข Popup #${popupForm.popup_id}` : '➕ เพิ่ม Popup ข่าวสารเด้งทับหน้าแรก'}</span>
              {popupForm.popup_id && (
                <button type="button" onClick={() => setPopupForm(emptyPopup)} style={styles.btnOutline}>ยกเลิก</button>
              )}
            </div>

            <div style={styles.grid2}>
              <div>
                <label style={styles.label}>หัวข้อ Popup *</label>
                <input
                  required
                  value={popupForm.title}
                  onChange={(e) => setPopupForm({ ...popupForm, title: e.target.value })}
                  placeholder="เช่น ประกาศอัปเดตระบบบ้านเรา!"
                  style={styles.input}
                />
              </div>
              <div>
                <label style={styles.label}>ข้อความบนปุ่มกด (Action Button)</label>
                <input
                  value={popupForm.action_label}
                  onChange={(e) => setPopupForm({ ...popupForm, action_label: e.target.value })}
                  placeholder="เช่น ไปหน้าร้านค้าชุมชน"
                  style={styles.input}
                />
              </div>
            </div>

            <div style={{ marginTop: '12px' }}>
              <label style={styles.label}>รายละเอียดข่าวสาร</label>
              <textarea
                rows={2}
                value={popupForm.content}
                onChange={(e) => setPopupForm({ ...popupForm, content: e.target.value })}
                style={{ ...styles.input, resize: 'vertical' }}
              />
            </div>

            <div style={{ marginTop: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '5px', flexWrap: 'wrap', gap: '6px' }}>
                <label style={{ ...styles.label, marginBottom: 0 }}>คำพูด AI Cyrus เมื่อ Popup เด้งขึ้นมา *</label>
                <button
                  type="button"
                  onClick={() => testSpeak('form-popup', popupForm.speech_text)}
                  style={{ ...styles.btnOutline, padding: '4px 10px', color: '#059669', borderColor: '#6ee7b7' }}
                >
                  {playingId === 'form-popup' ? <Square size={12} /> : <Play size={12} />} ทดสอบฟังเสียง
                </button>
              </div>
              <textarea
                required
                rows={3}
                value={popupForm.speech_text}
                onChange={(e) => setPopupForm({ ...popupForm, speech_text: e.target.value })}
                style={{ ...styles.input, resize: 'vertical' }}
              />
            </div>

            <div style={{ ...styles.grid2, marginTop: '12px' }}>
              <div>
                <label style={styles.label}>ลิงก์ปลายทางเมื่อกดปุ่ม (เช่น /shop)</label>
                <input
                  value={popupForm.action_url}
                  onChange={(e) => setPopupForm({ ...popupForm, action_url: e.target.value })}
                  style={styles.input}
                />
              </div>
              <div>
                <label style={styles.label}>รูปภาพ Popup (R2)</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  <input
                    value={popupForm.image_url}
                    onChange={(e) => setPopupForm({ ...popupForm, image_url: e.target.value })}
                    placeholder="https://..."
                    style={{ ...styles.input, flex: '1 1 160px' }}
                  />
                  <label style={{ ...styles.btnOutline, cursor: 'pointer', backgroundColor: '#eff6ff', color: '#1d4ed8', whiteSpace: 'nowrap' }}>
                    <Upload size={14} /> {uploadingField === 'popup' ? '...' : 'R2'}
                    <input type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => handleUploadR2(e.target.files?.[0], 'popup')} />
                  </label>
                </div>
              </div>
              <ThaiDatePicker
                label="เริ่มแสดง Popup (พ.ศ. - ไม่บังคับ)"
                value={popupForm.start_date}
                onChange={(val) => setPopupForm({ ...popupForm, start_date: val })}
                defaultTime="00:00"
              />
              <ThaiDatePicker
                label="สิ้นสุดการแสดง Popup (พ.ศ. - ไม่บังคับ)"
                value={popupForm.end_date}
                onChange={(val) => setPopupForm({ ...popupForm, end_date: val })}
                defaultTime="23:59"
              />
            </div>

            <div style={{ marginTop: '14px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '13px', fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap' }}>
                <input
                  type="checkbox"
                  checked={popupForm.is_active}
                  onChange={(e) => setPopupForm({ ...popupForm, is_active: e.target.checked })}
                  style={{ width: '18px', height: '18px', margin: 0, flexShrink: 0 }}
                />
                <span>เปิดใช้งาน Popup นี้</span>
              </label>
              <button type="submit" disabled={saving} style={styles.btnPrimary}>
                <Save size={15} /> {saving ? 'กำลังบันทึก...' : 'บันทึก Popup'}
              </button>
            </div>
          </form>

          <div style={styles.card}>
            <div style={{ fontSize: '14px', fontWeight: 800, marginBottom: '12px' }}>รายการ Popup ทั้งหมด ({popups.length})</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {popups.map((p) => (
                <div key={p.popup_id} style={{
                  border: '1px solid #e2e8f0', borderRadius: '12px', padding: '12px',
                  display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center', justifyContent: 'space-between'
                }}>
                  <div style={{ flex: '1 1 240px', minWidth: 0 }}>
                    <div style={{ fontSize: '13px', fontWeight: 800 }}>{p.title}</div>
                    <div style={{ fontSize: '12px', color: '#475569', marginTop: '2px' }}>🎙️ “{p.speech_text}”</div>
                    <div style={{ fontSize: '11px', marginTop: '4px', color: p.is_active ? '#059669' : '#94a3b8', fontWeight: 700 }}>
                      {p.is_active ? '● เปิดใช้งาน' : '○ ปิดใช้งาน'} • ปุ่ม: {p.action_label} ({p.action_url})
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button type="button" onClick={() => testSpeak(`popup-${p.popup_id}`, p.speech_text)} style={styles.btnOutline}>
                      {playingId === `popup-${p.popup_id}` ? <Square size={13} /> : <Volume2 size={13} />} ฟัง
                    </button>
                    <button type="button" onClick={() => setPopupForm(p)} style={styles.btnOutline}>แก้ไข</button>
                    <button type="button" onClick={() => handleDeletePopup(p.popup_id)} style={{ ...styles.btnOutline, color: '#dc2626', borderColor: '#fecaca' }}>
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 3: CYRUS SCRIPTS ==================== */}
      {!loading && activeTab === 'scripts' && (
        <div style={styles.card}>
          <div style={{ fontSize: '15px', fontWeight: 800, color: '#1e3a8a', marginBottom: '12px' }}>
            🎙️ แก้ไขคำพูดและความเร็วเสียง AI Cyrus รายหน้า (เช่น หน้าลงทะเบียนหมู่บ้าน)
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {scripts.map((sc, idx) => (
              <div key={sc.script_id} style={{ border: '1px solid #e2e8f0', borderRadius: '12px', padding: '12px', backgroundColor: '#f8fafc' }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                  <div style={{ fontSize: '13px', fontWeight: 800, color: '#0f172a' }}>
                    <span style={{ backgroundColor: '#dbeafe', color: '#1d4ed8', padding: '2px 8px', borderRadius: '6px', fontSize: '11px', marginRight: '6px' }}>
                      {sc.page_code}
                    </span>
                    {sc.step_key} — <span style={{ fontWeight: 500, color: '#475569' }}>{sc.description}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <label style={{ fontSize: '12px', fontWeight: 700, color: '#334155' }}>ความเร็ว:</label>
                    <input
                      type="number"
                      step="0.05"
                      min="0.7"
                      max="1.5"
                      value={sc.speech_rate}
                      onChange={(e) => {
                        const updated = [...scripts];
                        updated[idx] = { ...sc, speech_rate: e.target.value };
                        setScripts(updated);
                      }}
                      style={{ ...styles.input, width: '76px', padding: '6px 8px' }}
                    />
                  </div>
                </div>

                <textarea
                  rows={2}
                  value={sc.speech_text}
                  onChange={(e) => {
                    const updated = [...scripts];
                    updated[idx] = { ...sc, speech_text: e.target.value };
                    setScripts(updated);
                  }}
                  style={{ ...styles.input, resize: 'vertical' }}
                />

                <div style={{ marginTop: '8px', display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-end', gap: '8px' }}>
                  <button
                    type="button"
                    onClick={() => testSpeak(`script-${sc.script_id}`, sc.speech_text, sc.speech_rate)}
                    style={{ ...styles.btnOutline, color: '#059669', borderColor: '#6ee7b7' }}
                  >
                    {playingId === `script-${sc.script_id}` ? <Square size={13} /> : <Play size={13} />} ทดสอบฟังเสียง
                  </button>
                  <button type="button" onClick={() => handleSaveScript(sc)} disabled={saving} style={styles.btnPrimary}>
                    <Save size={13} /> บันทึกข้อความนี้
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ==================== กล่องสรุป API ที่ใช้ในหน้านี้ ==================== */}
      <div style={{
        ...styles.card,
        backgroundColor: '#0f172a',
        color: '#e2e8f0',
        border: '1px solid #334155',
        marginTop: '24px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', fontWeight: 800, color: '#38bdf8', marginBottom: '10px' }}>
          <Code2 size={16} /> รายการ API Endpoints ที่ใช้งานในหน้านี้ (WelcomeCmsManager.jsx)
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '12px' }}>
          {PAGE_APIS.map((api, i) => (
            <div key={i} style={{
              display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px',
              padding: '6px 10px', borderRadius: '8px', backgroundColor: 'rgba(255,255,255,0.05)'
            }}>
              <span style={{
                fontWeight: 800, fontSize: '11px', padding: '2px 7px', borderRadius: '5px', minWidth: '54px', textAlign: 'center',
                backgroundColor:
                  api.method === 'GET' ? '#0284c7' :
                  api.method === 'POST' ? '#059669' :
                  api.method === 'PUT' ? '#d97706' : '#dc2626',
                color: '#ffffff'
              }}>
                {api.method}
              </span>
              <code style={{ color: '#93c5fd', fontFamily: 'monospace', wordBreak: 'break-all' }}>{api.path}</code>
              <span style={{ color: '#94a3b8' }}>— {api.desc}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default WelcomeCmsManager;
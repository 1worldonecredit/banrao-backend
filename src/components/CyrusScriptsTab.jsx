import React, { useState, useEffect, useRef } from 'react';
import { Volume2, Save } from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'https://api.banrao.life';

const PAGES = [
  { code: 'REGISTER_VILLAGE', label: 'หน้าลงทะเบียนหมู่บ้าน (ผู้ใหญ่บ้าน)' },
  { code: 'REGISTER_CITIZEN', label: 'หน้าลงทะเบียนประชาชน' },
  { code: 'COMMUNITY_LEADERS', label: 'หน้าทำเนียบผู้นำ (คู่มือ 3 เมนู)' },
  { code: 'SHIPPER_REGISTER', label: 'หน้าลงทะเบียน บ้านเรา Shipper' },
  { code: 'SHIPPER_DELIVERY', label: 'เสียงแจ้งเตือนจัดส่ง (Shipper → ลูกค้า)' },
  { code: 'SHIPPER_JOB_BOARD', label: 'กระดานรับงาน บ้านเรา Shipper' },
];

export default function CyrusScriptsTab() {
  const [pageCode, setPageCode] = useState('REGISTER_VILLAGE');
  const [rows, setRows] = useState([]);
  const [savingId, setSavingId] = useState(null);
  const audioRef = useRef(null);

  useEffect(() => {
    fetch(`${API_URL}/api/public/cyrus-scripts/${pageCode}`)
      .then((r) => r.json())
      .then((res) => { if (res.success) {
  const sorted = [...(res.data || [])].sort((a, b) =>
    String(a.step_key || '').localeCompare(String(b.step_key || ''), undefined, { numeric: true })
  );
  setRows(sorted);
}})
      .catch(() => {});
  }, [pageCode]);

  const testSpeak = (text, rate = 1.1) => {
    if (audioRef.current) audioRef.current.pause();
    const preview = String(text).replace(/\{\{[^}]+\}\}/g, 'ตัวอย่าง');
    const audio = new Audio(`${API_URL}/api/public/tts?text=${encodeURIComponent(preview)}`);
    audio.playbackRate = Number(rate) || 1.1;
    audioRef.current = audio;
    audio.play().catch(() => {});
  };

  const handleSave = async (row) => {
    setSavingId(row.script_id);
    try {
      const res = await fetch(`${API_URL}/api/admin/cyrus-scripts/${row.script_id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ speech_text: row.speech_text, speech_rate: row.speech_rate })
      });
      const data = await res.json();
      if (data.success) alert('✅ บันทึกคำพูดเรียบร้อยแล้ว');
      else alert('❌ ' + data.message);
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
        <strong style={{ fontSize: '13px', color: '#0f172a' }}>เลือกหน้าที่ต้องการแก้คำพูด:</strong>
        <select
          value={pageCode}
          onChange={(e) => setPageCode(e.target.value)}
          style={{ padding: '8px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '13px', fontWeight: 700, color: '#0f172a', backgroundColor: '#fff' }}
        >
          {PAGES.map((p) => <option key={p.code} value={p.code}>{p.label}</option>)}
        </select>
      </div>

      {rows.map((row, idx) => (
        <div key={row.script_id} style={{ background: '#fff', padding: '14px', borderRadius: '14px', border: '1px solid #e2e8f0' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', gap: '8px', flexWrap: 'wrap' }}>
            <strong style={{ fontSize: '13px', color: '#1e3a8a' }}>{row.step_label || row.step_key}</strong>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <label style={{ fontSize: '11px', color: '#475569', fontWeight: 700 }}>
                ความเร็ว:
                <input
                  type="number"
                  step="0.05"
                  min="0.7"
                  max="1.5"
                  value={row.speech_rate || 1.1}
                  onChange={(e) => {
                    const next = [...rows];
                    next[idx] = { ...row, speech_rate: e.target.value };
                    setRows(next);
                  }}
                  style={{ width: '58px', marginLeft: '4px', padding: '4px 6px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px', color: '#0f172a' }}
                />
              </label>
              <button type="button" onClick={() => testSpeak(row.speech_text, row.speech_rate)} style={{ padding: '5px 10px', borderRadius: '8px', border: '1px solid #10b981', background: '#ecfdf5', color: '#047857', fontSize: '12px', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <Volume2 size={14} /> ทดสอบเสียง
              </button>
              <button type="button" disabled={savingId === row.script_id} onClick={() => handleSave(row)} style={{ padding: '5px 12px', borderRadius: '8px', border: 'none', background: '#2563eb', color: '#fff', fontSize: '12px', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <Save size={14} /> {savingId === row.script_id ? 'กำลังบันทึก...' : 'บันทึก'}
              </button>
            </div>
          </div>
          <textarea
            rows={2}
            value={row.speech_text}
            onChange={(e) => {
              const next = [...rows];
              next[idx] = { ...row, speech_text: e.target.value };
              setRows(next);
            }}
            style={{ width: '100%', padding: '10px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '13px', color: '#0f172a', boxSizing: 'border-box' }}
          />
        </div>
      ))}
    </div>
  );
}
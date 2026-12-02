import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate', // 🌟 อัปเดตเวอร์ชันใหม่เบื้องหลังอัตโนมัติ
      workbox: {
        cleanupOutdatedCaches: true, // ลบแคชเวอร์ชันเก่าทิ้งอัตโนมัติ
        skipWaiting: true,           // บังคับสลับเป็นเวอร์ชันใหม่ทันที
        clientsClaim: true,          // ให้หน้าเว็บที่เปิดอยู่รับไฟล์ใหม่ทันที
      },
      manifest: {
        name: 'Admin บ้านเรา',
        short_name: 'Admin บ้านเรา',
        description: 'ระบบบริหารจัดการหลังบ้าน บ้านเรา (Admin Portal) สำหรับเจ้าหน้าที่และผู้ดูแลระบบ',
        theme_color: '#0f172a',       // 🌟 สีแถบด้านบนบนมือถือ (Dark Obsidian เข้ากับธีม Admin)
        background_color: '#0f172a',
        display: 'standalone',        // 🌟 แสดงเต็มจอ ไม่มีแถบ URL
        icons: [
          { src: '/icon-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icon-512x512.png', sizes: '512x512', type: 'image/png' }
        ],
        shortcuts: [
          {
            name: 'ตรวจสลิปโอนเงิน',
            short_name: 'ตรวจสลิป',
            url: '/slip-reconcile-manager',
            icons: [{ src: '/icon-192x192.png', sizes: '192x192' }]
          },
          {
            name: 'ร้านค้าลงทะเบียนใหม่',
            short_name: 'ร้านค้าใหม่',
            url: '/shop-requests-report',
            icons: [{ src: '/icon-192x192.png', sizes: '192x192' }]
          }
        ]
      }
    })
  ]
});
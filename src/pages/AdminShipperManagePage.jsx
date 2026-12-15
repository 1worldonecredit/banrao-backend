import React, { useEffect, useState, useCallback, useMemo, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  Truck,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Settings,
  MapPin,
  FileSearch,
  X,
  Lock,
  Save,
  ListChecks,
  Plus,
  ExternalLink,
  Search,
  ChevronLeft,
  ChevronRight,
  Gift,
  Camera,
  Trash2,
  Loader2,
  Layers,
  Crosshair,
  Navigation,
  Phone,
  Image as ImageIcon,
  Eye,
} from "lucide-react";
import "./AdminShipperManagePage.css";

const API_BASE = import.meta.env.VITE_API_URL || "https://api.banrao.life";

// ระบบบีบอัดและอัปโหลดรูปภาพขึ้น Cloudflare R2 ในตัว
async function compressImageFileToBlob(file, maxSide = 900, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL("image/jpeg", quality);
        canvas.toBlob(
          (blob) => {
            if (blob) resolve({ blob, dataUrl });
            else reject(new Error("ไม่สามารถบีบอัดรูปภาพได้"));
          },
          "image/jpeg",
          quality
        );
      };
      img.onerror = () => reject(new Error("ไฟล์รูปภาพไม่ถูกต้อง"));
      img.src = ev.target.result;
    };
    reader.onerror = () => reject(new Error("อ่านไฟล์ไม่สำเร็จ"));
    reader.readAsDataURL(file);
  });
}

async function uploadBenefitImageToR2(file, folder = "shipper/benefits", prefix = "benefit") {
  const { blob, dataUrl } = await compressImageFileToBlob(file, 900, 0.82);
  const fileName = `${prefix}-${Date.now()}.jpg`;
  const endpoints = [
    `${API_BASE}/api/upload/r2`,
    `${API_BASE}/api/r2/upload`,
    `${API_BASE}/api/upload`,
  ];

  for (const ep of endpoints) {
    try {
      const fd = new FormData();
      fd.append("file", blob, fileName);
      fd.append("folder", folder);
      const res = await fetch(ep, { method: "POST", body: fd });
      if (!res.ok) continue;
      const d = await res.json();
      const uploadedUrl = d?.url || d?.publicUrl || d?.file_url || d?.data?.url;
      if (uploadedUrl) return uploadedUrl;
    } catch {
      // ลอง endpoint ถัดไป
    }
  }
  return dataUrl;
}

const OPTION_GROUPS = [
  { key: "LICENSE_TYPE", label: "ประเภทใบขับขี่" },
  { key: "VEHICLE_TYPE", label: "ประเภทรถที่ลงทะเบียน" },
  { key: "VEHICLE_BRAND", label: "ยี่ห้อรถ" },
  { key: "REG_TYPE", label: "ประเภทการจดทะเบียน" },
];

const CHECKLIST_FIELDS = [
  { key: "profile_info", label: "ข้อมูลบุคคล & บัตรประชาชน" },
  { key: "license_image", label: "ใบขับขี่ & วันหมดอายุ" },
  { key: "vehicle_front", label: "ภาพรถด้านหน้า" },
  { key: "vehicle_left", label: "ภาพรถด้านซ้าย" },
  { key: "vehicle_right", label: "ภาพรถด้านขวา" },
  { key: "vehicle_back", label: "ภาพรถด้านหลัง" },
  { key: "tax_doc", label: "ป้ายภาษีรถ & วันหมดอายุ" },
  { key: "prb_doc", label: "เอกสาร พ.ร.บ. & วันหมดอายุ" },
];

const BENEFIT_CATEGORIES = [
  {
    key: "FOOD_DELIVERY",
    label: "รถส่งอาหาร (มอเตอร์ไซค์)",
    badge: "FOOD & PARCEL",
    defaultTitle: "ชุดอุปกรณ์ไรเดอร์ส่งอาหาร บ้านเรา (สำหรับรถ 1 คันแรก)",
  },
  {
    key: "PASSENGER",
    label: "รถโดยสาร / แท็กซี่",
    badge: "PASSENGER",
    defaultTitle: "ชุดอุปกรณ์มาตรฐานรถโดยสาร บ้านเรา (สำหรับรถ 1 คันแรก)",
  },
  {
    key: "FREIGHT_MOVING",
    label: "รถขนส่ง / กระบะ / บรรทุก",
    badge: "FREIGHT & MOVING",
    defaultTitle: "ชุดอุปกรณ์มาตรฐานรถขนส่ง บ้านเรา (สำหรับรถ 1 คันแรก)",
  },
];

const DEFAULT_BENEFIT_PACKAGES = {
  FOOD_DELIVERY: {
    title: "ชุดอุปกรณ์ไรเดอร์ส่งอาหาร บ้านเรา (สำหรับรถ 1 คันแรก)",
    subtitle: "รับฟรีทันทีเมื่อผ่านการอนุมัติและชำระค่าลงทะเบียนแรกเข้า",
    cover_image_url: "",
    items: [
      {
        id: "fd-1",
        name: "กล่องใส่อาหารร้อน-เย็น",
        qty: 1,
        unit: "ใบ",
        note: "เก็บอุณหภูมิ กันน้ำ 100% พร้อมโครงเหล็ก",
        image_url: "",
      },
      {
        id: "fd-2",
        name: "เสื้อระบบบ้านเรา",
        qty: 2,
        unit: "ตัว",
        note: "ผ้าไมโครระบายอากาศ สะท้อนแสงกลางคืน",
        image_url: "",
      },
    ],
  },
  PASSENGER: {
    title: "ชุดอุปกรณ์มาตรฐานรถโดยสาร บ้านเรา (สำหรับรถ 1 คันแรก)",
    subtitle: "รับฟรีทันทีเมื่อผ่านการอนุมัติและชำระค่าลงทะเบียนแรกเข้า",
    cover_image_url: "",
    items: [
      {
        id: "ps-1",
        name: "เสื้อโปโลผู้ให้บริการ บ้านเรา",
        qty: 2,
        unit: "ตัว",
        note: "สุภาพ เรียบร้อย พร้อมป้ายชื่อ",
        image_url: "",
      },
      {
        id: "ps-2",
        name: "สติกเกอร์ติดรถมาตรฐาน Banrao",
        qty: 1,
        unit: "ชุด",
        note: "ติดกระจกหน้า-หลังรถ",
        image_url: "",
      },
    ],
  },
  FREIGHT_MOVING: {
    title: "ชุดอุปกรณ์มาตรฐานรถขนส่ง บ้านเรา (สำหรับรถ 1 คันแรก)",
    subtitle: "รับฟรีทันทีเมื่อผ่านการอนุมัติและชำระค่าลงทะเบียนแรกเข้า",
    cover_image_url: "",
    items: [
      {
        id: "fm-1",
        name: "เสื้อสะท้อนแสง & เสื้อทีมขนส่ง บ้านเรา",
        qty: 2,
        unit: "ตัว",
        note: "ปลอดภัยขณะยกของและเดินทาง",
        image_url: "",
      },
      {
        id: "fm-2",
        name: "สายรัดของอเนกประสงค์",
        qty: 1,
        unit: "ชุด",
        note: "รองรับน้ำหนักสูง",
        image_url: "",
      },
    ],
  },
};

function normalizeBenefitPackages(raw) {
  let parsed = raw;
  if (typeof raw === "string") {
    try {
      parsed = JSON.parse(raw);
    } catch {
      parsed = null;
    }
  }
  const base = JSON.parse(JSON.stringify(DEFAULT_BENEFIT_PACKAGES));
  if (!parsed || typeof parsed !== "object") return base;

  BENEFIT_CATEGORIES.forEach((cat) => {
    const src = parsed[cat.key];
    if (src && typeof src === "object") {
      base[cat.key] = {
        title: src.title || base[cat.key].title,
        subtitle: src.subtitle ?? base[cat.key].subtitle,
        cover_image_url: src.cover_image_url || src.image_url || "",
        items: Array.isArray(src.items)
          ? src.items.map((it, idx) => ({
              id: it.id || `${cat.key}-${idx}-${Date.now()}`,
              name: it.name || "",
              qty: Number(it.qty || 1),
              unit: it.unit || "ชิ้น",
              note: it.note || "",
              image_url: it.image_url || "",
            }))
          : base[cat.key].items,
      };
    }
  });
  return base;
}

const formatThaiDate = (dStr) => {
  if (!dStr) return "-";
  return new Date(dStr).toLocaleDateString("th-TH", {
    timeZone: "Asia/Bangkok",
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

const formatLicenseExpiry = (dStr) => {
  if (!dStr) return "-";
  if (String(dStr).slice(0, 10) === "2099-12-31") return "ตลอดชีพ";
  return `หมด ${formatThaiDate(dStr)}`;
};

const calcVehicleAgeText = (regDateStr, regYearFallback) => {
  if (!regDateStr) return regYearFallback ? `ปีจดทะเบียน ${regYearFallback}` : "-";
  const reg = new Date(regDateStr);
  if (Number.isNaN(reg.getTime())) return "-";
  const now = new Date();
  let years = now.getFullYear() - reg.getFullYear();
  let months = now.getMonth() - reg.getMonth();
  if (now.getDate() < reg.getDate()) months -= 1;
  if (months < 0) {
    years -= 1;
    months += 12;
  }
  return years < 0 ? "รถใหม่" : `${years} ปี ${months} เดือน`;
};

function normalizeThaiAreaText(str) {
  return String(str || "")
    .replace(/เพชรยูรณ์/g, "เพชรบูรณ์")
    .replace(/^กรุง$/, "กรุงเทพมหานคร")
    .trim();
}

function extractThaiAreaDisplay(app) {
  const addr = normalizeThaiAreaText(app?.base_address || app?.address || "");
  let province = normalizeThaiAreaText(
    app?.province_name || app?.province || app?.license_plate_province || ""
  );
  let amphoe = normalizeThaiAreaText(app?.amphoe_name || app?.amphoe || app?.district || "");
  let tambon = normalizeThaiAreaText(app?.tambon_name || app?.tambon || app?.subdistrict || "");

  if (!province && addr) {
    const m = addr.match(/(?:จ\.|จังหวัด)\s*([ก-๙a-zA-Z]+)/);
    if (m) province = normalizeThaiAreaText(m[1]);
  }
  if (!amphoe && addr) {
    const m = addr.match(/(?:อ\.|อำเภอ|เขต)\s*([ก-๙a-zA-Z]+)/);
    if (m) amphoe = normalizeThaiAreaText(m[1]);
  }
  if (!tambon && addr) {
    const m = addr.match(/(?:ต\.|ตำบล|แขวง)\s*([ก-๙a-zA-Z]+)/);
    if (m) tambon = normalizeThaiAreaText(m[1]);
  }

  return {
    province: province || "ไม่ระบุจังหวัด",
    amphoe: amphoe || "ไม่ระบุอำเภอ",
    tambon: tambon || "ไม่ระบุตำบล",
    searchableBlob: `${province} ${amphoe} ${tambon} ${addr}`.toLowerCase(),
  };
}

function ensureLeafletLoaded() {
  return new Promise((resolve) => {
    if (typeof window !== "undefined" && window.L) {
      resolve(window.L);
      return;
    }
    if (!document.getElementById("leaflet-css-cdn")) {
      const link = document.createElement("link");
      link.id = "leaflet-css-cdn";
      link.rel = "stylesheet";
      link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
      document.head.appendChild(link);
    }
    const existingScript = document.getElementById("leaflet-js-cdn");
    if (existingScript) {
      existingScript.addEventListener("load", () => resolve(window.L));
      return;
    }
    const script = document.createElement("script");
    script.id = "leaflet-js-cdn";
    script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
    script.async = true;
    script.onload = () => resolve(window.L);
    document.body.appendChild(script);
  });
}

// ==================== คอมโพเนนต์แผนที่แสดงรถในระบบพร้อมตัวกรองจากตาราง Master พื้นที่จริง ====================
function AdminFleetLiveMap({
  vehicles = [],
  provinces = [],
  getOptionLabel,
  onOpenReview,
}) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const tileLayerRef = useRef(null);
  const markersLayerRef = useRef(null);

  const [mapStyle, setMapStyle] = useState("street");
  const [selectedShipperId, setSelectedShipperId] = useState("");

  // ตัวกรองจากฐานข้อมูลหลัก sys-provinces / sys-amphures / sys-tambons
  const [selectedProvinceCode, setSelectedProvinceCode] = useState("");
  const [selectedAmphureCode, setSelectedAmphureCode] = useState("");
  const [selectedTambonId, setSelectedTambonId] = useState("");
  const [amphures, setAmphures] = useState([]);
  const [tambons, setTambons] = useState([]);
  const [loadingAreas, setLoadingAreas] = useState(false);

  const [vehicleTypeFilter, setVehicleTypeFilter] = useState("ALL");
  const [availabilityFilter, setAvailabilityFilter] = useState("OPEN_FOR_JOBS");

  // โหลดรายชื่ออำเภอจากตาราง sys-amphures เมื่อเลือกจังหวัด
  useEffect(() => {
    setSelectedAmphureCode("");
    setSelectedTambonId("");
    setTambons([]);
    if (!selectedProvinceCode) {
      setAmphures([]);
      return;
    }
    let cancelled = false;
    setLoadingAreas(true);
    fetch(`${API_BASE}/api/sys-amphures/${encodeURIComponent(selectedProvinceCode)}`)
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled && Array.isArray(data)) {
          setAmphures(
            data.map((item) => ({
              id: String(item.amphure_code),
              name_th: item.amphure_name_th,
            }))
          );
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadingAreas(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedProvinceCode]);

  // โหลดรายชื่อตำบลจากตาราง sys-tambons เมื่อเลือกอำเภอ
  useEffect(() => {
    setSelectedTambonId("");
    if (!selectedAmphureCode) {
      setTambons([]);
      return;
    }
    let cancelled = false;
    setLoadingAreas(true);
    fetch(`${API_BASE}/api/sys-tambons-with-count/${encodeURIComponent(selectedAmphureCode)}`)
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled && Array.isArray(data)) {
          setTambons(
            data.map((t) => ({
              id: String(t.tambon_id),
              name_th: t.tambon_name_th,
              village_count: t.village_count || 0,
            }))
          );
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadingAreas(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedAmphureCode]);

  const selectedProvinceObj = useMemo(
    () => provinces.find((p) => String(p.id) === String(selectedProvinceCode)) || null,
    [provinces, selectedProvinceCode]
  );

  const selectedAmphureObj = useMemo(
    () => amphures.find((a) => String(a.id) === String(selectedAmphureCode)) || null,
    [amphures, selectedAmphureCode]
  );

  const selectedTambonObj = useMemo(
    () => tambons.find((t) => String(t.id) === String(selectedTambonId)) || null,
    [tambons, selectedTambonId]
  );

  const enrichedVehicles = useMemo(() => {
    return (vehicles || []).map((v) => {
      const area = extractThaiAreaDisplay(v);
      const lat = Number(
        v.current_lat ?? v.lat ?? v.base_lat ?? v.registered_lat ?? NaN
      );
      const lng = Number(
        v.current_lng ?? v.lng ?? v.base_lng ?? v.registered_lng ?? NaN
      );
      const hasCoords = Number.isFinite(lat) && Number.isFinite(lng) && lat !== 0 && lng !== 0;
      const hasLiveGps =
        Number.isFinite(Number(v.current_lat)) &&
        Number.isFinite(Number(v.current_lng)) &&
        Number(v.current_lat) !== 0;
      const isActiveApproved = v.approval_status === "ACTIVE";
      const isOnlineFlag =
        v.is_online === true ||
        String(v.is_online || "").toLowerCase() === "true" ||
        hasLiveGps;

      return {
        ...v,
        area,
        lat: hasCoords ? lat : null,
        lng: hasCoords ? lng : null,
        hasCoords,
        hasLiveGps,
        isActiveApproved,
        isOnlineFlag,
      };
    });
  }, [vehicles]);

  const vehicleTypeOptions = useMemo(() => {
    const set = new Set(enrichedVehicles.map((v) => v.vehicle_type).filter(Boolean));
    return Array.from(set);
  }, [enrichedVehicles]);

  const filteredVehicles = useMemo(() => {
    return enrichedVehicles.filter((v) => {
      if (selectedProvinceObj) {
        const provName = selectedProvinceObj.name_th.trim();
        const shortProv = provName === "กรุงเทพมหานคร" ? "กรุงเทพ" : provName;
        const matchProv =
          (v.province_code && String(v.province_code) === String(selectedProvinceObj.id)) ||
          v.area.searchableBlob.includes(provName.toLowerCase()) ||
          v.area.searchableBlob.includes(shortProv.toLowerCase());
        if (!matchProv) return false;
      }

      if (selectedAmphureObj) {
        const ampName = selectedAmphureObj.name_th.replace(/^(อำเภอ|เขต)/, "").trim();
        const matchAmp =
          (v.amphure_code && String(v.amphure_code) === String(selectedAmphureObj.id)) ||
          v.area.searchableBlob.includes(ampName.toLowerCase());
        if (!matchAmp) return false;
      }

      if (selectedTambonObj) {
        const tamName = selectedTambonObj.name_th.replace(/^(ตำบล|แขวง)/, "").trim();
        const matchTam =
          (v.tambon_id && String(v.tambon_id) === String(selectedTambonObj.id)) ||
          v.area.searchableBlob.includes(tamName.toLowerCase());
        if (!matchTam) return false;
      }

      if (vehicleTypeFilter !== "ALL" && v.vehicle_type !== vehicleTypeFilter) return false;

      if (availabilityFilter === "OPEN_FOR_JOBS" && !v.isActiveApproved) return false;
      if (availabilityFilter === "ONLINE_GPS" && (!v.isActiveApproved || !v.isOnlineFlag)) {
        return false;
      }
      return true;
    });
  }, [
    enrichedVehicles,
    selectedProvinceObj,
    selectedAmphureObj,
    selectedTambonObj,
    vehicleTypeFilter,
    availabilityFilter,
  ]);

  const mappableVehicles = useMemo(
    () => filteredVehicles.filter((v) => v.hasCoords),
    [filteredVehicles]
  );

  useEffect(() => {
    let destroyed = false;
    (async () => {
      const L = await ensureLeafletLoaded();
      if (destroyed || !L || !mapContainerRef.current) return;

      if (!mapInstanceRef.current) {
        mapInstanceRef.current = L.map(mapContainerRef.current, {
          center: [16.4189, 101.1588],
          zoom: 12,
          zoomControl: true,
        });
        markersLayerRef.current = L.layerGroup().addTo(mapInstanceRef.current);
      }

      const map = mapInstanceRef.current;
      if (tileLayerRef.current) {
        map.removeLayer(tileLayerRef.current);
      }

      const tileUrl =
        mapStyle === "satellite"
          ? "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
          : "https://mt{s}.google.com/vt/lyrs=m&x={x}&y={y}&z={z}";

      const layer = L.tileLayer(tileUrl, {
        subdomains: ["0", "1", "2", "3"],
        maxZoom: 19,
        attribution: "Banrao Fleet Map",
      }).addTo(map);
      tileLayerRef.current = layer;

      const group = markersLayerRef.current;
      group.clearLayers();
      const bounds = [];

      mappableVehicles.forEach((v) => {
        const pt = [v.lat, v.lng];
        bounds.push(pt);
        const isSelected = String(v.shipper_id) === String(selectedShipperId);
        const imgUrl =
          v.avatar_url ||
          v.vehicle_img_front ||
          `https://ui-avatars.com/api/?name=${encodeURIComponent(
            v.full_name || "R"
          )}&background=059669&color=fff&size=64`;
        const borderColor = isSelected
          ? "#f59e0b"
          : v.isActiveApproved
          ? "#10b981"
          : "#64748b";
        const typeLabel = getOptionLabel("VEHICLE_TYPE", v.vehicle_type);

        const icon = L.divIcon({
          className: "admin-fleet-pin",
          html: `
            <div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-90%);cursor:pointer;">
              <div style="background:#0f172a;color:#fff;padding:2px 8px;border-radius:999px;font-size:10px;font-weight:800;border:1.5px solid ${borderColor};white-space:nowrap;box-shadow:0 3px 8px rgba(0,0,0,0.4);">
                ${v.isActiveApproved ? "🟢" : "⚪"} ${v.license_plate || "-"} • ${typeLabel}
              </div>
              <div style="width:${isSelected ? 44 : 38}px;height:${
            isSelected ? 44 : 38
          }px;border-radius:999px;border:3px solid ${borderColor};overflow:hidden;background:#fff;margin-top:2px;box-shadow:0 4px 10px rgba(0,0,0,0.45);">
                <img src="${imgUrl}" style="width:100%;height:100%;object-fit:cover;" />
              </div>
            </div>
          `,
          iconSize: [44, 62],
          iconAnchor: [0, 0],
        });

        const marker = L.marker(pt, {
          icon,
          zIndexOffset: isSelected ? 900 : 200,
        }).addTo(group);

        marker.bindPopup(`
          <div style="font-family:sans-serif;min-width:190px;line-height:1.45;">
            <div style="font-weight:800;font-size:13px;color:#0f172a;">${v.full_name}</div>
            <div style="font-size:11px;color:#059669;font-weight:700;">${v.shipper_code} • ${typeLabel}</div>
            <div style="font-size:11px;color:#334155;margin-top:3px;">
              ทะเบียน: <b>${v.license_plate || "-"}</b> (${v.vehicle_brand || "-"})<br/>
              พื้นที่: ต.${v.area.tambon} อ.${v.area.amphoe} จ.${v.area.province}<br/>
              โทร: ${v.phone || "-"}
            </div>
          </div>
        `);

        marker.on("click", () => {
          setSelectedShipperId(String(v.shipper_id));
        });
      });

      if (bounds.length > 1) {
        map.fitBounds(bounds, { padding: [45, 45], maxZoom: 15 });
      } else if (bounds.length === 1) {
        map.setView(bounds[0], 15);
      }

      setTimeout(() => map.invalidateSize(true), 150);
    })();

    return () => {
      destroyed = true;
    };
  }, [mappableVehicles, mapStyle, selectedShipperId, getOptionLabel]);

  useEffect(() => {
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  const handleFocusVehicle = (v) => {
    setSelectedShipperId(String(v.shipper_id));
    if (v.hasCoords && mapInstanceRef.current) {
      mapInstanceRef.current.setView([v.lat, v.lng], 16, { animate: true });
    }
  };

  const handleResetMapFilters = () => {
    setSelectedProvinceCode("");
    setSelectedAmphureCode("");
    setSelectedTambonId("");
    setVehicleTypeFilter("ALL");
    setAvailabilityFilter("OPEN_FOR_JOBS");
    setSelectedShipperId("");
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <div className="shp-card" style={{ padding: 16 }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 10,
            marginBottom: 12,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Navigation size={18} color="#34d399" />
            <div>
              <div style={{ fontWeight: 900, fontSize: 14, color: "#fff" }}>
                แผนที่แสดงรถที่ลงทะเบียน & เปิดรับงานแยกตามพื้นที่ (ฐานข้อมูลมาตรฐาน)
              </div>
              <div style={{ fontSize: 11, color: "#94a3b8" }}>
                แสดงรถตามตัวกรอง {filteredVehicles.length} คัน (มีพิกัดบนแผนที่{" "}
                {mappableVehicles.length} คัน)
                {loadingAreas ? " • กำลังโหลดรายชื่อพื้นที่..." : ""}
              </div>
            </div>
          </div>

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={() => setMapStyle((s) => (s === "street" ? "satellite" : "street"))}
              className="shp-btn shp-btn-dark"
            >
              <Layers size={13} /> {mapStyle === "street" ? "ภาพดาวเทียม" : "แผนที่ถนน"}
            </button>
            <button
              type="button"
              onClick={handleResetMapFilters}
              className="shp-btn shp-btn-indigo"
            >
              <Crosshair size={13} /> ล้างตัวกรองทั้งหมด
            </button>
          </div>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))",
            gap: 10,
          }}
        >
          <div className="shp-field">
            <label>1. จังหวัด (จากตารางระบบ)</label>
            <select
              value={selectedProvinceCode}
              onChange={(e) => setSelectedProvinceCode(e.target.value)}
            >
              <option value="">ทุกจังหวัด ({provinces.length})</option>
              {provinces.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name_th}
                </option>
              ))}
            </select>
          </div>

          <div className="shp-field">
            <label>2. อำเภอ / เขต</label>
            <select
              value={selectedAmphureCode}
              disabled={!selectedProvinceCode}
              onChange={(e) => setSelectedAmphureCode(e.target.value)}
              style={{ opacity: !selectedProvinceCode ? 0.6 : 1 }}
            >
              <option value="">
                {selectedProvinceCode ? `ทุกอำเภอ (${amphures.length})` : "-- เลือกจังหวัดก่อน --"}
              </option>
              {amphures.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name_th}
                </option>
              ))}
            </select>
          </div>

          <div className="shp-field">
            <label>3. ตำบล / แขวง</label>
            <select
              value={selectedTambonId}
              disabled={!selectedAmphureCode}
              onChange={(e) => setSelectedTambonId(e.target.value)}
              style={{ opacity: !selectedAmphureCode ? 0.6 : 1 }}
            >
              <option value="">
                {selectedAmphureCode ? `ทุกตำบล (${tambons.length})` : "-- เลือกอำเภอก่อน --"}
              </option>
              {tambons.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name_th}
                </option>
              ))}
            </select>
          </div>

          <div className="shp-field">
            <label>4. ประเภทรถที่ลงทะเบียน</label>
            <select
              value={vehicleTypeFilter}
              onChange={(e) => setVehicleTypeFilter(e.target.value)}
            >
              <option value="ALL">รถทุกประเภท</option>
              {vehicleTypeOptions.map((vt) => (
                <option key={vt} value={vt}>
                  {getOptionLabel("VEHICLE_TYPE", vt)}
                </option>
              ))}
            </select>
          </div>

          <div className="shp-field">
            <label>5. สถานะการรับงาน</label>
            <select
              value={availabilityFilter}
              onChange={(e) => setAvailabilityFilter(e.target.value)}
            >
              <option value="OPEN_FOR_JOBS">กำลังเปิดรับงาน (อนุมัติแล้ว)</option>
              <option value="ONLINE_GPS">ออนไลน์ส่งพิกัด GPS สด</option>
              <option value="ALL">รถที่ลงทะเบียนทั้งหมด</option>
            </select>
          </div>
        </div>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(0, 1.55fr) minmax(290px, 1fr)",
          gap: 14,
          alignItems: "stretch",
        }}
      >
        <div
          className="shp-card"
          style={{ padding: 0, overflow: "hidden", minHeight: 460, position: "relative" }}
        >
          <div
            ref={mapContainerRef}
            style={{ width: "100%", height: "100%", minHeight: 460, background: "#0f172a" }}
          />
        </div>

        <div
          className="shp-card"
          style={{
            padding: 14,
            maxHeight: 500,
            overflowY: "auto",
            display: "flex",
            flexDirection: "column",
            gap: 10,
          }}
        >
          <div
            style={{
              fontWeight: 800,
              fontSize: 13,
              color: "#fff",
              borderBottom: "1px solid #1e293b",
              paddingBottom: 8,
              display: "flex",
              justifyContent: "space-between",
            }}
          >
            <span>รายชื่อรถในพื้นที่ ({filteredVehicles.length} คัน)</span>
            <span style={{ color: "#34d399", fontSize: 11 }}>คลิกเพื่อซูมดูบนแผนที่</span>
          </div>

          {filteredVehicles.length === 0 ? (
            <div style={{ textAlign: "center", padding: 30, color: "#64748b", fontSize: 12 }}>
              ไม่พบรถที่ตรงกับเงื่อนไขพื้นที่หรือประเภทรถที่เลือก
            </div>
          ) : (
            filteredVehicles.map((v) => {
              const isSelected = String(v.shipper_id) === String(selectedShipperId);
              const imgUrl =
                v.avatar_url ||
                v.vehicle_img_front ||
                `https://ui-avatars.com/api/?name=${encodeURIComponent(
                  v.full_name || "R"
                )}&background=059669&color=fff&size=64`;
              return (
                <div
                  key={v.shipper_id}
                  onClick={() => handleFocusVehicle(v)}
                  style={{
                    cursor: "pointer",
                    padding: 10,
                    borderRadius: 12,
                    background: isSelected ? "rgba(16, 185, 129, 0.14)" : "#020617",
                    border: isSelected ? "1.5px solid #10b981" : "1px solid #1e293b",
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    transition: "0.15s",
                  }}
                >
                  <img
                    src={imgUrl}
                    alt={v.full_name}
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: "50%",
                      objectFit: "cover",
                      border: `2px solid ${v.isActiveApproved ? "#10b981" : "#64748b"}`,
                      flexShrink: 0,
                    }}
                  />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 6,
                      }}
                    >
                      <span
                        style={{
                          fontWeight: 800,
                          fontSize: 12,
                          color: "#fff",
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        {v.full_name}
                      </span>
                      <span
                        style={{
                          fontSize: 10,
                          fontWeight: 800,
                          padding: "2px 7px",
                          borderRadius: 999,
                          background: v.isActiveApproved
                            ? "rgba(16,185,129,0.2)"
                            : "rgba(148,163,184,0.15)",
                          color: v.isActiveApproved ? "#34d399" : "#94a3b8",
                          flexShrink: 0,
                        }}
                      >
                        {v.isActiveApproved ? "เปิดรับงาน" : "รออนุมัติ"}
                      </span>
                    </div>

                    <div style={{ fontSize: 11, color: "#38bdf8", fontWeight: 700, marginTop: 2 }}>
                      {getOptionLabel("VEHICLE_TYPE", v.vehicle_type)} • ทะเบียน{" "}
                      {v.license_plate || "-"}
                    </div>

                    <div style={{ fontSize: 10, color: "#94a3b8", marginTop: 2 }}>
                      📍 ต.{v.area.tambon} อ.{v.area.amphoe} จ.{v.area.province}
                      {!v.hasCoords && (
                        <span style={{ color: "#f59e0b", marginLeft: 4 }}>(ยังไม่มีพิกัด)</span>
                      )}
                    </div>

                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                        marginTop: 6,
                      }}
                    >
                      {v.phone && (
                        <a
                          href={`tel:${v.phone}`}
                          onClick={(e) => e.stopPropagation()}
                          style={{
                            fontSize: 10,
                            color: "#34d399",
                            textDecoration: "none",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 3,
                            fontWeight: 700,
                          }}
                        >
                          <Phone size={10} /> {v.phone}
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenReview?.(v);
                        }}
                        style={{
                          marginLeft: "auto",
                          background: "#1e293b",
                          border: "1px solid #334155",
                          color: "#e2e8f0",
                          borderRadius: 6,
                          padding: "2px 8px",
                          fontSize: 10,
                          fontWeight: 700,
                          cursor: "pointer",
                        }}
                      >
                        ดูเอกสาร
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

// ==================== คอมโพเนนต์ Card จัดการรายการของแถม + อัปโหลดรูปขึ้น R2 ====================
function BenefitPackagesR2Designer({ initialPackages, onSavePackages, saving }) {
  const [packages, setPackages] = useState(() => normalizeBenefitPackages(initialPackages));
  const [selectedCat, setSelectedCat] = useState("FOOD_DELIVERY");
  const [uploadingTarget, setUploadingTarget] = useState("");

  useEffect(() => {
    if (initialPackages) {
      setPackages(normalizeBenefitPackages(initialPackages));
    }
  }, [initialPackages]);

  const currentPkg = packages[selectedCat] || DEFAULT_BENEFIT_PACKAGES[selectedCat];

  const updateCurrentPkg = (updater) => {
    setPackages((prev) => ({
      ...prev,
      [selectedCat]:
        typeof updater === "function"
          ? updater(prev[selectedCat])
          : { ...prev[selectedCat], ...updater },
    }));
  };

  const handleUploadCoverToR2 = async (file) => {
    if (!file) return;
    setUploadingTarget(`cover-${selectedCat}`);
    try {
      const url = await uploadBenefitImageToR2(
        file,
        "shipper/benefits",
        `benefit-cover-${selectedCat.toLowerCase()}`
      );
      updateCurrentPkg({ cover_image_url: url });
    } catch (err) {
      alert("อัปโหลดรูปภาพปกขึ้น R2 ไม่สำเร็จ: " + (err.message || ""));
    } finally {
      setUploadingTarget("");
    }
  };

  const handleUploadItemImageToR2 = async (itemId, file) => {
    if (!file) return;
    setUploadingTarget(`item-${itemId}`);
    try {
      const url = await uploadBenefitImageToR2(
        file,
        "shipper/benefits",
        `benefit-item-${selectedCat.toLowerCase()}`
      );
      updateCurrentPkg((pkg) => ({
        ...pkg,
        items: pkg.items.map((it) => (it.id === itemId ? { ...it, image_url: url } : it)),
      }));
    } catch (err) {
      alert("อัปโหลดรูปสินค้าขึ้น R2 ไม่สำเร็จ: " + (err.message || ""));
    } finally {
      setUploadingTarget("");
    }
  };

  const handleAddItem = () => {
    updateCurrentPkg((pkg) => ({
      ...pkg,
      items: [
        ...pkg.items,
        {
          id: `${selectedCat}-${Date.now()}`,
          name: "",
          qty: 1,
          unit: "ชิ้น",
          note: "",
          image_url: "",
        },
      ],
    }));
  };

  const handleRemoveItem = (itemId) => {
    updateCurrentPkg((pkg) => ({
      ...pkg,
      items: pkg.items.filter((it) => it.id !== itemId),
    }));
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div className="shp-card">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 12,
            marginBottom: 16,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div
              style={{
                width: 42,
                height: 42,
                borderRadius: 12,
                background: "rgba(16, 185, 129, 0.16)",
                border: "1px solid rgba(16, 185, 129, 0.4)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#34d399",
              }}
            >
              <Gift size={22} />
            </div>
            <div>
              <div style={{ fontWeight: 900, fontSize: 15, color: "#fff" }}>
                ตั้งค่ารายการของแถม / ชุดอุปกรณ์ต้อนรับ (สำหรับรถ 1 คันแรก)
              </div>
              <div style={{ fontSize: 12, color: "#94a3b8" }}>
                อัปโหลดรูปภาพจริงขึ้น R2 ให้ผู้สมัครและลูกค้าเห็นชัดเจนว่าในเซตนี้จะได้รับอะไรบ้าง
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={() => onSavePackages(packages)}
            className="shp-btn shp-btn-emerald"
            style={{ padding: "10px 18px", fontSize: 13 }}
          >
            {saving ? <Loader2 size={15} className="shp-spin" /> : <Save size={15} />}
            {saving ? "กำลังบันทึกชุดอุปกรณ์..." : "บันทึกชุดของแถมทั้งหมด"}
          </button>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: 10,
          }}
        >
          {BENEFIT_CATEGORIES.map((cat) => {
            const active = selectedCat === cat.key;
            const count = packages[cat.key]?.items?.length || 0;
            return (
              <button
                key={cat.key}
                type="button"
                onClick={() => setSelectedCat(cat.key)}
                style={{
                  textAlign: "left",
                  padding: "12px 14px",
                  borderRadius: 14,
                  border: active ? "2px solid #10b981" : "1px solid #334155",
                  background: active
                    ? "linear-gradient(135deg, rgba(16,185,129,0.22), rgba(15,23,42,0.95))"
                    : "#020617",
                  color: "#fff",
                  cursor: "pointer",
                  transition: "0.15s",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: 4,
                  }}
                >
                  <span
                    style={{
                      fontSize: 10,
                      fontWeight: 900,
                      color: active ? "#34d399" : "#64748b",
                      letterSpacing: 0.5,
                    }}
                  >
                    {cat.badge}
                  </span>
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 800,
                      padding: "2px 8px",
                      borderRadius: 999,
                      background: active ? "#10b981" : "#1e293b",
                      color: active ? "#020617" : "#cbd5e1",
                    }}
                  >
                    {count} รายการ
                  </span>
                </div>
                <div style={{ fontWeight: 800, fontSize: 13 }}>{cat.label}</div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="shp-card">
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "minmax(240px, 320px) minmax(0, 1fr)",
            gap: 18,
            alignItems: "center",
          }}
        >
          <div
            style={{
              borderRadius: 16,
              border: "2px dashed #334155",
              background: "#020617",
              overflow: "hidden",
              position: "relative",
              minHeight: 185,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {currentPkg.cover_image_url ? (
              <>
                <img
                  src={currentPkg.cover_image_url}
                  alt="Package Cover"
                  style={{ width: "100%", height: 185, objectFit: "cover", display: "block" }}
                />
                <div
                  style={{
                    position: "absolute",
                    bottom: 8,
                    right: 8,
                    display: "flex",
                    gap: 6,
                  }}
                >
                  <label
                    className="shp-btn shp-btn-dark"
                    style={{ cursor: "pointer", padding: "6px 10px", fontSize: 11 }}
                  >
                    <Camera size={13} /> เปลี่ยนรูปปก
                    <input
                      type="file"
                      accept="image/*"
                      style={{ display: "none" }}
                      onChange={(e) => handleUploadCoverToR2(e.target.files?.[0])}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => updateCurrentPkg({ cover_image_url: "" })}
                    className="shp-btn shp-btn-rose"
                    style={{ padding: "6px 8px" }}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </>
            ) : (
              <label
                style={{
                  cursor: "pointer",
                  padding: 20,
                  textAlign: "center",
                  color: "#94a3b8",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: 8,
                }}
              >
                {uploadingTarget === `cover-${selectedCat}` ? (
                  <Loader2 size={28} color="#34d399" className="shp-spin" />
                ) : (
                  <ImageIcon size={30} color="#34d399" />
                )}
                <div style={{ fontWeight: 800, fontSize: 12, color: "#fff" }}>
                  {uploadingTarget === `cover-${selectedCat}`
                    ? "กำลังอัปโหลดรูปขึ้น R2..."
                    : "อัปโหลดรูปภาพรวมชุดของแถม (R2)"}
                </div>
                <div style={{ fontSize: 11, color: "#64748b" }}>
                  แนะนำรูปแนวนอนแสดงอุปกรณ์ครบชุด
                </div>
                <input
                  type="file"
                  accept="image/*"
                  style={{ display: "none" }}
                  onChange={(e) => handleUploadCoverToR2(e.target.files?.[0])}
                />
              </label>
            )}
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div className="shp-field">
              <label>ชื่อชุดสิทธิประโยชน์ที่แสดงหน้าชำระเงิน *</label>
              <input
                value={currentPkg.title}
                onChange={(e) => updateCurrentPkg({ title: e.target.value })}
                placeholder="เช่น ชุดอุปกรณ์ไรเดอร์ส่งอาหาร บ้านเรา (สำหรับรถ 1 คันแรก)"
                style={{ fontSize: 14, fontWeight: 700 }}
              />
            </div>
            <div className="shp-field">
              <label>ข้อความโปรโมชัน / เงื่อนไขการรับของแถม</label>
              <input
                value={currentPkg.subtitle || ""}
                onChange={(e) => updateCurrentPkg({ subtitle: e.target.value })}
                placeholder="เช่น รับฟรีทันทีเมื่อผ่านการอนุมัติและชำระค่าลงทะเบียนแรกเข้า"
              />
            </div>
          </div>
        </div>
      </div>

      <div className="shp-card">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 14,
          }}
        >
          <div style={{ fontWeight: 900, fontSize: 14, color: "#fff" }}>
            รายการอุปกรณ์ / ของแถมที่จะได้รับในเซต ({currentPkg.items.length} รายการ)
          </div>
          <button type="button" onClick={handleAddItem} className="shp-btn shp-btn-indigo">
            <Plus size={14} /> เพิ่มการ์ดของแถม
          </button>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(265px, 1fr))",
            gap: 14,
          }}
        >
          {currentPkg.items.map((item, idx) => {
            const isUploadingThis = uploadingTarget === `item-${item.id}`;
            return (
              <div
                key={item.id}
                style={{
                  borderRadius: 16,
                  background: "#020617",
                  border: "1px solid #334155",
                  overflow: "hidden",
                  display: "flex",
                  flexDirection: "column",
                }}
              >
                <div
                  style={{
                    height: 160,
                    background: "#0f172a",
                    borderBottom: "1px solid #1e293b",
                    position: "relative",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <span
                    style={{
                      position: "absolute",
                      top: 8,
                      left: 8,
                      background: "rgba(2, 6, 23, 0.85)",
                      color: "#34d399",
                      border: "1px solid rgba(52, 211, 153, 0.4)",
                      fontSize: 10,
                      fontWeight: 900,
                      padding: "2px 8px",
                      borderRadius: 999,
                      zIndex: 2,
                    }}
                  >
                    ชิ้นที่ {idx + 1}
                  </span>

                  <button
                    type="button"
                    onClick={() => handleRemoveItem(item.id)}
                    title="ลบรายการนี้"
                    style={{
                      position: "absolute",
                      top: 8,
                      right: 8,
                      background: "rgba(225, 29, 72, 0.9)",
                      color: "#fff",
                      border: "none",
                      width: 28,
                      height: 28,
                      borderRadius: 8,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      cursor: "pointer",
                      zIndex: 2,
                    }}
                  >
                    <Trash2 size={14} />
                  </button>

                  {item.image_url ? (
                    <>
                      <img
                        src={item.image_url}
                        alt={item.name}
                        style={{ width: "100%", height: "100%", objectFit: "cover" }}
                      />
                      <label
                        style={{
                          position: "absolute",
                          bottom: 8,
                          right: 8,
                          background: "rgba(15, 23, 42, 0.9)",
                          color: "#fff",
                          border: "1px solid #475569",
                          borderRadius: 8,
                          padding: "4px 10px",
                          fontSize: 11,
                          fontWeight: 700,
                          cursor: "pointer",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 4,
                        }}
                      >
                        <Camera size={12} /> เปลี่ยนรูป R2
                        <input
                          type="file"
                          accept="image/*"
                          style={{ display: "none" }}
                          onChange={(e) => handleUploadItemImageToR2(item.id, e.target.files?.[0])}
                        />
                      </label>
                    </>
                  ) : (
                    <label
                      style={{
                        cursor: "pointer",
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        gap: 6,
                        color: "#94a3b8",
                        padding: 16,
                        textAlign: "center",
                      }}
                    >
                      {isUploadingThis ? (
                        <Loader2 size={24} color="#34d399" className="shp-spin" />
                      ) : (
                        <Camera size={24} color="#38bdf8" />
                      )}
                      <span style={{ fontSize: 11, fontWeight: 800, color: "#e2e8f0" }}>
                        {isUploadingThis ? "กำลังอัปโหลดขึ้น R2..." : "กดเพิ่มรูปของแถมขึ้น R2"}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        style={{ display: "none" }}
                        onChange={(e) => handleUploadItemImageToR2(item.id, e.target.files?.[0])}
                      />
                    </label>
                  )}
                </div>

                <div style={{ padding: 12, display: "flex", flexDirection: "column", gap: 9 }}>
                  <div className="shp-field">
                    <label>ชื่อรายการของแถม *</label>
                    <input
                      value={item.name}
                      onChange={(e) => {
                        const val = e.target.value;
                        updateCurrentPkg((pkg) => ({
                          ...pkg,
                          items: pkg.items.map((x) => (x.id === item.id ? { ...x, name: val } : x)),
                        }));
                      }}
                      placeholder="เช่น กล่องใส่อาหารร้อน-เย็น"
                    />
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                    <div className="shp-field">
                      <label>จำนวน</label>
                      <input
                        type="number"
                        min="1"
                        value={item.qty}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          updateCurrentPkg((pkg) => ({
                            ...pkg,
                            items: pkg.items.map((x) => (x.id === item.id ? { ...x, qty: val } : x)),
                          }));
                        }}
                      />
                    </div>
                    <div className="shp-field">
                      <label>หน่วยนับ</label>
                      <input
                        value={item.unit}
                        onChange={(e) => {
                          const val = e.target.value;
                          updateCurrentPkg((pkg) => ({
                            ...pkg,
                            items: pkg.items.map((x) => (x.id === item.id ? { ...x, unit: val } : x)),
                          }));
                        }}
                        placeholder="ใบ / ตัว / ชุด"
                      />
                    </div>
                  </div>

                  <div className="shp-field">
                    <label>รายละเอียด / จุดเด่นให้ลูกค้าเห็น</label>
                    <input
                      value={item.note || ""}
                      onChange={(e) => {
                        const val = e.target.value;
                        updateCurrentPkg((pkg) => ({
                          ...pkg,
                          items: pkg.items.map((x) => (x.id === item.id ? { ...x, note: val } : x)),
                        }));
                      }}
                      placeholder="เช่น กันน้ำ 100% ขนาด 42 ลิตร"
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div
        className="shp-card"
        style={{
          background: "linear-gradient(135deg, #064e3b 0%, #0f172a 100%)",
          border: "1px solid #10b981",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            fontSize: 12,
            fontWeight: 900,
            color: "#6ee7b7",
            marginBottom: 10,
          }}
        >
          <Eye size={15} /> ตัวอย่างหน้าตาการ์ดของแถมที่ลูกค้า/ผู้สมัครจะเห็นในหน้าลงทะเบียน
        </div>

        <div
          style={{
            background: "#ffffff",
            color: "#0f172a",
            borderRadius: 16,
            padding: 16,
            boxShadow: "0 10px 25px rgba(0,0,0,0.3)",
          }}
        >
          <div style={{ display: "flex", gap: 14, flexWrap: "wrap", alignItems: "center" }}>
            {currentPkg.cover_image_url && (
              <img
                src={currentPkg.cover_image_url}
                alt="Preview Cover"
                style={{
                  width: 140,
                  height: 95,
                  borderRadius: 12,
                  objectFit: "cover",
                  border: "2px solid #10b981",
                }}
              />
            )}
            <div style={{ flex: 1, minWidth: 220 }}>
              <span
                style={{
                  background: "#d1fae5",
                  color: "#065f46",
                  fontSize: 10,
                  fontWeight: 900,
                  padding: "3px 9px",
                  borderRadius: 999,
                }}
              >
                สิทธิประโยชน์สำหรับรถ 1 คันแรก
              </span>
              <div style={{ fontWeight: 900, fontSize: 15, marginTop: 6 }}>
                {currentPkg.title}
              </div>
              {currentPkg.subtitle && (
                <div style={{ fontSize: 12, color: "#475569", marginTop: 2 }}>
                  {currentPkg.subtitle}
                </div>
              )}
            </div>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))",
              gap: 10,
              marginTop: 14,
            }}
          >
            {currentPkg.items.map((it) => (
              <div
                key={it.id}
                style={{
                  border: "1px solid #e2e8f0",
                  borderRadius: 12,
                  overflow: "hidden",
                  background: "#f8fafc",
                }}
              >
                {it.image_url ? (
                  <img
                    src={it.image_url}
                    alt={it.name}
                    style={{ width: "100%", height: 105, objectFit: "cover" }}
                  />
                ) : (
                  <div
                    style={{
                      height: 105,
                      background: "#e2e8f0",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: "#64748b",
                      fontSize: 11,
                      fontWeight: 700,
                    }}
                  >
                    ยังไม่มีรูปภาพ
                  </div>
                )}
                <div style={{ padding: 10 }}>
                  <div style={{ fontWeight: 800, fontSize: 12, color: "#0f172a" }}>
                    {it.name || "รายการของแถม"}
                  </div>
                  <div style={{ fontSize: 11, fontWeight: 900, color: "#059669", marginTop: 2 }}>
                    จำนวน {it.qty} {it.unit}
                  </div>
                  {it.note && (
                    <div style={{ fontSize: 10, color: "#64748b", marginTop: 2 }}>{it.note}</div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AdminShipperManagePage() {
  const adminData = JSON.parse(
    localStorage.getItem("adminData") || localStorage.getItem("userData") || "{}"
  );
  const adminAccountId = adminData.account_id || adminData.id || "SUPER_ADMIN";

  const [activeTab, setActiveTab] = useState("NEW"); // NEW | RESUBMITTED | ALL | MAP | BENEFITS | OPTIONS | SETTINGS
  const [loading, setLoading] = useState(true);
  const [applications, setApplications] = useState([]);

  // รายชื่อจังหวัดมาตรฐานจากตาราง sys-provinces
  const [masterProvinces, setMasterProvinces] = useState([]);

  // ตัวกรองประเภทรถ + ค้นหา + แบ่งหน้า (Pagination)
  const [vehicleTypeTab, setVehicleTypeTab] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const navigate = useNavigate();

  // Master Options
  const [masterOptions, setMasterOptions] = useState([]);
  const [optGroupFilter, setOptGroupFilter] = useState("LICENSE_TYPE");
  const [newOpt, setNewOpt] = useState({
    option_code: "",
    option_label: "",
    service_category: "FOOD_DELIVERY",
    sort_order: 10,
  });

  // ตั้งค่าราคา + ค่าส่งเป็นเมตร + กติกา + รัศมี + ชุดของแถม
  const [settings, setSettings] = useState({
    registration_fee: 3500,
    annual_renewal_fee: 500,
    first_km_base_fee: 25,
    price_per_meter: 0.01,
    eta_buffer_minutes: 5,
    shipper_gp_percent: 15,
    dropoff_confirm_minutes: 10,
    max_complaints_before_ban: 3,
    max_cancels_per_month: 3,
    cancel_ban_days: 30,
    default_radius_km: 15,
    food_radius_km: 5,
    passenger_radius_km: 15,
    freight_radius_km: 30,
    expiry_alert_days: 30,
    benefit_packages_json: DEFAULT_BENEFIT_PACKAGES,
  });
  const [radiusRules, setRadiusRules] = useState([]);
  const [savingSettings, setSavingSettings] = useState(false);

  // ฟอร์มกำหนดรัศมีตามพื้นที่ (ดึงจังหวัด/อำเภอ/ตำบลจากตารางมาตรฐาน)
  const [radiusForm, setRadiusForm] = useState({
    scope_level: "PROVINCE",
    province_code: "",
    province_name: "",
    amphure_code: "",
    amphoe_name: "",
    tambon_id: "",
    tambon_name: "",
    radius_km: 15,
    admin_pin: "",
  });
  const [radiusAmphures, setRadiusAmphures] = useState([]);
  const [radiusTambons, setRadiusTambons] = useState([]);

  // Modal ตรวจเอกสารแบบ Checklist
  const [reviewApp, setReviewApp] = useState(null);
  const [checklist, setChecklist] = useState({});
  const [adminNote, setAdminNote] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadApplications = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/admin/shipper/applications`);
      const d = await res.json();
      if (d.success) setApplications(d.applications || []);
    } catch (err) {
      console.error("Load shipper apps error:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadSettingsAndOptions = useCallback(async () => {
    try {
      const [sRes, oRes, pRes] = await Promise.all([
        fetch(`${API_BASE}/api/admin/shipper/settings`).then((r) => r.json()),
        fetch(`${API_BASE}/api/shipper/master-options?include_inactive=true`).then((r) => r.json()),
        fetch(`${API_BASE}/api/sys-provinces`).then((r) => r.json()).catch(() => []),
      ]);
      if (sRes.success) {
        if (sRes.settings) setSettings((prev) => ({ ...prev, ...sRes.settings }));
        setRadiusRules(sRes.radius_rules || []);
      }
      if (oRes.success) setMasterOptions(oRes.options || []);
      if (Array.isArray(pRes)) {
        setMasterProvinces(
          pRes.map((item) => ({
            id: String(item.province_code),
            name_th: item.province_name_th,
          }))
        );
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    loadApplications();
    loadSettingsAndOptions();
  }, [loadApplications, loadSettingsAndOptions]);

  // โหลดอำเภอสำหรับฟอร์มตั้งรัศมีเมื่อเลือกจังหวัด
  useEffect(() => {
    setRadiusAmphures([]);
    setRadiusTambons([]);
    if (!radiusForm.province_code) return;
    fetch(`${API_BASE}/api/sys-amphures/${encodeURIComponent(radiusForm.province_code)}`)
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setRadiusAmphures(
            data.map((item) => ({
              id: String(item.amphure_code),
              name_th: item.amphure_name_th,
            }))
          );
        }
      })
      .catch(() => {});
  }, [radiusForm.province_code]);

  // โหลดตำบลสำหรับฟอร์มตั้งรัศมีเมื่อเลือกอำเภอ
  useEffect(() => {
    setRadiusTambons([]);
    if (!radiusForm.amphure_code) return;
    fetch(`${API_BASE}/api/sys-tambons-with-count/${encodeURIComponent(radiusForm.amphure_code)}`)
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setRadiusTambons(
            data.map((item) => ({
              id: String(item.tambon_id),
              name_th: item.tambon_name_th,
            }))
          );
        }
      })
      .catch(() => {});
  }, [radiusForm.amphure_code]);

  const getOptionLabel = useCallback(
    (group, code) => {
      const found = masterOptions.find((o) => o.option_group === group && o.option_code === code);
      return found ? found.option_label : code || "-";
    },
    [masterOptions]
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [activeTab, vehicleTypeTab, searchQuery, statusFilter, pageSize]);

  const openReviewModal = (app) => {
    const existing = app.review_checklist_json || {};
    const init = {};
    CHECKLIST_FIELDS.forEach((f) => {
      init[f.key] = existing[f.key] || { passed: true, note: "" };
    });
    setChecklist(init);
    setAdminNote(app.admin_review_note || "");
    setReviewApp(app);
  };

  const handleReviewSubmit = async (action) => {
    if (!reviewApp) return;
    if (action === "REVISE") {
      const hasFailed = Object.values(checklist).some((c) => !c.passed);
      if (!hasFailed && !adminNote.trim()) {
        return alert("กรุณาติ๊กจุดที่ไม่ผ่านอย่างน้อย 1 จุด หรือระบุหมายเหตุให้ผู้สมัครแก้ไข");
      }
    }
    setSubmittingReview(true);
    try {
      const res = await fetch(
        `${API_BASE}/api/admin/shipper/applications/${reviewApp.shipper_id}/review`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action,
            review_checklist_json: checklist,
            admin_review_note: adminNote,
            admin_account_id: adminAccountId,
          }),
        }
      );
      const d = await res.json();
      if (d.success) {
        alert(
          action === "APPROVE"
            ? "อนุมัติเอกสารแล้ว! สถานะเปลี่ยนเป็นรอผู้สมัครชำระค่าสมัครแรกเข้า"
            : "ส่งกลับแก้ไขพร้อมจุดที่ต้องแก้ไขเรียบร้อยแล้ว"
        );
        setReviewApp(null);
        loadApplications();
      } else {
        alert(d.message || "บันทึกผลตรวจไม่สำเร็จ");
      }
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleAddOption = async (e) => {
    e.preventDefault();
    if (!newOpt.option_code.trim() || !newOpt.option_label.trim()) {
      return alert("กรุณากรอกรหัส (ภาษาอังกฤษ) และชื่อตัวเลือก");
    }
    const extraMeta =
      optGroupFilter === "VEHICLE_TYPE" ? { service_category: newOpt.service_category } : {};
    const res = await fetch(`${API_BASE}/api/admin/shipper/master-options`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        option_group: optGroupFilter,
        option_code: newOpt.option_code,
        option_label: newOpt.option_label,
        extra_meta: extraMeta,
        sort_order: Number(newOpt.sort_order) || 10,
      }),
    });
    const d = await res.json();
    if (d.success) {
      setNewOpt({
        option_code: "",
        option_label: "",
        service_category: "FOOD_DELIVERY",
        sort_order: 10,
      });
      loadSettingsAndOptions();
    } else {
      alert(d.message || "เพิ่มตัวเลือกไม่สำเร็จ");
    }
  };

  const handleUpdateOption = async (opt) => {
    const res = await fetch(`${API_BASE}/api/admin/shipper/master-options/${opt.option_id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        option_label: opt.option_label,
        is_active: opt.is_active,
        sort_order: Number(opt.sort_order) || 0,
      }),
    });
    const d = await res.json();
    if (d.success) {
      alert("อัปเดตตัวเลือกเรียบร้อยแล้ว");
      loadSettingsAndOptions();
    }
  };

  const handleSaveSettings = async (overridePackages = null) => {
    setSavingSettings(true);
    try {
      const payload = {
        ...settings,
        benefit_packages_json: overridePackages || settings.benefit_packages_json,
        updated_by: adminAccountId,
      };
      const res = await fetch(`${API_BASE}/api/admin/shipper/settings`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const d = await res.json();
      if (d.success) {
        if (d.settings) setSettings((prev) => ({ ...prev, ...d.settings }));
        else if (overridePackages) {
          setSettings((prev) => ({ ...prev, benefit_packages_json: overridePackages }));
        }
        alert(
          overridePackages
            ? "บันทึกรายการของแถมและรูปภาพ R2 เรียบร้อยแล้ว!"
            : "บันทึกตั้งค่าราคา ค่าส่งเป็นเมตร และกติกาเรียบร้อยแล้ว"
        );
      } else {
        alert(d.message || "บันทึกไม่สำเร็จ");
      }
    } finally {
      setSavingSettings(false);
    }
  };

  const handleAddRadiusRule = async (e) => {
    e.preventDefault();
    if (!radiusForm.province_name.trim() || !radiusForm.admin_pin.trim()) {
      return alert("กรุณาเลือกจังหวัดและกรอกรหัส PIN Admin");
    }
    const res = await fetch(`${API_BASE}/api/admin/shipper/radius-rules`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...radiusForm, admin_account_id: adminAccountId }),
    });
    const d = await res.json();
    if (d.success) {
      alert("บันทึกรัศมีการมองเห็นพื้นที่เรียบร้อยแล้ว");
      setRadiusForm((f) => ({ ...f, admin_pin: "" }));
      loadSettingsAndOptions();
    } else {
      alert(d.message || "บันทึกรัศมีไม่สำเร็จ");
    }
  };

  const newApps = useMemo(
    () =>
      applications.filter(
        (a) => a.approval_status === "PENDING_REVIEW" && a.application_type === "NEW"
      ),
    [applications]
  );

  const resubApps = useMemo(
    () =>
      applications.filter(
        (a) => a.approval_status === "PENDING_REVIEW" && a.application_type === "RESUBMITTED"
      ),
    [applications]
  );

  const tabBaseApps = useMemo(() => {
    if (activeTab === "NEW") return newApps;
    if (activeTab === "RESUBMITTED") return resubApps;
    return applications;
  }, [activeTab, newApps, resubApps, applications]);

  const vehicleTabsList = useMemo(() => {
    const map = new Map();
    masterOptions
      .filter((o) => o.option_group === "VEHICLE_TYPE")
      .forEach((o) => {
        map.set(o.option_code, o.option_label);
      });
    applications.forEach((a) => {
      if (a.vehicle_type && !map.has(a.vehicle_type)) {
        map.set(a.vehicle_type, a.vehicle_type);
      }
    });
    return Array.from(map.entries()).map(([code, label]) => ({
      code,
      label,
      count: tabBaseApps.filter((a) => a.vehicle_type === code).length,
    }));
  }, [masterOptions, applications, tabBaseApps]);

  const filteredApps = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tabBaseApps.filter((a) => {
      if (vehicleTypeTab !== "ALL" && a.vehicle_type !== vehicleTypeTab) return false;
      if (activeTab === "ALL" && statusFilter !== "ALL" && a.approval_status !== statusFilter) {
        return false;
      }
      if (q) {
        const hay = [
          a.full_name,
          a.shipper_code,
          a.phone,
          a.citizen_id,
          a.license_plate,
          a.license_plate_province,
          a.vehicle_brand,
          a.base_address,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [tabBaseApps, vehicleTypeTab, activeTab, statusFilter, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredApps.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedApps = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredApps.slice(start, start + pageSize);
  }, [filteredApps, safePage, pageSize]);

  const filteredOptions = masterOptions.filter((o) => o.option_group === optGroupFilter);

  const renderStatusBadge = (status) => {
    const map = {
      PENDING_REVIEW: { text: "รอตรวจสอบเอกสาร", cls: "shp-b-new" },
      NEEDS_REVISION: { text: "ส่งกลับแก้ไข", cls: "shp-b-resub" },
      APPROVED_WAITING_PAYMENT: { text: "ผ่านแล้ว • รอชำระค่าสมัคร", cls: "shp-b-pay" },
      ACTIVE: { text: "เปิดใช้งานรับงานได้", cls: "shp-b-active" },
      SUSPENDED: { text: "ถูกระงับชั่วคราว", cls: "shp-b-ban" },
      BANNED: { text: "ตัดสิทธิ์ถาวร", cls: "shp-b-ban" },
    };
    const item = map[status] || { text: status, cls: "shp-b-new" };
    return <span className={`shp-badge ${item.cls}`}>{item.text}</span>;
  };

  return (
    <div className="shp-page">
      <div className="shp-container">
        <div className="shp-header">
          <div>
            <h1 className="shp-title">
              <Truck color="#34d399" size={22} />
              จัดการระบบ บ้านเรา Shipper
            </h1>
            <p className="shp-subtitle">
              ตรวจเอกสาร Checklist • แยก Tab ประเภทรถ & แบ่งหน้า • แผนที่ติดตามรถตามจังหวัด/อำเภอ/ตำบล • ชุดของแถมอัปโหลดรูป R2
            </p>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button type="button" onClick={loadApplications} className="shp-btn shp-btn-dark">
              <RefreshCw size={14} className={loading ? "shp-spin" : ""} /> รีเฟรชข้อมูล
            </button>
            <button
              type="button"
              onClick={() => navigate("/shipper-monitor")}
              className="shp-btn shp-btn-emerald"
            >
              เปิดแผนที่มอนิเตอร์ & สถิติรายวัน
            </button>
          </div>
        </div>

        {/* แถบแท็บหลัก */}
        <div className="shp-tabs">
          <button
            type="button"
            onClick={() => setActiveTab("NEW")}
            className={`shp-tab-btn ${activeTab === "NEW" ? "active" : ""}`}
          >
            คำขอใหม่ (รอตรวจ) <span className="shp-tab-count">{newApps.length}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("RESUBMITTED")}
            className={`shp-tab-btn ${activeTab === "RESUBMITTED" ? "active" : ""}`}
          >
            คำขอแก้ไข (ส่งตรวจซ้ำ) <span className="shp-tab-count">{resubApps.length}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("ALL")}
            className={`shp-tab-btn ${activeTab === "ALL" ? "active" : ""}`}
          >
            ผู้ให้บริการทั้งหมด <span className="shp-tab-count">{applications.length}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("MAP")}
            className={`shp-tab-btn ${activeTab === "MAP" ? "active" : ""}`}
          >
            <MapPin size={14} /> แผนที่รถ & พื้นที่รับงาน ({applications.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("BENEFITS")}
            className={`shp-tab-btn ${activeTab === "BENEFITS" ? "active" : ""}`}
          >
            <Gift size={14} /> ชุดของแถม & อุปกรณ์ (R2)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("OPTIONS")}
            className={`shp-tab-btn ${activeTab === "OPTIONS" ? "active" : ""}`}
          >
            <ListChecks size={14} /> จัดการตัวเลือก
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("SETTINGS")}
            className={`shp-tab-btn ${activeTab === "SETTINGS" ? "active" : ""}`}
          >
            <Settings size={14} /> ตั้งค่าราคา • ค่าส่ง • รัศมี (PIN)
          </button>
        </div>

        {/* แท็บตารางคำขอสมัคร (มี Tab ประเภทรถ + ค้นหา + จำกัดรายการต่อหน้า Pagination) */}
        {(activeTab === "NEW" || activeTab === "RESUBMITTED" || activeTab === "ALL") && (
          <div className="shp-card" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: 8,
                paddingBottom: 12,
                borderBottom: "1px solid #1e293b",
              }}
            >
              <button
                type="button"
                onClick={() => setVehicleTypeTab("ALL")}
                style={{
                  padding: "6px 12px",
                  borderRadius: 999,
                  fontSize: 12,
                  fontWeight: 800,
                  cursor: "pointer",
                  border: vehicleTypeTab === "ALL" ? "1.5px solid #10b981" : "1px solid #334155",
                  background: vehicleTypeTab === "ALL" ? "rgba(16,185,129,0.2)" : "#020617",
                  color: vehicleTypeTab === "ALL" ? "#34d399" : "#cbd5e1",
                }}
              >
                รถทุกประเภท ({tabBaseApps.length})
              </button>
              {vehicleTabsList.map((vt) => {
                const active = vehicleTypeTab === vt.code;
                return (
                  <button
                    key={vt.code}
                    type="button"
                    onClick={() => setVehicleTypeTab(vt.code)}
                    style={{
                      padding: "6px 12px",
                      borderRadius: 999,
                      fontSize: 12,
                      fontWeight: 800,
                      cursor: "pointer",
                      border: active ? "1.5px solid #38bdf8" : "1px solid #334155",
                      background: active ? "rgba(56,189,248,0.18)" : "#020617",
                      color: active ? "#7dd3fc" : "#cbd5e1",
                    }}
                  >
                    {vt.label} ({vt.count})
                  </button>
                );
              })}
            </div>

            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: 10,
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8, flex: 1, minWidth: 240 }}>
                <div style={{ position: "relative", flex: 1, minWidth: 220, maxWidth: 360 }}>
                  <Search
                    size={14}
                    color="#64748b"
                    style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)" }}
                  />
                  <input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="ค้นหาชื่อ, รหัส BRS, ทะเบียนรถ, เบอร์โทร, จังหวัด..."
                    style={{
                      width: "100%",
                      background: "#020617",
                      border: "1px solid #334155",
                      borderRadius: 10,
                      padding: "8px 12px 8px 32px",
                      color: "#fff",
                      fontSize: 12,
                    }}
                  />
                </div>

                {activeTab === "ALL" && (
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    style={{
                      background: "#020617",
                      border: "1px solid #334155",
                      borderRadius: 10,
                      padding: "8px 12px",
                      color: "#fff",
                      fontSize: 12,
                    }}
                  >
                    <option value="ALL">ทุกสถานะ</option>
                    <option value="ACTIVE">เปิดใช้งานรับงานได้</option>
                    <option value="PENDING_REVIEW">รอตรวจสอบเอกสาร</option>
                    <option value="APPROVED_WAITING_PAYMENT">รอชำระค่าสมัคร</option>
                    <option value="NEEDS_REVISION">ส่งกลับแก้ไข</option>
                    <option value="SUSPENDED">ถูกระงับชั่วคราว</option>
                  </select>
                )}
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12, color: "#94a3b8" }}>
                <span>แสดงหน้าละ</span>
                <select
                  value={pageSize}
                  onChange={(e) => setPageSize(Number(e.target.value))}
                  style={{
                    background: "#020617",
                    border: "1px solid #334155",
                    borderRadius: 8,
                    padding: "6px 10px",
                    color: "#fff",
                    fontSize: 12,
                    fontWeight: 700,
                  }}
                >
                  <option value={10}>10 รายการ</option>
                  <option value={20}>20 รายการ</option>
                  <option value={50}>50 รายการ</option>
                  <option value={100}>100 รายการ</option>
                </select>
              </div>
            </div>

            <div className="shp-table-wrap">
              <table className="shp-table">
                <thead>
                  <tr>
                    <th>รหัส Shipper / ผู้สมัคร</th>
                    <th>ประเภทรถ / อายุรถ / ทะเบียน</th>
                    <th>ใบขับขี่ / ภาษี / พ.ร.บ.</th>
                    <th>ประเภทคำขอ</th>
                    <th>สถานะ</th>
                    <th style={{ textAlign: "right" }}>จัดการ</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan="6" style={{ textAlign: "center", padding: 36, color: "#94a3b8" }}>
                        กำลังโหลดข้อมูลคำขอ...
                      </td>
                    </tr>
                  ) : paginatedApps.length === 0 ? (
                    <tr>
                      <td colSpan="6" style={{ textAlign: "center", padding: 36, color: "#64748b" }}>
                        ไม่มีรายการในหมวดหมู่นี้
                      </td>
                    </tr>
                  ) : (
                    paginatedApps.map((a) => {
                      const area = extractThaiAreaDisplay(a);
                      return (
                        <tr key={a.shipper_id}>
                          <td>
                            <div style={{ fontWeight: 800, color: "#fff" }}>{a.full_name}</div>
                            <div style={{ fontSize: 11, color: "#34d399" }}>{a.shipper_code}</div>
                            <div style={{ fontSize: 11, color: "#94a3b8" }}>
                              โทร: {a.phone || "-"} • ปชช: {a.citizen_id}
                            </div>
                            <div style={{ fontSize: 10, color: "#64748b" }}>
                              พื้นที่: จ.{area.province}
                            </div>
                          </td>
                          <td>
                            <div style={{ fontWeight: 700 }}>
                              {getOptionLabel("VEHICLE_TYPE", a.vehicle_type)}
                            </div>
                            <div style={{ fontSize: 11, color: "#fbbf24" }}>
                              {a.vehicle_brand} • อายุรถ:{" "}
                              {calcVehicleAgeText(a.vehicle_reg_date, a.vehicle_reg_year)}
                            </div>
                            <div style={{ fontSize: 11, color: "#38bdf8" }}>
                              ทะเบียน: {a.license_plate} {a.license_plate_province}
                            </div>
                          </td>
                          <td style={{ fontSize: 11, lineHeight: 1.6 }}>
                            <div>
                              ใบขับขี่: {getOptionLabel("LICENSE_TYPE", a.license_type)} (
                              {formatLicenseExpiry(a.license_expiry_date)})
                            </div>
                            <div>ภาษีรถหมด: {formatThaiDate(a.tax_expiry_date)}</div>
                            <div>พ.ร.บ. หมด: {formatThaiDate(a.prb_expiry_date)}</div>
                          </td>
                          <td>
                            {a.application_type === "RESUBMITTED" ? (
                              <span className="shp-badge shp-b-resub">คำขอแก้ไข</span>
                            ) : (
                              <span className="shp-badge shp-b-new">คำขอใหม่</span>
                            )}
                          </td>
                          <td>{renderStatusBadge(a.approval_status)}</td>
                          <td style={{ textAlign: "right" }}>
                            <button
                              type="button"
                              onClick={() => openReviewModal(a)}
                              className="shp-btn shp-btn-indigo"
                            >
                              <FileSearch size={14} /> ตรวจเอกสาร (Checklist)
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {filteredApps.length > 0 && (
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 10,
                  paddingTop: 10,
                  borderTop: "1px solid #1e293b",
                  fontSize: 12,
                  color: "#94a3b8",
                }}
              >
                <div>
                  แสดงรายการที่ <b>{(safePage - 1) * pageSize + 1}</b> -{" "}
                  <b>{Math.min(safePage * pageSize, filteredApps.length)}</b> จากทั้งหมด{" "}
                  <b>{filteredApps.length}</b> รายการ
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    className="shp-btn shp-btn-dark"
                    style={{ padding: "6px 10px", opacity: safePage <= 1 ? 0.45 : 1 }}
                  >
                    <ChevronLeft size={14} /> ก่อนหน้า
                  </button>

                  <span
                    style={{
                      padding: "6px 12px",
                      borderRadius: 8,
                      background: "#020617",
                      border: "1px solid #334155",
                      color: "#fff",
                      fontWeight: 800,
                    }}
                  >
                    หน้า {safePage} / {totalPages}
                  </span>

                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    className="shp-btn shp-btn-dark"
                    style={{ padding: "6px 10px", opacity: safePage >= totalPages ? 0.45 : 1 }}
                  >
                    ถัดไป <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* แท็บแผนที่แสดงรถในพื้นที่ + ตัวกรอง จังหวัด / อำเภอ / ตำบล จากตารางมาตรฐาน */}
        {activeTab === "MAP" && (
          <AdminFleetLiveMap
            vehicles={applications}
            provinces={masterProvinces}
            getOptionLabel={getOptionLabel}
            onOpenReview={openReviewModal}
          />
        )}

        {/* แท็บชุดของแถม & อุปกรณ์ต้อนรับ (ทำ Card สวย + อัปโหลดรูปขึ้น R2) */}
        {activeTab === "BENEFITS" && (
          <BenefitPackagesR2Designer
            initialPackages={settings?.benefit_packages_json}
            saving={savingSettings}
            onSavePackages={(updatedPackages) => handleSaveSettings(updatedPackages)}
          />
        )}

        {/* แท็บจัดการตัวเลือก Master Options */}
        {activeTab === "OPTIONS" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div className="shp-card">
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 16 }}>
                {OPTION_GROUPS.map((g) => (
                  <button
                    key={g.key}
                    type="button"
                    onClick={() => setOptGroupFilter(g.key)}
                    className={`shp-tab-btn ${optGroupFilter === g.key ? "active" : ""}`}
                    style={{ border: "1px solid #334155" }}
                  >
                    {g.label} ({masterOptions.filter((o) => o.option_group === g.key).length})
                  </button>
                ))}
              </div>

              <form
                onSubmit={handleAddOption}
                className="shp-grid-3"
                style={{ alignItems: "end", marginBottom: 18 }}
              >
                <div className="shp-field">
                  <label>รหัสอ้างอิง (ภาษาอังกฤษ/ตัวเลข) *</label>
                  <input
                    placeholder="เช่น T5 หรือ EV_BIKE"
                    value={newOpt.option_code}
                    onChange={(e) => setNewOpt((p) => ({ ...p, option_code: e.target.value }))}
                  />
                </div>
                <div className="shp-field">
                  <label>ชื่อที่แสดงให้ผู้สมัครเลือก *</label>
                  <input
                    placeholder="เช่น รถจักรยานยนต์ไฟฟ้า"
                    value={newOpt.option_label}
                    onChange={(e) => setNewOpt((p) => ({ ...p, option_label: e.target.value }))}
                  />
                </div>
                {optGroupFilter === "VEHICLE_TYPE" && (
                  <div className="shp-field">
                    <label>หมวดกระดานรับงาน</label>
                    <select
                      value={newOpt.service_category}
                      onChange={(e) =>
                        setNewOpt((p) => ({ ...p, service_category: e.target.value }))
                      }
                    >
                      <option value="FOOD_DELIVERY">ส่งอาหาร / สินค้า</option>
                      <option value="PASSENGER">รถโดยสาร</option>
                      <option value="FREIGHT_MOVING">ย้ายของ / ขนส่ง</option>
                    </select>
                  </div>
                )}
                <div className="shp-field">
                  <label>ลำดับแสดงผล</label>
                  <input
                    type="number"
                    value={newOpt.sort_order}
                    onChange={(e) => setNewOpt((p) => ({ ...p, sort_order: e.target.value }))}
                  />
                </div>
                <div>
                  <button
                    type="submit"
                    className="shp-btn shp-btn-emerald"
                    style={{ width: "100%", height: 39 }}
                  >
                    <Plus size={14} /> เพิ่มตัวเลือกใหม่
                  </button>
                </div>
              </form>

              <div className="shp-table-wrap">
                <table className="shp-table">
                  <thead>
                    <tr>
                      <th>รหัส</th>
                      <th>ชื่อที่แสดง (แก้ไขได้)</th>
                      <th style={{ width: 90 }}>ลำดับ</th>
                      <th style={{ width: 120 }}>สถานะ</th>
                      <th style={{ textAlign: "right", width: 130 }}>บันทึก</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredOptions.map((opt) => (
                      <tr key={opt.option_id}>
                        <td style={{ fontFamily: "monospace", color: "#38bdf8", fontWeight: 700 }}>
                          {opt.option_code}
                        </td>
                        <td>
                          <input
                            value={opt.option_label}
                            onChange={(e) => {
                              const val = e.target.value;
                              setMasterOptions((prev) =>
                                prev.map((x) =>
                                  x.option_id === opt.option_id ? { ...x, option_label: val } : x
                                )
                              );
                            }}
                            style={{
                              width: "100%",
                              background: "#020617",
                              border: "1px solid #334155",
                              borderRadius: 8,
                              padding: "6px 10px",
                              color: "#fff",
                              fontSize: 12,
                            }}
                          />
                        </td>
                        <td>
                          <input
                            type="number"
                            value={opt.sort_order}
                            onChange={(e) => {
                              const val = e.target.value;
                              setMasterOptions((prev) =>
                                prev.map((x) =>
                                  x.option_id === opt.option_id ? { ...x, sort_order: val } : x
                                )
                              );
                            }}
                            style={{
                              width: 70,
                              background: "#020617",
                              border: "1px solid #334155",
                              borderRadius: 8,
                              padding: "6px 8px",
                              color: "#fff",
                              fontSize: 12,
                            }}
                          />
                        </td>
                        <td>
                          <label
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: 6,
                              cursor: "pointer",
                              fontSize: 12,
                            }}
                          >
                            <input
                              type="checkbox"
                              checked={Boolean(opt.is_active)}
                              onChange={(e) => {
                                const val = e.target.checked;
                                setMasterOptions((prev) =>
                                  prev.map((x) =>
                                    x.option_id === opt.option_id ? { ...x, is_active: val } : x
                                  )
                                );
                              }}
                            />
                            {opt.is_active ? "เปิดใช้งาน" : "ปิดซ่อน"}
                          </label>
                        </td>
                        <td style={{ textAlign: "right" }}>
                          <button
                            type="button"
                            onClick={() => handleUpdateOption(opt)}
                            className="shp-btn shp-btn-indigo"
                          >
                            <Save size={13} /> บันทึก
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* แท็บตั้งค่าราคา + ค่าส่งเป็นเมตร + รัศมี (PIN) */}
        {activeTab === "SETTINGS" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div className="shp-card">
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 10,
                  marginBottom: 14,
                }}
              >
                <div style={{ fontWeight: 800, fontSize: 14, color: "#fff" }}>
                  1. ตั้งค่าสมัคร • ค่าส่งแบบละเอียดเป็นเมตร • กติกาป้องกันการทุจริต
                </div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <button
                    type="button"
                    onClick={() => setActiveTab("BENEFITS")}
                    className="shp-btn shp-btn-indigo"
                  >
                    <Gift size={14} /> จัดการชุดของแถม & รูปภาพ R2
                  </button>
                  <button
                    type="button"
                    disabled={savingSettings}
                    onClick={() => handleSaveSettings()}
                    className="shp-btn shp-btn-emerald"
                  >
                    <Save size={14} /> {savingSettings ? "กำลังบันทึก..." : "บันทึกตั้งค่าทั้งหมด"}
                  </button>
                </div>
              </div>
              <div className="shp-grid-3">
                <div className="shp-field">
                  <label>ค่าสมัครแรกเข้า (บาท)</label>
                  <input
                    type="number"
                    value={settings.registration_fee}
                    onChange={(e) =>
                      setSettings((s) => ({ ...s, registration_fee: Number(e.target.value) }))
                    }
                  />
                </div>
                <div className="shp-field">
                  <label>ค่าต่ออายุระบบรายปี (บาท/ปี)</label>
                  <input
                    type="number"
                    value={settings.annual_renewal_fee}
                    onChange={(e) =>
                      setSettings((s) => ({ ...s, annual_renewal_fee: Number(e.target.value) }))
                    }
                  />
                </div>
                <div className="shp-field">
                  <label>ค่าส่งเริ่มต้น 1 กม. แรก (บาท)</label>
                  <input
                    type="number"
                    step="0.5"
                    value={settings.first_km_base_fee}
                    onChange={(e) =>
                      setSettings((s) => ({ ...s, first_km_base_fee: Number(e.target.value) }))
                    }
                  />
                </div>
                <div className="shp-field">
                  <label>ค่าส่งต่อ 1 เมตรถัดไป (บาท/เมตร เช่น 0.01 = 10บ./กม.)</label>
                  <input
                    type="number"
                    step="0.001"
                    value={settings.price_per_meter}
                    onChange={(e) =>
                      setSettings((s) => ({ ...s, price_per_meter: Number(e.target.value) }))
                    }
                  />
                </div>
                <div className="shp-field">
                  <label>หัก GP จากค่าส่ง (%)</label>
                  <input
                    type="number"
                    step="0.5"
                    value={settings.shipper_gp_percent}
                    onChange={(e) =>
                      setSettings((s) => ({ ...s, shipper_gp_percent: Number(e.target.value) }))
                    }
                  />
                </div>
                <div className="shp-field">
                  <label>บวกเวลาเดินทางเผื่อ ETA (+นาที)</label>
                  <input
                    type="number"
                    value={settings.eta_buffer_minutes}
                    onChange={(e) =>
                      setSettings((s) => ({ ...s, eta_buffer_minutes: Number(e.target.value) }))
                    }
                  />
                </div>
                <div className="shp-field">
                  <label>เวลานับถอยหลังให้ลูกค้ากดรับหลังวางของ (นาที)</label>
                  <input
                    type="number"
                    value={settings.dropoff_confirm_minutes}
                    onChange={(e) =>
                      setSettings((s) => ({
                        ...s,
                        dropoff_confirm_minutes: Number(e.target.value),
                      }))
                    }
                  />
                </div>
                <div className="shp-field">
                  <label>ร้องเรียนไม่ดีครบ (ครั้ง) ตัดสิทธิ์ถาวร</label>
                  <input
                    type="number"
                    value={settings.max_complaints_before_ban}
                    onChange={(e) =>
                      setSettings((s) => ({
                        ...s,
                        max_complaints_before_ban: Number(e.target.value),
                      }))
                    }
                  />
                </div>
                <div className="shp-field">
                  <label>ยกเลิกงานเกิน (ครั้ง/เดือน) ตัดสิทธิ์</label>
                  <input
                    type="number"
                    value={settings.max_cancels_per_month}
                    onChange={(e) =>
                      setSettings((s) => ({ ...s, max_cancels_per_month: Number(e.target.value) }))
                    }
                  />
                </div>
                <div className="shp-field">
                  <label>จำนวนวันระงับสิทธิ์เมื่อยกเลิกเกินเกณฑ์ (วัน)</label>
                  <input
                    type="number"
                    value={settings.cancel_ban_days}
                    onChange={(e) =>
                      setSettings((s) => ({ ...s, cancel_ban_days: Number(e.target.value) }))
                    }
                  />
                </div>
                <div className="shp-field">
                  <label>รัศมีการมองเห็นงานเริ่มต้น (กม.)</label>
                  <input
                    type="number"
                    value={settings.default_radius_km}
                    onChange={(e) =>
                      setSettings((s) => ({ ...s, default_radius_km: Number(e.target.value) }))
                    }
                  />
                </div>
                <div className="shp-field">
                  <label>รัศมีงานส่งอาหาร/สินค้า (กม.)</label>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    value={settings.food_radius_km ?? 5}
                    onChange={(e) =>
                      setSettings((s) => ({ ...s, food_radius_km: Number(e.target.value) }))
                    }
                  />
                </div>
                <div className="shp-field">
                  <label>รัศมีรถโดยสาร (กม.)</label>
                  <input
                    type="number"
                    min="1"
                    max="200"
                    value={settings.passenger_radius_km ?? 15}
                    onChange={(e) =>
                      setSettings((s) => ({ ...s, passenger_radius_km: Number(e.target.value) }))
                    }
                  />
                </div>
                <div className="shp-field">
                  <label>รัศมีรถขนส่ง/ย้ายของ (กม.)</label>
                  <input
                    type="number"
                    min="1"
                    max="300"
                    value={settings.freight_radius_km ?? 30}
                    onChange={(e) =>
                      setSettings((s) => ({ ...s, freight_radius_km: Number(e.target.value) }))
                    }
                  />
                </div>
              </div>
            </div>

            {/* ปรับรัศมีตามพื้นที่ด้วย PIN Admin (ดึงจังหวัด/อำเภอ/ตำบลจากตารางมาตรฐาน) */}
            <div className="shp-card">
              <div
                style={{
                  fontWeight: 800,
                  fontSize: 14,
                  color: "#fff",
                  marginBottom: 12,
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <MapPin size={16} color="#34d399" /> 2. ปรับรัศมีการมองเห็นงานตามพื้นที่ (จังหวัด / อำเภอ / ตำบล — ยืนยันด้วย PIN Admin)
              </div>
              <form
                onSubmit={handleAddRadiusRule}
                className="shp-grid-3"
                style={{ alignItems: "end" }}
              >
                <div className="shp-field">
                  <label>ระดับพื้นที่</label>
                  <select
                    value={radiusForm.scope_level}
                    onChange={(e) =>
                      setRadiusForm((f) => ({
                        ...f,
                        scope_level: e.target.value,
                        amphure_code: "",
                        amphoe_name: "",
                        tambon_id: "",
                        tambon_name: "",
                      }))
                    }
                  >
                    <option value="PROVINCE">ระดับจังหวัด</option>
                    <option value="AMPHOE">ระดับอำเภอ</option>
                    <option value="TAMBON">ระดับตำบล</option>
                  </select>
                </div>

                <div className="shp-field">
                  <label>จังหวัด *</label>
                  <select
                    value={radiusForm.province_code}
                    onChange={(e) => {
                      const code = e.target.value;
                      const found = masterProvinces.find((p) => String(p.id) === String(code));
                      setRadiusForm((f) => ({
                        ...f,
                        province_code: code,
                        province_name: found ? found.name_th : "",
                        amphure_code: "",
                        amphoe_name: "",
                        tambon_id: "",
                        tambon_name: "",
                      }));
                    }}
                  >
                    <option value="">-- เลือกจังหวัด --</option>
                    {masterProvinces.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name_th}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="shp-field">
                  <label>อำเภอ (ถ้ามี)</label>
                  <select
                    value={radiusForm.amphure_code}
                    disabled={!radiusForm.province_code || radiusForm.scope_level === "PROVINCE"}
                    onChange={(e) => {
                      const code = e.target.value;
                      const found = radiusAmphures.find((a) => String(a.id) === String(code));
                      setRadiusForm((f) => ({
                        ...f,
                        amphure_code: code,
                        amphoe_name: found ? found.name_th : "",
                        tambon_id: "",
                        tambon_name: "",
                      }));
                    }}
                    style={{
                      opacity:
                        !radiusForm.province_code || radiusForm.scope_level === "PROVINCE"
                          ? 0.6
                          : 1,
                    }}
                  >
                    <option value="">-- เลือกอำเภอ --</option>
                    {radiusAmphures.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name_th}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="shp-field">
                  <label>ตำบล (ถ้ามี)</label>
                  <select
                    value={radiusForm.tambon_id}
                    disabled={!radiusForm.amphure_code || radiusForm.scope_level !== "TAMBON"}
                    onChange={(e) => {
                      const tid = e.target.value;
                      const found = radiusTambons.find((t) => String(t.id) === String(tid));
                      setRadiusForm((f) => ({
                        ...f,
                        tambon_id: tid,
                        tambon_name: found ? found.name_th : "",
                      }));
                    }}
                    style={{
                      opacity:
                        !radiusForm.amphure_code || radiusForm.scope_level !== "TAMBON" ? 0.6 : 1,
                    }}
                  >
                    <option value="">-- เลือกตำบล --</option>
                    {radiusTambons.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name_th}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="shp-field">
                  <label>รัศมี (กม.) *</label>
                  <input
                    type="number"
                    min="1"
                    max="200"
                    value={radiusForm.radius_km}
                    onChange={(e) =>
                      setRadiusForm((f) => ({ ...f, radius_km: Number(e.target.value) }))
                    }
                  />
                </div>

                <div className="shp-field">
                  <label>รหัส PIN Admin *</label>
                  <input
                    type="password"
                    placeholder="กรอก PIN Admin"
                    value={radiusForm.admin_pin}
                    onChange={(e) =>
                      setRadiusForm((f) => ({ ...f, admin_pin: e.target.value }))
                    }
                  />
                </div>

                <div>
                  <button
                    type="submit"
                    className="shp-btn shp-btn-emerald"
                    style={{ width: "100%", height: 39 }}
                  >
                    <Lock size={14} /> ยืนยัน PIN บันทึกรัศมี
                  </button>
                </div>
              </form>

              {radiusRules.length > 0 && (
                <div style={{ marginTop: 14, fontSize: 12 }}>
                  <div style={{ color: "#94a3b8", marginBottom: 6 }}>
                    พื้นที่ที่กำหนดรัศมีไว้แล้ว:
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                    {radiusRules.map((r) => (
                      <span key={r.rule_id} className="shp-badge shp-b-active">
                        {r.province_name} {r.amphoe_name ? `> ${r.amphoe_name}` : ""}{" "}
                        {r.tambon_name ? `> ${r.tambon_name}` : ""} : {r.radius_km} กม.
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Modal ตรวจเอกสารแบบ Checklist รายช่อง + แสดงอายุรถและพิกัดรถจริง */}
      {reviewApp && (
        <div className="shp-modal-backdrop">
          <div className="shp-modal-box">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <div style={{ fontSize: 16, fontWeight: 900, color: "#fff" }}>
                  ตรวจเอกสารผู้สมัคร: {reviewApp.full_name} ({reviewApp.shipper_code})
                </div>
                <div style={{ fontSize: 12, color: "#fbbf24", marginTop: 2 }}>
                  อายุรถ: {calcVehicleAgeText(reviewApp.vehicle_reg_date, reviewApp.vehicle_reg_year)} • จดทะเบียนวันที่{" "}
                  {formatThaiDate(reviewApp.vehicle_reg_date)}
                </div>
                {reviewApp.base_lat && reviewApp.base_lng && (
                  <div
                    style={{
                      fontSize: 11,
                      color: "#38bdf8",
                      marginTop: 2,
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                    }}
                  >
                    <span>
                      พิกัดรถจริง:{" "}
                      {reviewApp.base_address || `${reviewApp.base_lat}, ${reviewApp.base_lng}`}
                    </span>
                    <a
                      href={`https://maps.google.com/?q=${reviewApp.base_lat},${reviewApp.base_lng}`}
                      target="_blank"
                      rel="noreferrer"
                      style={{
                        color: "#34d399",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 3,
                      }}
                    >
                      เปิดแผนที่ <ExternalLink size={11} />
                    </a>
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => setReviewApp(null)}
                style={{
                  background: "transparent",
                  border: "none",
                  color: "#94a3b8",
                  cursor: "pointer",
                }}
              >
                <X size={20} />
              </button>
            </div>

            <div className="shp-doc-grid">
              {[
                {
                  key: "profile_info",
                  title: "1. รูปโปรไฟล์ & บัตร ปชช.",
                  img: reviewApp.avatar_url,
                  sub: `ปชช: ${reviewApp.citizen_id}`,
                },
                {
                  key: "license_image",
                  title: "2. ใบขับขี่",
                  img: reviewApp.license_image_url,
                  sub: `${getOptionLabel("LICENSE_TYPE", reviewApp.license_type)} • ${formatLicenseExpiry(
                    reviewApp.license_expiry_date
                  )}`,
                },
                {
                  key: "vehicle_front",
                  title: "3. ภาพรถด้านหน้า",
                  img: reviewApp.vehicle_img_front,
                  sub: `ทะเบียน ${reviewApp.license_plate}`,
                },
                {
                  key: "vehicle_left",
                  title: "4. ภาพรถด้านซ้าย",
                  img: reviewApp.vehicle_img_left,
                  sub: `${reviewApp.vehicle_brand}`,
                },
                {
                  key: "vehicle_right",
                  title: "5. ภาพรถด้านขวา",
                  img: reviewApp.vehicle_img_right,
                  sub: getOptionLabel("VEHICLE_TYPE", reviewApp.vehicle_type),
                },
                {
                  key: "vehicle_back",
                  title: "6. ภาพรถด้านหลัง",
                  img: reviewApp.vehicle_img_back,
                  sub: `อายุรถ ${calcVehicleAgeText(
                    reviewApp.vehicle_reg_date,
                    reviewApp.vehicle_reg_year
                  )}`,
                },
                {
                  key: "tax_doc",
                  title: "7. ป้ายภาษีรถ",
                  img: reviewApp.tax_image_url,
                  sub: `หมดอายุ ${formatThaiDate(reviewApp.tax_expiry_date)}`,
                },
                {
                  key: "prb_doc",
                  title: "8. เอกสาร พ.ร.บ.",
                  img: reviewApp.prb_image_url,
                  sub: `หมดอายุ ${formatThaiDate(reviewApp.prb_expiry_date)}`,
                },
              ].map((doc) => {
                const state = checklist[doc.key] || { passed: true, note: "" };
                return (
                  <div key={doc.key} className={`shp-doc-card ${!state.passed ? "failed" : ""}`}>
                    <div style={{ fontSize: 11, fontWeight: 800, color: "#fff" }}>{doc.title}</div>
                    {doc.img ? (
                      <a href={doc.img} target="_blank" rel="noreferrer">
                        <img src={doc.img} alt={doc.title} />
                      </a>
                    ) : (
                      <div
                        style={{
                          height: 130,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          background: "#0f172a",
                          borderRadius: 8,
                          color: "#64748b",
                          fontSize: 11,
                        }}
                      >
                        ไม่มีรูปภาพ
                      </div>
                    )}
                    <div style={{ fontSize: 10, color: "#94a3b8" }}>{doc.sub}</div>
                    <div className="shp-check-row">
                      <label
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 5,
                          cursor: "pointer",
                          color: state.passed ? "#34d399" : "#fb7185",
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={state.passed}
                          onChange={(e) =>
                            setChecklist((prev) => ({
                              ...prev,
                              [doc.key]: { ...state, passed: e.target.checked },
                            }))
                          }
                        />
                        {state.passed ? "ผ่านการตรวจ" : "ไม่ผ่าน (ต้องแก้)"}
                      </label>
                    </div>
                    {!state.passed && (
                      <input
                        placeholder="ระบุจุดที่ต้องแก้ไข..."
                        value={state.note || ""}
                        onChange={(e) =>
                          setChecklist((prev) => ({
                            ...prev,
                            [doc.key]: { ...state, note: e.target.value },
                          }))
                        }
                        style={{
                          background: "#0f172a",
                          border: "1px solid #e11d48",
                          borderRadius: 6,
                          padding: "5px 8px",
                          color: "#fff",
                          fontSize: 11,
                        }}
                      />
                    )}
                  </div>
                );
              })}
            </div>

            <div className="shp-field">
              <label>หมายเหตุเพิ่มเติมจากเจ้าหน้าที่ถึงผู้สมัคร</label>
              <textarea
                rows={2}
                placeholder="เช่น ภาพใบขับขี่ไม่ชัดเจน กรุณาถ่ายใหม่ในที่สว่าง..."
                value={adminNote}
                onChange={(e) => setAdminNote(e.target.value)}
              />
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, flexWrap: "wrap" }}>
              <button
                type="button"
                onClick={() => setReviewApp(null)}
                className="shp-btn shp-btn-dark"
              >
                ปิดหน้าต่าง
              </button>
              <button
                type="button"
                disabled={submittingReview}
                onClick={() => handleReviewSubmit("REVISE")}
                className="shp-btn shp-btn-rose"
              >
                <XCircle size={15} /> ส่งกลับแก้ไข (มาร์คจุดไม่ผ่าน)
              </button>
              <button
                type="button"
                disabled={submittingReview}
                onClick={() => handleReviewSubmit("APPROVE")}
                className="shp-btn shp-btn-emerald"
              >
                <CheckCircle2 size={15} /> อนุมัติเอกสาร (เปิดให้ชำระค่าสมัคร ฿
                {Number(settings.registration_fee || 3500).toLocaleString()})
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
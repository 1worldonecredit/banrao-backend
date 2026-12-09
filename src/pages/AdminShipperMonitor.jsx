import React from "react";
import { useNavigate } from "react-router-dom";
import AdminShipperMonitorPage from "../components/admin/AdminShipperMonitorPage";

export default function AdminShipperMonitor() {
  const navigate = useNavigate();

  const handleInspectShipper = () => {
    navigate("/shipper-manage");
  };
  return (
    <div className="min-h-screen bg-slate-50 py-4">
      <AdminShipperMonitorPage onInspectShipper={handleInspectShipper} />
    </div>
  );
}
import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import AdminLayout from './layouts/AdminLayout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Profile from './pages/Profile';
import UserManagement from './pages/UserManagement';
import AdminMenuManagement from './pages/AdminMenuManagement';
import FrontendMenuManagement from './pages/FrontendMenuManagement';

import UserDataInspector from './pages/UserDataInspector';
import OrgStructureManagement from './pages/OrgStructureManagement';
import AdminVillageMaster from './pages/AdminVillageMaster';
import PermissionMatrix from './pages/PermissionMatrix';
import StaffManagement from './pages/StaffManagement';
import SuperAdminPackages from './pages/SuperAdminPackages';
import BankAndReceiptManager from './pages/BankAndReceiptManager';
import BankReconciliationPage from './pages/BankReconciliationPage';
import SlipReconcileManager from './pages/SlipReconcileManager';
import CompanyProfileManager from './pages/CompanyProfileManager';
import LegalDocumentManager from './pages/LegalDocumentManager';
import PremiumNumberManager from './pages/PremiumNumberManager';
import SystemWalletsPage from "./pages/SystemWalletsPage";
import ShopRequestsReportPage from "./pages/ShopRequestsReportPage";
import CommitteeTabsAdmin from "./pages/CommitteeTabsAdmin";
import PwaInstallModal from "./components/PwaInstallModal";
import WelcomeCmsManager from './pages/WelcomeCmsManager';
import AdminDailySettlementPage from "./pages/AdminDailySettlementPage";
import AdminShipperManagePage from "./pages/AdminShipperManagePage";
import AdminShipperMonitor from "./pages/AdminShipperMonitor";
import AdminShopCategoriesPage from "./pages/AdminShopCategoriesPage";


// เช็กว่าล็อกอินแล้วหรือยัง
const ProtectedRoute = ({ children }) => {
  const token = localStorage.getItem('token');
  if (!token) return <Navigate to="/login" replace />;
  return children;
};

function App() {
  return (
    <BrowserRouter>
      {/* Popup แนะนำแอป Admin + ยอมรับเงื่อนไขการติดตั้ง */}
      <PwaInstallModal />

      <Routes>
        <Route path="/login" element={<Login />} />

        <Route
          path="/"
          element={
            <ProtectedRoute>
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="profile" element={<Profile />} />
          <Route path="users" element={<UserManagement />} />
          <Route path="admin-menus" element={<AdminMenuManagement />} />
          <Route path="/data-inspector" element={<UserDataInspector />} />
          <Route path="/frontend-menus" element={<FrontendMenuManagement />} />
          <Route path="/org-structure" element={<OrgStructureManagement />} />
          <Route path="/village-master" element={<AdminVillageMaster />} />
          <Route path="/permission-matrix" element={<PermissionMatrix />} />
          <Route path="/staff-management" element={<StaffManagement />} />
          <Route path="/packages" element={<SuperAdminPackages />} />
          <Route path="/bank-and-receipt-manager" element={<BankAndReceiptManager />} />
          <Route path="bank-reconciliation" element={<BankReconciliationPage />} />
          <Route path="/slip-reconcile-manager" element={<SlipReconcileManager />} />
          <Route path="/company-profile" element={<CompanyProfileManager />} />
          <Route path="/legal-documents" element={<LegalDocumentManager />} />
          <Route path="/premium-numbers" element={<PremiumNumberManager />} />
          <Route path="/system-wallets" element={<SystemWalletsPage />} />
          <Route path="/shop-requests-report" element={<ShopRequestsReportPage />} />
          <Route path="/committee-tabs" element={<CommitteeTabsAdmin />} />
          <Route path="/welcome-cms" element={<WelcomeCmsManager />} />
          <Route path="/daily-settlement" element={<AdminDailySettlementPage />} />
          <Route path="/shipper-manage" element={<AdminShipperManagePage />} />
          <Route path="/shipper-monitor" element={<AdminShipperMonitor />} />
          <Route path="/shop-categories" element={<AdminShopCategoriesPage />} />

        </Route>

        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
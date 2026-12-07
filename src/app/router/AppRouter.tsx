import { useEffect } from "react";
import {
  BrowserRouter,
  Navigate,
  Outlet,
  Route,
  Routes,
} from "react-router-dom";
import { useAuthStore } from "../../app/store/auth.store";
import { SeoPorRuta } from "../../shared/hooks/useSeoPorRuta";
import { logger } from "../../shared/lib/logger";

// Guards / Rutas Protegidas
import { ClinicRoute } from "./ClinicRoute";
import { DoctorRoute } from "./DoctorRoute";
import { AestheticRoute } from "./AestheticRoute";
import { LaboratoryRoute } from "./LaboratoryRoute";
import { SupplyRoute } from "./SupplyRoute";
import { RoleRoute } from "./RoleRoute";

// Layouts
import { AppLayout } from "../../shared/layouts/AppLayout";
import { AuthLayout } from "../../shared/layouts/AuthLayout";

// Pages - Auth & General
import { ForgotPasswordPage } from "../../features/auth/presentation/pages/ForgotPasswordPage";
import { LoginPage } from "../../features/auth/presentation/pages/LoginPage";
import { RegisterPage } from "../../features/auth/presentation/pages/RegisterPage";
import { ResetPasswordPage } from "../../features/auth/presentation/pages/ResetPasswordPage";
import { HomePage } from "../../features/home/presentation/pages/HomePage";
import { ServicesCatalogPage } from "../../features/home/presentation/pages/ServicesCatalogPage";

// Pages - Admin
import { ActivityPage } from "../../features/admin-dashboard/presentation/pages/ActivityPage";
import { CommentsPage } from "../../features/admin-dashboard/presentation/pages/CommentsPage";
import { AdRequestsPage } from "../../features/admin-dashboard/presentation/pages/AdRequestsPage";
import { AdminDashboardPage } from "../../features/admin-dashboard/presentation/pages/AdminDashboardPage";
import { CommissionsPage } from "../../features/admin-dashboard/presentation/pages/CommissionsPage";
import { PaymentsPage } from "../../features/admin-dashboard/presentation/pages/PaymentsPage";
import { PharmacyChainsPage } from "../../features/admin-dashboard/presentation/pages/PharmacyChainsPage";
import { HistoryPage } from "../../features/admin-dashboard/presentation/pages/RejectedServicesPage";
import { RequestsPage } from "../../features/admin-dashboard/presentation/pages/RequestsPage";
import { ServicesDashboardPage } from "../../features/admin-dashboard/presentation/pages/ServicesDashboardPage";
import { SettingsPage } from "../../features/admin-dashboard/presentation/pages/SettingsPage";
import { UsersPage } from "../../features/admin-dashboard/presentation/pages/UsersPage";
import { AdsManagementPage } from "../../features/admin-dashboard/presentation/pages/AdsManagementPage";
import { AdsOverviewPage } from "../../features/admin-dashboard/presentation/pages/AdsOverviewPage";
import { SendEmailPage } from "../../features/email/presentation/pages/SendEmailPage";
import { SpecialtiesPage } from "../../features/admin-dashboard/presentation/pages/SpecialtiesPage";
import { CitiesPage } from "../../features/admin-dashboard/presentation/pages/CitiesPage";

// Shared pages
import { ProviderAdsPage } from "../../shared/pages/ProviderAdsPage";

// Pages - Doctor
import { DoctorDashboardPage } from "../../features/doctor/pages/DoctorDashboardPage";

// Pages - Ambulancia
import { AmbulanceDashboardPage } from "../../features/ambulance-panel/presentation/pages/AmbulanceDashboardPage";
import { AmbulanceReviewsPage } from "../../features/ambulance-panel/presentation/pages/AmbulanceReviewsPage";
import { AmbulanceSettingsPage } from "../../features/ambulance-panel/presentation/pages/AmbulanceSettingsPage";

// Pages - Farmacia
import { PharmacyBranchesPage } from "../../features/pharmacy-panel/presentation/pages/PharmacyBranchesPage";
import { PharmacyDashboardPage } from "../../features/pharmacy-panel/presentation/pages/PharmacyDashboardPage";
import { PharmacyReviewsPage } from "../../features/pharmacy-panel/presentation/pages/PharmacyReviewsPage";
import { PharmacySettingsPage } from "../../features/pharmacy-panel/presentation/pages/PharmacySettingsPage";

// Pages - Laboratorio
import { LaboratoryDashboardPage } from "../../features/laboratory-panel/presentation/pages/LaboratoryDashboardPage";

// Pages - Insumos Médicos
import { SuppliesListPage } from "../../features/supplies-panel/presentation/pages/SuppliesListPage";
import { SupplyDashboardPage } from "../../features/supplies-panel/presentation/pages/SupplyDashboardPage";
import { SupplyStoreDetailPage } from "../../features/supplies-panel/presentation/pages/SupplyStoreDetailPage";

// Pages - Clínica
import { ClinicDashboardPage } from "../../features/clinic/pages/ClinicDashboardPage";
import { ClinicInvitationPage } from "../../features/association/pages/ClinicInvitationPage";
import { AestheticDashboardPage } from "../../features/aesthetic-panel/presentation/pages/AestheticDashboardPage";
import { httpClient } from "../../shared/lib/http";

export const AppRouter = () => {
  const token = useAuthStore((state) => state.token);
  const logout = useAuthStore((state) => state.logout);

  useEffect(() => {
    const checkAuthStatus = async () => {
      if (!token) return;

      try {
        await httpClient.get("/auth/me");
        logger.log("✅ Sesión verificada correctamente");
      } catch (error) {
        logger.error("❌ Sesión expirada o token inválido", error);
        logout();
      }
    };

    checkAuthStatus();
  }, [token, logout]);

  return (
    <BrowserRouter>
      <SeoPorRuta />
      <Routes>
        {/* --- Rutas públicas (Auth) --- */}
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          {/* Ruta pública para invitaciones de clínica (sin header) */}
          <Route path="/clinic/invite/:token" element={<ClinicInvitationPage />} />
          <Route path="/invite/:token" element={<ClinicInvitationPage />} />
        </Route>

        {/* --- Rutas públicas con Layout Principal --- */}
        <Route element={<AppLayout />}>
          <Route path="/home" element={<HomePage />} />
          <Route path="/services" element={<ServicesCatalogPage />} />
          <Route path="/supplies" element={<SuppliesListPage />} />
          <Route path="/supplies/:id" element={<SupplyStoreDetailPage />} />
        </Route>

        {/* --- Panel de Administrador --- */}
        <Route 
          path="/admin" 
          element={
            <RoleRoute allowedRoles={["admin"]}>
              <Outlet />
            </RoleRoute>
          }
        >
          <Route path="dashboard" element={<AdminDashboardPage />} />
          <Route path="requests" element={<RequestsPage />} />
          <Route path="ad-requests" element={<AdRequestsPage />} />
          <Route path="history" element={<HistoryPage />} />
          <Route path="payments" element={<PaymentsPage />} />
          <Route path="commissions" element={<CommissionsPage />} />
          <Route path="users" element={<UsersPage />} />
          <Route path="services" element={<ServicesDashboardPage />} />
          <Route path="activity" element={<ActivityPage />} />
          <Route path="comments" element={<CommentsPage />} />
          <Route path="pharmacy-chains" element={<PharmacyChainsPage />} />
          <Route path="specialties" element={<SpecialtiesPage />} />
          <Route path="cities" element={<CitiesPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="send-email" element={<SendEmailPage />} />
          <Route path="ads" element={<AdsManagementPage />} />
          <Route path="ads-overview" element={<AdsOverviewPage />} />
        </Route>

        {/* --- Panel de Doctor (Root level path) --- */}
        <Route
          path="/doctor"
          element={
            <DoctorRoute>
              <Outlet />
            </DoctorRoute>
          }
        >
          <Route path="dashboard" element={<DoctorDashboardPage />} />
          <Route path="ads" element={<ProviderAdsPage />} />
        </Route>

        {/* --- Panel de Laboratorio --- */}
        <Route
          path="/laboratory"
          element={
            <LaboratoryRoute>
              <Outlet />
            </LaboratoryRoute>
          }
        >
          <Route path="dashboard" element={<LaboratoryDashboardPage />} />
          <Route path="ads" element={<ProviderAdsPage />} />
        </Route>

        {/* --- Panel de Insumos Médicos --- */}
        <Route
          path="/supply"
          element={
            <SupplyRoute>
              <Outlet />
            </SupplyRoute>
          }
        >
          <Route path="dashboard" element={<SupplyDashboardPage />} />
          <Route path="ads" element={<ProviderAdsPage />} />
        </Route>

        {/* --- Panel de Clínica --- */}
        <Route
          path="/clinic"
          element={
            <ClinicRoute>
              <Outlet />
            </ClinicRoute>
          }
        >
          <Route path="dashboard" element={<ClinicDashboardPage />} />
          <Route path="ads" element={<ProviderAdsPage />} />
        </Route>

        {/* --- Panel de Centro Estético --- */}
        <Route
          path="/aesthetic"
          element={
            <AestheticRoute>
              <Outlet />
            </AestheticRoute>
          }
        >
          <Route path="dashboard" element={<AestheticDashboardPage />} />
          <Route path="ads" element={<ProviderAdsPage />} />
        </Route>

        {/* --- RUTAS DE PROVEEDORES (Estructura Anidada) --- */}
        {/* Sin "patient": un paciente no tiene panel de proveedor. El backend ya
            rechaza sus peticiones por rol, pero la interfaz se abria igual y
            mostraba pantallas vacias o con errores. */}
        <Route
          path="/provider"
          element={
            <RoleRoute allowedRoles={["provider", "profesional"]}>
              <Outlet />
            </RoleRoute>
          }
        >
          {/* 1. Panel Ambulancia */}
          <Route path="ambulance">
            <Route path="dashboard" element={<AmbulanceDashboardPage />} />
            <Route path="ads" element={<ProviderAdsPage />} />
            <Route path="reviews" element={<AmbulanceReviewsPage />} />
            <Route path="settings" element={<AmbulanceSettingsPage />} />
          </Route>

          {/* 2. Panel Farmacia */}
          <Route path="pharmacy">
            <Route path="dashboard" element={<PharmacyDashboardPage />} />
            <Route path="branches" element={<PharmacyBranchesPage />} />
            <Route path="ads" element={<ProviderAdsPage />} />
            <Route path="reviews" element={<PharmacyReviewsPage />} />
            <Route path="settings" element={<PharmacySettingsPage />} />
          </Route>
        </Route>

        {/* --- Fallback --- */}
        <Route path="/" element={<Navigate to="/home" replace />} />
        <Route path="*" element={<Navigate to="/home" replace />} />
      </Routes>
    </BrowserRouter>
  );
};

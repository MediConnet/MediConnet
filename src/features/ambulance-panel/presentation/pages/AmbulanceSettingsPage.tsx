import { FEATURES } from "../../../../shared/constants/features";
import { ContactPhone, Star, Visibility } from "@mui/icons-material";
import {
  Box,
  Divider,
  Paper,
  Skeleton,
  Stack,
  Switch,
  Typography,
  useTheme,
} from "@mui/material";
import Grid2 from "@mui/material/Grid2";
import { DashboardLayout } from "../../../../shared/layouts/DashboardLayout";
import { KPICard } from "../components/KPICard";
import { useAmbulanceProfile } from "../hooks/useAmbulanceProfile";
import { useAmbulanceSettings } from "../hooks/useAmbulanceSettings";
import { useAmbulanceReviews } from "../hooks/useAmbulanceReviews";
import { buildAmbulanceUserHeaderProfile } from "../lib/user-header";

export const AmbulanceSettingsPage = () => {
  const theme = useTheme();
  const { profile, isLoading: isLoadingProfile } = useAmbulanceProfile();
  const { reviews: fetchedReviews } = useAmbulanceReviews();
  const userHeaderProfile = buildAmbulanceUserHeaderProfile(profile);
  const headerReviews = fetchedReviews.map((r) => ({
    id: r.id,
    userName: r.patientName,
    rating: r.rating,
    comment: r.comment,
    date: r.date,
  }));
  const {
    settings,
    isLoading: isLoadingSettings,
    toggleNotification,
  } = useAmbulanceSettings();

  const isLoading = isLoadingProfile || isLoadingSettings;

  if (isLoading || !profile) {
    return (
      <DashboardLayout
        role="PROVIDER"
        userProfile={userHeaderProfile}
        notificationType="reviews"
        reviews={headerReviews}
        notificationsViewAllPath="/provider/ambulance/reviews"
      >
        <Box p={3}>
          <Skeleton
            variant="rectangular"
            height={150}
            sx={{ mb: 3, borderRadius: 3 }}
          />
          <Skeleton
            variant="rectangular"
            height={200}
            sx={{ borderRadius: 3 }}
          />
        </Box>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout
      role="PROVIDER"
      userProfile={userHeaderProfile}
      notificationType="reviews"
      reviews={headerReviews}
      notificationsViewAllPath="/provider/ambulance/reviews"
    >
      <Box sx={{ p: 3, maxWidth: 1400, margin: "0 auto" }}>
        {/* SECTION 1: KPIS (Subidos) */}
        <Grid2 container spacing={3} mb={4}>
          <Grid2 size={{ xs: 12, sm: 6, md: 3 }}>
            <KPICard
              title="Visitas al perfil"
              value={profile.stats.profileViews}
              icon={<Visibility sx={{ color: theme.palette.primary.main }} />}
              iconColor={theme.palette.primary.light + "20"}
            />
          </Grid2>
          <Grid2 size={{ xs: 12, sm: 6, md: 3 }}>
            <KPICard
              title="Contactos"
              value={profile.stats.contactClicks}
              icon={<ContactPhone sx={{ color: theme.palette.info.main }} />}
              iconColor={theme.palette.info.light + "20"}
            />
          </Grid2>
          <Grid2 size={{ xs: 12, sm: 6, md: 3 }}>
            <KPICard
              title="Reseñas"
              value={profile.stats.totalReviews}
              icon={<Star sx={{ color: theme.palette.warning.main }} />}
              iconColor={theme.palette.warning.light + "20"}
            />
          </Grid2>
          <Grid2 size={{ xs: 12, sm: 6, md: 3 }}>
            <KPICard
              title="Rating"
              value={profile.stats.averageRating}
              icon={<Star sx={{ color: "#FFC107" }} />}
              iconColor="#FFF8E1"
            />
          </Grid2>
        </Grid2>

        {/* SECTION 2: CONFIGURACIÓN FORM */}
        <Paper
          elevation={0}
          sx={{
            p: 4,
            borderRadius: 3,
            border: "1px solid",
            borderColor: "grey.200",
            bgcolor: "white",
            boxShadow: "0 4px 20px rgba(0,0,0,0.03)",
          }}
        >
          <Box mb={4}>
            <Typography variant="h6" fontWeight={700} gutterBottom>
              Configuración
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Ajustes de tu cuenta y notificaciones
            </Typography>
          </Box>

          {FEATURES.NOTIFICATION_PREFERENCES && settings && (
          <Box>
            <Typography variant="subtitle1" fontWeight={700} mb={2}>
              Notificaciones
            </Typography>

            <Stack spacing={0} divider={<Divider sx={{ my: 2 }} />}>
              <Box
                display="flex"
                justifyContent="space-between"
                alignItems="center"
                py={1}
              >
                <Box>
                  <Typography variant="body1" fontWeight={500}>
                    Nuevas reseñas
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Recibir notificación cuando llegue una reseña
                  </Typography>
                </Box>
                <Switch
                  checked={settings.notifications.newReviews}
                  onChange={() => toggleNotification("newReviews")}
                  color="primary"
                />
              </Box>

              <Box
                display="flex"
                justifyContent="space-between"
                alignItems="center"
                py={1}
              >
                <Box>
                  <Typography variant="body1" fontWeight={500}>
                    Contactos
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Notificar cuando alguien contacte por WhatsApp
                  </Typography>
                </Box>
                <Switch
                  checked={settings.notifications.whatsappContacts}
                  onChange={() => toggleNotification("whatsappContacts")}
                  color="primary"
                />
              </Box>
            </Stack>
          </Box>
          )}
        </Paper>
      </Box>
    </DashboardLayout>
  );
};

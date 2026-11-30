import {
  ArrowBack,
  ArrowForward,
  AttachMoney as AttachMoneyIcon,
  Business as BusinessIcon,
  CheckCircle,
  Close,
  CloudUpload,
  Description,
  Email as EmailIcon,
  Inventory,
  LocalHospital,
  LocalShipping,
  LocationOn as LocationIcon,
  Lock as LockIcon,
  Map as MapIcon,
  Medication,
  Person as PersonIcon,
  Phone as PhoneIcon,
  Science,
  WhatsApp as WhatsAppIcon,
  WorkHistory as WorkHistoryIcon,
  Spa as SpaIcon,
} from "@mui/icons-material";
import {
  Autocomplete,
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  FormControl,
  InputAdornment,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { useFormik } from "formik";
import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import * as Yup from "yup";
import { ROUTES } from "../../../../app/config/constants";
import { getUserFriendlyMessage } from "../../../../shared/lib/api-error";
import type { PharmacyChain } from "../../../../features/admin-dashboard/domain/pharmacy-chain.entity";
import {
  handleBothInput,
  handleEcuadorPhoneInput,
  handleEmailInput,
  handleLetterInput,
  handleNumberInput,
} from "../../../../shared/lib/inputValidation";
import { getPharmacyChains } from "../../../../shared/lib/pharmacy-chains";
import {
  type City,
  type Specialty,
} from "../../infrastructure/auth.api";
import { useRegisterProfessional } from "../hooks/useRegisterProfessional";
import { useCities } from "../hooks/useCities";
import { useSpecialties } from "../hooks/useSpecialties";
import { usePublicSettings } from "../hooks/usePublicSettings";
import { SuccessModal } from "../../../../shared/components/modals/SuccessModal";
import { ErrorModal } from "../../../../shared/components/modals/ErrorModal";

// Tipos
type ServiceType =
  | "doctor"
  | "pharmacy"
  | "lab"
  | "ambulance"
  | "supplies"
  | "clinic"
  | "aesthetic";

const serviceTypes: ServiceType[] = [
  "doctor",
  "aesthetic",
  "pharmacy",
  "lab",
  "ambulance",
  "supplies",
];

const serviceLabels: Record<ServiceType, string> = {
  doctor: "Médico",
  clinic: "Clínica",
  pharmacy: "Farmacia",
  lab: "Laboratorio",
  ambulance: "Ambulancia",
  supplies: "Insumos Médicos",
  aesthetic: "Centro Estético",
};

const serviceDescriptions: Record<ServiceType, string> = {
  doctor: "Consultas médicas, especialistas y atención personalizada",
  clinic: "Administra médicos, agenda centralizada y recepción",
  pharmacy: "Venta de medicamentos y productos de salud",
  lab: "Análisis clínicos y estudios de laboratorio",
  ambulance: "Servicios de emergencia y traslados médicos",
  supplies: "Equipos médicos, suministros y material sanitario",
  aesthetic: "Tratamientos estéticos, faciales, corporales y bienestar",
};

const serviceIcons: Record<ServiceType, React.ReactNode> = {
  doctor: <LocalHospital sx={{ fontSize: 40 }} />,
  clinic: <LocalHospital sx={{ fontSize: 40 }} />,
  pharmacy: <Medication sx={{ fontSize: 40 }} />,
  lab: <Science sx={{ fontSize: 40 }} />,
  ambulance: <LocalShipping sx={{ fontSize: 40 }} />,
  supplies: <Inventory sx={{ fontSize: 40 }} />,
  aesthetic: <SpaIcon sx={{ fontSize: 40 }} />,
};

export const RegisterPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { submit, loading } = useRegisterProfessional();

  // Soportar tanto ?tipo=doctor como ?type=doctor (desde invitaciones)
  const typeFromQuery =
    (searchParams.get("tipo") as ServiceType | null) ||
    (searchParams.get("type") as ServiceType | null);

  const invitationTokenFromQuery = searchParams.get("invitation");
  const emailFromInvitation = searchParams.get("email") || "";

  // Omitir clínica si viene por parámetro de consulta
  const initialType = typeFromQuery === "clinic" ? null : typeFromQuery;
  const [step, setStep] = useState(initialType ? 1 : 0);
  const [selectedType, setSelectedType] = useState<ServiceType | null>(
    initialType,
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Estados para archivos
  const [licenses, setLicenses] = useState<File[]>([]);
  const [certificates, setCertificates] = useState<File[]>([]);
  const [professionalTitles, setProfessionalTitles] = useState<File[]>([]);

  // Refs para inputs de archivos
  const licenseInputRef = useRef<HTMLInputElement>(null);
  const certificateInputRef = useRef<HTMLInputElement>(null);
  const professionalTitleInputRef = useRef<HTMLInputElement>(null);

  const [pharmacyChains, setPharmacyChains] = useState<PharmacyChain[]>([]);
  
  // Usar hooks de React Query para ciudades y especialidades
  const {
    data: citiesData = [],
    isLoading: citiesLoading,
    isError: citiesIsError,
  } = useCities();
  const { data: specialtiesData = [] } = useSpecialties();
  const { data: publicSettings } = usePublicSettings();
  const requireDocs = publicSettings?.requireBackupDocuments ?? true;

  const cities = citiesData;
  const specialtiesList = selectedType === "doctor" ? specialtiesData : [];

  const goHome = () => {
    setShowSuccessModal(false);
    navigate(ROUTES.HOME);
  };

  useEffect(() => {
    if (!showSuccessModal) return;
    const timer = setTimeout(() => {
      goHome();
    }, 2000);
    return () => clearTimeout(timer);
  }, [showSuccessModal]);

  // Carga de cadenas de farmacia
  useEffect(() => {
    if (selectedType === "pharmacy") {
      const loadChains = async () => {
        try {
          const chains = await getPharmacyChains();
          setPharmacyChains(chains.filter((c) => c.isActive));
        } catch (error) {
          console.error("Error loading pharmacy chains:", error);
        }
      };
      loadChains();
    }
  }, [selectedType]);

  // Esquemas de Validación
  const personalInfoSchema = Yup.object({
    nombreCompleto: Yup.string()
      .min(3, "Mínimo 3 caracteres")
      .required("El nombre completo es obligatorio"),
    email: Yup.string().email("Correo electrónico inválido").required("Debe ingresar el correo electrónico"),
    telefono: Yup.string()
      .matches(/^\d{10}$/, "El teléfono debe tener 10 dígitos")
      .required("El número de teléfono es obligatorio"),
    whatsapp: Yup.string()
      .matches(/^\d{10}$/, "El WhatsApp debe tener 10 dígitos")
      .required("El número de WhatsApp es obligatorio"),
    password: Yup.string().min(8, "La contraseña debe tener al menos 8 caracteres").max(20, "La contraseña debe tener máximo 20 caracteres").required("Debe ingresar una contraseña"),
    confirmPassword: Yup.string()
      .oneOf([Yup.ref("password")], "Las contraseñas no coinciden")
      .required("Debe confirmar la contraseña"),
  });

  const getServiceInfoSchema = () => {
    const baseSchema: any = {
      descripcion: Yup.string()
        .min(10, "La descripción debe tener al menos 10 caracteres")
        .required("La descripción del servicio es obligatoria"),
      direccion: Yup.string()
        .min(5, "La dirección debe tener al menos 5 caracteres")
        .required("La dirección no puede estar vacía"),
      cityId: Yup.string().required("Selecciona una ciudad"),
      tarifaConsulta: Yup.string(),
    };

    if (selectedType === "doctor") {
      baseSchema.yearsOfExperience = Yup.string()
        .matches(/^\d+$/, "Solo números")
        .required("Los años de experiencia son obligatorios");

      baseSchema.nombreServicio = Yup.string().notRequired();

      baseSchema.especialidad = Yup.array()
        .min(1, "Selecciona al menos una especialidad")
        .required("Debe seleccionar al menos una especialidad");

      baseSchema.medicalCenter = Yup.string()
        .min(3, "Mínimo 3 caracteres")
        .optional();

      baseSchema.googleMapsUrl = Yup.string().notRequired();
    }
    // Centros estéticos: nombre de establecimiento propio, sin especialidades médicas
    else if (selectedType === "aesthetic") {
      baseSchema.yearsOfExperience = Yup.string()
        .matches(/^\d+$/, "Solo números")
        .required("Los años de funcionamiento son obligatorios");

      baseSchema.nombreServicio = Yup.string()
        .min(3, "El nombre del establecimiento debe tener al menos 3 caracteres")
        .required("El nombre del establecimiento es obligatorio");

      baseSchema.especialidad = Yup.array().notRequired();

      baseSchema.medicalCenter = Yup.string().notRequired();

      baseSchema.googleMapsUrl = Yup.string()
        .url("Ingresa un enlace de Google Maps válido")
        .notRequired();
    }
    // Lógica para otros proveedores
    else {
      baseSchema.yearsOfExperience = Yup.string().notRequired();
      baseSchema.googleMapsUrl = Yup.string().notRequired();

      if (selectedType === "pharmacy") {
        // La cadena es opcional a proposito: el desplegable ofrece "No
        // pertenezco a ninguna cadena" (valor vacio) y la regla de abajo pide
        // el nombre de la farmacia justo en ese caso.
        //
        // Antes era `.required()`, que rechaza la cadena vacia: elegir esa
        // opcion bloqueaba el formulario con "Selecciona una cadena de
        // farmacia" y no habia forma de registrar una farmacia independiente.
        // De ahi salio el apaño de crear una cadena llamada "Sin cadena" en la
        // base, que luego hacia que el nombre comercial de esas farmacias
        // acabara siendo el del representante.
        baseSchema.chainId = Yup.string().notRequired();
        baseSchema.nombreServicio = Yup.string().when("chainId", {
          is: (chainId: string) => !chainId || chainId === "",
          then: (schema) =>
            schema
              .min(3, "El nombre de la farmacia debe tener al menos 3 caracteres")
              .required("El nombre de la farmacia es obligatorio"),
          otherwise: (schema) => schema.notRequired(),
        });
      } else {
        // Para Clínicas, Labs, Ambulancias, etc.
        baseSchema.nombreServicio = Yup.string()
          .min(3, "El nombre del servicio debe tener al menos 3 caracteres")
          .required("El nombre del servicio es obligatorio");
      }
    }

    return Yup.object(baseSchema);
  };

  const formik = useFormik({
    initialValues: {
      nombreCompleto: "",
      email: emailFromInvitation,
      telefono: "",
      whatsapp: "",
      password: "",
      confirmPassword: "",
      nombreServicio: "",
      especialidad: [] as string[],
      descripcion: "",
      direccion: "",
      cityId: "",
      tarifaConsulta: "",
      chainId: "",
      yearsOfExperience: "",
      medicalCenter: "",
      googleMapsUrl: "",
    },
    validationSchema:
      step === 1
        ? personalInfoSchema
        : step === 2
          ? getServiceInfoSchema()
          : undefined,
    enableReinitialize: true,
    onSubmit: async (values) => {
      if (step === 1) {
        setStep(2);
      } else if (step === 2) {
        if (selectedType === "doctor" && requireDocs) {
          const missingDocs = [];
          if (licenses.length === 0) missingDocs.push("Licencias");
          if (certificates.length === 0) missingDocs.push("Certificados");
          if (professionalTitles.length === 0) missingDocs.push("Títulos Profesionales");

          if (missingDocs.length > 0) {
            setErrorMessage(`Los documentos de respaldo son obligatorios. Falta subir archivos en: ${missingDocs.join(", ")}.`);
            return;
          }
        }
        setIsSubmitting(true);
        try {
          // 1. Separar nombres
          const nameParts = values.nombreCompleto.trim().split(" ");
          const firstName = nameParts[0];
          const lastName = nameParts.slice(1).join(" ") || "";

          // 2. Rol
          const roleMap: Record<string, string> = {
            doctor: "DOCTOR",
            pharmacy: "PHARMACY",
            lab: "LABORATORY",
            ambulance: "AMBULANCE",
            clinic: "PROVIDER",
            supplies: "PROVIDER",
          };
          const role = selectedType
            ? roleMap[selectedType] || "PROVIDER"
            : "PATIENT";

          // 3. Lógica de Nombre del Servicio
          let finalServiceName: string | undefined = values.nombreServicio;

          if (selectedType === "doctor") {
            finalServiceName = values.nombreCompleto;
          } else if (selectedType === "pharmacy" && values.chainId) {
            finalServiceName = undefined;
          }

          // 4. Payload
          const selectedCity = cities.find((c) => c.id === values.cityId);
          const professionalData = {
            email: values.email,
            password: values.password,
            ...(invitationTokenFromQuery
              ? { invitationToken: invitationTokenFromQuery }
              : {}),
            firstName: firstName,
            lastName: lastName,
            name: values.nombreCompleto,
            phone: values.telefono,
            whatsapp: values.whatsapp,
            role: role,
            type: selectedType!,
            serviceName: finalServiceName,
            address: values.direccion,
            cityId: values.cityId,
            city: selectedCity?.name || "",
            description: values.descripcion,
            price: selectedType === "doctor" ? values.tarifaConsulta : "",

            yearsOfExperience:
              (selectedType === "doctor" || selectedType === "aesthetic") ? values.yearsOfExperience : "",

            chainId: selectedType === "pharmacy" ? values.chainId : undefined,

            specialties: selectedType === "doctor" ? values.especialidad : [],
            medicalCenter: selectedType === "doctor" ? values.medicalCenter : undefined,
            googleMapsUrl: selectedType === "aesthetic" ? values.googleMapsUrl : undefined,

            files: {
              licenses: selectedType === "doctor" ? licenses : [],
              certificates: selectedType === "doctor" ? certificates : [],
              titles: selectedType === "doctor" ? professionalTitles : [],
            },
          };

          // @ts-ignore
          await submit(professionalData);
          setShowSuccessModal(true);
        } catch (error) {
          const msg = getUserFriendlyMessage(error, {
            fallback: "Error al enviar la solicitud. Intenta nuevamente.",
            allowBackendMessage: true,
          });
          setErrorMessage(msg);
          console.error("Error al enviar solicitud:", error);
        } finally {
          setIsSubmitting(false);
        }
      }
    },
  });

  const handleTypeSelect = (type: ServiceType) => {
    setSelectedType(type);
    setStep(1);
  };

  const renderFileList = (
    files: File[],
    setFiles: React.Dispatch<React.SetStateAction<File[]>>,
  ) => (
    <Box sx={{ mt: 2, display: "flex", flexDirection: "column", gap: 1 }}>
      {files.map((file, index) => (
        <Box
          key={index}
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            p: 1.5,
            backgroundColor: "#f0fdfa",
            borderRadius: 2,
            border: "1px solid #d1fae5",
          }}
        >
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 1.5,
              flex: 1,
              overflow: "hidden",
            }}
          >
            <Description sx={{ color: "#14b8a6", fontSize: 20 }} />
            <Typography variant="body2" noWrap sx={{ flex: 1 }}>
              {file.name}
            </Typography>
            <Typography
              variant="caption"
              sx={{ color: "text.secondary", flexShrink: 0 }}
            >
              {(file.size / 1024).toFixed(2)} KB
            </Typography>
          </Box>
          <Button
            onClick={(e) => {
              e.stopPropagation();
              setFiles((prev) => prev.filter((_, i) => i !== index));
            }}
            sx={{
              minWidth: "auto",
              p: 0.5,
              color: "#ef4444",
              "&:hover": { backgroundColor: "#fee2e2" },
            }}
          >
            <Close fontSize="small" />
          </Button>
        </Box>
      ))}
    </Box>
  );

  return (
    <Box
      minHeight="100vh"
      sx={{
        background: "linear-gradient(180deg, #ffffff 0%, #ecfdf5 100%)",
        position: "relative",
        overflow: "hidden",
        py: 4,
        px: 2,
      }}
    >
      {/* Background Decors */}
      <Box
        sx={{
          position: "absolute",
          top: 0,
          right: 0,
          width: "500px",
          height: "500px",
          background: "rgba(20, 184, 166, 0.05)",
          borderRadius: "50%",
          filter: "blur(80px)",
          zIndex: 0,
        }}
      />
      <Box
        sx={{
          position: "absolute",
          bottom: 0,
          left: 0,
          width: "400px",
          height: "400px",
          background: "rgba(20, 184, 166, 0.05)",
          borderRadius: "50%",
          filter: "blur(80px)",
          zIndex: 0,
        }}
      />

      <Box
        sx={{ maxWidth: "1200px", mx: "auto", position: "relative", zIndex: 1 }}
      >
        {/* Header Navigation */}
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            mb: 4,
            px: { xs: 2, md: 4 },
          }}
        >
          <Button
            variant="text"
            startIcon={<ArrowBack />}
            onClick={() =>
              step > 0 && step < 3 ? setStep(step - 1) : navigate(ROUTES.HOME)
            }
            sx={{ color: "#14b8a6", fontWeight: 600 }}
          >
            {step > 0 && step < 3 ? "Atrás" : "Volver al inicio"}
          </Button>
          {step < 3 && (
            <Box sx={{ display: "flex", gap: 1 }}>
              {[0, 1, 2].map((s) => (
                <Box
                  key={s}
                  sx={{
                    width: 12,
                    height: 12,
                    borderRadius: "50%",
                    bgcolor: step >= s ? "#14b8a6" : "#d1fae5",
                    transition: "all 0.3s",
                  }}
                />
              ))}
            </Box>
          )}
        </Box>

        {/* STEP 0: SELECT TYPE */}
        {step === 0 && (
          <Box sx={{ animation: "fadeIn 0.5s ease-in" }}>
            <Box sx={{ textAlign: "center", mb: 6 }}>
              <Typography
                variant="h3"
                sx={{
                  fontWeight: 700,
                  mb: 2,
                  fontSize: { xs: "2rem", md: "2.5rem" },
                }}
              >
                ¿Qué tipo de servicio ofreces?
              </Typography>
              <Typography variant="body1" sx={{ color: "text.secondary" }}>
                Selecciona el tipo de servicio que deseas registrar en DOCALINK
              </Typography>
            </Box>
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: {
                  xs: "1fr",
                  sm: "repeat(2, 1fr)",
                  lg: "repeat(3, 1fr)",
                },
                gap: 3,
              }}
            >
              {serviceTypes.map((type, index) => (
                <Card
                  key={type}
                  onClick={() => handleTypeSelect(type)}
                  sx={{
                    p: 4,
                    borderRadius: 3,
                    textAlign: "center",
                    cursor: "pointer",
                    background: selectedType === type ? "#f0fdfa" : "#f8fffd",
                    border:
                      selectedType === type
                        ? "2px solid #14b8a6"
                        : "2px solid transparent",
                    transition: "all 0.3s ease",
                    animation: `slideUp 0.5s ease ${index * 0.1}s both`,
                    "&:hover": {
                      transform: "translateY(-8px)",
                      boxShadow: 6,
                      borderColor: "#14b8a6",
                    },
                  }}
                >
                  <CardContent>
                    <Box
                      sx={{
                        width: 80,
                        height: 80,
                        borderRadius: 2,
                        bgcolor: "rgba(20, 184, 166, 0.1)",
                        mx: "auto",
                        mb: 3,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        color: "#14b8a6",
                      }}
                    >
                      {serviceIcons[type]}
                    </Box>
                    <Typography variant="h6" sx={{ fontWeight: 600, mb: 1 }}>
                      {serviceLabels[type]}
                    </Typography>
                    <Typography
                      variant="body2"
                      sx={{ color: "text.secondary" }}
                    >
                      {serviceDescriptions[type]}
                    </Typography>
                  </CardContent>
                </Card>
              ))}
            </Box>
          </Box>
        )}

        {/* STEP 1: PERSONAL INFO */}
        {step === 1 && selectedType && (
          <Card
            sx={{
              borderRadius: 4,
              p: { xs: 3, md: 5 },
              boxShadow: "0 20px 60px rgba(0,0,0,.08)",
              animation: "fadeIn 0.5s ease-in",
            }}
          >
            <Box sx={{ display: "flex", alignItems: "center", gap: 2, mb: 3 }}>
              <Box
                sx={{
                  width: 56,
                  height: 56,
                  borderRadius: 2,
                  bgcolor: "rgba(20, 184, 166, 0.1)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#14b8a6",
                }}
              >
                {serviceIcons[selectedType]}
              </Box>
              <Box>
                <Typography variant="h5" sx={{ fontWeight: 700 }}>
                  Registro de {serviceLabels[selectedType]}
                </Typography>
                <Typography variant="body2" sx={{ color: "text.secondary" }}>
                  Información personal y de contacto
                </Typography>
              </Box>
            </Box>

            <Box component="form" onSubmit={formik.handleSubmit}>
              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" },
                  gap: 3,
                  mb: 3,
                }}
              >
                <TextField
                  fullWidth
                  required
                  label={
                    selectedType === "doctor"
                      ? "Nombre completo"
                      : "Nombre del Representante"
                  }
                  name="nombreCompleto"
                  value={formik.values.nombreCompleto}
                  onChange={(e) =>
                    handleLetterInput(e, (val) =>
                      formik.setFieldValue("nombreCompleto", val),
                    )
                  }
                  onBlur={formik.handleBlur}
                  error={
                    formik.touched.nombreCompleto &&
                    Boolean(formik.errors.nombreCompleto)
                  }
                  helperText={
                    formik.touched.nombreCompleto &&
                    formik.errors.nombreCompleto
                  }
                  slotProps={{
                    input: {
                      startAdornment: (
                        <InputAdornment position="start">
                          <PersonIcon sx={{ color: "#9ca3af" }} />
                        </InputAdornment>
                      ),
                    },
                  }}
                />
                <TextField
                  fullWidth
                  required
                  label="Email"
                  name="email"
                  type="email"
                  value={formik.values.email}
                  onChange={(e) =>
                    handleEmailInput(e, (val) =>
                      formik.setFieldValue("email", val),
                    )
                  }
                  onBlur={formik.handleBlur}
                  error={formik.touched.email && Boolean(formik.errors.email)}
                  helperText={formik.touched.email && formik.errors.email}
                  slotProps={{
                    input: {
                      startAdornment: (
                        <InputAdornment position="start">
                          <EmailIcon sx={{ color: "#9ca3af" }} />
                        </InputAdornment>
                      ),
                    },
                  }}
                />
                <TextField
                  fullWidth
                  required
                  label="Teléfono"
                  name="telefono"
                  inputProps={{ maxLength: 10 }}
                  value={formik.values.telefono}
                  onChange={(e) =>
                    handleEcuadorPhoneInput(e, (val) =>
                      formik.setFieldValue("telefono", val),
                    )
                  }
                  onBlur={formik.handleBlur}
                  error={
                    formik.touched.telefono && Boolean(formik.errors.telefono)
                  }
                  helperText={formik.touched.telefono && formik.errors.telefono}
                  slotProps={{
                    input: {
                      startAdornment: (
                        <InputAdornment position="start">
                          <PhoneIcon sx={{ color: "#9ca3af" }} />
                        </InputAdornment>
                      ),
                    },
                  }}
                />
                <TextField
                  fullWidth
                  required
                  label="WhatsApp"
                  name="whatsapp"
                  inputProps={{ maxLength: 10 }}
                  value={formik.values.whatsapp}
                  onChange={(e) =>
                    handleEcuadorPhoneInput(e, (val) =>
                      formik.setFieldValue("whatsapp", val),
                    )
                  }
                  onBlur={formik.handleBlur}
                  error={
                    formik.touched.whatsapp && Boolean(formik.errors.whatsapp)
                  }
                  helperText={formik.touched.whatsapp && formik.errors.whatsapp}
                  slotProps={{
                    input: {
                      startAdornment: (
                        <InputAdornment position="start">
                          <WhatsAppIcon sx={{ color: "#9ca3af" }} />
                        </InputAdornment>
                      ),
                    },
                  }}
                />
              </Box>

              <Typography
                variant="subtitle2"
                sx={{ fontWeight: 600, mb: 2, mt: 3 }}
              >
                Seguridad
              </Typography>
              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" },
                  gap: 3,
                }}
              >
                <TextField
                  fullWidth
                  required
                  label="Contraseña"
                  name="password"
                  type="password"
                  value={formik.values.password}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  error={
                    formik.touched.password && Boolean(formik.errors.password)
                  }
                  helperText={formik.touched.password && formik.errors.password}
                  slotProps={{
                    htmlInput: { maxLength: 20 },
                    input: {
                      startAdornment: (
                        <InputAdornment position="start">
                          <LockIcon sx={{ color: "#9ca3af" }} />
                        </InputAdornment>
                      ),
                    },
                  }}
                />
                <TextField
                  fullWidth
                  required
                  label="Confirmar Contraseña"
                  name="confirmPassword"
                  type="password"
                  value={formik.values.confirmPassword}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  error={
                    formik.touched.confirmPassword &&
                    Boolean(formik.errors.confirmPassword)
                  }
                  helperText={
                    formik.touched.confirmPassword &&
                    formik.errors.confirmPassword
                  }
                  slotProps={{
                    htmlInput: { maxLength: 20 },
                    input: {
                      startAdornment: (
                        <InputAdornment position="start">
                          <LockIcon sx={{ color: "#9ca3af" }} />
                        </InputAdornment>
                      ),
                    },
                  }}
                />
              </Box>

              <Box sx={{ display: "flex", justifyContent: "flex-end", mt: 4 }}>
                <Button
                  type="submit"
                  variant="contained"
                  endIcon={<ArrowForward />}
                  sx={{
                    px: 5,
                    py: 1.5,
                    bgcolor: "#14b8a6",
                    "&:hover": { bgcolor: "#0d9488" },
                  }}
                >
                  Continuar
                </Button>
              </Box>
            </Box>
          </Card>
        )}

        {/* STEP 2: SERVICE INFO */}
        {step === 2 && selectedType && (
          <Card
            sx={{
              borderRadius: 4,
              p: { xs: 3, md: 5 },
              boxShadow: "0 20px 60px rgba(0,0,0,.08)",
              animation: "fadeIn 0.5s ease-in",
            }}
          >
            <Box sx={{ mb: 3 }}>
              <Typography variant="h5" sx={{ fontWeight: 700, mb: 1 }}>
                Información del Servicio
              </Typography>
              <Typography variant="body2" sx={{ color: "text.secondary" }}>
                Detalles sobre tu {serviceLabels[selectedType].toLowerCase()}
              </Typography>
            </Box>

            <Box component="form" onSubmit={formik.handleSubmit}>
              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" },
                  gap: 3,
                  mb: 3,
                }}
              >
                {selectedType === "pharmacy" && (
                  <>
                    <FormControl fullWidth required>
                      <InputLabel>Cadena de Farmacias</InputLabel>
                      <Select
                        name="chainId"
                        value={formik.values.chainId}
                        label="Cadena de Farmacias"
                        onChange={(e) => {
                          formik.setFieldValue("chainId", e.target.value);
                        }}
                        onBlur={formik.handleBlur}
                        error={
                          formik.touched.chainId &&
                          Boolean((formik.errors as any).chainId)
                        }
                      >
                        <MenuItem value="">
                          No pertenezco a ninguna cadena
                        </MenuItem>
                        {pharmacyChains.map((chain) => (
                          <MenuItem key={chain.id} value={chain.id}>
                            <Stack
                              direction="row"
                              spacing={2}
                              alignItems="center"
                            >
                              {chain.logoUrl ? (
                                <Box
                                  component="img"
                                  src={chain.logoUrl}
                                  alt={chain.name}
                                  sx={{
                                    width: 32,
                                    height: 32,
                                    objectFit: "contain",
                                  }}
                                />
                              ) : (
                                <Avatar sx={{ width: 24, height: 24 }}>
                                  <Medication fontSize="small" />
                                </Avatar>
                              )}
                              <Typography>{chain.name}</Typography>
                            </Stack>
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                    {formik.values.chainId && (
                      <Box>
                        <Typography variant="subtitle2" fontWeight={600} mb={1}>
                          Nombre de la Cadena
                        </Typography>
                        <Box
                          sx={{
                            p: 2,
                            border: "2px solid",
                            borderColor: "primary.main",
                            borderRadius: 2,
                            bgcolor: "rgba(20, 184, 166, 0.05)",
                            cursor: "not-allowed",
                          }}
                        >
                          <Stack
                            direction="row"
                            spacing={2}
                            alignItems="center"
                          >
                            {pharmacyChains.find(
                              (c) => c.id === formik.values.chainId,
                            )?.logoUrl && (
                              <Box
                                component="img"
                                src={
                                  pharmacyChains.find(
                                    (c) => c.id === formik.values.chainId,
                                  )?.logoUrl
                                }
                                alt="Logo"
                                sx={{
                                  width: 40,
                                  height: 40,
                                  objectFit: "contain",
                                }}
                              />
                            )}
                            <Typography variant="body1" fontWeight={600}>
                              {
                                pharmacyChains.find(
                                  (c) => c.id === formik.values.chainId,
                                )?.name
                              }
                            </Typography>
                          </Stack>
                        </Box>
                        <Typography
                          variant="caption"
                          color="text.secondary"
                          mt={1}
                          display="block"
                        >
                          El nombre y logo vienen de la cadena seleccionada y no
                          se pueden modificar
                        </Typography>
                      </Box>
                    )}
                  </>
                )}

                {selectedType !== "doctor" &&
                  !(selectedType === "pharmacy" && formik.values.chainId) && (
                    <TextField
                      fullWidth
                      required
                      label={
                        selectedType === "aesthetic"
                          ? "Nombre del establecimiento"
                          : "Nombre del servicio"
                      }
                      name="nombreServicio"
                      value={formik.values.nombreServicio}
                      onChange={(e) =>
                        handleBothInput(e, (val) =>
                          formik.setFieldValue("nombreServicio", val),
                        )
                      }
                      onBlur={formik.handleBlur}
                      error={
                        formik.touched.nombreServicio &&
                        Boolean(formik.errors.nombreServicio)
                      }
                      helperText={
                        formik.touched.nombreServicio &&
                        formik.errors.nombreServicio
                      }
                      slotProps={{
                        input: {
                          startAdornment: (
                            <InputAdornment position="start">
                              <BusinessIcon sx={{ color: "#9ca3af" }} />
                            </InputAdornment>
                          ),
                        },
                      }}
                    />
                  )}

                {/* SECCIÓN ESPECIALIDADES: Solo Médicos (no aplica a centros estéticos) */}
                {selectedType === "doctor" && (
                  <Autocomplete
                    multiple
                    id="especialidades-autocomplete"
                    options={specialtiesList}
                    disableCloseOnSelect
                    ListboxProps={{ style: { maxHeight: 250, overflowY: 'auto' } }}
                    getOptionLabel={(option) => option.name}
                    value={specialtiesList.filter((s) =>
                      (formik.values.especialidad as string[]).includes(s.id),
                    )}
                    onChange={(_, newValue) => {
                      const selectedIds = newValue.map((item) => item.id);
                      formik.setFieldValue("especialidad", selectedIds);
                    }}
                    onBlur={() => formik.setFieldTouched("especialidad", true)}
                    renderTags={(value: readonly Specialty[], getTagProps) =>
                      value.map((option: Specialty, index: number) => {
                        const { key, ...tagProps } = getTagProps({ index });
                        return (
                          <Chip
                            key={key}
                            label={option.name}
                            size="small"
                            {...tagProps}
                          />
                        );
                      })
                    }
                    // Renderizado del Input
                    renderInput={(params) => (
                      <TextField
                        {...params}
                        label="Especialidades"
                        placeholder={
                          (formik.values.especialidad as string[]).length === 0
                            ? "Selecciona..."
                            : ""
                        }
                        error={
                          formik.touched.especialidad &&
                          Boolean(formik.errors.especialidad)
                        }
                        helperText={
                          formik.touched.especialidad &&
                          (formik.errors.especialidad as string)
                        }
                      />
                    )}
                  />
                )}

                <TextField
                  fullWidth
                  required
                  label="Dirección"
                  name="direccion"
                  value={formik.values.direccion}
                  onChange={(e) =>
                    handleBothInput(e, (val) =>
                      formik.setFieldValue("direccion", val),
                    )
                  }
                  onBlur={formik.handleBlur}
                  error={
                    formik.touched.direccion && Boolean(formik.errors.direccion)
                  }
                  slotProps={{
                    input: {
                      startAdornment: (
                        <InputAdornment position="start">
                          <LocationIcon sx={{ color: "#9ca3af" }} />
                        </InputAdornment>
                      ),
                    },
                  }}
                />

                <Autocomplete
                  options={cities}
                  loading={citiesLoading}
                  ListboxProps={{ style: { maxHeight: 250, overflowY: 'auto' } }}
                  getOptionLabel={(option: City) => option.name}
                  value={cities.find((city) => city.id === formik.values.cityId) || null}
                  onChange={(_, selectedCity) => {
                    formik.setFieldValue("cityId", selectedCity?.id || "");
                  }}
                  onBlur={() => formik.setFieldTouched("cityId", true)}
                  noOptionsText={
                    citiesIsError
                      ? "No se pudieron cargar las ciudades"
                      : "No hay ciudades disponibles"
                  }
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      fullWidth
                      required
                      label="Ciudad"
                      error={formik.touched.cityId && Boolean(formik.errors.cityId)}
                      helperText={
                        (formik.touched.cityId && formik.errors.cityId) ||
                        (citiesIsError ? "Error al cargar ciudades, intenta recargar la página." : "")
                      }
                      slotProps={{
                        input: {
                          ...params.InputProps,
                          startAdornment: (
                            <>
                              <InputAdornment position="start">
                                <MapIcon sx={{ color: "#9ca3af" }} />
                              </InputAdornment>
                              {params.InputProps.startAdornment}
                            </>
                          ),
                          endAdornment: (
                            <>
                              {citiesLoading ? <CircularProgress color="inherit" size={18} /> : null}
                              {params.InputProps.endAdornment}
                            </>
                          ),
                        },
                      }}
                    />
                  )}
                />

                {/* CAMPO UBICACIÓN GOOGLE MAPS: Solo Centros Estéticos (opcional) */}
                {selectedType === "aesthetic" && (
                  <TextField
                    fullWidth
                    label="Ubicación en Google Maps (opcional)"
                    name="googleMapsUrl"
                    placeholder="https://maps.google.com/..."
                    value={formik.values.googleMapsUrl}
                    onChange={formik.handleChange}
                    onBlur={formik.handleBlur}
                    error={
                      formik.touched.googleMapsUrl &&
                      Boolean(formik.errors.googleMapsUrl)
                    }
                    helperText={
                      (formik.touched.googleMapsUrl &&
                        formik.errors.googleMapsUrl) ||
                      "Pega el enlace para compartir la ubicación desde Google Maps"
                    }
                    slotProps={{
                      input: {
                        startAdornment: (
                          <InputAdornment position="start">
                            <MapIcon sx={{ color: "#9ca3af" }} />
                          </InputAdornment>
                        ),
                      },
                    }}
                  />
                )}

                {/* CAMPO EXPERIENCIA: Para Médicos y Centros Estéticos */}
                {(selectedType === "doctor" || selectedType === "aesthetic") && (
                  <TextField
                    fullWidth
                    required
                    label={
                      selectedType === "aesthetic"
                        ? "Años de funcionamiento"
                        : "Años de experiencia"
                    }
                    name="yearsOfExperience"
                    value={formik.values.yearsOfExperience}
                    onChange={(e) =>
                      handleNumberInput(e, (val) =>
                        formik.setFieldValue("yearsOfExperience", val),
                      )
                    }
                    onBlur={formik.handleBlur}
                    error={
                      formik.touched.yearsOfExperience &&
                      Boolean(formik.errors.yearsOfExperience)
                    }
                    helperText={
                      formik.touched.yearsOfExperience &&
                      formik.errors.yearsOfExperience
                    }
                    slotProps={{
                      input: {
                        startAdornment: (
                          <InputAdornment position="start">
                            <WorkHistoryIcon sx={{ color: "#9ca3af" }} />
                          </InputAdornment>
                        ),
                      },
                    }}
                  />
                )}

                {/* CAMPO LUGAR DE ATENCIÓN: Solo para Médicos */}
                {selectedType === "doctor" && (
                  <TextField
                    fullWidth
                    label="Lugar de atención (Clínica, Hospital o Consultorio)"
                    name="medicalCenter"
                    value={formik.values.medicalCenter}
                    onChange={formik.handleChange}
                    onBlur={formik.handleBlur}
                    error={
                      formik.touched.medicalCenter &&
                      Boolean(formik.errors.medicalCenter)
                    }
                    helperText={
                      formik.touched.medicalCenter &&
                      formik.errors.medicalCenter
                    }
                    slotProps={{
                      input: {
                        startAdornment: (
                          <InputAdornment position="start">
                            <BusinessIcon sx={{ color: "#9ca3af" }} />
                          </InputAdornment>
                        ),
                      },
                    }}
                  />
                )}

                {/* CAMPO TARIFA: Solo Médicos (los centros estéticos fijan precio por tratamiento) */}
                {selectedType === "doctor" && (
                  <TextField
                    fullWidth
                    label="Tarifa de consulta ($)"
                    name="tarifaConsulta"
                    value={formik.values.tarifaConsulta}
                    onChange={(e) =>
                      handleNumberInput(e, (val) =>
                        formik.setFieldValue("tarifaConsulta", val),
                      )
                    }
                    onBlur={formik.handleBlur}
                    slotProps={{
                      input: {
                        startAdornment: (
                          <InputAdornment position="start">
                            <AttachMoneyIcon sx={{ color: "#9ca3af" }} />
                          </InputAdornment>
                        ),
                      },
                    }}
                  />
                )}
              </Box>

              <TextField
                fullWidth
                required
                multiline
                rows={4}
                label={
                  selectedType === "aesthetic"
                    ? "Descripción del establecimiento"
                    : "Descripción"
                }
                name="descripcion"
                value={formik.values.descripcion}
                onChange={(e) =>
                  handleBothInput(e, (val) =>
                    formik.setFieldValue("descripcion", val),
                  )
                }
                onBlur={formik.handleBlur}
                error={
                  formik.touched.descripcion &&
                  Boolean(formik.errors.descripcion)
                }
                sx={{ mb: 3 }}
              />

              {/* SECTION: ARCHIVOS (Solo Médicos) */}
              {selectedType === "doctor" && (
                <Box sx={{ mb: 3 }}>
                  <Typography
                    variant="subtitle2"
                    sx={{ fontWeight: 600, mb: 3 }}
                  >
                    Documentos de respaldo {requireDocs && "*"}
                  </Typography>
                  <Box sx={{ mb: 3 }}>
                    <Typography
                      variant="body2"
                      sx={{ fontWeight: 600, mb: 1.5, color: "text.secondary" }}
                    >
                      Licencias {requireDocs && "*"}
                    </Typography>
                    <input
                      type="file"
                      ref={licenseInputRef}
                      multiple
                      accept=".pdf,.jpg,.png"
                      style={{ display: "none" }}
                      onChange={(e) =>
                        setLicenses((p) => [
                          ...p,
                          ...Array.from(e.target.files || []),
                        ])
                      }
                    />
                    <Box
                      onClick={() => licenseInputRef.current?.click()}
                      sx={{
                        border: "2px dashed #d1fae5",
                        borderRadius: 3,
                        p: 3,
                        textAlign: "center",
                        bgcolor: "#f8fffd",
                        cursor: "pointer",
                        "&:hover": {
                          borderColor: "#14b8a6",
                          bgcolor: "#f0fdfa",
                        },
                      }}
                    >
                      <CloudUpload
                        sx={{ fontSize: 32, color: "#94a3b8", mb: 1 }}
                      />
                      <Typography variant="body2">
                        Click para subir licencias
                      </Typography>
                    </Box>
                    {licenses.length > 0 &&
                      renderFileList(licenses, setLicenses)}
                  </Box>
                  {/* ... Certificados y Títulos (igual) ... */}
                  <Box sx={{ mb: 3 }}>
                    <Typography
                      variant="body2"
                      sx={{ fontWeight: 600, mb: 1.5, color: "text.secondary" }}
                    >
                      Certificados {requireDocs && "*"}
                    </Typography>
                    <input
                      type="file"
                      ref={certificateInputRef}
                      multiple
                      accept=".pdf,.jpg,.png"
                      style={{ display: "none" }}
                      onChange={(e) =>
                        setCertificates((p) => [
                          ...p,
                          ...Array.from(e.target.files || []),
                        ])
                      }
                    />
                    <Box
                      onClick={() => certificateInputRef.current?.click()}
                      sx={{
                        border: "2px dashed #d1fae5",
                        borderRadius: 3,
                        p: 3,
                        textAlign: "center",
                        bgcolor: "#f8fffd",
                        cursor: "pointer",
                        "&:hover": {
                          borderColor: "#14b8a6",
                          bgcolor: "#f0fdfa",
                        },
                      }}
                    >
                      <CloudUpload
                        sx={{ fontSize: 32, color: "#94a3b8", mb: 1 }}
                      />
                      <Typography variant="body2">
                        Click para subir certificados
                      </Typography>
                    </Box>
                    {certificates.length > 0 &&
                      renderFileList(certificates, setCertificates)}
                  </Box>
                  <Box sx={{ mb: 3 }}>
                    <Typography
                      variant="body2"
                      sx={{ fontWeight: 600, mb: 1.5, color: "text.secondary" }}
                    >
                      Títulos Profesionales {requireDocs && "*"}
                    </Typography>
                    <input
                      type="file"
                      ref={professionalTitleInputRef}
                      multiple
                      accept=".pdf,.jpg,.png"
                      style={{ display: "none" }}
                      onChange={(e) =>
                        setProfessionalTitles((p) => [
                          ...p,
                          ...Array.from(e.target.files || []),
                        ])
                      }
                    />
                    <Box
                      onClick={() => professionalTitleInputRef.current?.click()}
                      sx={{
                        border: "2px dashed #d1fae5",
                        borderRadius: 3,
                        p: 3,
                        textAlign: "center",
                        bgcolor: "#f8fffd",
                        cursor: "pointer",
                        "&:hover": {
                          borderColor: "#14b8a6",
                          bgcolor: "#f0fdfa",
                        },
                      }}
                    >
                      <CloudUpload
                        sx={{ fontSize: 32, color: "#94a3b8", mb: 1 }}
                      />
                      <Typography variant="body2">
                        Click para subir títulos
                      </Typography>
                    </Box>
                    {professionalTitles.length > 0 &&
                      renderFileList(professionalTitles, setProfessionalTitles)}
                  </Box>
                </Box>
              )}

              <Box
                sx={{ display: "flex", justifyContent: "space-between", mt: 4 }}
              >
                <Button
                  variant="outlined"
                  onClick={() => setStep(1)}
                  sx={{
                    borderColor: "#14b8a6",
                    color: "#14b8a6",
                    "&:hover": {
                      borderColor: "#0d9488",
                      bgcolor: "rgba(20, 184, 166, 0.1)",
                    },
                  }}
                >
                  Atrás
                </Button>
                <Button
                  type="submit"
                  variant="contained"
                  disabled={isSubmitting || loading}
                  sx={{
                    px: 5,
                    bgcolor: "#14b8a6",
                    "&:hover": { bgcolor: "#0d9488" },
                  }}
                >
                  {isSubmitting || loading ? (
                    <>
                      <CircularProgress
                        size={20}
                        sx={{ mr: 1, color: "white" }}
                      />{" "}
                      Enviando...
                    </>
                  ) : (
                    "Enviar solicitud"
                  )}
                </Button>
              </Box>
            </Box>
          </Card>
        )}

        {/* STEP 3: SUCCESS (no longer used — now handled by SuccessModal) */}
        {step === 3 && (
          <Box sx={{ textAlign: "center", animation: "scaleIn 0.5s ease-in" }}>
            <Box
              sx={{
                width: 96,
                height: 96,
                borderRadius: "50%",
                bgcolor: "rgba(34, 197, 94, 0.1)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                mx: "auto",
                mb: 4,
              }}
            >
              <CheckCircle sx={{ fontSize: 48, color: "#22c55e" }} />
            </Box>
            <Typography
              variant="h3"
              sx={{
                fontWeight: 700,
                mb: 2,
                fontSize: { xs: "2rem", md: "2.5rem" },
              }}
            >
              ¡Solicitud Enviada!
            </Typography>
            <Typography
              variant="body1"
              sx={{
                color: "text.secondary",
                mb: 4,
                maxWidth: "500px",
                mx: "auto",
              }}
            >
              Tu solicitud será revisada por el administrador. Recibirás una
              notificación por correo cuando sea aprobada.
            </Typography>
            <Button
              variant="contained"
              size="large"
              onClick={() => navigate(ROUTES.HOME)}
              sx={{
                px: 5,
                py: 1.5,
                bgcolor: "#14b8a6",
                "&:hover": { bgcolor: "#0d9488" },
              }}
            >
              Volver al inicio
            </Button>
          </Box>
        )}

        {/* Success Modal */}
        <SuccessModal
          open={showSuccessModal}
          title="¡Solicitud Enviada!"
          message="Tu solicitud será revisada por el administrador. Recibirás una notificación por correo cuando sea aprobada."
          buttonText="Volver al inicio"
          onAction={goHome}
        />

        {/* Error Modal */}
        <ErrorModal
          open={!!errorMessage}
          title="Error al registrar"
          message={errorMessage || ""}
          onAction={() => setErrorMessage(null)}
        />
      </Box>
    </Box>
  );
};

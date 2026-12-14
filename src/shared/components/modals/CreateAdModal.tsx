import { Close, CloudUpload, CheckCircle, Straighten } from "@mui/icons-material";
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { useFormik } from "formik";
import { useRef, useState } from "react";
import * as Yup from "yup";
import { getUserFriendlyMessage } from "../../lib/api-error";
import {
  compressImageToDataUrl,
  IMAGES_TOO_HEAVY_MESSAGE,
  isPayloadTooLargeError,
} from "../../utils/image-compress";
import { ImageCropperModal } from "../ImageCropperModal";

const AD_IMAGE_ASPECT_RATIO = 2; // 800x400 — igual que las imágenes de vista previa del perfil

interface AdFormData {
  label: string;
  discount: string;
  description: string;
  buttonText: string;
  imageUrl?: string;
  startDate: string;
  endDate: string;
}

interface Props {
  open: boolean;
  onClose: () => void;
  onCreateAd: (adData: AdFormData) => Promise<void>;
  submitButtonText?: string;
  initialData?: AdFormData;
  isEditing?: boolean;
  readOnly?: boolean;
}

const validationSchema = Yup.object({
  label: Yup.string()
    .min(2, "El label debe tener al menos 2 caracteres")
    .max(30, "Máximo 30 caracteres")
    .required("El label es requerido"),
  discount: Yup.number()
    .typeError("El descuento debe ser un número")
    .min(1, "El descuento mínimo es 1%")
    .max(100, "El descuento máximo es 100%")
    .required("El descuento es requerido"),
  description: Yup.string()
    .min(10, "La descripción debe tener al menos 10 caracteres")
    .max(200, "La descripción es muy larga (máximo 200 caracteres)")
    .required("La descripción es requerida"),
  buttonText: Yup.string()
    .min(2, "El texto del botón debe tener al menos 2 caracteres")
    .max(30, "Máximo 30 caracteres")
    .required("El texto del botón es requerido"),
  startDate: Yup.string()
    .required("La fecha de inicio es requerida")
    .test(
      "is-today-or-future",
      "La fecha de inicio no puede ser anterior a hoy",
      (value) => {
        if (!value) return true;
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const [year, month, day] = value.split("-").map(Number);
        const inputDate = new Date(year, month - 1, day);
        return inputDate >= today;
      },
    ),
  endDate: Yup.string()
    .required("La fecha de fin es requerida")
    .test(
      "endDate-after-startDate",
      "La fecha de fin debe ser posterior a la fecha de inicio",
      function (value) {
        const { startDate } = this.parent;
        if (!value || !startDate) return true;
        return new Date(value) >= new Date(startDate);
      },
    ),
});

export const CreateAdModal = ({
  open,
  onClose,
  onCreateAd,
  submitButtonText = "Publicar Anuncio",
  initialData,
  isEditing = false,
  readOnly = false,
}: Props) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [imagePreview, setImagePreview] = useState<string | null>(initialData?.imageUrl || null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [cropperOpen, setCropperOpen] = useState(false);
  const [cropperSrc, setCropperSrc] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const formik = useFormik({
    enableReinitialize: true,
    initialValues: {
      label: initialData?.label || "",
      discount: initialData?.discount || "",
      description: initialData?.description || "",
      buttonText: initialData?.buttonText || "",
      imageUrl: initialData?.imageUrl || "",
      startDate: initialData?.startDate || "",
      endDate: initialData?.endDate || "",
    },
    validationSchema,
    onSubmit: async (values) => {
      setIsSubmitting(true);
      setError("");
      try {
        // Prioridad: base64 subido > URL pegada
        const imageUrl = imageBase64 || values.imageUrl?.trim() || undefined;

        // --- LÓGICA DE TIEMPO EXACTO ---
        const now = new Date();

        const combineDateWithCurrentTime = (dateString: string) => {
          const [year, month, day] = dateString.split("-").map(Number);
          const date = new Date(year, month - 1, day);
          date.setHours(now.getHours(), now.getMinutes(), now.getSeconds());
          return date.toISOString();
        };

        const finalStartDate = combineDateWithCurrentTime(values.startDate);
        const finalEndDate = combineDateWithCurrentTime(values.endDate);

        await onCreateAd({
          label: values.label,
          discount: values.discount,
          description: values.description,
          buttonText: values.buttonText,
          imageUrl,
          startDate: finalStartDate,
          endDate: finalEndDate,
        });

        formik.resetForm();
        setImagePreview(null);
        setImageBase64(null);
        onClose();
      } catch (err: any) {
        setError(
          isPayloadTooLargeError(err)
            ? IMAGES_TOO_HEAVY_MESSAGE
            : getUserFriendlyMessage(err, { fallback: "No fue posible crear el anuncio.", allowBackendMessage: true }),
        );
      } finally {
        setIsSubmitting(false);
      }
    },
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Por favor selecciona un archivo de imagen");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("La imagen debe ser menor a 5MB");
      return;
    }
    compressImageToDataUrl(file, 1600)
      .then((result) => {
        setCropperSrc(result);
        setCropperOpen(true);
      })
      .catch(() => setError("No se pudo procesar la imagen"));
  };

  const handleCropComplete = (croppedBase64: string) => {
    setImageBase64(croppedBase64);
    setImagePreview(croppedBase64);
    // Limpiar el campo URL si se sube archivo
    formik.setFieldValue("imageUrl", "");
    setCropperOpen(false);
    setCropperSrc(null);
  };

  const handleClose = () => {
    formik.resetForm();
    setError("");
    setImagePreview(initialData?.imageUrl || null);
    setImageBase64(null);
    onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      maxWidth="md"
      fullWidth
      slotProps={{
        paper: {
          sx: { borderRadius: 3 },
        },
      }}
    >
      <DialogTitle
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          pb: 1,
        }}
      >
        <Box>
          <Typography variant="h6" fontWeight={700}>
            {isEditing ? "Editar Anuncio Promocional" : "Crear Anuncio Promocional"}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {isEditing ? "Modifica la información de tu anuncio" : "Completa la información de tu anuncio"}
          </Typography>
        </Box>
        <IconButton onClick={handleClose} size="small">
          <Close />
        </IconButton>
      </DialogTitle>

      <form onSubmit={formik.handleSubmit}>
        <DialogContent sx={{ py: 3 }}>
          {readOnly && (
            <Alert severity="info" sx={{ mb: 3 }}>
              Este anuncio no se puede editar porque su estado actual no lo permite.
            </Alert>
          )}
          {error && (
            <Alert severity="error" sx={{ mb: 3 }}>
              {error}
            </Alert>
          )}

          <fieldset disabled={readOnly} style={{ border: "none", padding: 0, margin: 0 }}>
          {/* Label */}
          <TextField
            fullWidth
            label="Label del anuncio"
            name="label"
            placeholder="Ej: PRIMERA CITA"
            value={formik.values.label}
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
            error={formik.touched.label && Boolean(formik.errors.label)}
            helperText={
              (formik.touched.label && formik.errors.label) ||
              `${formik.values.label.length}/30 caracteres`
            }
            inputProps={{ maxLength: 30 }}
            required
            sx={{ mb: 3 }}
          />

          {/* Descuento */}
          <TextField
            fullWidth
            label="Descuento (%)"
            name="discount"
            type="number"
            inputProps={{ min: 1, max: 100 }}
            placeholder="Ej: 20"
            value={formik.values.discount}
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
            error={formik.touched.discount && Boolean(formik.errors.discount)}
            helperText={
              (formik.touched.discount && formik.errors.discount) ||
              "Ingresa solo el número del porcentaje (1-100)"
            }
            required
            sx={{ mb: 3 }}
          />

          {/* Descripción */}
          <TextField
            fullWidth
            multiline
            rows={3}
            label="Descripción breve"
            name="description"
            placeholder="Ej: En tu primera consulta general con profesionales verificados."
            value={formik.values.description}
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
            error={
              formik.touched.description && Boolean(formik.errors.description)
            }
            helperText={
              (formik.touched.description && formik.errors.description) ||
              `${formik.values.description.length}/200 caracteres`
            }
            inputProps={{ maxLength: 200 }}
            required
            sx={{ mb: 3 }}
          />

          {/* Texto del botón */}
          <TextField
            fullWidth
            label="Texto del botón"
            name="buttonText"
            placeholder="Ej: Canjear Ahora"
            value={formik.values.buttonText}
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
            error={
              formik.touched.buttonText && Boolean(formik.errors.buttonText)
            }
            helperText={
              (formik.touched.buttonText && formik.errors.buttonText) ||
              `${formik.values.buttonText.length}/30 caracteres`
            }
            inputProps={{ maxLength: 30 }}
            required
            sx={{ mb: 3 }}
          />

          {/* Imagen del anuncio */}
          <Box sx={{ mb: 3 }}>
            <Typography variant="subtitle2" fontWeight={600} mb={1}>
              Imagen del anuncio (opcional)
            </Typography>

            <Box
              sx={{
                display: "flex",
                alignItems: "flex-start",
                gap: 1,
                bgcolor: "#eff6ff",
                border: "1px solid #bfdbfe",
                borderRadius: 2,
                p: 1.5,
                mb: 1.5,
              }}
            >
              <Straighten sx={{ fontSize: 18, color: "#1d4ed8", mt: 0.2 }} />
              <Box>
                <Typography variant="caption" fontWeight={700} color="#1d4ed8" display="block">
                  Tamaño recomendado
                </Typography>
                <Typography variant="caption" color="#1e40af" display="block">
                  800 × 400 px — Proporción 2:1 (igual que las imágenes de vista previa del perfil)
                </Typography>
                <Typography variant="caption" color="#1e40af">
                  Podrás ajustar el encuadre al subir la imagen.
                </Typography>
              </Box>
            </Box>

            <input
              type="file"
              accept="image/*"
              ref={fileInputRef}
              style={{ display: "none" }}
              onChange={handleFileChange}
              disabled={readOnly}
            />
            {/* Zona de subida */}
            <Box
              onClick={() => !readOnly && fileInputRef.current?.click()}
              sx={{
                border: "2px dashed",
                borderColor: imagePreview ? "success.main" : "grey.300",
                borderRadius: 2,
                p: 2,
                textAlign: "center",
                cursor: readOnly ? "default" : "pointer",
                bgcolor: imagePreview ? "success.50" : "grey.50",
                "&:hover": readOnly ? {} : { borderColor: "primary.main", bgcolor: "primary.50" },
                mb: 1,
              }}
            >
              {imagePreview ? (
                <Stack alignItems="center" spacing={1}>
                  <Box
                    sx={{
                      width: "100%",
                      maxWidth: 320,
                      aspectRatio: `${AD_IMAGE_ASPECT_RATIO} / 1`,
                      borderRadius: 1,
                      overflow: "hidden",
                    }}
                  >
                    <Box
                      component="img"
                      src={imagePreview}
                      alt="Preview"
                      sx={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                    />
                  </Box>
                  <Stack direction="row" alignItems="center" spacing={0.5} color="success.main">
                    <CheckCircle fontSize="small" />
                    <Typography variant="caption" fontWeight={600}>
                      Imagen lista — así se verá en el banner
                    </Typography>
                  </Stack>
                  {imageBase64 && !readOnly && (
                    <Button
                      size="small"
                      onClick={(e) => {
                        e.stopPropagation();
                        setCropperSrc(imageBase64);
                        setCropperOpen(true);
                      }}
                      sx={{ textTransform: "none" }}
                    >
                      Reajustar encuadre
                    </Button>
                  )}
                </Stack>
              ) : (
                <Stack alignItems="center" spacing={0.5}>
                  <CloudUpload sx={{ fontSize: 32, color: "grey.400" }} />
                  <Typography variant="body2" color="text.secondary">
                    Click para subir imagen
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    JPG, PNG. Máx. 5MB. Podrás recortarla antes de aplicarla.
                  </Typography>
                </Stack>
              )}
            </Box>
            {/* O pegar URL */}
            <TextField
              fullWidth
              size="small"
              label="O pega una URL de imagen"
              name="imageUrl"
              placeholder="https://ejemplo.com/imagen.jpg"
              value={formik.values.imageUrl}
              onChange={(e) => {
                formik.handleChange(e);
                if (e.target.value) {
                  setImageBase64(null);
                  setImagePreview(e.target.value);
                } else {
                  setImagePreview(null);
                }
              }}
              disabled={!!imageBase64 || readOnly}
              helperText={imageBase64 ? "Usando imagen subida (borra la imagen para usar URL)" : ""}
            />
          </Box>

          {/* Fechas */}
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" },
              gap: 3,
            }}
          >
            <TextField
              fullWidth
              type="date"
              label="Fecha de inicio"
              name="startDate"
              value={formik.values.startDate}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              error={
                formik.touched.startDate && Boolean(formik.errors.startDate)
              }
              helperText={formik.touched.startDate && formik.errors.startDate}
              required
              slotProps={{ inputLabel: { shrink: true } }}
            />
            <TextField
              fullWidth
              type="date"
              label="Fecha de fin"
              name="endDate"
              value={formik.values.endDate}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              error={formik.touched.endDate && Boolean(formik.errors.endDate)}
              helperText={formik.touched.endDate && formik.errors.endDate}
              required
              slotProps={{
                inputLabel: { shrink: true },
                htmlInput: { min: formik.values.startDate || undefined },
              }}
            />
          </Box>
          </fieldset>
        </DialogContent>

        <DialogActions sx={{ p: 3, justifyContent: "flex-end", gap: 2 }}>
          <Button
            variant="outlined"
            onClick={handleClose}
            disabled={isSubmitting}
            sx={{
              px: 3,
              borderRadius: 2,
              textTransform: "none",
              fontWeight: 600,
            }}
          >
            {readOnly ? "Cerrar" : "Cancelar"}
          </Button>
          {!readOnly && (
            <Button
              type="submit"
              variant="contained"
              disabled={isSubmitting}
              sx={{
                px: 4,
                borderRadius: 2,
                textTransform: "none",
                fontWeight: 600,
                bgcolor: "#14b8a6",
                "&:hover": {
                  bgcolor: "#0d9488",
                },
              }}
            >
              {isSubmitting ? "Enviando..." : submitButtonText}
            </Button>
          )}
        </DialogActions>
      </form>

      <ImageCropperModal
        open={cropperOpen}
        onClose={() => setCropperOpen(false)}
        imageSrc={cropperSrc}
        aspectRatio={AD_IMAGE_ASPECT_RATIO}
        onCrop={handleCropComplete}
        title="Ajustar Imagen del Anuncio"
        recommendationText="Encuadra la imagen. Se mostrará en formato horizontal (2:1) en el banner de la app."
      />
    </Dialog>
  );
};

import {
  Box,
  Typography,
  Card,
  CardContent,
  TextField,
  Button,
  Stack,
  Paper,
  Avatar,
  Chip,
} from "@mui/material";
import { Send, Message as MessageIcon, Person } from "@mui/icons-material";
import { useState, useEffect, useRef } from "react";
import { useReceptionMessages } from "../../association/hooks/useReceptionMessages";
import { useClinicAssociatedDoctor } from "../../association/hooks/useClinicAssociatedDoctor";
import { useFeedbackStore } from "../../../app/store/feedback.store";
import { getUserFriendlyMessage, logApiError } from "../../../shared/lib/api-error";
import { ensureArray } from "../../association/api/clinic-associated-list.utils";
import type { ReceptionMessage } from "../../association/types/ClinicAssociatedDoctor.entity";

export const ClinicReceptionMessages = () => {
  const feedback = useFeedbackStore();
  const { clinicInfo } = useClinicAssociatedDoctor({ fetchProfile: false });
  const [messageText, setMessageText] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { messages, loading, sending, sendMessage, markAsRead } = useReceptionMessages(
    clinicInfo?.id || ""
  );
  const safeMessages = ensureArray<ReceptionMessage>(messages);

  useEffect(() => {
    // Scroll al final cuando hay nuevos mensajes
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [safeMessages]);

  useEffect(() => {
    // Marcar mensajes no leídos como leídos cuando se cargan
    const unreadIds = safeMessages
      .filter((msg) => !msg.isRead && msg.from === "reception")
      .map((msg) => msg.id);
    if (unreadIds.length > 0) {
      markAsRead(unreadIds);
    }
  }, [safeMessages, markAsRead]);

  const handleSend = async () => {
    if (!messageText.trim()) return;
    try {
      await sendMessage(messageText.trim());
      setMessageText("");
      feedback.showFeedback('success', 'Operación completada', 'La información se guardó correctamente.');
    } catch (error) {
      logApiError('doctor-reception-messages', error);
      feedback.showFeedback('error', 'Error', getUserFriendlyMessage(error, { allowBackendMessage: true }));
    }
  };

  const formatTime = (timestamp: string) => {
    try {
      const date = new Date(timestamp);
      return date.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" });
    } catch {
      return timestamp;
    }
  };

  const formatDate = (timestamp: string) => {
    try {
      const date = new Date(timestamp);
      return date.toLocaleDateString("es-ES", { day: "2-digit", month: "2-digit", year: "numeric" });
    } catch {
      return timestamp;
    }
  };

  if (!clinicInfo) {
    return (
      <Box>
        <Typography>Cargando información de la clínica...</Typography>
      </Box>
    );
  }

  return (
    <Box>
      <Typography variant="h5" sx={{ fontWeight: 700, mb: 3 }}>
        Comunicación con Recepción
      </Typography>

      <Card>
        <CardContent>
          <Typography variant="subtitle1" sx={{ mb: 2, fontWeight: 600 }}>
            {clinicInfo.name}
          </Typography>

          {/* Área de mensajes */}
          <Paper
            sx={{
              height: 400,
              overflowY: "auto",
              p: 2,
              mb: 2,
              bgcolor: "grey.50",
            }}
          >
            {loading ? (
              <Typography>Cargando mensajes...</Typography>
            ) : safeMessages.length === 0 ? (
              <Typography variant="body2" color="text.secondary" textAlign="center" py={3}>
                No hay mensajes aún. Inicia una conversación con la recepción.
              </Typography>
            ) : (
              <Stack spacing={2}>
                {safeMessages.map((message, index) => {
                  const isDoctor = message.from === "doctor";
                  const showDate =
                    index === 0 ||
                    formatDate(safeMessages[index - 1].timestamp) !== formatDate(message.timestamp);

                  return (
                    <Box key={message.id}>
                      {showDate && (
                        <Box sx={{ textAlign: "center", my: 2 }}>
                          <Chip
                            label={formatDate(message.timestamp)}
                            size="small"
                            variant="outlined"
                          />
                        </Box>
                      )}
                      <Box
                        sx={{
                          display: "flex",
                          justifyContent: isDoctor ? "flex-end" : "flex-start",
                          mb: 1,
                        }}
                      >
                        <Box
                          sx={{
                            maxWidth: "70%",
                            display: "flex",
                            gap: 1,
                            flexDirection: isDoctor ? "row-reverse" : "row",
                          }}
                        >
                          <Avatar
                            sx={{
                              bgcolor: isDoctor ? "primary.main" : "secondary.main",
                              width: 32,
                              height: 32,
                            }}
                          >
                            {isDoctor ? <Person /> : <MessageIcon />}
                          </Avatar>
                          <Box
                            sx={{
                              bgcolor: isDoctor ? "primary.main" : "grey.200",
                              color: isDoctor ? "white" : "text.primary",
                              p: 1.5,
                              borderRadius: 2,
                              position: "relative",
                            }}
                          >
                            <Typography variant="caption" sx={{ display: "block", mb: 0.5, opacity: 0.8 }}>
                              {message.senderName || (isDoctor ? "Tú" : "Recepción")}
                            </Typography>
                            <Typography variant="body2">{message.message}</Typography>
                            <Typography
                              variant="caption"
                              sx={{
                                display: "block",
                                mt: 0.5,
                                opacity: 0.7,
                                fontSize: "0.7rem",
                              }}
                            >
                              {formatTime(message.timestamp)}
                            </Typography>
                            {!message.isRead && !isDoctor && (
                              <Chip
                                label="Nuevo"
                                size="small"
                                color="primary"
                                sx={{
                                  position: "absolute",
                                  top: -8,
                                  right: -8,
                                  height: 16,
                                  fontSize: "0.6rem",
                                }}
                              />
                            )}
                          </Box>
                        </Box>
                      </Box>
                    </Box>
                  );
                })}
                <div ref={messagesEndRef} />
              </Stack>
            )}
          </Paper>

          {/* Campo de envío */}
          <Box sx={{ display: "flex", gap: 1 }}>
            <TextField
              fullWidth
              multiline
              maxRows={3}
              placeholder="Escribe un mensaje a la recepción..."
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              onKeyPress={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              disabled={sending}
            />
            <Button
              variant="contained"
              startIcon={<Send />}
              onClick={handleSend}
              disabled={sending || !messageText.trim()}
              sx={{ backgroundColor: "#14b8a6", "&:hover": { backgroundColor: "#0d9488" } }}
            >
              Enviar
            </Button>
          </Box>
        </CardContent>
      </Card>
    </Box>
  );
};

import { useState, useEffect, useCallback } from "react";
import { useMutation } from "@tanstack/react-query";
import { useFeedbackStore } from "../../../../app/store/feedback.store";
import { getUserFriendlyMessage, logApiError } from "../../../../shared/lib/api-error";
import {
  getConsultationPricesAPI,
  createConsultationPriceAPI,
  updateConsultationPriceAPI,
  deleteConsultationPriceAPI,
} from "../../infrastructure/consultation-prices.api";
import type { ConsultationPrice, CreateConsultationPriceRequest, UpdateConsultationPriceRequest } from "../../domain/ConsultationPrice.entity";

export const useConsultationPrices = () => {
  const [consultationPrices, setConsultationPrices] = useState<ConsultationPrice[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const feedback = useFeedbackStore();

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await getConsultationPricesAPI({ page, limit });
      setConsultationPrices(result.data);
      setTotal(result.pagination.total);
    } catch (err: any) {
      setError(getUserFriendlyMessage(err, { fallback: "Error al cargar precios de consulta", allowBackendMessage: true }));
    } finally {
      setLoading(false);
    }
  }, [page, limit]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const createMutation = useMutation({
    mutationFn: createConsultationPriceAPI,
    onSuccess: () => {
      feedback.showFeedback('success', 'Operación completada', 'La información se guardó correctamente.');
      loadData();
    },
    onError: (error) => {
      logApiError('doctor-consultation-prices', error);
      feedback.showFeedback('error', 'Error', getUserFriendlyMessage(error, { allowBackendMessage: true }));
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateConsultationPriceRequest }) =>
      updateConsultationPriceAPI(id, data),
    onSuccess: () => {
      feedback.showFeedback('success', 'Cambios guardados', 'La información fue actualizada correctamente.');
      loadData();
    },
    onError: (error) => {
      logApiError('doctor-consultation-prices', error);
      feedback.showFeedback('error', 'Error', getUserFriendlyMessage(error, { allowBackendMessage: true }));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteConsultationPriceAPI,
    onSuccess: () => {
      feedback.showFeedback('success', 'Registro eliminado', 'La acción se completó correctamente.');
      loadData();
    },
    onError: (error) => {
      logApiError('doctor-consultation-prices', error);
      feedback.showFeedback('error', 'Error', getUserFriendlyMessage(error, { allowBackendMessage: true }));
    },
  });

  return {
    consultationPrices,
    loading,
    error,
    total,
    page,
    setPage,
    limit,
    setLimit,
    refetch: loadData,
    createConsultationPrice: createMutation.mutateAsync,
    updateConsultationPrice: updateMutation.mutateAsync,
    deleteConsultationPrice: deleteMutation.mutateAsync,
    isCreating: createMutation.isPending,
    isUpdating: updateMutation.isPending,
    isDeleting: deleteMutation.isPending,
  };
};

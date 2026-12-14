import { useState, useEffect, useCallback } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "../../../../app/store/auth.store";
import { useFeedbackStore } from "../../../../app/store/feedback.store";
import { getUserFriendlyMessage, logApiError } from "../../../../shared/lib/api-error";
import { IMAGES_TOO_HEAVY_MESSAGE, isPayloadTooLargeError } from "../../../../shared/utils/image-compress";
import { getPharmacyBranchesUseCase } from "../../application/get-pharmacy-branches.usecase";
import type { PharmacyBranch } from "../../domain/pharmacy-branch.entity";
import {
  createPharmacyBranchAPI,
  deletePharmacyBranchAPI,
  updatePharmacyBranchAPI,
} from "../../infrastructure/pharmacy.api";

const branchErrorMessage = (err: unknown): string =>
  isPayloadTooLargeError(err)
    ? IMAGES_TOO_HEAVY_MESSAGE
    : getUserFriendlyMessage(err, { allowBackendMessage: true });

export const usePharmacyBranches = () => {
  const { user } = useAuthStore();
  const [branches, setBranches] = useState<PharmacyBranch[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const loadData = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);
    try {
      const result = await getPharmacyBranchesUseCase({ page, limit });
      setBranches(result.data);
      setTotal(result.pagination.total);
    } catch (error) {
      console.error("Error cargando sucursales:", error);
    } finally {
      setLoading(false);
    }
  }, [user?.id, page, limit]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  return { branches, loading, total, page, setPage, limit, setLimit, refetch: loadData };
};

/**
 * Hook: Crear sucursal con optimistic update
 */
export const useCreatePharmacyBranch = () => {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const feedback = useFeedbackStore();

  return useMutation<PharmacyBranch, Error, Omit<PharmacyBranch, "id">>({
    mutationFn: createPharmacyBranchAPI,
    onMutate: async (newBranch) => {
      // Cancelar queries en curso
      await queryClient.cancelQueries({ queryKey: ['pharmacies', 'branches', user?.id] });
      
      // Snapshot del valor anterior
      const previousBranches = queryClient.getQueryData<PharmacyBranch[]>(['pharmacies', 'branches', user?.id]);
      
      // Optimistic update
      const optimisticBranch: PharmacyBranch = {
        ...newBranch,
        id: `temp-${Date.now()}`, // ID temporal
      };
      queryClient.setQueryData<PharmacyBranch[]>(
        ['pharmacies', 'branches', user?.id],
        (old = []) => [...old, optimisticBranch]
      );
      
      return { previousBranches };
    },
    onError: (err, _newBranch, context) => {
      // Rollback en caso de error
      if (context?.previousBranches) {
        queryClient.setQueryData(['pharmacies', 'branches', user?.id], context.previousBranches);
      }
      logApiError("pharmacy-branches", err);
      feedback.showFeedback('error', 'Error', branchErrorMessage(err));
    },
    onSuccess: () => {
      // Invalidar para refrescar con datos reales
      queryClient.invalidateQueries({ queryKey: ['pharmacies', 'branches', user?.id] });
      feedback.showFeedback('success', 'Operación completada', 'La información se guardó correctamente.');
    },
  });
};

/**
 * Hook: Actualizar sucursal con optimistic update
 */
export const useUpdatePharmacyBranch = () => {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const feedback = useFeedbackStore();

  return useMutation<PharmacyBranch, Error, PharmacyBranch>({
    mutationFn: (branch) => updatePharmacyBranchAPI(branch.id, branch),
    onMutate: async (updatedBranch) => {
      await queryClient.cancelQueries({ queryKey: ['pharmacies', 'branches', user?.id] });
      
      const previousBranches = queryClient.getQueryData<PharmacyBranch[]>(['pharmacies', 'branches', user?.id]);
      
      // Optimistic update
      queryClient.setQueryData<PharmacyBranch[]>(
        ['pharmacies', 'branches', user?.id],
        (old = []) => old.map((b) => (b.id === updatedBranch.id ? updatedBranch : b))
      );
      
      return { previousBranches };
    },
    onError: (err, _updatedBranch, context) => {
      if (context?.previousBranches) {
        queryClient.setQueryData(['pharmacies', 'branches', user?.id], context.previousBranches);
      }
      logApiError("pharmacy-branches", err);
      feedback.showFeedback('error', 'Error', branchErrorMessage(err));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pharmacies', 'branches', user?.id] });
      feedback.showFeedback('success', 'Cambios guardados', 'La información fue actualizada correctamente.');
    },
  });
};

/**
 * Hook: Eliminar sucursal con optimistic update
 */
export const useDeletePharmacyBranch = () => {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const feedback = useFeedbackStore();

  return useMutation<void, Error, string>({
    mutationFn: deletePharmacyBranchAPI,
    onMutate: async (branchId) => {
      await queryClient.cancelQueries({ queryKey: ['pharmacies', 'branches', user?.id] });
      
      const previousBranches = queryClient.getQueryData<PharmacyBranch[]>(['pharmacies', 'branches', user?.id]);
      
      // Optimistic update
      queryClient.setQueryData<PharmacyBranch[]>(
        ['pharmacies', 'branches', user?.id],
        (old = []) => old.filter((b) => b.id !== branchId)
      );
      
      return { previousBranches };
    },
    onError: (err, _branchId, context) => {
      if (context?.previousBranches) {
        queryClient.setQueryData(['pharmacies', 'branches', user?.id], context.previousBranches);
      }
      logApiError("pharmacy-branches", err);
      feedback.showFeedback('error', 'Error', branchErrorMessage(err));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pharmacies', 'branches', user?.id] });
      feedback.showFeedback('success', 'Registro eliminado', 'La acción se completó correctamente.');
    },
  });
};

import type { PaginationMeta } from "../../../shared/types/pagination";
import type { PharmacyReview } from "../domain/pharmacy-review.entity";
import { getPharmacyReviewsAPI } from "../infrastructure/pharmacy.api";

export interface PharmacyReviewsResult {
  reviews: PharmacyReview[];
  averageRating: number;
  totalReviews: number;
  pagination: PaginationMeta;
}

const normalize = (r: any): PharmacyReview => ({
  id: r.id,
  rating: r.rating ?? 0,
  comment: r.comment ?? "",
  userName: r.userName ?? r.patient?.fullName ?? r.patient?.full_name ?? r.patientName ?? "Cliente",
  date: r.date ?? r.createdAt ?? new Date().toISOString(),
});

export const getPharmacyReviewsUseCase = async (
  params?: { page?: number; limit?: number }
): Promise<PharmacyReviewsResult> => {
  const result = await getPharmacyReviewsAPI(params);
  return {
    reviews: result.reviews.map(normalize),
    averageRating: result.averageRating,
    totalReviews: result.totalReviews,
    pagination: result.pagination,
  };
};
import type { Unit } from "@lib/types";

export interface SupplyPlanSummary {
  id: string;
  supplierId: string;
  supplierName: string;
  planNumber: string;
  plannedAt: string;
  status: string;
  createdAt: string;
  itemsCount: number;
}

export interface SupplyPlansPage {
  items: SupplyPlanSummary[];
  page: number;
  limit: number;
  total: number;
}

export interface SupplyPlanItem {
  ingredientId: string;
  ingredientName: string;
  unit: Unit;
  quantity: number;
}

export interface SupplyPlan {
  id: string;
  supplierId: string;
  supplierName: string;
  planNumber: string;
  plannedAt: string;
  status: string;
  comment: string | null;
  rejectionReason: string | null;
  deliveryId: string | null;
  createdAt: string;
  updatedAt: string;
  items: SupplyPlanItem[];
}

export interface CreateSupplyPlanPayload {
  plannedAt: string;
  comment?: string;
  items: { ingredientId: string; quantity: number }[];
}

export interface SupplierApiKey {
  id: string;
  name: string | null;
  createdAt: string;
  lastUsedAt: string | null;
}

export interface SupplierApiKeyCreated extends SupplierApiKey {
  apiKey: string;
}

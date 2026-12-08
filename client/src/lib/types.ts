export type UserRole = 'admin' | 'manager' | 'employee' | 'supplier'

export type UserStatus = 'active' | 'pending' | 'blocked'

export interface User {
  email: string;
  id: string;
  accountId?: string;
  orgId?: string | null;
  restaurantId?: string | null;
  restaurantName?: string | null;
  restaurants?: RestaurantSummary[];
  name: string;
  role: UserRole;
  status?: UserStatus;
  statusSource?: 'local' | 'registry';
  statusVersion?: number;
  telegramLinked?: boolean;
  telegramUsername?: string | null;
}

export interface RestaurantSummary {
  id: string;
  orgId: string;
  name: string;
  status: 'active' | 'suspended';
  role: UserRole;
}

export interface AccessBlock {
  code: 'ACCOUNT_DISABLED' | 'ORG_DISABLED';
  accountId: string;
  orgId?: string | null;
  reasonCode?: string | null;
  blockedAt?: string | null;
  statusVersion?: number;
  supportUrl?: string | null;
  deploymentMode?: string;
  checkedAt?: string;
}

export interface TelegramAuthData {
  id: number;
  first_name?: string;
  last_name?: string;
  username?: string;
  photo_url?: string;
  auth_date: number;
  hash: string;
}

export interface ApiErrorBody {
  error?: {
    code?: string;
    message?: string;
    details?: unknown;
  };
}

export type Unit = "g" | "pcs" | "ml"

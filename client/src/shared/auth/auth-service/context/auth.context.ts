import type { AccessBlock, RestaurantSummary, TelegramAuthData, User } from '@lib/types';
import { createContext } from 'react';

export interface SignupData {
  name: string;
  email: string;
  password: string;
  restaurantName: string;
}

interface AuthContext{
  user: User | null; 
  restaurants: RestaurantSummary[];
  loading: boolean; 
  isAuthenticated: boolean;
  block: AccessBlock | null;
  login: (email: string, password: string) => Promise<unknown>;
  signup: (data: SignupData) => Promise<void>;
  switchRestaurant: (restaurantId: string) => Promise<void>;
  loginTelegram: (data: TelegramAuthData) => Promise<void>;
  updateUser: (user: User) => void;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContext | null>(null);

AuthContext.displayName = 'AuthContext';

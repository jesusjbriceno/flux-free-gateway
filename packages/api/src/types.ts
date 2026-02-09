/**
 * Shared types for Aura Free Gateway
 */

export type Lang = 'ES' | 'EN' | 'IT' | 'FR' | 'PT' | 'DE';
export type Role = 'ROOT' | 'ADMIN' | 'APP';
export type Status = 'ACTIVE' | 'INACTIVE' | 'ERROR';

export interface AIModel {
  id: string;
  name: string;
  provider: string;
  status: Status;
  priority: number;
  providerKey?: string;
  config?: {
    baseURL?: string;
    [key: string]: any;
  };
  createdAt?: string | Date;
  updatedAt?: string | Date;
}

export interface Application {
  id: string;
  name: string;
  clientId: string;
  clientSecret?: string;
  status: Status;
  ownerId: string;
  createdAt?: string | Date;
  updatedAt?: string | Date;
}

export interface User {
  id: string;
  email: string;
  name?: string | null;
  role: Role;
  lang_preference: Lang;
  createdAt?: string | Date;
  updatedAt?: string | Date;
}

export interface StatsResponse {
  models: number;
  apps: number;
  users: number;
  requests24h: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

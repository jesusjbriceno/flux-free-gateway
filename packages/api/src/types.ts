/**
 * Shared types for Flux Gate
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
  provider_key?: string;
  config?: {
    baseURL?: string;
    [key: string]: any;
  };
  created_at?: string | Date;
  updated_at?: string | Date;
}

export interface Application {
  id: string;
  name: string;
  client_id: string;
  client_secret?: string;
  status: Status;
  created_at?: string | Date;
  updated_at?: string | Date;
}

export interface User {
  id: string;
  email: string;
  name?: string | null;
  role: Role;
  lang_preference: Lang;
  created_at?: string | Date;
  updated_at?: string | Date;
}

export interface StatsResponse {
  models: number;
  apps: number;
  users: number;
  requests_24h: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

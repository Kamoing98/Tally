export type ActionCategory = "TRANSPORT" | "FOOD" | "ENERGY" | "WASTE" | "SHOPPING";
export type ResourceCategory = "ARTICLES" | "VIDEOS" | "BOOKS" | "PODCASTS";

export interface User {
  id: string;
  email: string;
  name: string;
  avatar?: string | null;
}

export interface Action {
  id: string;
  title: string;
  category: ActionCategory;
  impactScore: number; // kg CO2e saved
  date: string; // ISO
  createdAt: string;
}

export interface ActionInput {
  title: string;
  category: ActionCategory;
  impactScore: number;
  date: string; // YYYY-MM-DD
}

export interface Resource {
  id: string;
  title: string;
  url: string;
  description: string;
  category: ResourceCategory;
  bookmarked: boolean;
}

export interface Paged<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export type WeekRow = { weekStart: string } & Record<ActionCategory, number>;

export interface Summary {
  totalImpact: number;
  actionCount: number;
  activeUsers: number;
  byCategory: { category: ActionCategory; total: number; count: number }[];
  byWeek: WeekRow[];
  topActions: { title: string; count: number; total: number }[];
}

export type Scope = "community" | "me";

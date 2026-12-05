import type { ActionCategory, ResourceCategory } from "./types";

export const APP_NAME = "Tally";

export const ACTION_CATEGORIES: { value: ActionCategory; label: string; color: string }[] = [
  { value: "TRANSPORT", label: "Transport", color: "#2F6BC4" },
  { value: "FOOD", label: "Food", color: "#D49A1F" },
  { value: "ENERGY", label: "Energy", color: "#7B5CC9" },
  { value: "WASTE", label: "Waste", color: "#3F9A68" },
  { value: "SHOPPING", label: "Shopping", color: "#C74B7D" },
];

export const RESOURCE_CATEGORIES: { value: ResourceCategory; label: string }[] = [
  { value: "ARTICLES", label: "Articles" },
  { value: "VIDEOS", label: "Videos" },
  { value: "BOOKS", label: "Books" },
  { value: "PODCASTS", label: "Podcasts" },
];

export const categoryMeta = (c: ActionCategory) =>
  ACTION_CATEGORIES.find((x) => x.value === c) ?? ACTION_CATEGORIES[0];

export const resourceLabel = (c: ResourceCategory) =>
  RESOURCE_CATEGORIES.find((x) => x.value === c)?.label ?? c;

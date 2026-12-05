export const ACTION_CATEGORIES = ["TRANSPORT", "FOOD", "ENERGY", "WASTE", "SHOPPING"] as const;
export const RESOURCE_CATEGORIES = ["ARTICLES", "VIDEOS", "BOOKS", "PODCASTS"] as const;
export type ActionCategory = (typeof ACTION_CATEGORIES)[number];
export type ResourceCategory = (typeof RESOURCE_CATEGORIES)[number];

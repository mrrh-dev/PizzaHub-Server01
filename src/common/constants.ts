export const MENU_CATEGORIES = [
  'Classic Pizzas',
  'Vegetarian Pizzas',
  'Meat Lovers',
  'Specialty / Gourmet Pizzas',
  'Sides & Appetizers',
  'Beverages & Desserts',
] as const;

export type MenuCategory = (typeof MENU_CATEGORIES)[number];

/** Featured placement only showcases whole pizzas. */
export const PIZZA_CATEGORIES: readonly MenuCategory[] = [
  'Classic Pizzas',
  'Vegetarian Pizzas',
  'Meat Lovers',
  'Specialty / Gourmet Pizzas',
];

export const ITEM_STATUSES = [
  'pending',
  'approved',
  'rejected',
  'inactive',
] as const;

export type ItemStatus = (typeof ITEM_STATUSES)[number];

export const USER_ROLES = ['customer', 'vendor', 'admin'] as const;

export type UserRole = (typeof USER_ROLES)[number];

export const ORDER_STATUSES = [
  'pending',
  'accepted',
  'rejected',
  'cancelled',
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const MENU_SORTS = ['newest', 'price_asc', 'price_desc'] as const;

export type MenuSort = (typeof MENU_SORTS)[number];

export const FREE_ITEM_LIMIT = 3;

const includes = <T extends string>(
  values: readonly T[],
  value: unknown,
): value is T =>
  typeof value === 'string' && (values as readonly string[]).includes(value);

export const isMenuCategory = (value: unknown): value is MenuCategory =>
  includes(MENU_CATEGORIES, value);

export const isItemStatus = (value: unknown): value is ItemStatus =>
  includes(ITEM_STATUSES, value);

export const isUserRole = (value: unknown): value is UserRole =>
  includes(USER_ROLES, value);

export const isMenuSort = (value: unknown): value is MenuSort =>
  includes(MENU_SORTS, value);

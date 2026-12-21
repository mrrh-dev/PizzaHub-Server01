import { Injectable } from '@nestjs/common';
import type { Filter, Sort } from 'mongodb';
import {
  isMenuCategory,
  isMenuSort,
  type MenuCategory,
  type MenuSort,
} from '../../common/constants.js';
import { ApiException } from '../../common/exceptions/api.exception.js';
import {
  escapeRegex,
  parseFloatValue,
  parseIntValue,
  queryString,
} from '../../common/utils/helpers.js';
import { parseObjectId } from '../../common/utils/validation.js';
import type { MenuItemWithVendor } from '../../database/documents/joined.document.js';
import type { UserDocument } from '../../database/documents/user.document.js';
import { MenuItemsRepository } from '../../database/repositories/menu-items.repository.js';
import type { MenuQueryDto } from './dto/menu-query.dto.js';

const MENU_SORT_OPTIONS: Record<MenuSort, Sort> = {
  newest: { createdAt: -1, _id: 1 },
  price_asc: { price: 1, _id: 1 },
  price_desc: { price: -1, _id: 1 },
};

export interface PaginatedMenu {
  items: MenuItemWithVendor[];
  total: number;
  page: number;
  pages: number;
}

@Injectable()
export class MenuService {
  constructor(private readonly menuItems: MenuItemsRepository) {}

  async getMenu(query: MenuQueryDto): Promise<PaginatedMenu> {
    const { category, sort = 'newest' } = query;
    if (category && !isMenuCategory(category)) {
      throw new ApiException(400, 'category: unknown category');
    }
    if (!isMenuSort(sort)) {
      throw new ApiException(400, 'sort: use newest, price_asc or price_desc');
    }
    const categoryFilter: MenuCategory | undefined = isMenuCategory(category)
      ? category
      : undefined;

    const page = Math.max(1, parseIntValue(query.page) || 1);
    const limit = Math.min(48, Math.max(1, parseIntValue(query.limit) || 12));
    const search = queryString(query.q).trim().slice(0, 80);
    const minPrice = parseFloatValue(query.minPrice);
    const maxPrice = parseFloatValue(query.maxPrice);

    const match: Filter<MenuItemWithVendor> = {};
    if (categoryFilter) match.category = categoryFilter;
    if (query.location) {
      match.location = {
        $regex: `^${escapeRegex(String(query.location))}$`,
        $options: 'i',
      };
    }
    if (!Number.isNaN(minPrice) || !Number.isNaN(maxPrice)) {
      const price: { $gte?: number; $lte?: number } = {};
      if (!Number.isNaN(minPrice)) price.$gte = minPrice;
      if (!Number.isNaN(maxPrice)) price.$lte = maxPrice;
      match.price = price;
    }
    if (search) {
      const rx = { $regex: escapeRegex(search), $options: 'i' };
      match.$or = [
        { itemName: rx },
        { description: rx },
        { location: rx },
        { 'vendor.name': rx },
        { 'vendor.businessName': rx },
      ];
    }

    const { items, total } = await this.menuItems.findPublicMenu({
      match,
      sort: MENU_SORT_OPTIONS[sort],
      skip: (page - 1) * limit,
      limit,
    });

    return {
      items,
      total,
      page,
      pages: Math.max(1, Math.ceil(total / limit)),
    };
  }

  getFeatured(): Promise<MenuItemWithVendor[]> {
    return this.menuItems.findFeatured();
  }

  getLocations(): Promise<string[]> {
    return this.menuItems.findLocations();
  }

  getStats(): Promise<{ items: number; restaurants: number }> {
    return this.menuItems.getPublicStats();
  }

  /**
   * Item details is a private page. Unpublished items are visible only to
   * their vendor and admins.
   */
  async getById(id: string, user: UserDocument): Promise<MenuItemWithVendor> {
    const item = await this.menuItems.findByIdWithVendor(parseObjectId(id));
    const isOwner = !!item && String(item.vendorId) === String(user._id);
    const isPublic =
      !!item && item.status === 'approved' && !item.vendor.isBlocked;

    if (!item || !(isPublic || isOwner || user.role === 'admin')) {
      throw new ApiException(404, 'This menu item does not exist');
    }
    return item;
  }
}

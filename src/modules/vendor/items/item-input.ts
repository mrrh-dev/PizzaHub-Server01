import {
  isMenuCategory,
  type MenuCategory,
} from '../../../common/constants.js';
import { ApiException } from '../../../common/exceptions/api.exception.js';
import { imageUrl, text } from '../../../common/utils/validation.js';
import type { VendorItemDto } from './dto/vendor-item.dto.js';

export interface CleanItemInput {
  itemName: string;
  category: MenuCategory;
  description: string;
  price: number;
  location: string;
  images: string[];
}

/** Checks a menu item body and returns only the fields a vendor may set. */
export const cleanItem = (body: VendorItemDto | undefined): CleanItemInput => {
  const b = body ?? {};

  const category = b.category;
  if (!isMenuCategory(category)) {
    throw new ApiException(
      400,
      'category: choose one of the listed categories',
    );
  }

  const price = Number(b.price);
  if (!(price > 0 && price <= 1000)) {
    throw new ApiException(400, 'price: must be above 0 and at most 1000');
  }

  const images = b.images;
  if (!Array.isArray(images) || images.length < 1 || images.length > 5) {
    throw new ApiException(400, 'images: add between 1 and 5 images');
  }

  return {
    itemName: text(b.itemName, 2, 80, 'itemName'),
    category,
    description: text(b.description, 10, 1000, 'description'),
    price,
    location: text(b.location, 2, 80, 'location'),
    images: images.map(imageUrl),
  };
};

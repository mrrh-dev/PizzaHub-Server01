import { Injectable } from '@nestjs/common';
import { ApiException } from '../../common/exceptions/api.exception.js';
import { sum } from '../../common/utils/helpers.js';
import { parseObjectId, text } from '../../common/utils/validation.js';
import type { OrderWithRelations } from '../../database/documents/joined.document.js';
import type { OrderDocument } from '../../database/documents/order.document.js';
import type { UserDocument } from '../../database/documents/user.document.js';
import { MenuItemsRepository } from '../../database/repositories/menu-items.repository.js';
import { OrdersRepository } from '../../database/repositories/orders.repository.js';
import type { CreateOrderDto } from './dto/create-order.dto.js';

export interface CustomerOverview {
  total: number;
  pending: number;
  accepted: number;
  rejected: number;
  cancelled: number;
}

@Injectable()
export class OrdersService {
  constructor(
    private readonly menuItems: MenuItemsRepository,
    private readonly orders: OrdersRepository,
  ) {}

  async create(
    user: UserDocument,
    body: CreateOrderDto | undefined,
  ): Promise<{ id: OrderDocument['_id'] } & OrderDocument> {
    const { itemId, deliveryDate, deliveryAddress, message = '' } = body ?? {};
    const date = String(deliveryDate);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      throw new ApiException(400, 'deliveryDate: use a valid date');
    }
    if (date < new Date().toISOString().slice(0, 10)) {
      throw new ApiException(400, 'deliveryDate: cannot be in the past');
    }
    const address = text(deliveryAddress, 5, 250, 'deliveryAddress');
    const note = text(message, 0, 500, 'message');

    const item = await this.menuItems.findByIdWithVendor(parseObjectId(itemId));
    if (!item || item.status !== 'approved' || item.vendor.isBlocked) {
      throw new ApiException(404, 'This item is not available for ordering');
    }
    if (String(item.vendorId) === String(user._id)) {
      throw new ApiException(403, 'You cannot order your own item');
    }

    const duplicate = await this.orders.findOne({
      customerId: user._id,
      itemId: item._id,
      deliveryDate: date,
      status: { $in: ['pending', 'accepted'] },
    });
    if (duplicate) {
      throw new ApiException(
        409,
        'You already have an active order for this item on that date',
      );
    }

    const order = {
      itemId: item._id,
      vendorId: item.vendorId,
      customerId: user._id, // from the verified token, never from the request body
      deliveryDate: date,
      deliveryAddress: address,
      message: note,
      status: 'pending' as const,
      createdAt: new Date(),
    };
    const result = await this.orders.insert(order);

    // The original driver insert mutated `order` with `_id`, so the response
    // contains both `id` and `_id`.
    return { id: result.insertedId, ...order, _id: result.insertedId };
  }

  getMine(user: UserDocument): Promise<OrderWithRelations[]> {
    return this.orders.findForCustomer(user._id);
  }

  async cancel(user: UserDocument, id: string) {
    const orderId = parseObjectId(id);
    const query = { _id: orderId, customerId: user._id };
    const result = await this.orders.cancelPending(orderId, user._id);

    if (!result) {
      const existing = await this.orders.findOne(query);
      if (!existing) {
        throw new ApiException(404, 'Order not found');
      }
      throw new ApiException(
        409,
        `Only pending orders can be cancelled (this one is ${existing.status})`,
      );
    }
    return result;
  }

  async getCustomerOverview(user: UserDocument): Promise<CustomerOverview> {
    const byStatus = await this.orders.countByStatus({
      customerId: user._id,
    });
    return {
      total: sum(byStatus),
      pending: byStatus.pending ?? 0,
      accepted: byStatus.accepted ?? 0,
      rejected: byStatus.rejected ?? 0,
      cancelled: byStatus.cancelled ?? 0,
    };
  }
}

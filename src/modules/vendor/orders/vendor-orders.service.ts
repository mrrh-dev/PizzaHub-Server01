import { Injectable } from '@nestjs/common';
import { ApiException } from '../../../common/exceptions/api.exception.js';
import { parseObjectId } from '../../../common/utils/validation.js';
import type { OrderWithRelations } from '../../../database/documents/joined.document.js';
import type { UserDocument } from '../../../database/documents/user.document.js';
import { OrdersRepository } from '../../../database/repositories/orders.repository.js';
import type { UpdateOrderStatusDto } from './dto/update-order-status.dto.js';

@Injectable()
export class VendorOrdersService {
  constructor(private readonly orders: OrdersRepository) {}

  getOrders(user: UserDocument): Promise<OrderWithRelations[]> {
    return this.orders.findForVendor(user._id);
  }

  /** Accept or reject, once, and only while the order is pending. */
  async updateStatus(
    user: UserDocument,
    id: string,
    body: UpdateOrderStatusDto | undefined,
  ) {
    const { status } = body ?? {};
    if (status !== 'accepted' && status !== 'rejected') {
      throw new ApiException(400, 'status: must be accepted or rejected');
    }

    const orderId = parseObjectId(id);
    const query = { _id: orderId, vendorId: user._id };
    const result = await this.orders.updateStatusIfPending(
      orderId,
      user._id,
      status,
    );

    if (!result) {
      const existing = await this.orders.findOne(query);
      if (!existing) {
        throw new ApiException(404, 'Order not found');
      }
      throw new ApiException(409, `This order was already ${existing.status}`);
    }
    return result;
  }
}

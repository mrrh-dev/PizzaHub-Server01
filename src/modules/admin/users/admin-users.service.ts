import { Injectable } from '@nestjs/common';
import { isUserRole, type UserRole } from '../../../common/constants.js';
import { ApiException } from '../../../common/exceptions/api.exception.js';
import { queryString } from '../../../common/utils/helpers.js';
import { parseObjectId } from '../../../common/utils/validation.js';
import { MenuItemsRepository } from '../../../database/repositories/menu-items.repository.js';
import { OrdersRepository } from '../../../database/repositories/orders.repository.js';
import { UsersRepository } from '../../../database/repositories/users.repository.js';
import {
  userView,
  type AdminUserView,
} from '../../profile/profile.presenter.js';
import type { AdminUsersQueryDto } from './dto/admin-users-query.dto.js';
import type { BlockUserDto } from './dto/block-user.dto.js';

@Injectable()
export class AdminUsersService {
  constructor(
    private readonly users: UsersRepository,
    private readonly menuItems: MenuItemsRepository,
    private readonly orders: OrdersRepository,
  ) {}

  async list(query: AdminUsersQueryDto): Promise<AdminUserView[]> {
    const { role } = query;
    if (role && !isUserRole(role)) {
      throw new ApiException(400, 'role: unknown role');
    }
    const roleFilter: UserRole | undefined = isUserRole(role)
      ? role
      : undefined;
    const search = queryString(query.q).trim().slice(0, 80);
    const users = await this.users.findForAdmin(roleFilter, search);
    return users.map(userView);
  }

  async detail(id: string): Promise<
    AdminUserView & {
      itemCount: number;
      orderCount: number;
    }
  > {
    const userId = parseObjectId(id);
    const user = await this.users.findById(userId);
    if (!user) {
      throw new ApiException(404, 'User not found');
    }

    const [itemCount, orderCount] = await Promise.all([
      this.menuItems.countByVendor(userId),
      user.role === 'vendor'
        ? this.orders.countForVendor(userId)
        : this.orders.countForCustomer(userId),
    ]);

    return { ...userView(user), itemCount, orderCount };
  }

  async setBlocked(
    id: string,
    body: BlockUserDto | undefined,
  ): Promise<AdminUserView> {
    const { blocked } = body ?? {};
    if (typeof blocked !== 'boolean') {
      throw new ApiException(400, 'blocked: must be true or false');
    }

    const target = await this.users.findById(parseObjectId(id));
    if (!target) {
      throw new ApiException(404, 'User not found');
    }
    if (target.role === 'admin') {
      throw new ApiException(403, 'Admin accounts cannot be blocked');
    }

    await this.users.updateById(target._id, { isBlocked: blocked });
    return userView({ ...target, isBlocked: blocked });
  }
}

import { Injectable } from '@nestjs/common';
import type { Collection, Filter, ObjectId } from 'mongodb';
import type { UserRole } from '../../common/constants.js';
import { escapeRegex } from '../../common/utils/helpers.js';
import type { UserDocument } from '../documents/user.document.js';
import { MongoService } from '../mongodb.service.js';

@Injectable()
export class UsersRepository {
  private readonly collection: Collection<UserDocument>;

  constructor(mongo: MongoService) {
    this.collection = mongo.users;
  }

  findById(id: ObjectId) {
    return this.collection.findOne({ _id: id });
  }

  updateById(id: ObjectId, update: Partial<UserDocument>) {
    return this.collection.updateOne({ _id: id }, { $set: update });
  }

  /** Used when activating Premium: only vendor accounts are updated. */
  updateVendorById(id: ObjectId, update: Partial<UserDocument>) {
    return this.collection.updateOne(
      { _id: id, role: 'vendor' },
      { $set: update },
    );
  }

  countAll(): Promise<number> {
    return this.collection.countDocuments();
  }

  countByRole(role: UserRole): Promise<number> {
    return this.collection.countDocuments({ role });
  }

  findForAdmin(role: UserRole | undefined, search: string) {
    const filter: Filter<UserDocument> = {};
    if (role) filter.role = role;
    if (search) {
      const regex = { $regex: escapeRegex(search), $options: 'i' };
      filter.$or = [{ name: regex }, { email: regex }];
    }

    return this.collection
      .find(filter)
      .sort({ createdAt: -1 })
      .limit(200)
      .toArray();
  }
}

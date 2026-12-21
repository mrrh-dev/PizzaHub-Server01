import { Injectable } from '@nestjs/common';
import { ApiException } from '../../common/exceptions/api.exception.js';
import { imageUrl, text } from '../../common/utils/validation.js';
import type { UserDocument } from '../../database/documents/user.document.js';
import { UsersRepository } from '../../database/repositories/users.repository.js';
import type { UpdateProfileDto } from './dto/update-profile.dto.js';
import { profileView, type ProfileView } from './profile.presenter.js';

@Injectable()
export class ProfileService {
  constructor(private readonly users: UsersRepository) {}

  get(user: UserDocument): ProfileView {
    return profileView(user);
  }

  async update(
    user: UserDocument,
    body: UpdateProfileDto | undefined,
  ): Promise<ProfileView> {
    const { name, image, businessName, ...others } = body ?? {};
    if (Object.keys(others).length) {
      throw new ApiException(
        400,
        'Only name, image and businessName can be edited',
      );
    }

    const update: Partial<UserDocument> = {};
    if (name !== undefined) {
      update.name = text(name, 2, 60, 'name');
    }
    if (image !== undefined) {
      update.image = image === null ? null : imageUrl(image);
    }
    if (businessName !== undefined) {
      if (user.role !== 'vendor') {
        throw new ApiException(403, 'Only vendors can set a business name');
      }
      update.businessName = text(businessName, 2, 80, 'businessName');
    }

    await this.users.updateById(user._id, {
      ...update,
      updatedAt: new Date(),
    });

    const fresh = await this.users.findById(user._id);
    if (!fresh) {
      throw new Error('Account not found after update');
    }
    return profileView(fresh);
  }
}

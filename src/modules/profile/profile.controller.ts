import { Body, Controller, Get, Patch, UseGuards } from '@nestjs/common';
import type { UserDocument } from '../../database/documents/user.document.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { AuthGuard } from '../auth/guards/auth.guard.js';
import type { UpdateProfileDto } from './dto/update-profile.dto.js';
import { ProfileService } from './profile.service.js';

@Controller('api/me')
@UseGuards(AuthGuard)
export class ProfileController {
  constructor(private readonly profile: ProfileService) {}

  @Get()
  get(@CurrentUser() user: UserDocument) {
    return this.profile.get(user);
  }

  @Patch()
  update(
    @CurrentUser() user: UserDocument,
    @Body() body: UpdateProfileDto | undefined,
  ) {
    return this.profile.update(user, body);
  }
}

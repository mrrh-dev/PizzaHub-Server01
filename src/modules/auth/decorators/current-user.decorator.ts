import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { UserDocument } from '../../../database/documents/user.document.js';
import type { AuthenticatedRequest } from '../interfaces/authenticated-request.interface.js';

export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): UserDocument =>
    context.switchToHttp().getRequest<AuthenticatedRequest>().user,
);

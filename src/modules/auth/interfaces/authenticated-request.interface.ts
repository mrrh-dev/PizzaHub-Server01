import type { Request } from 'express';
import type { UserDocument } from '../../../database/documents/user.document.js';

export interface AuthenticatedRequest extends Request {
  user: UserDocument;
}

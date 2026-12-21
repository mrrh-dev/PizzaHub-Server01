/**
 * Only these three fields can be edited. Role, plan and isBlocked are rejected
 * at runtime by ProfileService.
 */
export class UpdateProfileDto {
  name?: string;
  image?: string | null;
  businessName?: string;
}

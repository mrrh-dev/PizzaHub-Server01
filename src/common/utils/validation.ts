import { ObjectId } from 'mongodb';
import { ApiException } from '../exceptions/api.exception.js';

/** Parses a 24 character hex id, throwing the original 400 error otherwise. */
export const parseObjectId = (value: unknown): ObjectId => {
  if (typeof value !== 'string' || !/^[a-f\d]{24}$/i.test(value)) {
    throw new ApiException(400, 'Invalid id');
  }
  return new ObjectId(value);
};

/** Trims a string and enforces the original length rules. */
export const text = (
  value: unknown,
  min: number,
  max: number,
  field: string,
): string => {
  const result = typeof value === 'string' ? value.trim() : '';
  if (result.length < min || result.length > max) {
    throw new ApiException(400, `${field}: must be ${min}-${max} characters`);
  }
  return result;
};

/** Only ImgBB hosted images are accepted. */
export const imageUrl = (value: unknown): string => {
  try {
    if (
      typeof value === 'string' &&
      new URL(value).hostname.endsWith('ibb.co')
    ) {
      return value;
    }
  } catch {
    // falls through to the error below
  }
  throw new ApiException(400, 'images: must be uploaded through ImgBB');
};

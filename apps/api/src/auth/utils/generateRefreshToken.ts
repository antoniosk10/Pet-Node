import { randomBytes } from 'node:crypto';

export const generateRefreshToken = () => randomBytes(32).toString('base64url');

import { randomBytes } from 'node:crypto';

export const generateSHA256Token = () => randomBytes(32).toString('base64url');

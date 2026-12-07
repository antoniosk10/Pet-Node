import { Injectable } from '@nestjs/common';
import { hash, verify } from 'argon2';

@Injectable()
export class AuthService {
  async hashPassword(password: string) {
    return await hash(password);
  }

  async verifyPassword(hash: string, password: string) {
    return await verify(hash, password);
  }
}

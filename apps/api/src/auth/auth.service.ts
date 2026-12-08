import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { hash, verify } from 'argon2';
import { CreateUserDto } from './dto/create-user.dto.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { JwtService } from '@nestjs/jwt';
import { Prisma } from '../../prisma/generated/client.js';
import { LoginUserDto } from './dto/login-user.dto.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async create(createUserDto: CreateUserDto) {
    const passwordHash = await hash(createUserDto.password);
    let user;

    try {
      user = await this.prisma.user.create({
        data: {
          name: createUserDto.name,
          passwordHash,
          email: createUserDto.email,
        },
        select: { name: true, email: true, id: true },
      });

      return { user, accessToken: this.jwtService.sign({ sub: user.id }) };
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Email already exists');
      }

      throw error;
    }
  }

  async login(loginUserDto: LoginUserDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: loginUserDto.email },
      select: { passwordHash: true, id: true },
    });

    if (user && (await verify(user.passwordHash, loginUserDto.password))) {
      return { accessToken: this.jwtService.sign({ sub: user.id }) };
    } else {
      throw new UnauthorizedException('Something went wrong');
    }
  }
}

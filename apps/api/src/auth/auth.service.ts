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
import { ConfigService } from '@nestjs/config';
import { hashToken } from './utils/hashToken.js';
import { RefreshTokenDto } from './dto/refresh-token.dto.js';
import ms, { StringValue } from 'ms';
import { generateSHA256Token } from '../../utils/generateSHA256Token.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
  ) {}

  private createAccessToken(userId: string) {
    return this.jwtService.sign({ sub: userId });
  }

  private async createRefreshToken(userId: string) {
    const refreshToken = generateSHA256Token();
    const tokenHash = hashToken(refreshToken);

    await this.prisma.refreshToken.create({
      data: {
        tokenHash,
        userId,
        expiresAt: new Date(
          Date.now() +
            ms(
              this.config.getOrThrow<string>('JWT_REFRESH_TTL') as StringValue,
            ),
        ),
      },
    });

    return refreshToken;
  }

  async register(createUserDto: CreateUserDto) {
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

      return {
        user,
        accessToken: this.jwtService.sign({ sub: user.id }),
        refreshToken: await this.createRefreshToken(user.id),
      };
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
      return {
        accessToken: this.createAccessToken(user.id),
        refreshToken: await this.createRefreshToken(user.id),
      };
    } else {
      throw new UnauthorizedException('Something went wrong');
    }
  }

  async refresh(refreshTokenDto: RefreshTokenDto) {
    const refreshTokenData = await this.prisma.refreshToken.findUnique({
      where: { tokenHash: hashToken(refreshTokenDto.refreshToken) },
    });

    if (
      refreshTokenData &&
      !refreshTokenData.revokedAt &&
      new Date(refreshTokenData.expiresAt).valueOf() > Date.now()
    ) {
      await this.prisma.refreshToken.update({
        where: { id: refreshTokenData.id },
        data: {
          revokedAt: new Date(),
        },
      });
      return {
        accessToken: this.createAccessToken(refreshTokenData.userId),
        refreshToken: await this.createRefreshToken(refreshTokenData.userId),
      };
    } else {
      throw new UnauthorizedException('Refresh token expired or revoked');
    }
  }

  async logout(refreshTokenDto: RefreshTokenDto) {
    const refreshTokenData = await this.prisma.refreshToken.findUnique({
      where: { tokenHash: hashToken(refreshTokenDto.refreshToken) },
    });

    if (refreshTokenData && !refreshTokenData.revokedAt) {
      await this.prisma.refreshToken.update({
        where: { id: refreshTokenData.id },
        data: {
          revokedAt: new Date(),
        },
      });
    } else {
      throw new UnauthorizedException('Refresh token revoked');
    }
  }

  async me(userId: string) {
    return this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, email: true },
    });
  }
}

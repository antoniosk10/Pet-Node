import {
  BadRequestException,
  CanActivate,
  ExecutionContext,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { REQUIRE_WORKSPACE_ROLE_KEY } from '../constants/constants.js';
import { WorkspaceRole } from '../../../prisma/generated/enums.js';
import { RequestWithUser } from '../../auth/guards/auth.guard.js';
import { PrismaService } from '../../prisma/prisma.service.js';

@Injectable()
export class WorkspaceRoleGuard implements CanActivate {
  constructor(
    private readonly prisma: PrismaService,
    private reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredRoles = this.reflector.get<WorkspaceRole[]>(
      REQUIRE_WORKSPACE_ROLE_KEY,
      context.getHandler(),
    );
    const request = context.switchToHttp().getRequest<RequestWithUser>();
    const workspaceId = request.params.id;
    const userId = request.user.id;

    if (typeof workspaceId !== 'string') {
      throw new BadRequestException();
    }

    try {
      const workspaceMember =
        await this.prisma.workspaceMember.findUniqueOrThrow({
          where: { userId_workspaceId: { userId, workspaceId } },
        });
      return (
        (requiredRoles.length > 0 &&
          requiredRoles.includes(workspaceMember.role)) ||
        requiredRoles.length === 0
      );
    } catch {
      throw new NotFoundException();
    }
  }
}

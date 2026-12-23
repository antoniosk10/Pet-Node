import {
  BadRequestException,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { RequestWithUser } from '../../auth/guards/auth.guard.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { WorkspaceRole } from '../../../prisma/generated/enums.js';
import { isMutateMethod } from '../../../utils/isMutateMethod.js';

@Injectable()
export class TaskRelationToUserGuard implements CanActivate {
  constructor(private prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const userId = context.switchToHttp().getRequest<RequestWithUser>().user.id;
    const taskId = context.switchToHttp().getRequest<RequestWithUser>()
      .params.id;

    if (typeof taskId !== 'string') {
      throw new BadRequestException();
    }

    const taskInWorkspace = await this.prisma.task.findUnique({
      where: { id: taskId },
      include: { project: true },
    });

    const userWorkspaces = await this.prisma.workspaceMember.findMany({
      where: { userId },
    });

    if (taskInWorkspace) {
      const userWorkspaceWithTask = userWorkspaces.find(
        (workspace) =>
          workspace.workspaceId === taskInWorkspace.project.workspaceId,
      );

      if (userWorkspaceWithTask) {
        if (
          userWorkspaceWithTask.role === WorkspaceRole.VIEWER &&
          isMutateMethod(
            context.switchToHttp().getRequest<RequestWithUser>().method,
          )
        ) {
          throw new ForbiddenException();
        } else {
          return true;
        }
      }
    }

    throw new NotFoundException();
  }
}

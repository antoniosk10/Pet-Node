import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateWorkspaceDto } from './dto/create-workspace.dto.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { WorkspaceRole } from '../../prisma/generated/enums.js';

@Injectable()
export class WorkspacesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(createWorkspaceDto: CreateWorkspaceDto, userId: string) {
    const workspace = await this.prisma.workspace.create({
      data: {
        name: createWorkspaceDto.name,
        workspaceMembers: {
          create: { userId, role: WorkspaceRole.OWNER },
        },
      },
    });

    return {
      id: workspace.id,
      name: workspace.name,
      role: WorkspaceRole.OWNER,
    };
  }

  async findUserWorkspaces(userId: string) {
    const userWorkspaces = await this.prisma.workspaceMember.findMany({
      where: { userId },
      include: { workspace: true },
    });

    return userWorkspaces.map((userWorkspace) => ({
      id: userWorkspace.workspaceId,
      name: userWorkspace.workspace.name,
      role: userWorkspace.role,
    }));
  }

  async findUserWorkspaceById(userId: string, workspaceId: string) {
    try {
      const userWorkspace = await this.prisma.workspaceMember.findUniqueOrThrow(
        {
          where: { userId_workspaceId: { workspaceId, userId } },
          include: { workspace: true },
        },
      );

      return {
        id: workspaceId,
        name: userWorkspace.workspace.name,
        role: userWorkspace.role,
      };
    } catch {
      throw new NotFoundException();
    }
  }

  async findWorkspaceMembers(userId: string, workspaceId: string) {
    const workspaceMembers = await this.prisma.workspaceMember.findMany({
      where: { workspaceId },
      include: { user: true },
    });

    const isUserMemberOfWorkspace = workspaceMembers.find(
      (workspaceMember) => workspaceMember.userId === userId,
    );

    if (isUserMemberOfWorkspace) {
      return workspaceMembers.map((workspaceMember) => ({
        id: workspaceMember.userId,
        name: workspaceMember.user.name,
        email: workspaceMember.user.email,
        role: workspaceMember.role,
      }));
    } else {
      throw new NotFoundException();
    }
  }
}

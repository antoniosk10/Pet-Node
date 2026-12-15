import { Injectable } from '@nestjs/common';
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
}

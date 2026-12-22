import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateWorkspaceDto } from './dto/create-workspace.dto.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { WorkspaceRole } from '../../prisma/generated/enums.js';
import { generateSHA256Token } from '../../utils/generateSHA256Token.js';

import { hashToken } from '../auth/utils/hashToken.js';
import { addDays } from '../../utils/addDays.js';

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
    const userWorkspace = await this.prisma.workspaceMember.findUniqueOrThrow({
      where: { userId_workspaceId: { workspaceId, userId } },
      include: { workspace: true },
    });

    return {
      id: workspaceId,
      name: userWorkspace.workspace.name,
      role: userWorkspace.role,
    };
  }

  async findWorkspaceMembers(workspaceId: string) {
    const workspaceMembers = await this.prisma.workspaceMember.findMany({
      where: { workspaceId },
      include: { user: true },
    });

    return workspaceMembers.map((workspaceMember) => ({
      id: workspaceMember.userId,
      name: workspaceMember.user.name,
      email: workspaceMember.user.email,
      role: workspaceMember.role,
    }));
  }

  async invite(workspaceId: string, userId: string, role: WorkspaceRole) {
    if (role === WorkspaceRole.OWNER) {
      throw new BadRequestException();
    }

    const token = generateSHA256Token();

    const newInvite = await this.prisma.workspaceInvite.create({
      data: {
        tokenHash: hashToken(token),
        role,
        expiresAt: addDays(7),
        workspaceId,
        createdById: userId,
      },
    });
    return { token, role, expiresAt: newInvite.expiresAt };
  }

  async acceptInvite(token: string, userId: string) {
    const tokenHash = hashToken(token);
    const workspaceInvite = await this.prisma.workspaceInvite.findUnique({
      where: { tokenHash },
    });

    if (
      !workspaceInvite ||
      workspaceInvite.acceptedAt ||
      workspaceInvite.expiresAt <= new Date()
    ) {
      throw new NotFoundException();
    }

    const workspaceMembers = await this.prisma.workspaceMember.findMany({
      where: { workspaceId: workspaceInvite.workspaceId },
      include: { user: true },
    });

    const userMember = workspaceMembers.find(
      (workspaceMember) => workspaceMember.userId === userId,
    );

    if (!userMember) {
      const workspaceMember = await this.prisma.$transaction(async (tx) => {
        const member = await tx.workspaceMember.create({
          data: {
            workspaceId: workspaceInvite.workspaceId,
            role: workspaceInvite.role,
            userId,
          },
        });

        await tx.workspaceInvite.update({
          where: { tokenHash },
          data: { acceptedAt: new Date() },
        });

        return member;
      });

      return {
        workspaceId: workspaceMember.workspaceId,
        role: workspaceMember.role,
      };
    } else {
      throw new ConflictException();
    }
  }
}

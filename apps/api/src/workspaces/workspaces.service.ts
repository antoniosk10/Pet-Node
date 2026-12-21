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
import { ForbiddenException } from '@nestjs/common/exceptions/forbidden.exception.js';
import { addDays } from '../utils/addDays.js';
import { hashToken } from '../auth/utils/hashToken.js';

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

  async invite(workspaceId: string, userId: string, role: WorkspaceRole) {
    if (role === WorkspaceRole.OWNER) {
      throw new BadRequestException();
    }

    const workspaceMembers = await this.prisma.workspaceMember.findMany({
      where: { workspaceId },
      include: { user: true },
    });

    const userMember = workspaceMembers.find(
      (workspaceMember) => workspaceMember.userId === userId,
    );

    if (userMember) {
      if (
        userMember.role === WorkspaceRole.OWNER ||
        userMember.role === WorkspaceRole.ADMIN
      ) {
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
      } else {
        throw new ForbiddenException();
      }
    } else {
      throw new NotFoundException();
    }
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

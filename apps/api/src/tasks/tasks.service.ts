import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateTaskDto } from './dto/create-task.dto.js';
import { UpdateTaskDto } from './dto/update-task.dto.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { TaskStatus, WorkspaceRole } from '../../prisma/generated/enums.js';
import { ProjectWithWorkspace } from '../../types/types.js';

@Injectable()
export class TasksService {
  constructor(private readonly prisma: PrismaService) {}

  async create(createTaskDto: CreateTaskDto, userId: string) {
    const project = await this.prisma.project.findUnique({
      where: { id: createTaskDto.projectId },
    });

    if (!project) {
      throw new NotFoundException('Project not found');
    }

    const userMemberWorkspace = await this.prisma.workspaceMember.findUnique({
      where: {
        userId_workspaceId: { userId, workspaceId: project.workspaceId },
      },
    });

    if (userMemberWorkspace) {
      if (userMemberWorkspace.role === WorkspaceRole.VIEWER) {
        throw new ForbiddenException();
      }
    } else {
      throw new NotFoundException();
    }

    if (createTaskDto.assigneeId) {
      const assignee = await this.prisma.user.findUnique({
        where: { id: createTaskDto.assigneeId },
      });
      if (!assignee) {
        throw new NotFoundException('Assignee not found');
      }
      const assigneeMemberWorkspace =
        await this.prisma.workspaceMember.findUnique({
          where: {
            userId_workspaceId: {
              userId: assignee.id,
              workspaceId: project.workspaceId,
            },
          },
        });

      if (!assigneeMemberWorkspace) {
        throw new NotFoundException();
      }
    }

    return this.prisma.task.create({
      data: {
        title: createTaskDto.title,
        projectId: createTaskDto.projectId,
        description: createTaskDto.description,
        status: createTaskDto.status ?? TaskStatus.TODO,
        assigneeId: createTaskDto.assigneeId,
      },
    });
  }

  async findAll(userId: string) {
    const tasks = await this.prisma.task.findMany({
      include: { project: true },
    });

    const userWorkspaces = await this.prisma.workspaceMember.findMany({
      where: { userId },
    });

    const userWorkspaceIds = userWorkspaces.map(
      (userWorkspace) => userWorkspace.workspaceId,
    );
    return tasks.filter((task) =>
      userWorkspaceIds.includes(task.project.workspaceId),
    );
  }

  async findOne(id: string) {
    const task = await this.prisma.task.findUnique({ where: { id } });

    if (!task) {
      throw new NotFoundException('Task not found');
    }

    return task;
  }

  async update(id: string, updateTaskDto: UpdateTaskDto, userId: string) {
    let newProject: ProjectWithWorkspace | null = null;

    if (updateTaskDto.projectId) {
      newProject = await this.prisma.project.findUnique({
        where: { id: updateTaskDto.projectId },
        include: { workspace: true },
      });

      if (newProject === null) {
        throw new NotFoundException('Project not found');
      }

      const userMemberWorkspaces = await this.prisma.workspaceMember.findMany({
        where: { userId },
      });

      const userMemberWorkspaceOfNewProject = userMemberWorkspaces.find(
        (userWorkspace) =>
          userWorkspace.workspaceId === newProject!.workspaceId,
      );
      if (!userMemberWorkspaceOfNewProject) {
        throw new NotFoundException();
      }
      if (userMemberWorkspaceOfNewProject.role === WorkspaceRole.VIEWER) {
        throw new ForbiddenException();
      }
    }

    if (updateTaskDto.assigneeId) {
      const assigneMemberWorkspaces =
        await this.prisma.workspaceMember.findMany({
          where: { userId: updateTaskDto.assigneeId },
        });

      const taskWorkspaceId = newProject
        ? newProject.workspace.id
        : (
            await this.prisma.task.findUnique({
              where: { id },
              include: { project: { include: { workspace: true } } },
            })
          )?.project.workspace.id;

      if (
        !assigneMemberWorkspaces.some(
          (userWorkspace) => userWorkspace.workspaceId === taskWorkspaceId,
        )
      ) {
        throw new NotFoundException();
      }
    }

    return this.prisma.task.update({
      where: { id },
      data: {
        ...updateTaskDto,
      },
    });
  }

  remove(id: string) {
    return this.prisma.task.delete({ where: { id } });
  }
}

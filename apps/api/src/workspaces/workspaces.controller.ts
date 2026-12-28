import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { WorkspacesService } from './workspaces.service.js';
import { CreateWorkspaceDto } from './dto/create-workspace.dto.js';
import type { RequestWithUser } from '../auth/guards/auth.guard.js';
import { AuthGuard } from '../auth/guards/auth.guard.js';
import { CreateInviteDto } from './dto/create-invite.dto.js';
import { RequireWorkspaceRole } from './decorators/require-workspace-role.decorator.js';
import { WorkspaceRole } from '../../prisma/generated/enums.js';
import { WorkspaceRoleGuard } from './guards/require-workspace-role.guard.js';

@UseGuards(AuthGuard)
@Controller('workspaces')
export class WorkspacesController {
  constructor(private readonly workspacesService: WorkspacesService) {}

  @Post()
  create(
    @Body() createWorkspaceDto: CreateWorkspaceDto,
    @Req() request: RequestWithUser,
  ) {
    return this.workspacesService.create(createWorkspaceDto, request.user.id);
  }

  @Get()
  findUserWorkspaces(@Req() request: RequestWithUser) {
    return this.workspacesService.findUserWorkspaces(request.user.id);
  }

  @Get(':id')
  @RequireWorkspaceRole()
  @UseGuards(WorkspaceRoleGuard)
  findUserWorkspaceById(
    @Param('id') id: string,
    @Req() request: RequestWithUser,
  ) {
    return this.workspacesService.findUserWorkspaceById(request.user.id, id);
  }

  @Get(':id/members')
  @RequireWorkspaceRole()
  @UseGuards(WorkspaceRoleGuard)
  findWorkspaceMembers(@Param('id') id: string) {
    return this.workspacesService.findWorkspaceMembers(id);
  }

  @Post(':id/invites')
  @RequireWorkspaceRole(WorkspaceRole.OWNER, WorkspaceRole.ADMIN)
  @UseGuards(WorkspaceRoleGuard)
  invite(
    @Body() createInviteDto: CreateInviteDto,
    @Req() request: RequestWithUser,
    @Param('id') workspaceId: string,
  ) {
    return this.workspacesService.invite(
      workspaceId,
      request.user.id,
      createInviteDto.role,
    );
  }

  @Delete(':id/members/:userId')
  @RequireWorkspaceRole()
  @UseGuards(WorkspaceRoleGuard)
  removeUserFromWorkspace(
    @Param('id') id: string,
    @Param('userId') userId: string,
    @Req() request: RequestWithUser,
  ) {
    return this.workspacesService.removeUserFromWorkspace(
      id,
      userId,
      request.user.id,
    );
  }
}

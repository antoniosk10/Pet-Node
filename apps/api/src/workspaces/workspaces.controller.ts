import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { WorkspacesService } from './workspaces.service.js';
import { CreateWorkspaceDto } from './dto/create-workspace.dto.js';
import type { RequestWithUser } from '../auth/auth.guard.js';
import { AuthGuard } from '../auth/auth.guard.js';
import { CreateInviteDto } from './dto/create-invite.dto.js';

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
  findUserWorkspaceById(
    @Param('id') id: string,
    @Req() request: RequestWithUser,
  ) {
    return this.workspacesService.findUserWorkspaceById(request.user.id, id);
  }

  @Get(':id/members')
  findWorkspaceMembers(
    @Param('id') id: string,
    @Req() request: RequestWithUser,
  ) {
    return this.workspacesService.findWorkspaceMembers(request.user.id, id);
  }

  @Post(':id/invites')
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
}

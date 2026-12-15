import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { WorkspacesService } from './workspaces.service.js';
import { CreateWorkspaceDto } from './dto/create-workspace.dto.js';
import { AuthGuard } from '../auth/auth.guard.js';
import type { RequestWithUser } from '../auth/auth.guard.js';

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
}

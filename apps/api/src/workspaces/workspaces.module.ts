import { Module } from '@nestjs/common';
import { WorkspacesService } from './workspaces.service.js';
import { WorkspacesController } from './workspaces.controller.js';
import { AuthGuard } from '../auth/guards/auth.guard.js';
import { AuthModule } from '../auth/auth.module.js';
import { InvitesController } from './invites.controller.js';
import { WorkspaceRoleGuard } from './guards/require-workspace-role.guard.js';

@Module({
  controllers: [WorkspacesController, InvitesController],
  providers: [WorkspacesService, AuthGuard, WorkspaceRoleGuard],
  imports: [AuthModule],
})
export class WorkspacesModule {}

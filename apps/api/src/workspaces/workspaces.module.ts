import { Module } from '@nestjs/common';
import { WorkspacesService } from './workspaces.service.js';
import { WorkspacesController } from './workspaces.controller.js';
import { AuthGuard } from '../auth/auth.guard.js';
import { AuthModule } from '../auth/auth.module.js';

@Module({
  controllers: [WorkspacesController],
  providers: [WorkspacesService, AuthGuard],
  imports: [AuthModule],
})
export class WorkspacesModule {}

import { Module } from '@nestjs/common';
import { TasksService } from './tasks.service.js';
import { TasksController } from './tasks.controller.js';
import { AuthGuard } from '../auth/guards/auth.guard.js';
import { AuthModule } from '../auth/auth.module.js';

@Module({
  controllers: [TasksController],
  providers: [TasksService, AuthGuard],
  imports: [AuthModule],
})
export class TasksModule {}

import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { HealthModule } from './health/health.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { findEnv } from '../findEnv.js';
import { TasksModule } from './tasks/tasks.module.js';
import { AuthModule } from './auth/auth.module.js';
import { WorkspacesModule } from './workspaces/workspaces.module.js';

const envPath = findEnv();

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      ...(envPath ? { envFilePath: envPath } : {}),
    }),
    HealthModule,
    PrismaModule,
    TasksModule,
    AuthModule,
    WorkspacesModule,
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}

import { HttpStatus, INestApplication } from '@nestjs/common';
import { PrismaService } from '../../src/prisma/prisma.service.js';
import { initiApp } from '../utils/initiApp.js';
import { LoginUserDto } from '../../src/auth/dto/login-user.dto.js';
import { hash } from 'argon2';
import { AuthService } from '../../src/auth/auth.service.js';
import request from 'supertest';
import { httpServer } from '../utils/httpServer.js';
import { TaskWithProject } from '../../types/types.js';
import { WorkspaceRole } from '../../prisma/generated/enums.js';

const userALoginDto: LoginUserDto = {
  email: 'userA@mail.ru',
  password: 'password',
};

const userBLoginDto: LoginUserDto = {
  email: 'userB@mail.ru',
  password: 'password',
};

describe('workspace', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let auth: AuthService;

  let testWorkspaceId: string;
  let userBToken: string;
  let testTaskId: string;

  beforeAll(async () => {
    app = await initiApp();
    prisma = app.get(PrismaService);
    auth = app.get(AuthService);

    const testWorkspace = await prisma.workspace.create({
      data: { name: 'Test Workspace' },
    });
    testWorkspaceId = testWorkspace.id;
    const testProject = await prisma.project.create({
      data: { name: 'Test Project', workspaceId: testWorkspaceId },
    });
    const testTask = await prisma.task.create({
      data: { title: 'Test Task', projectId: testProject.id, status: 'TODO' },
    });
    testTaskId = testTask.id;
    const userA = await prisma.user.create({
      data: {
        email: userALoginDto.email,
        passwordHash: await hash(userALoginDto.password),
      },
    });
    await prisma.user.create({
      data: {
        email: userBLoginDto.email,
        passwordHash: await hash(userBLoginDto.password),
      },
    });
    await prisma.workspaceMember.create({
      data: {
        userId: userA.id,
        workspaceId: testWorkspaceId,
        role: WorkspaceRole.OWNER,
      },
    });

    userBToken = (await auth.login(userBLoginDto)).accessToken;
  });

  afterAll(async () => {
    await prisma.workspace.delete({ where: { id: testWorkspaceId } });
    await prisma.user.deleteMany({
      where: {
        email: { in: [userBLoginDto.email, userALoginDto.email] },
      },
    });
    await app.close();
  });

  it('GET /workspaces/:id without membership', async () => {
    await request(httpServer(app))
      .get(`/workspaces/${testWorkspaceId}`)
      .set('Authorization', `Bearer ${userBToken}`)
      .expect(HttpStatus.NOT_FOUND);
  });

  it('GET /workspaces/:id/members without membership', async () => {
    await request(httpServer(app))
      .get(`/workspaces/${testWorkspaceId}/members`)
      .set('Authorization', `Bearer ${userBToken}`)
      .expect(HttpStatus.NOT_FOUND);
  });

  it('GET /tasks/:id without membership', async () => {
    await request(httpServer(app))
      .get(`/tasks/${testTaskId}`)
      .set('Authorization', `Bearer ${userBToken}`)
      .expect(HttpStatus.NOT_FOUND);
  });

  it('GET /tasks user B dont include task of user A', async () => {
    const response = await request(httpServer(app))
      .get('/tasks')
      .set('Authorization', `Bearer ${userBToken}`)
      .expect(HttpStatus.OK);

    const userBTasks = response.body as TaskWithProject[];

    expect(userBTasks.map((task) => task.id)).not.toContain(testTaskId);
  });

  it('GET /workspaces user B dont include workspace of user A', async () => {
    const response = await request(httpServer(app))
      .get('/workspaces')
      .set('Authorization', `Bearer ${userBToken}`)
      .expect(HttpStatus.OK);

    const userBWokrspaces = response.body as TaskWithProject[];

    expect(userBWokrspaces.map((workspace) => workspace.id)).not.toContain(
      testWorkspaceId,
    );
  });
});

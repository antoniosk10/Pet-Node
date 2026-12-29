import { hash } from 'argon2';
import {
  PrismaClient,
  TaskPriority,
  TaskStatus,
  WorkspaceRole,
} from './generated/client.js';
import { PrismaPg } from '@prisma/adapter-pg';

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
});
const prisma = new PrismaClient({ adapter });

async function main() {
  await prisma.workspace.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await hash('password');

  const user1 = await prisma.user.create({
    data: { email: 'user1@gmail.com', passwordHash, name: 'User1' },
  });
  const user2 = await prisma.user.create({
    data: { email: 'user2@gmail.com', passwordHash, name: 'User2' },
  });

  const ws1 = await prisma.workspace.create({
    data: { name: 'ws1' },
  });

  await prisma.workspaceMember.create({
    data: { userId: user1.id, workspaceId: ws1.id, role: WorkspaceRole.OWNER },
  });
  await prisma.workspaceMember.create({
    data: { userId: user2.id, workspaceId: ws1.id },
  });

  const project1 = await prisma.project.create({
    data: { name: 'project1', workspaceId: ws1.id },
  });

  await prisma.task.create({
    data: {
      title: 'task1',
      status: TaskStatus.DONE,
      projectId: project1.id,
      priority: TaskPriority.LOW,
      dueDate: new Date(),
    },
  });
  await prisma.task.create({
    data: {
      title: 'task1',
      status: TaskStatus.TODO,
      projectId: project1.id,
      priority: TaskPriority.MEDIUM,
    },
  });
  await prisma.task.create({
    data: {
      title: 'task1',
      status: TaskStatus.IN_PROGRESS,
      projectId: project1.id,
      assigneeId: user2.id,
    },
  });
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

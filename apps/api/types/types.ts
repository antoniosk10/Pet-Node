import { Prisma } from '../prisma/generated/client.js';

export type ProjectWithWorkspace = Prisma.ProjectGetPayload<{
  include: { workspace: true };
}>;

export type TaskWithProject = Prisma.TaskGetPayload<{
  include: { project: true };
}>;

import { Prisma } from '../prisma/generated/client.js';

export type ProjectWithWorkspace = Prisma.ProjectGetPayload<{
  include: { workspace: true };
}>;

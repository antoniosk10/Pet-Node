import { TaskStatus } from '../../../prisma/generated/enums.js';

export class CreateTaskDto {
  title: string;
  projectId: string;
  description: string;
  status?: TaskStatus;
  assigneeId: string;
}

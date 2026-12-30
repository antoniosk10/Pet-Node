import { TaskStatus } from '../../../prisma/generated/enums.js';
import { IsEnum, IsOptional, IsString, IsUUID } from 'class-validator';

export class FilterTaskDto {
  @IsOptional()
  @IsEnum(TaskStatus)
  status: TaskStatus;

  @IsOptional()
  @IsUUID()
  assigneeId: string;

  @IsOptional()
  @IsString()
  search: string;
}

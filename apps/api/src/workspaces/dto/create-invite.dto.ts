import { WorkspaceRole } from '../../../prisma/generated/enums.js';
import { IsEnum } from 'class-validator';

export class CreateInviteDto {
  @IsEnum(WorkspaceRole)
  role: WorkspaceRole;
}

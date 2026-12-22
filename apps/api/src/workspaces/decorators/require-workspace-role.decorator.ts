import { SetMetadata } from '@nestjs/common';
import { REQUIRE_WORKSPACE_ROLE_KEY } from '../constants/constants.js';
import { WorkspaceRole } from '../../../prisma/generated/enums.js';

export const RequireWorkspaceRole = (...roles: WorkspaceRole[]) =>
  SetMetadata(REQUIRE_WORKSPACE_ROLE_KEY, roles);

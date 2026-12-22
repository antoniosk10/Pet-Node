import { Body, Controller, Post, Req, UseGuards } from '@nestjs/common';
import { WorkspacesService } from './workspaces.service.js';
import type { RequestWithUser } from '../auth/guards/auth.guard.js';
import { AuthGuard } from '../auth/guards/auth.guard.js';
import { AcceptInviteDto } from './dto/accept-invite.dto.js';

@UseGuards(AuthGuard)
@Controller('invites')
export class InvitesController {
  constructor(private readonly workspacesService: WorkspacesService) {}

  @Post('/accept')
  acceptInvite(
    @Body() acceptInviteDto: AcceptInviteDto,
    @Req() request: RequestWithUser,
  ) {
    return this.workspacesService.acceptInvite(
      acceptInviteDto.token,
      request.user.id,
    );
  }
}

import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { TasksService } from './tasks.service.js';
import { CreateTaskDto } from './dto/create-task.dto.js';
import { UpdateTaskDto } from './dto/update-task.dto.js';
import { AuthGuard, type RequestWithUser } from '../auth/guards/auth.guard.js';
import { TaskRelationToUserGuard } from './guards/task-relation-to-user.guard.js';

import { FilterTaskDto } from './dto/filter-task.dto.js';

@UseGuards(AuthGuard)
@Controller('tasks')
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Post()
  create(
    @Body() createTaskDto: CreateTaskDto,
    @Req() request: RequestWithUser,
  ) {
    return this.tasksService.create(createTaskDto, request.user.id);
  }

  @Get()
  findAll(
    @Req() request: RequestWithUser,
    @Query() filterParams: FilterTaskDto,
  ) {
    return this.tasksService.findAll(request.user.id, filterParams);
  }

  @Get(':id')
  @UseGuards(TaskRelationToUserGuard)
  findOne(@Param('id') id: string) {
    return this.tasksService.findOne(id);
  }

  @Patch(':id')
  @UseGuards(TaskRelationToUserGuard)
  update(
    @Param('id') id: string,
    @Body() updateTaskDto: UpdateTaskDto,
    @Req() request: RequestWithUser,
  ) {
    return this.tasksService.update(id, updateTaskDto, request.user.id);
  }

  @Delete(':id')
  @UseGuards(TaskRelationToUserGuard)
  remove(@Param('id') id: string) {
    return this.tasksService.remove(id);
  }
}

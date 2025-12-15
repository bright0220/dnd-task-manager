import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  UseGuards,
} from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { ReqUser } from "../auth/req-user.decorator";
import { TasksService } from "./tasks.service";
import { CreateTaskDto } from "./dto/create-task.dto";
import { UpdateTaskDto } from "./dto/update-task.dto";
import { ReorderTaskDto } from "./dto/reorder-task.dto";

@ApiTags("tasks")
@ApiBearerAuth("jwt")
@UseGuards(JwtAuthGuard)
@Controller("tasks")
export class TasksController {
  constructor(private tasks: TasksService) {}

  @Get()
  list(@ReqUser() user: { userId: string }) {
    return this.tasks.list(user.userId);
  }

  @Post()
  create(@ReqUser() user: { userId: string }, @Body() dto: CreateTaskDto) {
    return this.tasks.create(user.userId, dto);
  }

  @Post(":id")
  update(
    @ReqUser() user: { userId: string },
    @Param("id") id: string,
    @Body() dto: UpdateTaskDto
  ) {
    return this.tasks.update(user.userId, id, dto);
  }

  @Delete(":id")
  remove(@ReqUser() user: { userId: string }, @Param("id") id: string) {
    return this.tasks.delete(user.userId, id);
  }

  @Post(":id/reorder")
  reorder(
    @ReqUser() user: { userId: string },
    @Param("id") id: string,
    @Body() dto: ReorderTaskDto
  ) {
    return this.tasks.reorder(user.userId, id, dto);
  }
}

import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  UseGuards,
  UsePipes,
} from '@nestjs/common';

import { ZodValidationPipe } from 'src/common/pipes/zod-validation.pipe';
import {
  CreateUserInput,
  createUserSchema,
} from 'src/common/validators/user.schema';
import { UsersService } from './users.service';
import { JwtAuthGuard } from 'src/common/guards/jwt-auth.guard';
import { RolesGuard } from 'src/common/guards/roles.guard';
import { Roles } from 'src/common/decorators/roles.decorator';
import { Role } from '../../../generated/prisma/client';

@Controller('users')
export class UsersController {
  constructor(
    private readonly usersService: UsersService,
  ) {}

  @Post()
  @HttpCode(201)
  @UsePipes(
    new ZodValidationPipe(createUserSchema),
  )
  async create(
    @Body() data: CreateUserInput,
  ) {
    return this.usersService.create(data);
  }

  @Get()
@UseGuards(
    JwtAuthGuard,
    RolesGuard,
)
@Roles(Role.ADMIN)
findAll() {
    return this.usersService.findAll();
}
}

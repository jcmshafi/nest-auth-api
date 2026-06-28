import {
    Body,
    Controller,
    HttpCode,
    Post,
    UsePipes,
} from '@nestjs/common';

import { ZodValidationPipe } from 'src/common/pipes/zod-validation.pipe';
import {
    CreateUserInput,
    createUserSchema,
} from 'src/common/validators/user.schema';
import { UsersService } from './users.service';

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
}

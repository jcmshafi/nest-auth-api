import { Body, Controller, HttpCode, Post, UsePipes } from '@nestjs/common';
import { ZodValidationPipe } from 'src/common/pipes/zod-validation.pipe';
import { CreateUserInput, createUserSchema } from 'src/common/validators/user.schema';
import { AuthService } from './auth.service';
import { LoginInput, loginSchema } from './auth.schema';

@Controller('auth')
export class AuthController {
    constructor(
        private readonly authService: AuthService
    ){}
    
    //register
    @Post('register')
    @HttpCode(201)
    @UsePipes(
        new ZodValidationPipe(createUserSchema),
    )
    async register(
        @Body() data: CreateUserInput
    ) {
        return await this.authService.register(data)
    }
    //login
    @Post('login')
    @HttpCode(200)
    @UsePipes(
        new ZodValidationPipe(loginSchema)
    )
    async login (
        @Body() data: LoginInput
    ) {
        return await this.authService.login(data)
    }

}

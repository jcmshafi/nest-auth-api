import { Body, Controller, Get, HttpCode, Post, Req, UseGuards, UsePipes } from '@nestjs/common';
import { Request } from 'express';
import { JwtAuthGuard } from 'src/common/guards/jwt-auth.guard';
import { ZodValidationPipe } from 'src/common/pipes/zod-validation.pipe';
import { CreateUserInput, createUserSchema } from 'src/common/validators/user.schema';
import { LoginInput, loginSchema, RefreshTokenInput, refreshTokenSchema } from './auth.schema';
import { AuthService } from './auth.service';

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
    //refresh
    @Post('refresh')
    @HttpCode(200)
    @UsePipes(
        new ZodValidationPipe(refreshTokenSchema)
    )
    async refresh (@Body() data: RefreshTokenInput) {
        return await this.authService.refresh(data)
    }
    
    //profile
    @Get('profile')
    @UseGuards(JwtAuthGuard)
    getProfile(@Req() req: Request) {
  return req.user;
}

}

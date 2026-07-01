import { Body, Controller, Get, HttpCode, Post, Req, Res, UnauthorizedException, UseGuards, UsePipes } from '@nestjs/common';
import { Request } from 'express';
import { JwtAuthGuard } from 'src/common/guards/jwt-auth.guard';
import { ZodValidationPipe } from 'src/common/pipes/zod-validation.pipe';
import { CreateUserInput, createUserSchema } from 'src/common/validators/user.schema';
import { LoginInput, loginSchema, RefreshTokenInput, refreshTokenSchema } from './auth.schema';
import { AuthService } from './auth.service';
import type { Response } from 'express';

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
        @Body() data: LoginInput,
        @Res({ passthrough: true }) res: Response,
    ) {
        const result = await this.authService.login(data)

        // set secure httpOnly cookies
        res.cookie('refreshToken', result.refreshToken, {
            httpOnly: true,
            secure: true,
            sameSite: 'strict',
            maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
        });
        
        return {
            accessToken: result.accessToken,
            user: result.user,
        };
    }
    //refresh
    @Post('refresh')
    @HttpCode(200)
    async refresh (
        @Req() req: Request,
        @Res({ passthrough: true }) res: Response,
    ) {
        const refreshToken = req.cookies?.refreshToken;
        
        if (!refreshToken) {
            throw new UnauthorizedException('Refresh token not found');
        }

        const result = await this.authService.refresh({ refreshToken });

        // set secure httpOnly cookies
        res.cookie('refreshToken', result.refreshToken, {
            httpOnly: true,
            secure: true,
            sameSite: 'strict',
            maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
        });

        return {
            accessToken: result.accessToken,
            user: result.user,
        };
    }
    
    //profile
    @Get('profile')
    @UseGuards(JwtAuthGuard)
    getProfile(@Req() req: Request) {
        return req.user;
    }

    //logout with clear cookie
    @Post('logout')
    @HttpCode(200)
    async logout (@Req() req: Request, @Res({ passthrough: true }) res: Response) {
        const refreshToken = req.cookies?.refreshToken;
        
        if (!refreshToken) {
            throw new UnauthorizedException('Refresh token not found');
        }

        res.clearCookie('refreshToken', {
            httpOnly: true,
            secure: true,
            sameSite: 'strict',
        });     

        return await this.authService.logout({ refreshToken }); 
    }   

}

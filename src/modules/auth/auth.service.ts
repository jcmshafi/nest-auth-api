import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { randomUUID } from 'crypto';
import { CreateUserInput } from 'src/common/validators/user.schema';
import { User } from '../../../generated/prisma/client';
import { UsersService } from '../users/users.service';
import { LoginInput, RefreshTokenInput } from './auth.schema';

@Injectable()
export class AuthService {
    constructor(
        private readonly usersService: UsersService,
        private readonly jwtService: JwtService,
        private readonly configService: ConfigService
    ){}
    //generate access and refresh tokens
    private async generateTokens(user: User) {
        const payload = {
            sub: user.id,
            email: user.email,
            role: user.role,
        };
        const accessToken = await this.jwtService.signAsync(payload, {
            secret: this.configService.get<string>('JWT_SECRET'),
            expiresIn: this.configService.get<any>('JWT_EXPIRES_IN'),
        });

        const refreshTokenId = randomUUID();
        const refreshToken = await this.jwtService.signAsync(
            { ...payload, jti: refreshTokenId },
            {
                secret: this.configService.get<string>('JWT_REFRESH_SECRET'),
                expiresIn: this.configService.get<any>('JWT_REFRESH_EXPIRES_IN'),
            }
        );

        return { accessToken, refreshToken, refreshTokenId };
    }
    //update refresh token — stores hash of the token's jti (UUID, safe for bcrypt's 72-byte limit)
    private async updateRefreshToken(
        userId: string,
        refreshTokenId: string | null,
    ) {
        const hashedId = refreshTokenId ? await bcrypt.hash(refreshTokenId, 10) : null;

        return await this.usersService.updateRefreshToken(userId, hashedId);
    }


    //register
    async register (data: CreateUserInput) {
        const user = await this.usersService.findOneByEmail(data.email)

        if(user) throw new BadRequestException('User already exists')

        const hashedPassword = await bcrypt.hash(data.password, 10)

        return await this.usersService.create({
            ...data,
            password: hashedPassword
        })
    }
    
    //login
    async login(data: LoginInput) {
        const user = await this.usersService.findOneByEmail(data.email)

        if (!user) throw new UnauthorizedException('Invalid Credentials') 

        const isPasswordValid = await bcrypt.compare(data.password, user.password)

        if (!isPasswordValid) throw new UnauthorizedException('Invalid Credentials')

        const tokens = await this.generateTokens(user);

        await this.updateRefreshToken(user.id, tokens.refreshTokenId);

        return {
            accessToken: tokens.accessToken,
            refreshToken: tokens.refreshToken,
            user: {
                id: user.id,
                email: user.email,
                role: user.role
            }
        }
    }
    //refresh
    async refresh(data: RefreshTokenInput) {
        const { refreshToken } = data;
        
        //verify refresh token with JWT_REFRESH_SECRET
        const payload = await this.jwtService.verifyAsync(refreshToken,{
            secret: this.configService.get<string>('JWT_REFRESH_SECRET')
        })
        // console.log(payload)

        //find user by id
        const user = await this.usersService.findByUserId(payload.sub)
        
        //compare jti from verified payload against stored hash — avoids bcrypt's 72-byte truncation issue
        if(!user || !user.refreshToken || !await bcrypt.compare(payload.jti, user.refreshToken)) {
             throw new UnauthorizedException('Invalid Refresh Token');
        }

        //generate new tokens
        const newTokens = await this.generateTokens(user);

        //update refresh token
        await this.updateRefreshToken(user.id, newTokens.refreshTokenId);

        return {
            accessToken: newTokens.accessToken,
            refreshToken: newTokens.refreshToken,
            user: {
                id: user.id,
                email: user.email,
                role: user.role
            }
        }
    }

    //profile
    async getProfile() {
        return {
            message: 'Profile endpoint',
        };
    }   

    //logout
    async logout(data: RefreshTokenInput) {
        const { refreshToken } = data;
        
        //verify refresh token with JWT_REFRESH_SECRET
        const payload = await this.jwtService.verifyAsync(refreshToken,{
            secret: this.configService.get<string>('JWT_REFRESH_SECRET')
        })
        // console.log(payload)

        //find user by id
        const user = await this.usersService.findByUserId(payload.sub)
        
        //compare jti from verified payload against stored hash — avoids bcrypt's 72-byte truncation issue
        if(!user || !user.refreshToken || !await bcrypt.compare(payload.jti, user.refreshToken)) {
             throw new UnauthorizedException('Invalid Refresh Token');
        }

        //update refresh token 
        await this.updateRefreshToken(user.id, null);

        return {
            message: 'Logout successful',
        }
    }
}

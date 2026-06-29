import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { CreateUserInput } from 'src/common/validators/user.schema';
import { UsersService } from '../users/users.service';
import { JwtService } from '@nestjs/jwt';
import { LoginInput } from './auth.schema';

@Injectable()
export class AuthService {
    constructor(
        private readonly usersService: UsersService,
        private readonly jwtService: JwtService
    ){}
    async register (data: CreateUserInput) {
        const user = await this.usersService.findOneByEmail(data.email)

        if(user) throw new BadRequestException('User already exists')

        const hashedPassword = await bcrypt.hash(data.password, 10)

        return await this.usersService.create({
            ...data,
            password: hashedPassword
        })
    }
    async login(data: LoginInput) {
        const user = await this.usersService.findOneByEmail(data.email)

        if (!user) throw new UnauthorizedException('Invalid Credentials') 

        const isPasswordValid = await bcrypt.compare(data.password, user.password)

        if (!isPasswordValid) throw new UnauthorizedException('Invalid Credentials')

        const payload = {
            sub: user.id,
            email: user.email,
            role: user.role
        }

        const accessToken = await this.jwtService.signAsync(payload)

        return {
            accessToken,
            user: payload
        }
    }
}

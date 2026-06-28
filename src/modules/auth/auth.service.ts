import { BadRequestException, Injectable } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { CreateUserInput } from 'src/common/validators/user.schema';
import { UsersService } from '../users/users.service';

@Injectable()
export class AuthService {
    constructor(
        private readonly usersService: UsersService
    ){}
    async register (data: CreateUserInput) {
        const user = await this.usersService.findOneByEmail(data.email)

        console.log(user);
        
        if(user) throw new BadRequestException('User already exists')

        const hashedPassword = await bcrypt.hash(data.password, 10)

        return await this.usersService.create({
            ...data,
            password: hashedPassword
        })
    }
}

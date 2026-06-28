import { Injectable } from '@nestjs/common';
import { CreateUserInput } from 'src/common/validators/user.schema';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class UsersService {
    constructor(
        private readonly prisma: PrismaService
    ){}

    async create (data:CreateUserInput) {
        return await this.prisma.user.create({
            data
        })
    }
}

import { Injectable } from '@nestjs/common';
import { CreateUserInput } from 'src/common/validators/user.schema';
import { PrismaService } from 'src/prisma/prisma.service';
import { User } from '../../../generated/prisma/client';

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
    async findOneByEmail (email:string) {
        return await this.prisma.user.findUnique({
            where: { email }
        })
    }
    async findAll() {
        return this.prisma.user.findMany({
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
                createdAt: true,
            },
        });
    }
    async findByUserId(id: string){
        return this.prisma.user.findUnique({
        where:{
               id,
        },
        });
    }
    
    //update refresh token
    async updateRefreshToken(
        userId: string,
        refreshToken: string | null,
    ) {
        return this.prisma.user.update({
            where: { id: userId },
            data: { refreshToken },
        });
    }
}

import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { AuthGuard } from './auth.guard';
import { UsersService } from '../users/users.service';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { CreateUserDto } from '../users/dto/create-user.dto';

@Controller('auth')
export class AuthController {
  constructor(private readonly usersService: UsersService) {}

  @Post('register')
  @UseGuards(AuthGuard)
  async register(
    @CurrentUser('uid') uid: string,
    @CurrentUser('email') email: string | undefined,
    @Body() createUserDto: CreateUserDto,
  ) {
    const profile = await this.usersService.getOrCreate(uid, {
      ...createUserDto,
      email: createUserDto.email ?? email,
    });
    return { success: true, message: 'Registered', data: profile };
  }

  @Post('login')
  @UseGuards(AuthGuard)
  async login(
    @CurrentUser('uid') uid: string,
    @CurrentUser('email') email: string | undefined,
    @Body() createUserDto: CreateUserDto,
  ) {
    const profile = await this.usersService.getOrCreate(uid, {
      ...createUserDto,
      email: createUserDto.email ?? email,
    });
    return { success: true, message: 'Logged in', data: profile };
  }
}

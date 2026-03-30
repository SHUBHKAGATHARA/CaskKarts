import { Body, Controller, Get, Put, UseGuards } from '@nestjs/common';
import { UsersService } from './users.service';
import { AuthGuard } from '../auth/auth.guard';
import { UpdateUserDto } from './dto/update-user.dto';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { ensureActiveUser } from '../common/helpers/user.helper';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('profile')
  @UseGuards(AuthGuard)
  async getProfile(@CurrentUser('uid') uid: string) {
    const user = await this.usersService.findByUid(uid);
    if (!user) {
      return { success: false, message: 'User not found', data: null };
    }
    ensureActiveUser(user);
    return { success: true, message: 'Profile retrieved', data: user };
  }

  @Put('profile')
  @UseGuards(AuthGuard)
  async updateProfile(
    @CurrentUser('uid') uid: string,
    @Body() updateUserDto: UpdateUserDto,
  ) {
    const user = await this.usersService.findByUid(uid);
    if (!user) {
      return { success: false, message: 'User not found', data: null };
    }
    ensureActiveUser(user);
    const updated = await this.usersService.update(user.userId, updateUserDto);
    return { success: true, message: 'Profile updated', data: updated };
  }
}

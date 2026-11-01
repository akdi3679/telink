import {
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser, JwtAuthGuard } from '@telink/core';
import { NetworkService } from '../../network.service';

@Controller('network')
@UseGuards(JwtAuthGuard)
export class NetworkController {
  constructor(private readonly network: NetworkService) {}

  @Post('follow/:userId')
  @HttpCode(HttpStatus.OK)
  follow(
    @CurrentUser() user: { sub: string },
    @Param('userId') target: string,
  ) {
    return this.network.follow(user.sub, target);
  }

  @Delete('follow/:userId')
  @HttpCode(HttpStatus.OK)
  unfollow(
    @CurrentUser() user: { sub: string },
    @Param('userId') target: string,
  ) {
    return this.network.unfollow(user.sub, target);
  }

  @Post('connect/:userId')
  @HttpCode(HttpStatus.OK)
  requestConnect(
    @CurrentUser() user: { sub: string },
    @Param('userId') target: string,
  ) {
    return this.network.requestConnect(user.sub, target);
  }

  @Post('connect/:userId/accept')
  @HttpCode(HttpStatus.OK)
  acceptConnect(
    @CurrentUser() user: { sub: string },
    @Param('userId') requester: string,
  ) {
    return this.network.acceptConnect(user.sub, requester);
  }

  @Delete('connect/:userId')
  @HttpCode(HttpStatus.OK)
  removeConnect(
    @CurrentUser() user: { sub: string },
    @Param('userId') other: string,
  ) {
    return this.network.removeConnect(user.sub, other);
  }

  @Post('friend/:userId')
  @HttpCode(HttpStatus.OK)
  requestFriend(
    @CurrentUser() user: { sub: string },
    @Param('userId') target: string,
  ) {
    return this.network.requestFriend(user.sub, target);
  }

  @Post('friend/:userId/accept')
  @HttpCode(HttpStatus.OK)
  acceptFriend(
    @CurrentUser() user: { sub: string },
    @Param('userId') requester: string,
  ) {
    return this.network.acceptFriend(user.sub, requester);
  }

  @Delete('friend/:userId')
  @HttpCode(HttpStatus.OK)
  removeFriend(
    @CurrentUser() user: { sub: string },
    @Param('userId') other: string,
  ) {
    return this.network.removeFriend(user.sub, other);
  }

  @Get('counts/:userId')
  counts(
    @CurrentUser() user: { sub: string },
    @Param('userId') userId: string,
  ) {
    return this.network.counts(userId, user.sub);
  }

  @Get('status/:userId')
  status(
    @CurrentUser() user: { sub: string },
    @Param('userId') target: string,
  ) {
    return this.network.status(user.sub, target);
  }
}
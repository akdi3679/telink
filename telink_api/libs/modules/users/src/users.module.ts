import { Module } from '@nestjs/common';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';
import { ProfileController } from './profile.controller';
import { ProfileService } from './profile.service';
import { ProfileCompletionService } from './profile-completion.service';
import { ProfileItemsController } from './profile-items.controller';
import { ProfileItemsService } from './profile-items.service';

@Module({
  controllers: [UsersController, ProfileController, ProfileItemsController],
  providers: [
    UsersService,
    ProfileService,
    ProfileCompletionService,
    ProfileItemsService,
  ],
  exports: [UsersService, ProfileService, ProfileItemsService],
})
export class UsersModule {}
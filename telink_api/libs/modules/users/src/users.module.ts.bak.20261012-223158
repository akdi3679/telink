import { Module } from '@nestjs/common';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';
import { ProfileController } from './profile.controller';
import { ProfileService } from './profile.service';
import { ProfileCompletionService } from './profile-completion.service';
import { ProfileItemsController } from './profile-items.controller';
import { ProfileItemsService } from './profile-items.service';
import { ProfileSingleController } from './profile-single.controller';
import { ProfileSingleService } from './profile-single.service';
import { AuthModule } from '@telink/modules/auth';

@Module({
  imports: [AuthModule],
  controllers: [
    UsersController,
    ProfileController,
    ProfileItemsController,
    ProfileSingleController,
  ],
  providers: [
    UsersService,
    ProfileService,
    ProfileCompletionService,
    ProfileItemsService,
    ProfileSingleService,
  ],
  exports: [UsersService, ProfileService, ProfileItemsService, ProfileSingleService],
})
export class UsersModule {}
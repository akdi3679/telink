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
import { JobTitlesController } from './job-titles.controller';
import { JobTitlesService } from './job-titles.service';
import { AvatarController } from './avatar.controller';
import { RolesController } from './roles.controller';
import { RolesService } from './roles.service';
import { AuthModule } from '@telink/modules/auth';

@Module({
  imports: [AuthModule],
  controllers: [RolesController, UsersController,
    ProfileController,
    ProfileItemsController,
    ProfileSingleController,
    JobTitlesController,
    AvatarController,
  ],
  providers: [RolesService, UsersService,
    ProfileService,
    ProfileCompletionService,
    ProfileItemsService,
    ProfileSingleService,
    JobTitlesService,
  ],
  exports: [
    UsersService,
    ProfileService,
    ProfileItemsService,
    ProfileSingleService,
    JobTitlesService,
  ],
})
export class UsersModule {}
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser, JwtAuthGuard, JwtPayload } from '@telink/core';
import { ProfileItemsService } from './profile-items.service';
import {
  CreateAssociatedNameDto,
  CreateEducationDto,
  CreateExperienceDto,
  CreateFormationDto,
  CreateHobbyDto,
  CreateInterestDto,
  CreateSkillDto,
  CreateTravelDto,
  UpdateAssociatedNameDto,
  UpdateEducationDto,
  UpdateExperienceDto,
  UpdateFormationDto,
  UpdateHobbyDto,
  UpdateInterestDto,
  UpdateSkillDto,
  UpdateTravelDto,
  CreateServiceDto,
  UpdateServiceDto,
} from './dto/profile';

@Controller('profile')
@UseGuards(JwtAuthGuard)
export class ProfileItemsController {
  constructor(private readonly items: ProfileItemsService) {}

  // ---------------------------------------------------------------------------
  // Skills
  // ---------------------------------------------------------------------------
  @Get('skills')
  listSkills(@CurrentUser() user: JwtPayload) {
    return this.items.listSkills(user.sub);
  }

  @Post('skills')
  createSkill(@CurrentUser() user: JwtPayload, @Body() dto: CreateSkillDto) {
    return this.items.createSkill(user.sub, dto);
  }

  @Patch('skills/:id')
  updateSkill(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
    @Body() dto: UpdateSkillDto,
  ) {
    return this.items.updateSkill(user.sub, id, dto);
  }

  @Delete('skills/:id')
  @HttpCode(204)
  async deleteSkill(@CurrentUser() user: JwtPayload, @Param('id') id: string) {
    await this.items.deleteSkill(user.sub, id);
  }

  // ---------------------------------------------------------------------------
  // Education
  // ---------------------------------------------------------------------------
  @Get('education')
  listEducation(@CurrentUser() user: JwtPayload) {
    return this.items.listEducation(user.sub);
  }

  @Post('education')
  createEducation(@CurrentUser() user: JwtPayload, @Body() dto: CreateEducationDto) {
    return this.items.createEducation(user.sub, dto);
  }

  @Patch('education/:id')
  updateEducation(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
    @Body() dto: UpdateEducationDto,
  ) {
    return this.items.updateEducation(user.sub, id, dto);
  }

  @Delete('education/:id')
  @HttpCode(204)
  async deleteEducation(@CurrentUser() user: JwtPayload, @Param('id') id: string) {
    await this.items.deleteEducation(user.sub, id);
  }

  // ---------------------------------------------------------------------------
  // Experience
  // ---------------------------------------------------------------------------
  @Get('experience')
  listExperiences(@CurrentUser() user: JwtPayload) {
    return this.items.listExperiences(user.sub);
  }

  @Post('experience')
  createExperience(@CurrentUser() user: JwtPayload, @Body() dto: CreateExperienceDto) {
    return this.items.createExperience(user.sub, dto);
  }

  @Patch('experience/:id')
  updateExperience(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
    @Body() dto: UpdateExperienceDto,
  ) {
    return this.items.updateExperience(user.sub, id, dto);
  }

  @Delete('experience/:id')
  @HttpCode(204)
  async deleteExperience(@CurrentUser() user: JwtPayload, @Param('id') id: string) {
    await this.items.deleteExperience(user.sub, id);
  }

  // ---------------------------------------------------------------------------
  // Hobbies
  // ---------------------------------------------------------------------------
  @Get('hobbies')
  listHobbies(@CurrentUser() user: JwtPayload) {
    return this.items.listHobbies(user.sub);
  }

  @Post('hobbies')
  createHobby(@CurrentUser() user: JwtPayload, @Body() dto: CreateHobbyDto) {
    return this.items.createHobby(user.sub, dto);
  }

  @Patch('hobbies/:id')
  updateHobby(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
    @Body() dto: UpdateHobbyDto,
  ) {
    return this.items.updateHobby(user.sub, id, dto);
  }

  @Delete('hobbies/:id')
  @HttpCode(204)
  async deleteHobby(@CurrentUser() user: JwtPayload, @Param('id') id: string) {
    await this.items.deleteHobby(user.sub, id);
  }

  // ---------------------------------------------------------------------------
  // Interests
  // ---------------------------------------------------------------------------
  @Get('interests')
  listInterests(@CurrentUser() user: JwtPayload) {
    return this.items.listInterests(user.sub);
  }

  @Post('interests')
  createInterest(@CurrentUser() user: JwtPayload, @Body() dto: CreateInterestDto) {
    return this.items.createInterest(user.sub, dto);
  }

  @Patch('interests/:id')
  updateInterest(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
    @Body() dto: UpdateInterestDto,
  ) {
    return this.items.updateInterest(user.sub, id, dto);
  }

  @Delete('interests/:id')
  @HttpCode(204)
  async deleteInterest(@CurrentUser() user: JwtPayload, @Param('id') id: string) {
    await this.items.deleteInterest(user.sub, id);
  }

  // ---------------------------------------------------------------------------
  // Travels
  // ---------------------------------------------------------------------------
  @Get('travels')
  listTravels(@CurrentUser() user: JwtPayload) {
    return this.items.listTravels(user.sub);
  }

  @Post('travels')
  createTravel(@CurrentUser() user: JwtPayload, @Body() dto: CreateTravelDto) {
    return this.items.createTravel(user.sub, dto);
  }

  @Patch('travels/:id')
  updateTravel(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
    @Body() dto: UpdateTravelDto,
  ) {
    return this.items.updateTravel(user.sub, id, dto);
  }

  @Delete('travels/:id')
  @HttpCode(204)
  async deleteTravel(@CurrentUser() user: JwtPayload, @Param('id') id: string) {
    await this.items.deleteTravel(user.sub, id);
  }

  // ---------------------------------------------------------------------------
  // Formations
  // ---------------------------------------------------------------------------
  @Get('formations')
  listFormations(@CurrentUser() user: JwtPayload) {
    return this.items.listFormations(user.sub);
  }

  @Post('formations')
  createFormation(@CurrentUser() user: JwtPayload, @Body() dto: CreateFormationDto) {
    return this.items.createFormation(user.sub, dto);
  }

  @Patch('formations/:id')
  updateFormation(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
    @Body() dto: UpdateFormationDto,
  ) {
    return this.items.updateFormation(user.sub, id, dto);
  }

  @Delete('formations/:id')
  @HttpCode(204)
  async deleteFormation(@CurrentUser() user: JwtPayload, @Param('id') id: string) {
    await this.items.deleteFormation(user.sub, id);
  }

  // ---------------------------------------------------------------------------
  // Associated names
  // ---------------------------------------------------------------------------
  @Get('associated-names')
  listAssociatedNames(@CurrentUser() user: JwtPayload) {
    return this.items.listAssociatedNames(user.sub);
  }

  @Post('associated-names')
  createAssociatedName(
    @CurrentUser() user: JwtPayload,
    @Body() dto: CreateAssociatedNameDto,
  ) {
    return this.items.createAssociatedName(user.sub, dto);
  }

  @Patch('associated-names/:id')
  updateAssociatedName(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
    @Body() dto: UpdateAssociatedNameDto,
  ) {
    return this.items.updateAssociatedName(user.sub, id, dto);
  }

  @Delete('associated-names/:id')
  @HttpCode(204)
  async deleteAssociatedName(@CurrentUser() user: JwtPayload, @Param('id') id: string) {
    await this.items.deleteAssociatedName(user.sub, id);
  }

  // ---------------------------------------------------------------------------
  // Services
  // ---------------------------------------------------------------------------
  @Get('services')
  listServices(@CurrentUser() user: JwtPayload) {
    return this.items.listServices(user.sub);
  }

  @Post('services')
  createService(@CurrentUser() user: JwtPayload, @Body() dto: CreateServiceDto) {
    return this.items.createService(user.sub, dto);
  }

  @Patch('services/:id')
  updateService(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
    @Body() dto: UpdateServiceDto,
  ) {
    return this.items.updateService(user.sub, id, dto);
  }

  @Delete('services/:id')
  @HttpCode(204)
  async deleteService(@CurrentUser() user: JwtPayload, @Param('id') id: string) {
    await this.items.deleteService(user.sub, id);
  }
}
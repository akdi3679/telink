import { Module } from '@nestjs/common';
import { NetworkService } from './network.service';
import { NetworkRepository } from './infrastructure/persistence/network.repository';
import { NetworkController } from './interface/controllers/network.controller';

@Module({
  controllers: [NetworkController],
  providers: [NetworkService, NetworkRepository],
  exports: [NetworkService],
})
export class NetworkModule {}
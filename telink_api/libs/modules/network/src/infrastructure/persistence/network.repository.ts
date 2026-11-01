import { Injectable } from '@nestjs/common';
import { PrismaService } from '@telink/core';

export type EdgeType = 'follow' | 'connect' | 'friend' | 'block' | 'mute';
export type EdgeStatus =
  | 'pending'
  | 'active'
  | 'rejected'
  | 'removed'
  | 'blocked';

@Injectable()
export class NetworkRepository {
  constructor(private readonly prisma: PrismaService) {}

  findEdge(fromId: string, toId: string, type: EdgeType) {
    return this.prisma.networkEdge.findUnique({
      where: { fromId_toId_type: { fromId, toId, type } },
    });
  }

  upsertEdge(
    fromId: string,
    toId: string,
    type: EdgeType,
    status: EdgeStatus,
  ) {
    return this.prisma.networkEdge.upsert({
      where: { fromId_toId_type: { fromId, toId, type } },
      create: { fromId, toId, type, status },
      update: { status, updatedAt: new Date() },
    });
  }

  deleteEdge(fromId: string, toId: string, type: EdgeType) {
    return this.prisma.networkEdge.deleteMany({
      where: { fromId, toId, type },
    });
  }

  countIncoming(userId: string, type: EdgeType) {
    return this.prisma.networkEdge.count({
      where: { toId: userId, type, status: 'active' },
    });
  }

  countOutgoing(userId: string, type: EdgeType) {
    return this.prisma.networkEdge.count({
      where: { fromId: userId, type, status: 'active' },
    });
  }
}
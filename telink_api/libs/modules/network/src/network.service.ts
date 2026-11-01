import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import { NetworkRepository } from './infrastructure/persistence/network.repository';

@Injectable()
export class NetworkService {
  constructor(private readonly repo: NetworkRepository) {}

  // ---------- Follow ----------
  async follow(fromId: string, toId: string) {
    if (fromId === toId) throw new BadRequestException('Cannot follow yourself');
    const existing = await this.repo.findEdge(fromId, toId, 'follow');
    if (existing?.status === 'active') {
      throw new ConflictException('Already following');
    }
    await this.repo.upsertEdge(fromId, toId, 'follow', 'active');
    return this.status(fromId, toId);
  }

  async unfollow(fromId: string, toId: string) {
    await this.repo.deleteEdge(fromId, toId, 'follow');
    return this.status(fromId, toId);
  }

  // ---------- Connect ----------
  async requestConnect(fromId: string, toId: string) {
    if (fromId === toId) {
      throw new BadRequestException('Cannot connect with yourself');
    }
    const mine = await this.repo.findEdge(fromId, toId, 'connect');
    const theirs = await this.repo.findEdge(toId, fromId, 'connect');
    if (mine?.status === 'active' && theirs?.status === 'active') {
      throw new ConflictException('Already connected');
    }
    if (mine?.status === 'pending') {
      throw new ConflictException('Request already sent');
    }
    if (theirs?.status === 'pending') {
      return this.acceptConnect(fromId, toId);
    }
    await this.repo.upsertEdge(fromId, toId, 'connect', 'pending');
    return this.status(fromId, toId);
  }

  async acceptConnect(userId: string, requester: string) {
    if (userId === requester) {
      throw new BadRequestException('Cannot accept yourself');
    }
    const incoming = await this.repo.findEdge(requester, userId, 'connect');
    if (!incoming || incoming.status !== 'pending') {
      throw new ConflictException('No pending connect request from this user');
    }
    await this.repo.upsertEdge(requester, userId, 'connect', 'active');
    await this.repo.upsertEdge(userId, requester, 'connect', 'active');
    return this.status(userId, requester);
  }

  async removeConnect(userId: string, other: string) {
    await this.repo.deleteEdge(userId, other, 'connect');
    await this.repo.deleteEdge(other, userId, 'connect');
    return this.status(userId, other);
  }

  // ---------- Friend ----------
  async requestFriend(fromId: string, toId: string) {
    if (fromId === toId) {
      throw new BadRequestException('Cannot befriend yourself');
    }
    const mine = await this.repo.findEdge(fromId, toId, 'friend');
    const theirs = await this.repo.findEdge(toId, fromId, 'friend');
    if (mine?.status === 'active' && theirs?.status === 'active') {
      throw new ConflictException('Already friends');
    }
    if (mine?.status === 'pending') {
      throw new ConflictException('Request already sent');
    }
    if (theirs?.status === 'pending') {
      return this.acceptFriend(fromId, toId);
    }
    await this.repo.upsertEdge(fromId, toId, 'friend', 'pending');
    return this.status(fromId, toId);
  }

  async acceptFriend(userId: string, requester: string) {
    if (userId === requester) {
      throw new BadRequestException('Cannot accept yourself');
    }
    const incoming = await this.repo.findEdge(requester, userId, 'friend');
    if (!incoming || incoming.status !== 'pending') {
      throw new ConflictException('No pending friend request from this user');
    }
    await this.repo.upsertEdge(requester, userId, 'friend', 'active');
    await this.repo.upsertEdge(userId, requester, 'friend', 'active');
    return this.status(userId, requester);
  }

  async removeFriend(userId: string, other: string) {
    await this.repo.deleteEdge(userId, other, 'friend');
    await this.repo.deleteEdge(other, userId, 'friend');
    return this.status(userId, other);
  }

  // ---------- Counts ----------
  async counts(userId: string, viewerId: string) {
    const [followers, connections, friends] = await Promise.all([
      this.repo.countIncoming(userId, 'follow'),
      this.repo.countOutgoing(userId, 'connect'),
      this.repo.countOutgoing(userId, 'friend'),
    ]);
    const isOwner = userId === viewerId;
    return isOwner
      ? { followers, connections, friends }
      : { followers, connections };
  }

  // ---------- Status for viewer against target ----------
  async status(viewerId: string, targetId: string) {
    const [
      following,
      connectMine,
      connectTheirs,
      friendMine,
      friendTheirs,
      blocked,
    ] = await Promise.all([
      this.repo.findEdge(viewerId, targetId, 'follow'),
      this.repo.findEdge(viewerId, targetId, 'connect'),
      this.repo.findEdge(targetId, viewerId, 'connect'),
      this.repo.findEdge(viewerId, targetId, 'friend'),
      this.repo.findEdge(targetId, viewerId, 'friend'),
      this.repo.findEdge(viewerId, targetId, 'block'),
    ]);

    const connectStatus =
      connectMine?.status === 'active' && connectTheirs?.status === 'active'
        ? 'connected'
        : connectMine?.status === 'pending'
          ? 'pending_outgoing'
          : connectTheirs?.status === 'pending'
            ? 'pending_incoming'
            : 'none';

    const friendStatus =
      friendMine?.status === 'active' && friendTheirs?.status === 'active'
        ? 'friends'
        : friendMine?.status === 'pending'
          ? 'pending_outgoing'
          : friendTheirs?.status === 'pending'
            ? 'pending_incoming'
            : 'none';

    return {
      following: following?.status === 'active',
      connectStatus,
      friendStatus,
      blocked: blocked?.status === 'blocked',
    };
  }
}
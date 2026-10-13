import { Controller, Get, Header, Param, Res } from '@nestjs/common';
import { Response } from 'express';
import * as dicebearCore from '@dicebear/core';
import * as dicebearCollection from '@dicebear/collection';

/**
 * Self-hosted DiceBear avatar endpoint.
 *
 * GET /avatar/:style/:seed.svg
 *
 * Deterministic per seed, cacheable for 1 year, no external calls.
 *
 * Node 20.19+ supports require(esm), so static imports of DiceBear v10 work
 * at runtime without a dynamic import shim. Under Jest, the moduleNameMapper
 * in test/jest-e2e.json swaps these imports for a lightweight mock — see
 * test/__mocks__/dicebear-*.js.
 *
 * Two DiceBear APIs are supported:
 *   v9:  createAvatar(style, opts).toString()
 *   v10: new Avatar(style, opts).toString()
 */

interface DiceBearRenderFn {
  (style: unknown, opts: { seed: string; size: number }): { toString(): string };
}
interface DiceBearCtor {
  new (style: unknown, opts: { seed: string; size: number }): { toString(): string };
}

const core = dicebearCore as unknown as {
  Avatar?: DiceBearCtor;
  createAvatar?: DiceBearRenderFn;
};

function renderSvg(style: unknown, seed: string): string {
  const opts = { seed, size: 256 };
  if (typeof core.Avatar === 'function') {
    return new core.Avatar(style, opts).toString();
  }
  if (typeof core.createAvatar === 'function') {
    return core.createAvatar(style, opts).toString();
  }
  throw new Error('DiceBear: no compatible render function found');
}

@Controller('avatar')
export class AvatarController {
  private readonly styles: Record<string, unknown>;

  constructor() {
    this.styles = {
      notionists: dicebearCollection.notionists,
      'notionists-neutral': dicebearCollection.notionistsNeutral,
    };
  }

  @Get(':style/:seed.svg')
  @Header('Cache-Control', 'public, max-age=31536000, immutable')
  async getSvg(
    @Param('style') style: string,
    @Param('seed') seedRaw: string,
    @Res() res: Response,
  ) {
    const seed = decodeURIComponent(seedRaw.replace(/\.svg$/, ''));
    const chosenStyle = this.styles[style] ?? dicebearCollection.notionists;
    const svg = renderSvg(chosenStyle, seed);

    res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
    res.send(svg);
  }
}
import {
  Body,
  Controller,
  Get,
  HttpCode,
  Logger,
  Param,
  Post,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { BffAuthService } from './bff-auth.service';
import { BffEnabledGuard } from '../guards/bff-enabled.guard';
import {
  renderInteractionPage,
  renderTokenPage,
  renderErrorPage,
} from './interaction-html';
import { InteractCompleteDto } from '../dto/interact-complete.dto';

@Controller('bff/auth')
@UseGuards(BffEnabledGuard)
export class BffAuthController {
  private readonly logger = new Logger(BffAuthController.name);

  constructor(private readonly bffAuth: BffAuthService) {}

  @Post('begin')
  @HttpCode(200)
  async begin() {
    return this.bffAuth.begin();
  }

  @Get('interact/:uid')
  async interactGet(
    @Param('uid') uid: string,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    const cookieHeader = (req.headers.cookie ?? '').toString();
    const sessionMatch = /_session=([^;]+)/.exec(cookieHeader);
    this.logger.log(
      '[BFF-DIAG] GET interact uid=' +
        uid.slice(0, 8) +
        ' host=' +
        req.headers.host +
        ' cookieLen=' +
        cookieHeader.length +
        ' session=' +
        (sessionMatch ? sessionMatch[1].slice(0, 16) + '...' : 'MISSING'),
    );
    try {
      const ctx = await this.bffAuth.getInteractionContext(req, res);
      if (ctx.kind === 'consent-done') {
        return;
      }
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.send(renderInteractionPage(uid));
    } catch (e) {
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res
        .status(400)
        .send(renderErrorPage('interact_failed', (e as Error).message));
    }
  }

  @Post('interact/:uid')
  async interactPost(
    @Param('uid') uid: string,
    @Body() body: InteractCompleteDto,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    try {
      await this.bffAuth.finishInteraction(
        uid,
        body.identifier,
        body.password,
        req,
        res,
      );
    } catch (e) {
      const error = this.maskCredentialErrors((e as Error).message);
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.status(200).send(renderInteractionPage(uid, error));
    }
  }

  @Get('callback')
  async callback(
    @Query()
    q: {
      code?: string;
      state?: string;
      error?: string;
      error_description?: string;
    },
    @Req() req: Request,
    @Res() res: Response,
  ) {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');

    if (q.error) {
      res
        .status(400)
        .send(renderErrorPage(q.error, q.error_description ?? 'no description'));
      return;
    }
    if (!q.code || !q.state) {
      res
        .status(400)
        .send(renderErrorPage('missing_params', 'code and state are required'));
      return;
    }

    try {
      const result = await this.bffAuth.completeCallback(q.code, q.state, {
        ip: req.ip ?? null,
        userAgent: (req.headers['user-agent'] as string) ?? null,
        deviceId: (req.headers['x-device-id'] as string) ?? null,
      });

      const appRedirect = process.env.OIDC_BFF_APP_REDIRECT;
      if (appRedirect) {
        const url = new URL(appRedirect);
        url.searchParams.set('access_token', result.accessToken);
        url.searchParams.set('refresh_token', result.refreshToken);
        url.searchParams.set('session_id', result.sessionId);
        url.searchParams.set('bff', '1');
        res.redirect(303, url.toString());
        return;
      }

      res.send(renderTokenPage(result));
    } catch (e) {
      this.logger.error('BFF callback error: ' + (e as Error).message);
      res
        .status(400)
        .send(renderErrorPage('exchange_failed', (e as Error).message));
    }
  }

  private maskCredentialErrors(msg: string): string {
    const lower = msg.toLowerCase();
    if (lower.includes('invalid credentials')) return 'Invalid credentials';
    if (lower.includes('account is not active')) return 'Account is not active';
    return msg;
  }
}
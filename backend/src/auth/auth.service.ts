import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class AuthService {
  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async login(passkey: string): Promise<{ accessToken: string }> {
    const expected = this.configService.get<string>('ADMIN_PASSKEY');

    if (!passkey || passkey !== expected) {
      throw new UnauthorizedException('Invalid security passkey.');
    }

    const accessToken = await this.jwtService.signAsync({
      role: 'admin',
    });

    return { accessToken };
  }
}

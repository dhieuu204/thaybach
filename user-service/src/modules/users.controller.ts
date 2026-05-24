import { Body, Controller, Delete, Get, Headers, Param, Post, Put } from '@nestjs/common';
import { UsersService } from './users.service';

@Controller()
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get('/health')
  health() {
    return { status: 'ok', service: 'user-service', stack: 'nodejs-nestjs' };
  }

  @Post('/api/users/register')
  register(@Body() body: any) {
    return this.users.register(body);
  }

  @Post('/api/users/login')
  login(@Body() body: any) {
    return this.users.login(body);
  }

  @Get('/api/users/me')
  me(@Headers('authorization') auth?: string) {
    return this.users.me(auth);
  }

  @Get('/api/users')
  list(@Headers('authorization') auth?: string) {
    return this.users.listUsers(auth);
  }

  @Get('/api/users/:id')
  get(@Param('id') id: string) {
    return this.users.getUser(Number(id));
  }

  @Put('/api/users/:id')
  update(@Param('id') id: string, @Body() body: any, @Headers('authorization') auth?: string) {
    return this.users.updateUser(Number(id), body, auth);
  }

  @Delete('/api/users/:id')
  deactivate(@Param('id') id: string, @Headers('authorization') auth?: string) {
    return this.users.deactivateUser(Number(id), auth);
  }
}

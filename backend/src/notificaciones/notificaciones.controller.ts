import { Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '@modules/auth/guards/jwt-auth.guard';
import { RolesGuard } from '@modules/auth/guards/roles.guard';
import { Roles } from '@modules/auth/decorators/roles.decorator';
import { NotificacionLogService } from './notificacion-log.service';

@Controller('notificaciones')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN', 'MODERADOR')
export class NotificacionesController {
  constructor(private readonly notificaciones: NotificacionLogService) {}

  @Get('estadisticas')
  stats() {
    return this.notificaciones.getStats();
  }

  @Get()
  findAll(
    @Query('estado') estado?: string,
    @Query('tipo') tipo?: string,
    @Query('q') q?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.notificaciones.findAll({
      estado,
      tipo,
      q,
      page: page ? Number(page) : undefined,
      limit: limit ? Number(limit) : undefined,
    });
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.notificaciones.findOne(id);
  }

  @Post(':id/reintentar')
  reintentar(@Param('id') id: string) {
    return this.notificaciones.reintentar(id);
  }
}

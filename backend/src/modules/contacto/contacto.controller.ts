import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { JwtAuthGuard } from '@modules/auth/guards/jwt-auth.guard';
import { RolesGuard } from '@modules/auth/guards/roles.guard';
import { Roles } from '@modules/auth/decorators/roles.decorator';
import { ContactoService } from './contacto.service';
import { CreateMensajeContactoDto } from './dto/create-mensaje-contacto.dto';
import { UpdateMensajeContactoDto } from './dto/update-mensaje-contacto.dto';

@Controller('contacto')
export class ContactoController {
  constructor(private readonly contactoService: ContactoService) {}

  @Post()
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  crear(
    @Body() dto: CreateMensajeContactoDto,
    @Headers('idempotency-key') idempotencyKey: string | undefined,
    @Req() req: any,
  ) {
    return this.contactoService.crear(dto, {
      idempotencyKey,
      ip: req.ip || req.socket?.remoteAddress,
    });
  }

  @Get('estadisticas')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'MODERADOR')
  estadisticas() {
    return this.contactoService.estadisticas();
  }

  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'MODERADOR')
  findAll(
    @Query('estado') estado?: string,
    @Query('q') q?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.contactoService.findAll({
      estado,
      q,
      page: page ? Number(page) : undefined,
      limit: limit ? Number(limit) : undefined,
    });
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'MODERADOR')
  findOne(@Param('id') id: string) {
    return this.contactoService.findOne(id);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'MODERADOR')
  update(@Param('id') id: string, @Body() dto: UpdateMensajeContactoDto) {
    return this.contactoService.update(id, dto);
  }

  @Post(':id/reintentar-notificacion')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'MODERADOR')
  reintentarNotificacion(@Param('id') id: string) {
    return this.contactoService.reintentarNotificacion(id);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  remove(@Param('id') id: string) {
    return this.contactoService.remove(id);
  }
}

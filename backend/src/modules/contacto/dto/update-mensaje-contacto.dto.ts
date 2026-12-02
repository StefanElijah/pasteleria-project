import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { EstadoMensajeContacto } from '@prisma/client';

export class UpdateMensajeContactoDto {
  @IsOptional()
  @IsEnum(EstadoMensajeContacto, {
    message: 'El estado del mensaje no es válido',
  })
  estado?: EstadoMensajeContacto;

  @IsOptional()
  @IsString()
  @MaxLength(5000, {
    message: 'La nota interna no puede superar 5000 caracteres',
  })
  notaInterna?: string;
}

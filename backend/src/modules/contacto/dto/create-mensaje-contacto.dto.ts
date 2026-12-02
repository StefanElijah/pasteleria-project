import {
  Equals,
  IsBoolean,
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { CONTACT_REASONS } from '../contacto.constants';

export class CreateMensajeContactoDto {
  @IsString()
  @MinLength(2, { message: 'El nombre debe tener al menos 2 caracteres' })
  @MaxLength(100, { message: 'El nombre no puede superar 100 caracteres' })
  @Matches(/\S/, { message: 'El nombre es obligatorio' })
  nombre!: string;

  @IsEmail({}, { message: 'El correo electrónico no es válido' })
  @MaxLength(254)
  email!: string;

  @IsOptional()
  @IsString()
  @MaxLength(30, { message: 'El teléfono no puede superar 30 caracteres' })
  @Matches(/^[0-9+()\s-]*$/, {
    message: 'El teléfono contiene caracteres inválidos',
  })
  telefono?: string;

  @IsIn(CONTACT_REASONS, {
    message: 'Debes seleccionar un motivo de contacto válido',
  })
  asunto!: string;

  @IsString()
  @MinLength(10, { message: 'El mensaje debe tener al menos 10 caracteres' })
  @MaxLength(5000, { message: 'El mensaje no puede superar 5000 caracteres' })
  @Matches(/\S/, { message: 'El mensaje es obligatorio' })
  mensaje!: string;

  @IsBoolean({ message: 'Debes aceptar la política de privacidad' })
  @Equals(true, { message: 'Debes aceptar la política de privacidad' })
  aceptaPrivacidad!: boolean;

  // Honeypot: los humanos lo dejan vacío
  @IsOptional()
  @IsString()
  @MaxLength(200)
  website?: string;
}

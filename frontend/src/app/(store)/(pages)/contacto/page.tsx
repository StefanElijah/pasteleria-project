'use client';

import { type ElementType, useState } from 'react';
import Link from 'next/link';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { toast } from 'sonner';
import {
    CheckCircle2,
    Clock3,
    Loader2,
    Mail,
    MapPin,
    Phone,
    Send,
    ShieldCheck,
} from 'lucide-react';
import { FaInstagram, FaWhatsapp } from 'react-icons/fa';
import api from '@/lib/axios';
import { CONTACT_INFO, CONTACT_REASONS } from '@/lib/contact';
import WhatsAppFloat from '@/components/contact/WhatsAppFloat';

const contactSchema = z.object({
    nombre: z
        .string()
        .min(2, 'El nombre debe tener al menos 2 caracteres')
        .max(100, 'El nombre no puede superar 100 caracteres'),
    email: z.string().email('Correo inválido'),
    telefono: z
        .string()
        .max(30, 'El teléfono no puede superar 30 caracteres')
        .optional()
        .or(z.literal('')),
    asunto: z
        .string()
        .min(1, 'Debes seleccionar un motivo de contacto')
        .max(150, 'El motivo no puede superar 150 caracteres')
        .refine((value) => (CONTACT_REASONS as readonly string[]).includes(value), {
            message: 'Selecciona un motivo de contacto válido',
        }),
    mensaje: z
        .string()
        .min(10, 'El mensaje debe tener al menos 10 caracteres')
        .max(5000, 'El mensaje no puede superar 5000 caracteres'),
    aceptaPrivacidad: z
        .boolean()
        .refine((value) => value === true, 'Debes aceptar la política de privacidad'),
    website: z.string().optional(),
});

type ContactForm = z.infer<typeof contactSchema>;

function makeIdempotencyKey() {
    if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
        return crypto.randomUUID();
    }
    return `${Date.now()}-${Math.random()}`;
}

interface ContactCardProps {
    href: string;
    icon: ElementType;
    title: string;
    value: string;
    hint: string;
    accent: string;
    external?: boolean;
}

function ContactCard({
    href,
    icon: Icon,
    title,
    value,
    hint,
    accent,
    external,
}: ContactCardProps) {
    return (
        <a
            href={href}
            target={external ? '_blank' : undefined}
            rel={external ? 'noopener noreferrer' : undefined}
            className="group flex flex-col rounded-2xl border border-sand/70 bg-warm-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-gold/25 hover:shadow-md"
        >
            <div className={`mb-4 flex h-12 w-12 items-center justify-center rounded-xl ${accent}`}>
                <Icon className="h-6 w-6" />
            </div>
            <p className="text-sm font-semibold text-chocolate">{title}</p>
            <p className="mt-1 text-sm text-muted-foreground">{value}</p>
            <p className="mt-3 text-xs font-medium text-muted-foreground/70 transition group-hover:text-gold-dark">
                {hint}
            </p>
        </a>
    );
}

export default function ContactoPage() {
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [enviado, setEnviado] = useState(false);
    const [ultimoEnvio, setUltimoEnvio] = useState<{ nombre: string; email: string } | null>(
        null,
    );
    const [errorEnvio, setErrorEnvio] = useState('');
    const [idempotencyKey, setIdempotencyKey] = useState(makeIdempotencyKey);
    const {
        register,
        handleSubmit,
        reset,
        control,
        watch,
        formState: { errors },
    } = useForm<ContactForm>({
        resolver: zodResolver(contactSchema),
        defaultValues: {
            nombre: '',
            email: '',
            telefono: '',
            asunto: '',
            mensaje: '',
            aceptaPrivacidad: false,
            website: '',
        },
    });

    const mensajeLength = watch('mensaje')?.length || 0;
    const motivoSeleccionado = watch('asunto');

    const onSubmit = async (data: ContactForm) => {
        setIsSubmitting(true);
        setErrorEnvio('');

        try {
            await api.post('/contacto', data, {
                headers: {
                    'Idempotency-Key': idempotencyKey,
                },
            });

            setUltimoEnvio({ nombre: data.nombre, email: data.email });
            setEnviado(true);
            setIdempotencyKey(makeIdempotencyKey());
            reset();

            toast.success('Mensaje enviado', {
                description: '¡Gracias por contactarnos! Te responderemos pronto.',
            });
        } catch (error: unknown) {
            const response = (
                error as {
                    response?: {
                        status?: number;
                        data?: { message?: string | string[] };
                    };
                }
            )?.response;
            const status = response?.status;
            const apiMessage = response?.data?.message;
            const message =
                status === 429
                    ? 'Demasiados intentos. Espera un minuto y vuelve a intentarlo.'
                    : apiMessage ||
                      'No pudimos enviar tu mensaje. Intenta nuevamente o escríbenos por correo.';
            setErrorEnvio(Array.isArray(message) ? message.join('. ') : message);
        } finally {
            setIsSubmitting(false);
        }
    };

    const enviarOtro = () => {
        setEnviado(false);
        setUltimoEnvio(null);
        setErrorEnvio('');
        setIdempotencyKey(makeIdempotencyKey());
        reset();
    };

    return (
        <div className="bg-gradient-to-b from-blush/20 via-transparent to-transparent">
            <div className="container mx-auto max-w-6xl px-4 py-10 sm:px-8 md:py-14 lg:px-12">
                {/* Hero */}
                <section className="mx-auto mb-10 max-w-3xl text-center md:mb-12">
                    <span className="inline-flex items-center rounded-full border border-gold/25 bg-warm-white px-3 py-1 text-xs font-semibold uppercase tracking-wider text-wine shadow-sm">
                        Contacto
                    </span>
                    <h1 className="mt-4 text-4xl font-bold tracking-tight text-chocolate sm:text-5xl">
                        Hablemos de tu próximo pedido
                    </h1>
                    <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                        Cuéntanos qué necesitas y te responderemos a la brevedad. Si prefieres
                        algo más directo, también puedes escribirnos por WhatsApp.
                    </p>
                    <div className="mt-6 flex flex-wrap items-center justify-center gap-2 text-xs font-medium text-muted-foreground sm:text-sm">
                        <span className="inline-flex items-center gap-2 rounded-full border border-gold/20 bg-warm-white px-3 py-1.5 shadow-sm">
                            <Clock3 className="h-4 w-4 text-gold-dark" />
                            Respondemos en menos de 24 h
                        </span>
                        <span className="inline-flex items-center gap-2 rounded-full border border-gold/20 bg-warm-white px-3 py-1.5 shadow-sm">
                            <ShieldCheck className="h-4 w-4 text-gold-dark" />
                            {CONTACT_INFO.schedule}
                        </span>
                    </div>
                </section>

                {/* Formulario protagonista */}
                <section className="mx-auto max-w-4xl">
                    <div className="rounded-3xl border border-gold/20 bg-warm-white p-6 shadow-xl shadow-blush/40 sm:p-8 md:p-10">
                        {enviado ? (
                            <div className="py-10 text-center" role="status" aria-live="polite">
                                <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-sage/15">
                                    <CheckCircle2 className="h-11 w-11 text-sage" />
                                </div>
                                <h2 className="text-2xl font-bold text-chocolate sm:text-3xl">
                                    ¡Mensaje enviado!
                                </h2>
                                <p className="mx-auto mt-3 max-w-md text-muted-foreground">
                                    {ultimoEnvio
                                        ? `Gracias, ${ultimoEnvio.nombre}. Te responderemos a ${ultimoEnvio.email} a la brevedad.`
                                        : 'Gracias por contactarnos. Te responderemos a la brevedad.'}
                                </p>
                                <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
                                    <Button
                                        onClick={enviarOtro}
                                        className="bg-primary"
                                    >
                                        Enviar otro mensaje
                                    </Button>
                                    <Button asChild variant="outline">
                                        <a
                                            href={CONTACT_INFO.whatsappUrl}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                        >
                                            <FaWhatsapp className="mr-2 h-4 w-4 text-green-600" />
                                            Escribir por WhatsApp
                                        </a>
                                    </Button>
                                </div>
                            </div>
                        ) : (
                            <>
                                <div className="mb-6 flex flex-col justify-between gap-2 border-b border-sand/70 pb-5 sm:flex-row sm:items-end">
                                    <div>
                                        <h2 className="text-2xl font-bold text-chocolate">
                                            Envíanos un mensaje
                                        </h2>
                                        <p className="mt-1 text-sm text-muted-foreground">
                                            Completa el formulario y te responderemos a la
                                            brevedad.
                                        </p>
                                    </div>
                                    <p className="text-xs text-muted-foreground/70">
                                        Los campos con <span className="text-gold-dark">*</span>{' '}
                                        son obligatorios
                                    </p>
                                </div>

                                <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
                                    <div className="hidden" aria-hidden="true">
                                        <label htmlFor="website">No completar</label>
                                        <Input
                                            id="website"
                                            {...register('website')}
                                            tabIndex={-1}
                                            autoComplete="off"
                                        />
                                    </div>

                                    <div className="grid gap-5 sm:grid-cols-2">
                                        <div>
                                            <label
                                                className="mb-1.5 block text-sm font-medium text-foreground"
                                                htmlFor="nombre"
                                            >
                                                Nombre completo <span className="text-gold-dark">*</span>
                                            </label>
                                            <Input
                                                id="nombre"
                                                {...register('nombre')}
                                                placeholder="Tu nombre"
                                                maxLength={100}
                                                autoComplete="name"
                                                aria-invalid={!!errors.nombre}
                                            />
                                            {errors.nombre && (
                                                <p className="mt-1 text-sm text-destructive">
                                                    {errors.nombre.message}
                                                </p>
                                            )}
                                        </div>

                                        <div>
                                            <label
                                                className="mb-1.5 block text-sm font-medium text-foreground"
                                                htmlFor="email"
                                            >
                                                Correo electrónico{' '}
                                                <span className="text-gold-dark">*</span>
                                            </label>
                                            <Input
                                                id="email"
                                                {...register('email')}
                                                placeholder="tu@correo.cl"
                                                type="email"
                                                maxLength={254}
                                                autoComplete="email"
                                                aria-invalid={!!errors.email}
                                            />
                                            {errors.email && (
                                                <p className="mt-1 text-sm text-destructive">
                                                    {errors.email.message}
                                                </p>
                                            )}
                                        </div>

                                        <div>
                                            <label
                                                className="mb-1.5 block text-sm font-medium text-foreground"
                                                htmlFor="telefono"
                                            >
                                                Teléfono{' '}
                                                <span className="font-normal text-muted-foreground/70">
                                                    (opcional)
                                                </span>
                                            </label>
                                            <Input
                                                id="telefono"
                                                {...register('telefono')}
                                                placeholder="+56 9 1234 5678"
                                                type="tel"
                                                maxLength={30}
                                                autoComplete="tel"
                                            />
                                            {errors.telefono && (
                                                <p className="mt-1 text-sm text-destructive">
                                                    {errors.telefono.message}
                                                </p>
                                            )}
                                        </div>

                                        <div>
                                            <label
                                                className="mb-1.5 block text-sm font-medium text-foreground"
                                                htmlFor="asunto"
                                            >
                                                Motivo de contacto{' '}
                                                <span className="text-gold-dark">*</span>
                                            </label>
                                            <Controller
                                                control={control}
                                                name="asunto"
                                                render={({ field }) => (
                                                    <Select
                                                        value={field.value}
                                                        onValueChange={field.onChange}
                                                    >
                                                        <SelectTrigger
                                                            id="asunto"
                                                            className="w-full"
                                                            aria-invalid={!!errors.asunto}
                                                        >
                                                            <SelectValue placeholder="Selecciona un motivo" />
                                                        </SelectTrigger>
                                                        <SelectContent>
                                                            {CONTACT_REASONS.map((motivo) => (
                                                                <SelectItem
                                                                    key={motivo}
                                                                    value={motivo}
                                                                >
                                                                    {motivo}
                                                                </SelectItem>
                                                            ))}
                                                        </SelectContent>
                                                    </Select>
                                                )}
                                            />
                                            {errors.asunto && (
                                                <p className="mt-1 text-sm text-destructive">
                                                    {errors.asunto.message}
                                                </p>
                                            )}
                                            {motivoSeleccionado === 'Otro' &&
                                                !errors.asunto && (
                                                    <p className="mt-1 text-xs text-muted-foreground/70">
                                                        Cuéntanos el motivo en el mensaje.
                                                    </p>
                                                )}
                                        </div>
                                    </div>

                                    <div>
                                        <label
                                            className="mb-1.5 block text-sm font-medium text-foreground"
                                            htmlFor="mensaje"
                                        >
                                            Mensaje <span className="text-gold-dark">*</span>
                                        </label>
                                        <Textarea
                                            id="mensaje"
                                            {...register('mensaje')}
                                            placeholder="Cuéntanos qué necesitas: productos, fechas, cantidades, ocasión especial..."
                                            rows={8}
                                            maxLength={5000}
                                            className="min-h-[240px] resize-y text-base md:min-h-[280px]"
                                            aria-invalid={!!errors.mensaje}
                                            aria-describedby="mensaje-ayuda"
                                        />
                                        <div className="mt-1.5 flex items-start justify-between gap-3">
                                            <div id="mensaje-ayuda">
                                                {errors.mensaje ? (
                                                    <p className="text-sm text-destructive">
                                                        {errors.mensaje.message}
                                                    </p>
                                                ) : (
                                                    <p className="text-xs text-muted-foreground/70">
                                                        Mientras más detalle nos des, mejor podremos
                                                        ayudarte.
                                                    </p>
                                                )}
                                            </div>
                                            <span className="shrink-0 text-xs text-muted-foreground/70">
                                                {mensajeLength}/5000
                                            </span>
                                        </div>
                                    </div>

                                    <div>
                                        <div className="flex items-start gap-3">
                                            <Controller
                                                control={control}
                                                name="aceptaPrivacidad"
                                                render={({ field }) => (
                                                    <Checkbox
                                                        id="aceptaPrivacidad"
                                                        checked={field.value}
                                                        onCheckedChange={(checked) =>
                                                            field.onChange(checked === true)
                                                        }
                                                        className="mt-0.5"
                                                    />
                                                )}
                                            />
                                            <label
                                                htmlFor="aceptaPrivacidad"
                                                className="text-sm leading-snug text-muted-foreground"
                                            >
                                                Acepto la{' '}
                                                <Link
                                                    href="/privacidad-y-seguridad"
                                                    className="text-wine underline underline-offset-2"
                                                >
                                                    política de privacidad
                                                </Link>{' '}
                                                y el tratamiento de mis datos para responder esta
                                                consulta.
                                            </label>
                                        </div>
                                        {errors.aceptaPrivacidad && (
                                            <p className="mt-1 text-sm text-destructive">
                                                {errors.aceptaPrivacidad.message}
                                            </p>
                                        )}
                                    </div>

                                    {errorEnvio && (
                                        <div className="rounded-xl border border-destructive/20 bg-destructive/10 px-4 py-3 text-sm text-destructive">
                                            {errorEnvio}{' '}
                                            <a
                                                href={`mailto:${CONTACT_INFO.email}`}
                                                className="font-medium underline"
                                            >
                                                Escribir por correo
                                            </a>
                                        </div>
                                    )}

                                    <div className="flex flex-col gap-3 border-t border-sand/70 pt-5 sm:flex-row sm:items-center sm:justify-between">
                                        <p className="text-xs text-muted-foreground/70">
                                            Tus datos se usan solo para responder tu consulta.
                                        </p>
                                        <Button
                                            type="submit"
                                            size="lg"
                                            disabled={isSubmitting}
                                            className="w-full bg-primary sm:w-auto"
                                        >
                                            {isSubmitting ? (
                                                <>
                                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                                    Enviando...
                                                </>
                                            ) : (
                                                <>
                                                    <Send className="mr-2 h-4 w-4" />
                                                    Enviar mensaje
                                                </>
                                            )}
                                        </Button>
                                    </div>
                                </form>
                            </>
                        )}
                    </div>
                </section>

                {/* Canales de contacto */}
                <section className="mx-auto mt-14 max-w-5xl">
                    <div className="mb-5 text-center">
                        <h2 className="text-2xl font-bold text-chocolate">
                            También puedes contactarnos así
                        </h2>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Elige el canal que prefieras; estamos para ayudarte.
                        </p>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        <ContactCard
                            href={CONTACT_INFO.whatsappUrl}
                            icon={FaWhatsapp}
                            title="WhatsApp"
                            value={CONTACT_INFO.phoneDisplay}
                            hint="Respuesta rápida →"
                            accent="bg-sage/15 text-sage"
                            external
                        />
                        <ContactCard
                            href={`mailto:${CONTACT_INFO.email}`}
                            icon={Mail}
                            title="Correo"
                            value={CONTACT_INFO.email}
                            hint="Escríbenos →"
                            accent="bg-blush text-wine"
                        />
                        <ContactCard
                            href={`tel:${CONTACT_INFO.phoneE164}`}
                            icon={Phone}
                            title="Teléfono"
                            value={CONTACT_INFO.phoneDisplay}
                            hint={CONTACT_INFO.schedule}
                            accent="bg-gold/15 text-gold-dark"
                        />
                        <ContactCard
                            href={CONTACT_INFO.mapsUrl}
                            icon={MapPin}
                            title="Visítanos"
                            value={CONTACT_INFO.address}
                            hint="Ver en Google Maps →"
                            accent="bg-blush text-wine"
                            external
                        />
                    </div>

                    <p className="mt-6 flex items-center justify-center gap-2 text-sm text-muted-foreground">
                        <FaInstagram className="h-4 w-4 text-gold-dark" />
                        Síguenos en{' '}
                        <a
                            href={CONTACT_INFO.instagramUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-medium text-wine underline-offset-2 hover:underline"
                        >
                            {CONTACT_INFO.instagramHandle}
                        </a>
                    </p>
                </section>
            </div>

            <WhatsAppFloat />
        </div>
    );
}

'use client';
import { useState } from 'react';
import Link from 'next/link';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { toast } from 'sonner';
import {
    CheckCircle2,
    Loader2,
    Mail,
    MapPin,
    Phone,
    Send,
} from 'lucide-react';
import { FaInstagram, FaWhatsapp } from 'react-icons/fa';
import api from '@/lib/axios';
import { CONTACT_INFO } from '@/lib/contact';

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
        .max(150, 'El asunto no puede superar 150 caracteres')
        .optional()
        .or(z.literal('')),
    mensaje: z
        .string()
        .min(10, 'El mensaje debe tener al menos 10 caracteres')
        .max(5000, 'El mensaje no puede superar 5000 caracteres'),
    aceptaPrivacidad: z
        .boolean()
        .refine((value) => value === true, 'Debes aceptar la política de privacidad'),
    website: z.string().optional(), // honeypot
});

type ContactForm = z.infer<typeof contactSchema>;

function makeIdempotencyKey() {
    if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
        return crypto.randomUUID();
    }
    return `${Date.now()}-${Math.random()}`;
}

export default function ContactoPage() {
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [enviado, setEnviado] = useState(false);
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

    const onSubmit = async (data: ContactForm) => {
        setIsSubmitting(true);
        setErrorEnvio('');

        try {
            await api.post('/contacto', data, {
                headers: {
                    'Idempotency-Key': idempotencyKey,
                },
            });

            setEnviado(true);
            setIdempotencyKey(makeIdempotencyKey());
            reset();
            toast.success('Mensaje enviado', {
                description: '¡Gracias por contactarnos! Te responderemos pronto.',
            });
        } catch (error: any) {
            const status = error?.response?.status;
            const message =
                status === 429
                    ? 'Demasiados intentos. Espera un minuto y vuelve a intentarlo.'
                    : error?.response?.data?.message ||
                      'No pudimos enviar tu mensaje. Intenta nuevamente o escríbenos por correo.';
            setErrorEnvio(Array.isArray(message) ? message.join('. ') : message);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="container mx-auto py-12 px-4 sm:px-8 md:px-16 lg:px-24 xl:px-28 2xl:px-32 max-w-5xl">
            <div className="text-center mb-8">
                <h1 className="text-4xl font-bold text-rose-600 mb-2">Pastelería Mil Sabores</h1>
                <p className="text-gray-600 text-lg">Contáctanos para más información</p>
            </div>

            <div className="grid md:grid-cols-2 gap-8">
                {/* Formulario */}
                <div className="bg-white rounded-lg shadow-md p-6">
                    <h2 className="text-2xl font-semibold mb-4">Envíanos un mensaje</h2>

                    {enviado ? (
                        <div className="text-center py-10">
                            <div className="mx-auto w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mb-4">
                                <CheckCircle2 className="w-9 h-9 text-green-600" />
                            </div>
                            <h3 className="text-xl font-semibold mb-2">¡Mensaje enviado!</h3>
                            <p className="text-gray-600 mb-6">
                                Recibimos tu consulta. Te responderemos a la brevedad.
                            </p>
                            <Button variant="outline" onClick={() => setEnviado(false)}>
                                Enviar otro mensaje
                            </Button>
                        </div>
                    ) : (
                        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
                            <div className="hidden" aria-hidden="true">
                                <label htmlFor="website">No completar</label>
                                <Input
                                    id="website"
                                    {...register('website')}
                                    tabIndex={-1}
                                    autoComplete="off"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium mb-1" htmlFor="nombre">
                                    Nombre completo *
                                </label>
                                <Input
                                    id="nombre"
                                    {...register('nombre')}
                                    placeholder="Tu nombre"
                                    maxLength={100}
                                    autoComplete="name"
                                />
                                {errors.nombre && (
                                    <p className="text-red-500 text-sm mt-1">{errors.nombre.message}</p>
                                )}
                            </div>

                            <div>
                                <label className="block text-sm font-medium mb-1" htmlFor="email">
                                    Correo electrónico *
                                </label>
                                <Input
                                    id="email"
                                    {...register('email')}
                                    placeholder="tu@correo.cl"
                                    type="email"
                                    maxLength={254}
                                    autoComplete="email"
                                />
                                {errors.email && (
                                    <p className="text-red-500 text-sm mt-1">{errors.email.message}</p>
                                )}
                            </div>

                            <div className="grid sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium mb-1" htmlFor="telefono">
                                        Teléfono (opcional)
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
                                        <p className="text-red-500 text-sm mt-1">
                                            {errors.telefono.message}
                                        </p>
                                    )}
                                </div>
                                <div>
                                    <label className="block text-sm font-medium mb-1" htmlFor="asunto">
                                        Asunto (opcional)
                                    </label>
                                    <Input
                                        id="asunto"
                                        {...register('asunto')}
                                        placeholder="¿En qué podemos ayudarte?"
                                        maxLength={150}
                                    />
                                    {errors.asunto && (
                                        <p className="text-red-500 text-sm mt-1">
                                            {errors.asunto.message}
                                        </p>
                                    )}
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium mb-1" htmlFor="mensaje">
                                    Mensaje *
                                </label>
                                <Textarea
                                    id="mensaje"
                                    {...register('mensaje')}
                                    placeholder="Escribe tu mensaje..."
                                    rows={6}
                                    maxLength={5000}
                                />
                                <div className="flex justify-between mt-1">
                                    {errors.mensaje ? (
                                        <p className="text-red-500 text-sm">
                                            {errors.mensaje.message}
                                        </p>
                                    ) : (
                                        <span />
                                    )}
                                    <span className="text-xs text-gray-400">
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
                                        className="text-sm text-gray-600 leading-snug"
                                    >
                                        Acepto la{' '}
                                        <Link
                                            href="/privacidad-y-seguridad"
                                            className="text-rose-600 underline underline-offset-2"
                                        >
                                            política de privacidad
                                        </Link>{' '}
                                        y el tratamiento de mis datos para responder esta consulta.
                                    </label>
                                </div>
                                {errors.aceptaPrivacidad && (
                                    <p className="text-red-500 text-sm mt-1">
                                        {errors.aceptaPrivacidad.message}
                                    </p>
                                )}
                            </div>

                            {errorEnvio && (
                                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                                    {errorEnvio}{' '}
                                    <a
                                        href={`mailto:${CONTACT_INFO.email}`}
                                        className="underline font-medium"
                                    >
                                        Escribir por correo
                                    </a>
                                </div>
                            )}

                            <Button type="submit" disabled={isSubmitting} className="w-full">
                                {isSubmitting ? (
                                    <>
                                        <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Enviando...
                                    </>
                                ) : (
                                    <>
                                        <Send className="w-4 h-4 mr-2" /> Enviar mensaje
                                    </>
                                )}
                            </Button>
                        </form>
                    )}
                </div>

                {/* Información de contacto */}
                <div className="bg-gray-50 rounded-lg shadow-md p-6">
                    <h2 className="text-2xl font-semibold mb-4">Información de contacto</h2>
                    <div className="space-y-4">
                        <a
                            href={`tel:${CONTACT_INFO.phoneE164}`}
                            className="flex items-center gap-3 hover:text-rose-600 transition-colors"
                        >
                            <Phone className="w-5 h-5 text-rose-600" />
                            <span>{CONTACT_INFO.phoneDisplay}</span>
                        </a>
                        <a
                            href={`mailto:${CONTACT_INFO.email}`}
                            className="flex items-center gap-3 hover:text-rose-600 transition-colors"
                        >
                            <Mail className="w-5 h-5 text-rose-600" />
                            <span>{CONTACT_INFO.email}</span>
                        </a>
                        <a
                            href={CONTACT_INFO.mapsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-3 hover:text-rose-600 transition-colors"
                        >
                            <MapPin className="w-5 h-5 text-rose-600" />
                            <span>{CONTACT_INFO.address}</span>
                        </a>
                        <a
                            href={CONTACT_INFO.instagramUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-3 hover:text-rose-600 transition-colors"
                        >
                            <FaInstagram className="w-5 h-5 text-rose-600" />
                            <span>{CONTACT_INFO.instagramHandle}</span>
                        </a>
                    </div>

                    <hr className="my-6" />

                    <div className="text-center">
                        <p className="text-gray-600">Horario de atención</p>
                        <p className="font-medium">{CONTACT_INFO.schedule}</p>
                        <p className="text-gray-600 mt-3">
                            ¿Tienes una solicitud especial? Escríbenos por WhatsApp.
                        </p>
                        <Button asChild className="mt-4 bg-green-600 hover:bg-green-700">
                            <a
                                href={CONTACT_INFO.whatsappUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                            >
                                <FaWhatsapp className="w-5 h-5 mr-2" /> Abrir WhatsApp
                            </a>
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
}

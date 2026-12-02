'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { FaFacebook, FaInstagram, FaWhatsapp } from 'react-icons/fa';
import { CreditCard, Wallet, DollarSign, Mail, Phone } from 'lucide-react';
import { CONTACT_INFO } from '@/lib/contact';

export default function Footer() {
    const pathname = usePathname();
    return (
        <footer className="mt-16 border-t border-gold/20 bg-wine-dark text-cream/70">
            <div className="container mx-auto px-4 py-14 sm:px-8 md:px-16 lg:px-24 xl:px-28 2xl:px-32">
                <div className="grid grid-cols-2 gap-x-6 gap-y-9 md:grid-cols-2 lg:grid-cols-4 lg:gap-12">
                    {/* Compañía */}
                    <div className="col-span-2 md:col-span-2 lg:col-span-1">
                        <h5 className="font-heading text-2xl text-cream">Pastelería Mil Sabores</h5>
                        <span className="mt-3 block h-px w-10 bg-gold/70" />
                        <p className="mt-4 text-sm leading-relaxed text-cream/65">La mejor pastelería artesanal en Chile, endulzando tus momentos especiales desde 1995.</p>
                        <div className="mt-5 flex gap-3">
                            <a href="#" aria-label="Facebook" className="flex h-9 w-9 items-center justify-center rounded-full border border-cream/15 text-cream/70 transition-colors hover:border-gold/60 hover:text-gold">
                                <FaFacebook className="w-4 h-4" />
                            </a>
                            <a href={CONTACT_INFO.instagramUrl} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="flex h-9 w-9 items-center justify-center rounded-full border border-cream/15 text-cream/70 transition-colors hover:border-gold/60 hover:text-gold">
                                <FaInstagram className="w-4 h-4" />
                            </a>
                            <a href={CONTACT_INFO.whatsappUrl} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" className="flex h-9 w-9 items-center justify-center rounded-full border border-cream/15 text-cream/70 transition-colors hover:border-gold/60 hover:text-gold">
                                <FaWhatsapp className="w-4 h-4" />
                            </a>
                        </div>
                    </div>

                    {/* Enlaces rápidos */}
                    <div>
                        <h5 className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">Enlaces Rápidos</h5>
                        <ul className="mt-4 space-y-2.5 text-sm">
                            {pathname === '/' ? (
                                <li><button onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} className="cursor-pointer text-cream/65 transition-colors hover:text-gold">Inicio</button></li>
                            ) : (
                                <li><Link href="/" className="text-cream/65 transition-colors hover:text-gold">Inicio</Link></li>
                            )}
                            <li><Link href="/nosotros" className="text-cream/65 transition-colors hover:text-gold">Quienes Somos</Link></li>
                            <li><Link href="/contacto" className="text-cream/65 transition-colors hover:text-gold">Contáctanos</Link></li>
                        </ul>
                    </div>

                    {/* Políticas */}
                    <div>
                        <h5 className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">Políticas</h5>
                        <ul className="mt-4 space-y-2.5 text-sm">
                            <li><Link href="/terminos-y-condiciones" className="text-cream/65 transition-colors hover:text-gold">Términos y Condiciones</Link></li>
                            <li><Link href="/privacidad-y-seguridad" className="text-cream/65 transition-colors hover:text-gold">Privacidad y Seguridad</Link></li>
                            <li><Link href="/devolucion-y-reembolso" className="text-cream/65 transition-colors hover:text-gold">Devolución y Reembolso</Link></li>
                            <li><Link href="/calidad-e-inocuidad" className="text-cream/65 transition-colors hover:text-gold">Calidad e Inocuidad</Link></li>
                            <li><Link href="/entrega-y-envios" className="text-cream/65 transition-colors hover:text-gold">Entrega y Envíos</Link></li>
                        </ul>
                    </div>

                    {/* Contacto y métodos de pago */}
                    <div className="col-span-2 md:col-span-2 lg:col-span-1">
                        <h5 className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">Contacto</h5>
                        <div className="mt-4 space-y-2.5 text-sm">
                            <a href={CONTACT_INFO.mapsUrl} target="_blank" rel="noopener noreferrer" className="flex items-start gap-2 text-cream/65 transition-colors hover:text-gold">
                                <span className="text-gold">📍</span> {CONTACT_INFO.address}
                            </a>
                            <a href={`tel:${CONTACT_INFO.phoneE164}`} className="flex items-center gap-2 text-cream/65 transition-colors hover:text-gold">
                                <Phone className="w-4 h-4 text-gold/80" /> {CONTACT_INFO.phoneDisplay}
                            </a>
                            <a href={`mailto:${CONTACT_INFO.email}`} className="flex items-center gap-2 text-cream/65 transition-colors hover:text-gold">
                                <Mail className="w-4 h-4 text-gold/80" /> {CONTACT_INFO.email}
                            </a>
                        </div>
                        <h5 className="mt-6 text-xs font-semibold uppercase tracking-[0.2em] text-gold">Formas de Pago</h5>
                        <div className="mt-4 flex gap-2.5">
                            <span className="flex h-9 w-11 items-center justify-center rounded-lg border border-cream/15 text-cream/70"><CreditCard className="w-5 h-5" /></span>
                            <span className="flex h-9 w-11 items-center justify-center rounded-lg border border-cream/15 text-cream/70"><DollarSign className="w-5 h-5" /></span>
                            <span className="flex h-9 w-11 items-center justify-center rounded-lg border border-cream/15 text-cream/70"><Wallet className="w-5 h-5" /></span>
                        </div>
                    </div>
                </div>

                <hr className="my-8 border-cream/10" />

                <p className="text-center text-xs tracking-wide text-cream/45">© {new Date().getFullYear()} Pastelería Mil Sabores. Todos los derechos reservados.</p>
            </div>
        </footer>
    );
}

'use client';

import { FaWhatsapp } from 'react-icons/fa';
import { CONTACT_INFO } from '@/lib/contact';

export default function WhatsAppFloat() {
    return (
        <a
            href={CONTACT_INFO.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Escríbenos por WhatsApp"
            className="group fixed bottom-5 right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-[#5f7258] text-cream shadow-lg shadow-[#5f7258]/30 transition hover:scale-105 hover:bg-[#4f6149] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sage/40 sm:bottom-6 sm:right-6"
        >
            <FaWhatsapp className="h-7 w-7" />
            <span className="pointer-events-none absolute right-16 hidden whitespace-nowrap rounded-lg bg-wine-dark px-3 py-1.5 text-xs font-medium text-cream opacity-0 shadow-lg transition-opacity group-hover:opacity-100 sm:block">
                ¿Dudas? Escríbenos
            </span>
        </a>
    );
}

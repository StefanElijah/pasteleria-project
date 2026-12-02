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
            className="group fixed bottom-5 right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-green-600 text-white shadow-lg shadow-green-600/30 transition hover:scale-105 hover:bg-green-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-green-300 sm:bottom-6 sm:right-6"
        >
            <FaWhatsapp className="h-7 w-7" />
            <span className="pointer-events-none absolute right-16 hidden whitespace-nowrap rounded-lg bg-gray-900 px-3 py-1.5 text-xs font-medium text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100 sm:block">
                ¿Dudas? Escríbenos
            </span>
        </a>
    );
}

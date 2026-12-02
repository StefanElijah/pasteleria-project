'use client';

import { Clock3 } from 'lucide-react';

export default function Header() {
    return (
        <header className="bg-wine-dark text-cream/90">
            <div className="container mx-auto flex items-center justify-center gap-2 px-4 py-2 text-center text-[10px] font-semibold uppercase tracking-[0.18em] sm:text-[11px]">
                <Clock3 className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
                <span>Horario: Lun - Sáb 9:00 AM - 21:00 PM</span>
            </div>
        </header>
    );
}

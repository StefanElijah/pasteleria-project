'use client';
import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Product } from '@/types';
import { useCartStore } from '@/store/cartStore';
import { Button } from '@/components/ui/button';
import { formatPrice } from '@/lib/format';

export default function ProductCard({ product }: { product: Product }) {
    const addItem = useCartStore((state) => state.addItem);
    const [isLoading, setIsLoading] = useState(false);

    const handleAddToCart = async () => {
        setIsLoading(true);
        try {
            await addItem(product.id, 1);
        } finally {
            setIsLoading(false);
        }
    };

    if (!product.activo) return null;

    return (
        <div className="group flex flex-col rounded-2xl overflow-hidden border border-sand/80 shadow-[0_2px_10px_rgb(58_42_36/0.04)] hover:shadow-[0_14px_32px_rgb(58_42_36/0.1)] hover:border-gold/50 transition-all duration-300 bg-card h-full">
            <Link href={`/products/${product.slug}`} className="block overflow-hidden">
                <div className="relative h-48 sm:h-52 md:h-56 lg:h-56 xl:h-64 2xl:h-72 bg-muted overflow-hidden">
                    {(() => {
                        const imgSrc = product.imagenPrincipal || product.imagenes?.[0];
                        return imgSrc ? (
                            <Image
                                src={imgSrc}
                                alt={product.nombre}
                                fill
                                className="object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                                loading="eager"
                            />
                        ) : (
                            <div className="w-full h-full flex items-center justify-center text-muted-foreground" />
                        );
                    })()}
                </div>
            </Link>
            <div className="flex flex-col flex-1 px-3 sm:px-4 py-3">
                <Link href={`/products/${product.slug}`}>
                    <h2 className="text-sm sm:text-base font-medium leading-snug text-chocolate transition-colors hover:text-wine line-clamp-2 min-h-[2.5rem] sm:min-h-[3rem]">
                        {product.nombre}
                    </h2>
                </Link>
                <div className="mt-auto pt-2">
                    <p className="text-lg sm:text-xl font-semibold text-wine">
                        ${formatPrice(product.precio)}
                    </p>
                    <Button
                        onClick={handleAddToCart}
                        disabled={isLoading}
                        variant="outline"
                        className="w-full mt-2 border-wine/25 text-wine hover:border-wine hover:bg-wine hover:text-cream"
                    >
                        {isLoading ? 'Agregando...' : 'Agregar al Carrito'}
                    </Button>
                </div>
            </div>
        </div>
    );
}

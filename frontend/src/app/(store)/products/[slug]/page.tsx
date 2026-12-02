// app/products/[slug]/page.tsx
'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import api from '@/lib/axios';
import { Product } from '@/types';
import Image from 'next/image';
import { useCartStore } from '@/store/cartStore';
import { useBreadcrumbStore } from '@/store/breadcrumbStore';
import { BreadcrumbNav } from '@/components/ui/breadcrumb-nav';
import { Button } from '@/components/ui/button';
import { formatPrice } from '@/lib/format';

export default function ProductDetailPage() {
    const { slug } = useParams();
    const [product, setProduct] = useState<Product | null>(null);
    const [selectedImage, setSelectedImage] = useState<string | null>(null);
    const [quantity, setQuantity] = useState(1);
    const [loading, setLoading] = useState(true);
    const addItem = useCartStore((state) => state.addItem);
    const [isAdding, setIsAdding] = useState(false);
    const { setLastLabel, setMiddle, clearAll } = useBreadcrumbStore();

    useEffect(() => {
        if (slug) {
            api.get(`/products/slug/${slug}`)
                .then(({ data }) => {
                    setProduct(data);
                    setSelectedImage(data.imagenPrincipal || data.imagenes?.[0] || null);
                    setLastLabel(data.nombre);
                    if (data.categoria) {
                        setMiddle(data.categoria.nombre, `/categoria/${data.categoria.slug}`);
                    }
                })
                .finally(() => setLoading(false));
        }
        return () => clearAll();
    }, [slug, setLastLabel, setMiddle, clearAll]);

    const handleAddToCart = async () => {
        if (!product) return;
        setIsAdding(true);
        try {
            await addItem(product.id, quantity);
        } finally {
            setIsAdding(false);
        }
    };

    const mainImage = selectedImage || product?.imagenPrincipal || product?.imagenes?.[0];
    const allImages = [
        ...(product?.imagenPrincipal ? [product.imagenPrincipal] : []),
        ...(product?.imagenes || []),
    ];

    if (loading) return <div className="py-16 text-center font-accent text-2xl text-wine">Cargando...</div>;
    if (!product) return <div className="py-16 text-center text-muted-foreground">Producto no encontrado</div>;

    return (
        <div className="container mx-auto px-4 sm:px-8 md:px-16 lg:px-24 xl:px-28 2xl:px-32 py-8 sm:py-12">
            <BreadcrumbNav />
            <div className="grid gap-8 md:grid-cols-2 lg:gap-14">
                <div className="space-y-4">
                    {mainImage ? (
                        <>
                            <div className="relative h-96 overflow-hidden rounded-2xl border border-sand/70 bg-warm-white p-3 shadow-[0_2px_16px_rgb(58_42_36/0.05)]">
                                <div className="relative h-full w-full overflow-hidden rounded-xl bg-muted/60">
                                    <Image
                                        src={mainImage}
                                        alt={product.nombre}
                                        fill
                                        className="object-contain"
                                        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                                    />
                                </div>
                            </div>
                            {allImages.length > 1 && (
                                <div className="flex gap-2 overflow-x-auto pb-1">
                                    {allImages.map((url, idx) => (
                                        <button
                                            key={idx}
                                            onClick={() => setSelectedImage(url)}
                                            className={`relative h-24 w-24 flex-shrink-0 overflow-hidden rounded-xl border-2 bg-warm-white transition-colors ${
                                                url === mainImage
                                                    ? 'border-gold'
                                                    : 'border-sand/60 hover:border-gold/50'
                                            }`}
                                        >
                                            <Image
                                                src={url}
                                                alt={`${product.nombre} ${idx + 1}`}
                                                fill
                                                className="object-cover"
                                                sizes="96px"
                                            />
                                        </button>
                                    ))}
                                </div>
                            )}
                        </>
                    ) : (
                        <div className="flex h-96 items-center justify-center rounded-2xl border border-sand/70 bg-muted/60 text-muted-foreground">
                            Sin imagen
                        </div>
                    )}
                </div>

                <div className="lg:pt-2">
                    <p className="font-accent text-2xl text-gold-dark">Elaborado artesanalmente</p>
                    <div className="mt-1 flex items-center gap-3">
                        <h1 className="text-3xl font-semibold text-chocolate sm:text-4xl">{product.nombre}</h1>
                    </div>
                    <span className="mt-4 block h-px w-16 bg-gold/70" />
                    <p className="mt-4 font-heading text-3xl font-semibold text-wine">${formatPrice(product.precio)}</p>
                    {product.precioComparacion && (
                        <p className="mt-1 text-sm text-muted-foreground/70 line-through">
                            ${formatPrice(product.precioComparacion)}
                        </p>
                    )}
                    <p className="mt-5 leading-relaxed text-muted-foreground">{product.descripcion}</p>
                    <div className="mt-8 flex flex-wrap items-center gap-4">
                        <div className="flex items-center rounded-full border border-sand bg-warm-white">
                            <button
                                onClick={() => setQuantity(Math.max(1, quantity - 1))}
                                className="px-3.5 py-2 text-lg text-wine transition-colors hover:text-gold-dark"
                                aria-label="Disminuir cantidad"
                            >
                                −
                            </button>
                            <span className="min-w-10 border-x border-sand px-4 py-2 text-center text-sm font-semibold">{quantity}</span>
                            <button
                                onClick={() => setQuantity(quantity + 1)}
                                className="px-3.5 py-2 text-lg text-wine transition-colors hover:text-gold-dark"
                                aria-label="Aumentar cantidad"
                            >
                                +
                            </button>
                        </div>
                        <Button onClick={handleAddToCart} disabled={isAdding} size="lg" className="px-6">
                            {isAdding ? 'Agregando...' : 'Agregar al Carrito'}
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
}

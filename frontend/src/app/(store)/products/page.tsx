// app/products/page.tsx
'use client';
import { useEffect, useState } from 'react';
import api from '@/lib/axios';
import { Product } from '@/types';
import ProductCard from '@/components/products/ProductCard';
import { BreadcrumbNav } from '@/components/ui/breadcrumb-nav';

export default function ProductsPage() {
    const [products, setProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        api.get('/products')
            .then(({ data }) => setProducts(data))
            .finally(() => setLoading(false));
    }, []);

    if (loading) {
        return (
            <div className="container mx-auto px-4 py-10 flex justify-center items-center min-h-[50vh]">
                <div className="animate-pulse font-accent text-2xl text-wine">
                    Cargando nuestro catálogo...
                </div>
            </div>
        );
    }

    return (
        <div className="container mx-auto px-4 sm:px-8 md:px-16 lg:px-24 xl:px-28 2xl:px-32 py-8 sm:py-12">
            <BreadcrumbNav />

            <div className="mx-auto mb-10 max-w-2xl text-center">
                <p className="font-accent text-2xl text-gold-dark">Nuestra vitrina</p>
                <h1 className="mt-1 text-3xl font-semibold text-chocolate sm:text-4xl">Todos nuestros productos</h1>
                <div className="store-rule mt-4 flex items-center justify-center gap-3">
                    <span className="h-1.5 w-1.5 rotate-45 bg-gold" />
                </div>
                <p className="mt-4 text-sm text-muted-foreground sm:text-base">
                    Explora nuestra selección completa de pastelería artesanal.
                </p>
            </div>

            {products.length === 0 ? (
                <div className="py-10 text-center text-muted-foreground">
                    No se encontraron productos en este momento.
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 2xl:grid-cols-4 gap-3 sm:gap-4">
                    {products.map((product) => (
                        <ProductCard key={product.id} product={product} />
                    ))}
                </div>
            )}
        </div>
    );
}
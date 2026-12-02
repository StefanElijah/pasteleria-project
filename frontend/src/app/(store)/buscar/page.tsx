'use client';
import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import api from '@/lib/axios';
import ProductCard from '@/components/products/ProductCard';
import { Product } from '@/types';

function BuscarContent() {
    const searchParams = useSearchParams();
    const q = searchParams.get('q') || '';
    const [products, setProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!q.trim()) {
            setProducts([]);
            setLoading(false);
            return;
        }
        setLoading(true);
        api.get(`/products?search=${encodeURIComponent(q)}`)
            .then(({ data }) => setProducts(data))
            .catch(() => setProducts([]))
            .finally(() => setLoading(false));
    }, [q]);

    return (
        <div className="container mx-auto px-4 sm:px-8 md:px-16 lg:px-24 xl:px-28 2xl:px-32 py-8 sm:py-12">
            <div className="mx-auto mb-10 max-w-2xl text-center">
                <p className="font-accent text-2xl text-gold-dark">Encuentra tu favorito</p>
                <h1 className="mt-1 text-3xl font-semibold text-chocolate sm:text-4xl">
                    {q ? `Resultados para "${q}"` : 'Buscar productos'}
                </h1>
                <div className="store-rule mt-4 flex items-center justify-center gap-3">
                    <span className="h-1.5 w-1.5 rotate-45 bg-gold" />
                </div>
            </div>
            {loading ? (
                <p className="mt-4 text-center font-accent text-xl text-wine">Buscando...</p>
            ) : q && products.length === 0 ? (
                <p className="mt-4 text-center text-muted-foreground">No se encontraron productos para "{q}".</p>
            ) : products.length > 0 ? (
                <>
                    <p className="mb-6 text-center text-sm text-muted-foreground">{products.length} producto{products.length !== 1 ? 's' : ''} encontrado{products.length !== 1 ? 's' : ''}</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 2xl:grid-cols-4 gap-3 sm:gap-4">
                        {products.map((product) => (
                            <ProductCard key={product.id} product={product} />
                        ))}
                    </div>
                </>
            ) : null}
        </div>
    );
}

export default function BuscarPage() {
    return (
        <Suspense fallback={<div className="container mx-auto px-4 py-8 sm:px-8 md:px-16 lg:px-24 xl:px-28 2xl:px-32"><p className="text-muted-foreground">Cargando...</p></div>}>
            <BuscarContent />
        </Suspense>
    );
}

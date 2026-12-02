'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import api from '@/lib/axios';
import { Product, Category } from '@/types';
import ProductCard from '@/components/products/ProductCard';
import { useBreadcrumbStore } from '@/store/breadcrumbStore';
import { BreadcrumbNav } from '@/components/ui/breadcrumb-nav';

export default function CategoriaPage() {
    const { slug } = useParams();
    const [category, setCategory] = useState<Category | null>(null);
    const [products, setProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const { setLastLabel, clearAll } = useBreadcrumbStore();

    useEffect(() => {
        if (slug) {
            const fetchCategory = async () => {
                try {
                    const { data } = await api.get(`/categories/slug/${slug}`);
                    setCategory(data);
                    setProducts(data.productos || []);
                    setLastLabel(data.nombre);
                } catch (err) {
                    console.error(err);
                    setError('Categoría no encontrada');
                } finally {
                    setLoading(false);
                }
            };
            fetchCategory();
        }
        return () => clearAll();
    }, [slug, setLastLabel, clearAll]);

    if (loading) {
        return <div className="py-16 text-center font-accent text-2xl text-wine">Cargando productos...</div>;
    }

    if (error || !category) {
        return <div className="py-16 text-center text-destructive">{error || 'Categoría no disponible'}</div>;
    }

    return (
        <div className="container mx-auto px-4 sm:px-8 md:px-16 lg:px-24 xl:px-28 2xl:px-32 py-8 sm:py-12">
            <BreadcrumbNav />
            <div className="mx-auto mb-10 max-w-2xl text-center">
                <p className="font-accent text-2xl text-gold-dark">Nuestra selección</p>
                <h1 className="mt-1 text-3xl font-semibold text-chocolate sm:text-4xl">{category.nombre}</h1>
                <div className="store-rule mt-4 flex items-center justify-center gap-3">
                    <span className="h-1.5 w-1.5 rotate-45 bg-gold" />
                </div>
                <p className="mt-4 text-sm text-muted-foreground">
                    {products.length} producto{products.length !== 1 ? 's' : ''} encontrado{products.length !== 1 ? 's' : ''}
                </p>
            </div>
            {products.length === 0 ? (
                <p className="py-10 text-center text-muted-foreground">No hay productos en esta categoría.</p>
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
// app/page.tsx
'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import api from '@/lib/axios';
import { Product } from '@/types';
import ProductCard from '@/components/products/ProductCard';
import HeroSlider from '@/components/ui/hero-slider';
import { Button } from '@/components/ui/button';

export default function HomePage() {
  const [featuredProducts, setFeaturedProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchFeaturedProducts = async () => {
      try {
        const { data } = await api.get('/products/destacados');
        setFeaturedProducts(data);
      } catch (error) {
        console.error("Error al cargar productos destacados:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchFeaturedProducts();
  }, []);

  return (
    <main>
      <HeroSlider />

      {/* Productos Destacados Section */}
      <section className="container mx-auto px-4 sm:px-8 md:px-16 lg:px-24 xl:px-28 2xl:px-32 py-16 sm:py-20">
        <div className="mx-auto mb-10 max-w-2xl text-center">
          <p className="font-accent text-2xl text-gold-dark">Hecho con amor</p>
          <h2 className="mt-1 text-3xl font-semibold text-chocolate sm:text-4xl">Productos Destacados</h2>
          <div className="store-rule mt-4 flex items-center justify-center gap-3">
            <span className="h-1.5 w-1.5 rotate-45 bg-gold" />
          </div>
          <p className="mt-4 text-sm text-muted-foreground sm:text-base">Nuestras especialidades más solicitadas</p>
        </div>

        {loading ? (
          <div className="flex justify-center py-10">
            <div className="animate-pulse font-accent text-2xl text-wine">Cargando delicias...</div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 2xl:grid-cols-4 gap-3 sm:gap-4">
            {featuredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}

        {/* Botón ver todos para móviles */}
        <div className="mt-8 text-center sm:hidden">
          <Link href="/products">
            <Button variant="outline" className="w-full">
              Ver todos los productos
            </Button>
          </Link>
        </div>
      </section>
    </main>
  );
}
import { Heart, Star, Truck } from 'lucide-react';

export const metadata = {
    title: 'Nosotros | Pastelería Mil Sabores',
    description: 'Conoce nuestra historia, valores y pasión por la pastelería artesanal.',
};

export default function NosotrosPage() {
    return (
        <div className="container mx-auto max-w-4xl px-4 py-12 sm:px-8 md:px-16 lg:px-24 xl:px-28 2xl:px-32 sm:py-16">
            <div className="mx-auto mb-12 max-w-2xl text-center">
                <p className="font-accent text-2xl text-gold-dark">Nuestra historia</p>
                <h1 className="mt-1 text-4xl font-semibold text-chocolate sm:text-5xl">Quiénes Somos</h1>
                <div className="store-rule mt-5 flex items-center justify-center gap-3">
                    <span className="h-1.5 w-1.5 rotate-45 bg-gold" />
                </div>
            </div>
            <div className="space-y-6 leading-relaxed text-muted-foreground">
                <p className="text-lg font-medium text-chocolate">
                    En <strong className="text-wine">Pastelería Mil Sabores</strong>, somos una empresa familiar dedicada a la creación de deliciosos productos de
                    pastelería y repostería artesanal.
                </p>
                <p>
                    Fundada en <strong className="text-chocolate">1995</strong>, nuestra misión es endulzar los momentos especiales de nuestros clientes con sabores
                    auténticos y recetas tradicionales. Nuestro equipo está compuesto por pasteleros apasionados que utilizan
                    ingredientes de la más alta calidad para garantizar que cada bocado sea una experiencia inolvidable.
                </p>
                <p>
                    Desde pasteles personalizados para celebraciones hasta una variedad de postres clásicos, nos esforzamos por
                    ofrecer productos que no solo sean visualmente atractivos, sino que también deleiten el paladar.
                </p>
                <p>
                    En Pastelería Mil Sabores, valoramos la satisfacción del cliente y nos comprometemos a brindar un servicio
                    excepcional. Ya sea que estés buscando un pastel para tu boda, cupcakes para una fiesta de cumpleaños o
                    simplemente un dulce capricho, estamos aquí para ayudarte a hacer que cada ocasión sea especial.
                </p>
                <p className="border-l-2 border-gold/60 pl-4 font-heading text-lg italic text-wine">
                    Gracias por elegirnos para ser parte de tus momentos más dulces. ¡Esperamos endulzar tu día con nuestros productos!
                </p>
            </div>

            {/* Valores */}
            <div className="mt-14 grid gap-5 md:grid-cols-3">
                <div className="rounded-2xl border border-sand/70 bg-warm-white p-6 text-center shadow-[0_2px_12px_rgb(58_42_36/0.04)]">
                    <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-blush/50">
                        <Heart className="h-6 w-6 text-wine" />
                    </div>
                    <h3 className="mb-2 text-xl font-semibold text-chocolate">Pasión por lo Artesanal</h3>
                    <p className="text-sm text-muted-foreground">Cada producto es elaborado con dedicación y amor</p>
                </div>
                <div className="rounded-2xl border border-sand/70 bg-warm-white p-6 text-center shadow-[0_2px_12px_rgb(58_42_36/0.04)]">
                    <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-gold/15">
                        <Star className="h-6 w-6 text-gold-dark" />
                    </div>
                    <h3 className="mb-2 text-xl font-semibold text-chocolate">Calidad Premium</h3>
                    <p className="text-sm text-muted-foreground">Ingredientes seleccionados para el mejor sabor</p>
                </div>
                <div className="rounded-2xl border border-sand/70 bg-warm-white p-6 text-center shadow-[0_2px_12px_rgb(58_42_36/0.04)]">
                    <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-sage/15">
                        <Truck className="h-6 w-6 text-sage" />
                    </div>
                    <h3 className="mb-2 text-xl font-semibold text-chocolate">Entrega en Todo Chile</h3>
                    <p className="text-sm text-muted-foreground">Llevamos la dulzura a cada rincón del país</p>
                </div>
            </div>
        </div>
    );
}

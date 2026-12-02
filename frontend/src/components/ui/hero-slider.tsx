'use client'
import Image from 'next/image'
import Link from 'next/link'
import { Swiper, SwiperSlide } from 'swiper/react'
import { Autoplay, Navigation, Pagination } from 'swiper/modules'
import { Button } from '@/components/ui/button'
import 'swiper/css'
import 'swiper/css/navigation'
import 'swiper/css/pagination'

interface SlideData {
  image: string
  title: string
  subtitle: string
  cta: string
  href: string
}

const slides: SlideData[] = [
  {
    image: 'https://res.cloudinary.com/dtkxwlj5g/image/upload/v1784165388/hero_slider_1_bx1ecd.png',
    title: 'Endulzando tus mejores momentos',
    subtitle: 'Descubre nuestra selección de tortas, postres y dulces artesanales elaborados con los mejores ingredientes y mucho amor.',
    cta: 'Ver catálogo completo',
    href: '/products',
  },
  {
    image: 'https://res.cloudinary.com/dtkxwlj5g/image/upload/v1784165656/hero_slider_2_xvwrwg.png',
    title: 'Canjea Descuentos y Más',
    subtitle: 'Con una cuenta creada y con cada compra acumulas puntos que puedes obtener increíbles recompensas.',
    cta: 'Regístrate y gana',
    href: '/auth/register',
  },
  {
    image: 'https://res.cloudinary.com/dtkxwlj5g/image/upload/v1784165660/hero_slider_3_hhdocm.png',
    title: 'Tu Dulce Favorito, a un Paso de Ti',
    subtitle: 'Haz tu pedido y elige retirarlo en nuestras tiendas o recibirlo en la puerta de tu casa, como prefieras.',
    cta: 'Más info. Entrega y Envíos',
    href: '/entrega-y-envios',
  },
]

export default function HeroSlider() {
  return (
    <Swiper
      modules={[Autoplay, Navigation, Pagination]}
      autoplay={{ delay: 5000, disableOnInteraction: false, pauseOnMouseEnter: true }}
      loop
      speed={700}
      navigation
      pagination={{ clickable: true }}
      aria-label="Slider principal"
      className="hero-swiper h-[60vh] sm:h-[80vh] xl:h-[calc(100dvh-64px)] w-full"
    >
      {slides.map((slide, i) => (
        <SwiperSlide key={i} aria-roledescription="slide">
          <div className="relative w-full h-full">
            <Image
              src={slide.image}
              alt={slide.title}
              fill
              className="object-cover"
              priority={i === 0}
              sizes="100vw"
              quality={85}
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#2e0f14]/85 via-[#4a1420]/50 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-[#2e0f14]/55 to-transparent" />
            <div className="absolute inset-0 flex items-center px-6 sm:px-12 lg:px-24">
              <div className="max-w-xl">
                <h2 className="text-2xl sm:text-3xl lg:text-5xl font-bold text-cream mb-4 drop-shadow-lg leading-tight text-balance">
                  {slide.title}
                </h2>
                <p className="text-sm sm:text-base lg:text-lg text-cream/90 mb-6 drop-shadow-md leading-relaxed">
                  {slide.subtitle}
                </p>
                <Link href={slide.href}>
                  <Button size="lg" variant="gold" className="rounded-full px-8 text-sm text-chocolate sm:text-base">
                    {slide.cta}
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </SwiperSlide>
      ))}
    </Swiper>
  )
}

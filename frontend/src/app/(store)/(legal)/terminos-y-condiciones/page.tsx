import { CONTACT_INFO } from '@/lib/contact';

export default function TerminosCondicionesPage() {
    return (
        <>
            <h1 className="mb-6 text-center text-3xl font-semibold text-chocolate">Términos y Condiciones</h1>
            <div className="prose prose-sm sm:prose lg:prose-lg max-w-none">
                <p><strong>Última actualización:</strong> 02/11/2026</p>

                <h2>1. Identificación</h2>
                <p><strong>Empresa:</strong> Pastelería Mil Sabores<br />
                    <strong>RUT:</strong> [RUT]<br />
                    <strong>Correo:</strong> <a href={`mailto:${CONTACT_INFO.email}`}>{CONTACT_INFO.email}</a><br />
                    <strong>Dirección:</strong> {CONTACT_INFO.address}</p>

                <h2>2. Aceptación</h2>
                <p>Al usar este sitio y realizar una reserva o compra, aceptas estos Términos y Condiciones.</p>

                <h2>3. Productos, precios y disponibilidad</h2>
                <p>Los precios publicados podrán cambiar. Los productos se ofrecen mediante reservas y están sujetos a disponibilidad de producción. No mantenemos stock inmediato: la disponibilidad se confirma al momento de realizar la reserva y la fecha estimada de entrega se informa antes de confirmar.</p>

                <h2>4. Pedido, reserva y confirmación</h2>
                <p>Tu pedido se registra como una reserva. La confirmación es automática y recibirás un correo con los detalles del pedido. La fecha estimada de entrega se calcula según la comuna y el método de envío, y se muestra antes de confirmar la reserva.</p>

                <h2>5. Pagos</h2>
                <p>Aceptamos los medios de pago indicados en el sitio. Los pagos se procesan con los proveedores indicados.</p>

                <h2>6. Envíos y entregas</h2>
                <p>Los plazos dependen de la modalidad elegida y de la comuna de entrega. Los costos y la fecha estimada se informan antes de finalizar la compra. Al trabajar por encargo, la fecha estimada puede variar según la disponibilidad de producción; cualquier cambio se informará oportunamente.</p>

                <h2>7. Derecho a retracto</h2>
                <p>En compras a distancia, tienes derecho a retractarte en 10 días desde la recepción del producto, salvo excepciones por la naturaleza del bien (p. ej. productos perecibles o personalizados). Para más detalle revisa nuestra política de devoluciones.</p>

                <h2>8. Devoluciones y garantía</h2>
                <p>Si el producto tiene defecto, contacta a <a href={`mailto:${CONTACT_INFO.email}`}>{CONTACT_INFO.email}</a> con fotos y número de pedido. La garantía legal permite exigir reparación, cambio o devolución conforme a la ley.</p>

                <h2>9. Protección de datos</h2>
                <p>Tratamos tus datos conforme a la Ley N° 19.628. Revisa nuestra Política de Privacidad para más información.</p>

                <h2>10. Legislación y reclamos</h2>
                <p>Estos términos se rigen por la ley chilena. Para reclamos puedes acudir a SERNAC u organismo competente.</p>
            </div>
        </>
    );
}
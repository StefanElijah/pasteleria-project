'use client';
import { useCallback, useEffect, useState } from 'react';
import api from '@/lib/axios';
import { EstadoMensajeContacto, MensajeContacto, Notificacion } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import {
    Archive,
    CheckCircle2,
    Inbox,
    Mail,
    Phone,
    RefreshCw,
    Reply,
    Search,
    Trash2,
} from 'lucide-react';
import { toast } from 'sonner';

const ESTADOS: Array<{ value: '' | EstadoMensajeContacto; label: string }> = [
    { value: '', label: 'Todos' },
    { value: 'NUEVO', label: 'Nuevos' },
    { value: 'LEIDO', label: 'Leídos' },
    { value: 'RESPONDIDO', label: 'Respondidos' },
    { value: 'ARCHIVADO', label: 'Archivados' },
];

const ESTADO_STYLE: Record<string, string> = {
    NUEVO: 'bg-rose-100 text-rose-700',
    LEIDO: 'bg-blue-100 text-blue-700',
    RESPONDIDO: 'bg-green-100 text-green-700',
    ARCHIVADO: 'bg-gray-100 text-gray-600',
};

const NOTIFICACION_STYLE: Record<string, string> = {
    PENDIENTE: 'bg-yellow-100 text-yellow-800',
    ENVIANDO: 'bg-blue-100 text-blue-800',
    ENVIADA: 'bg-green-100 text-green-800',
    FALLIDA: 'bg-red-100 text-red-800',
};

interface ContactoResponse {
    items: MensajeContacto[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
}

interface ContactoStats {
    total: number;
    porEstado: Record<EstadoMensajeContacto, number>;
    notificacionesFallidas: number;
}

export default function AdminMensajesPage() {
    const [items, setItems] = useState<MensajeContacto[]>([]);
    const [stats, setStats] = useState<ContactoStats | null>(null);
    const [estado, setEstado] = useState<'' | EstadoMensajeContacto>('');
    const [searchInput, setSearchInput] = useState('');
    const [q, setQ] = useState('');
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [loading, setLoading] = useState(true);
    const [selected, setSelected] = useState<MensajeContacto | null>(null);
    const [nota, setNota] = useState('');
    const [savingNota, setSavingNota] = useState(false);

    const cargar = useCallback(async () => {
        setLoading(true);
        try {
            const { data } = await api.get<ContactoResponse>('/contacto', {
                params: {
                    estado: estado || undefined,
                    q: q || undefined,
                    page,
                    limit: 20,
                },
            });
            setItems(data.items);
            setTotalPages(data.totalPages || 1);
        } catch (error: any) {
            toast.error(
                error?.response?.data?.message || 'No se pudieron cargar los mensajes',
            );
        } finally {
            setLoading(false);
        }
    }, [estado, q, page]);

    const cargarStats = useCallback(async () => {
        try {
            const { data } = await api.get<ContactoStats>('/contacto/estadisticas');
            setStats(data);
        } catch {
            // silencioso: no bloquear la bandeja por las métricas
        }
    }, []);

    useEffect(() => {
        void cargar();
        void cargarStats();
    }, [cargar, cargarStats]);

    const abrirDetalle = async (id: string) => {
        try {
            const { data } = await api.get<MensajeContacto>(`/contacto/${id}`);
            setSelected(data);
            setNota(data.notaInterna || '');

            if (data.estado === 'NUEVO') {
                await api.patch(`/contacto/${id}`, { estado: 'LEIDO' });
                setSelected({ ...data, estado: 'LEIDO' });
                void cargar();
                void cargarStats();
            }
        } catch (error: any) {
            toast.error(
                error?.response?.data?.message || 'No se pudo abrir el mensaje',
            );
        }
    };

    const cambiarEstado = async (
        id: string,
        nuevoEstado: EstadoMensajeContacto,
    ) => {
        try {
            await api.patch(`/contacto/${id}`, { estado: nuevoEstado });
            toast.success('Estado actualizado');
            setSelected((actual) =>
                actual && actual.id === id ? { ...actual, estado: nuevoEstado } : actual,
            );
            void cargar();
            void cargarStats();
        } catch (error: any) {
            toast.error(
                error?.response?.data?.message || 'No se pudo actualizar el estado',
            );
        }
    };

    const guardarNota = async () => {
        if (!selected) return;
        setSavingNota(true);
        try {
            await api.patch(`/contacto/${selected.id}`, { notaInterna: nota });
            toast.success('Nota guardada');
            setSelected({ ...selected, notaInterna: nota });
            void cargar();
        } catch (error: any) {
            toast.error(
                error?.response?.data?.message || 'No se pudo guardar la nota',
            );
        } finally {
            setSavingNota(false);
        }
    };

    const reintentar = async (id: string) => {
        try {
            const { data } = await api.post(`/contacto/${id}/reintentar-notificacion`);
            toast.success(`Reintento encolado (${data.cantidad})`);
            void abrirDetalle(id);
            void cargar();
            void cargarStats();
        } catch (error: any) {
            toast.error(
                error?.response?.data?.message || 'No se pudo reintentar el envío',
            );
        }
    };

    const eliminar = async (id: string) => {
        if (!confirm('¿Eliminar este mensaje y su historial de notificaciones?')) {
            return;
        }
        try {
            await api.delete(`/contacto/${id}`);
            toast.success('Mensaje eliminado');
            setSelected(null);
            void cargar();
            void cargarStats();
        } catch (error: any) {
            toast.error(
                error?.response?.data?.message || 'No se pudo eliminar el mensaje',
            );
        }
    };

    const responder = (mensaje: MensajeContacto) => {
        const subject = encodeURIComponent(
            `Re: ${mensaje.asunto || 'Tu mensaje a Pastelería Mil Sabores'}`,
        );
        window.location.href = `mailto:${mensaje.email}?subject=${subject}`;
    };

    const buscar = (e: React.FormEvent) => {
        e.preventDefault();
        setPage(1);
        setQ(searchInput.trim());
    };

    return (
        <div>
            <div className="flex flex-wrap justify-between items-center gap-3 mb-4">
                <div>
                    <h1 className="text-2xl font-bold">Mensajes de contacto</h1>
                    <p className="text-sm text-muted-foreground">
                        {stats ? `${stats.total} mensajes · ${stats.porEstado.NUEVO} nuevos` : 'Cargando métricas...'}
                    </p>
                </div>
                <form onSubmit={buscar} className="flex gap-2">
                    <Input
                        value={searchInput}
                        onChange={(e) => setSearchInput(e.target.value)}
                        placeholder="Buscar nombre, email o mensaje..."
                        className="w-64"
                    />
                    <Button type="submit" variant="outline" size="icon">
                        <Search className="h-4 w-4" />
                    </Button>
                </form>
            </div>

            <div className="flex flex-wrap gap-2 mb-4">
                {ESTADOS.map((tab) => {
                    const count = tab.value ? stats?.porEstado?.[tab.value] : stats?.total;
                    return (
                        <Button
                            key={tab.value || 'todos'}
                            type="button"
                            size="sm"
                            variant={estado === tab.value ? 'default' : 'outline'}
                            onClick={() => {
                                setEstado(tab.value);
                                setPage(1);
                            }}
                        >
                            {tab.label}
                            {typeof count === 'number' && (
                                <Badge variant="secondary" className="ml-1">
                                    {count}
                                </Badge>
                            )}
                        </Button>
                    );
                })}
            </div>

            <Card>
                <CardContent className="pt-6">
                    {loading ? (
                        <p className="py-8 text-center text-muted-foreground">Cargando...</p>
                    ) : items.length === 0 ? (
                        <div className="py-12 text-center text-muted-foreground">
                            <Inbox className="mx-auto mb-3 h-8 w-8" />
                            No hay mensajes en esta vista
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Fecha</TableHead>
                                        <TableHead>Remitente</TableHead>
                                        <TableHead>Asunto</TableHead>
                                        <TableHead>Estado</TableHead>
                                        <TableHead className="text-right">Acciones</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {items.map((mensaje) => {
                                        const fallidas = mensaje.notificaciones?.filter(
                                            (n) => n.estado === 'FALLIDA',
                                        ).length;
                                        return (
                                            <TableRow
                                                key={mensaje.id}
                                                className="cursor-pointer"
                                                onClick={() => void abrirDetalle(mensaje.id)}
                                            >
                                                <TableCell className="text-xs text-muted-foreground">
                                                    {new Date(mensaje.createdAt).toLocaleString('es-CL')}
                                                </TableCell>
                                                <TableCell>
                                                    <p className="font-medium">{mensaje.nombre}</p>
                                                    <p className="text-xs text-muted-foreground">{mensaje.email}</p>
                                                </TableCell>
                                                <TableCell className="max-w-[260px] truncate">
                                                    {mensaje.asunto || mensaje.mensaje}
                                                </TableCell>
                                                <TableCell>
                                                    <div className="flex items-center gap-2">
                                                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${ESTADO_STYLE[mensaje.estado]}`}>
                                                            {mensaje.estado}
                                                        </span>
                                                        {!!fallidas && (
                                                            <span className="text-[10px] text-red-600">
                                                                {fallidas} correo(s) fallido(s)
                                                            </span>
                                                        )}
                                                    </div>
                                                </TableCell>
                                                <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                                                    <Button size="sm" variant="outline" onClick={() => void abrirDetalle(mensaje.id)}>
                                                        Ver
                                                    </Button>
                                                </TableCell>
                                            </TableRow>
                                        );
                                    })}
                                </TableBody>
                            </Table>
                        </div>
                    )}

                    {totalPages > 1 && (
                        <div className="flex justify-between items-center mt-4">
                            <Button
                                variant="outline"
                                size="sm"
                                disabled={page <= 1}
                                onClick={() => setPage((p) => Math.max(1, p - 1))}
                            >
                                Anterior
                            </Button>
                            <span className="text-sm text-muted-foreground">
                                Página {page} de {totalPages}
                            </span>
                            <Button
                                variant="outline"
                                size="sm"
                                disabled={page >= totalPages}
                                onClick={() => setPage((p) => p + 1)}
                            >
                                Siguiente
                            </Button>
                        </div>
                    )}
                </CardContent>
            </Card>

            <Dialog open={!!selected} onOpenChange={(open) => !open && setSelected(null)}>
                <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
                    {selected && (
                        <>
                            <DialogHeader>
                                <DialogTitle>{selected.asunto || 'Mensaje de contacto'}</DialogTitle>
                                <DialogDescription>
                                    {new Date(selected.createdAt).toLocaleString('es-CL')}
                                </DialogDescription>
                            </DialogHeader>

                            <div className="flex flex-wrap gap-4 text-sm">
                                <span className="flex items-center gap-1">
                                    <Mail className="h-4 w-4 text-muted-foreground" />
                                    {selected.email}
                                </span>
                                {selected.telefono && (
                                    <span className="flex items-center gap-1">
                                        <Phone className="h-4 w-4 text-muted-foreground" />
                                        {selected.telefono}
                                    </span>
                                )}
                                <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${ESTADO_STYLE[selected.estado]}`}>
                                    {selected.estado}
                                </span>
                            </div>

                            <div className="rounded-lg border bg-muted/30 p-4 whitespace-pre-wrap text-sm leading-relaxed">
                                {selected.mensaje}
                            </div>

                            <div>
                                <h3 className="text-sm font-semibold mb-2">Notificaciones por correo</h3>
                                {!selected.notificaciones?.length ? (
                                    <p className="text-sm text-muted-foreground">
                                        Sin notificaciones registradas todavía.
                                    </p>
                                ) : (
                                    <div className="space-y-2">
                                        {selected.notificaciones.map((notificacion: Notificacion) => (
                                            <div
                                                key={notificacion.id}
                                                className="flex items-start justify-between gap-3 rounded-md border p-3 text-sm"
                                            >
                                                <div>
                                                    <p className="font-medium">{notificacion.tipo}</p>
                                                    <p className="text-xs text-muted-foreground">
                                                        {notificacion.destinatario} · {notificacion.asunto}
                                                    </p>
                                                    {notificacion.error && (
                                                        <p className="text-xs text-red-600 mt-1">
                                                            {notificacion.error}
                                                        </p>
                                                    )}
                                                </div>
                                                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${NOTIFICACION_STYLE[notificacion.estado]}`}>
                                                    {notificacion.estado}
                                                </span>
                                            </div>
                                        ))}
                                        {selected.notificaciones.some((n) => n.estado === 'FALLIDA' || n.estado === 'PENDIENTE') && (
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                onClick={() => void reintentar(selected.id)}
                                            >
                                                <RefreshCw className="h-4 w-4 mr-1" /> Reintentar notificación
                                            </Button>
                                        )}
                                    </div>
                                )}
                            </div>

                            <div>
                                <h3 className="text-sm font-semibold mb-2">Nota interna</h3>
                                <Textarea
                                    value={nota}
                                    onChange={(e) => setNota(e.target.value)}
                                    placeholder="Seguimiento, respuesta dada, etc."
                                    rows={3}
                                />
                                <Button
                                    size="sm"
                                    variant="outline"
                                    className="mt-2"
                                    disabled={savingNota}
                                    onClick={() => void guardarNota()}
                                >
                                    {savingNota ? 'Guardando...' : 'Guardar nota'}
                                </Button>
                            </div>

                            <div className="flex flex-wrap gap-2 border-t pt-4">
                                <Button size="sm" onClick={() => responder(selected)}>
                                    <Reply className="h-4 w-4 mr-1" /> Responder por email
                                </Button>
                                <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => void cambiarEstado(selected.id, 'RESPONDIDO')}
                                >
                                    <CheckCircle2 className="h-4 w-4 mr-1" /> Marcar respondido
                                </Button>
                                <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => void cambiarEstado(selected.id, 'ARCHIVADO')}
                                >
                                    <Archive className="h-4 w-4 mr-1" /> Archivar
                                </Button>
                                <Button
                                    size="sm"
                                    variant="destructive"
                                    className="ml-auto"
                                    onClick={() => void eliminar(selected.id)}
                                >
                                    <Trash2 className="h-4 w-4 mr-1" /> Eliminar
                                </Button>
                            </div>
                        </>
                    )}
                </DialogContent>
            </Dialog>
        </div>
    );
}

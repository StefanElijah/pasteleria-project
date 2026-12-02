'use client';
import { useCallback, useEffect, useState } from 'react';
import api from '@/lib/axios';
import { Notificacion } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { MailWarning, RefreshCw, Search } from 'lucide-react';
import { toast } from 'sonner';

const ESTADOS = [
    { value: '', label: 'Todas' },
    { value: 'PENDIENTE', label: 'Pendientes' },
    { value: 'ENVIADA', label: 'Enviadas' },
    { value: 'FALLIDA', label: 'Fallidas' },
];

const ESTADO_STYLE: Record<string, string> = {
    PENDIENTE: 'bg-yellow-100 text-yellow-800',
    ENVIANDO: 'bg-blue-100 text-blue-800',
    ENVIADA: 'bg-green-100 text-green-800',
    FALLIDA: 'bg-red-100 text-red-800',
};

interface NotificacionesResponse {
    items: Notificacion[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
}

interface NotificacionesStats {
    total: number;
    porEstado: Record<string, number>;
}

export default function AdminNotificacionesPage() {
    const [items, setItems] = useState<Notificacion[]>([]);
    const [stats, setStats] = useState<NotificacionesStats | null>(null);
    const [estado, setEstado] = useState('');
    const [searchInput, setSearchInput] = useState('');
    const [q, setQ] = useState('');
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [loading, setLoading] = useState(true);
    const [retrying, setRetrying] = useState<string | null>(null);

    const cargar = useCallback(async () => {
        setLoading(true);
        try {
            const { data } = await api.get<NotificacionesResponse>('/notificaciones', {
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
                error?.response?.data?.message || 'No se pudieron cargar las notificaciones',
            );
        } finally {
            setLoading(false);
        }
    }, [estado, q, page]);

    const cargarStats = useCallback(async () => {
        try {
            const { data } = await api.get<NotificacionesStats>('/notificaciones/estadisticas');
            setStats(data);
        } catch {
            // sin bloquear la vista
        }
    }, []);

    useEffect(() => {
        void cargar();
        void cargarStats();
    }, [cargar, cargarStats]);

    const buscar = (e: React.FormEvent) => {
        e.preventDefault();
        setPage(1);
        setQ(searchInput.trim());
    };

    const reintentar = async (id: string) => {
        setRetrying(id);
        try {
            await api.post(`/notificaciones/${id}/reintentar`);
            toast.success('Reintento encolado');
            void cargar();
            void cargarStats();
        } catch (error: any) {
            toast.error(
                error?.response?.data?.message || 'No se pudo reintentar la notificación',
            );
        } finally {
            setRetrying(null);
        }
    };

    return (
        <div>
            <div className="flex flex-wrap justify-between items-center gap-3 mb-4">
                <div>
                    <h1 className="text-2xl font-bold">Notificaciones por correo</h1>
                    <p className="text-sm text-muted-foreground">
                        {stats
                            ? `${stats.total} registros · ${stats.porEstado.FALLIDA || 0} fallidas · ${stats.porEstado.PENDIENTE || 0} pendientes`
                            : 'Cargando métricas...'}
                    </p>
                </div>
                <form onSubmit={buscar} className="flex gap-2">
                    <Input
                        value={searchInput}
                        onChange={(e) => setSearchInput(e.target.value)}
                        placeholder="Buscar destinatario o asunto..."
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
                            key={tab.value || 'todas'}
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
                            <MailWarning className="mx-auto mb-3 h-8 w-8" />
                            No hay notificaciones en esta vista
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Fecha</TableHead>
                                        <TableHead>Tipo</TableHead>
                                        <TableHead>Destinatario</TableHead>
                                        <TableHead>Asunto</TableHead>
                                        <TableHead>Estado</TableHead>
                                        <TableHead>Intentos</TableHead>
                                        <TableHead className="text-right">Acciones</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {items.map((notificacion) => (
                                        <TableRow key={notificacion.id}>
                                            <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                                                {new Date(notificacion.createdAt).toLocaleString('es-CL')}
                                            </TableCell>
                                            <TableCell className="text-xs font-medium">
                                                {notificacion.tipo}
                                            </TableCell>
                                            <TableCell className="text-sm">
                                                {notificacion.destinatario}
                                            </TableCell>
                                            <TableCell className="max-w-[260px]">
                                                <p className="truncate text-sm">{notificacion.asunto}</p>
                                                {notificacion.error && (
                                                    <p className="text-xs text-red-600 truncate">
                                                        {notificacion.error}
                                                    </p>
                                                )}
                                            </TableCell>
                                            <TableCell>
                                                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${ESTADO_STYLE[notificacion.estado]}`}>
                                                    {notificacion.estado}
                                                </span>
                                            </TableCell>
                                            <TableCell className="text-sm">
                                                {notificacion.intentos}
                                            </TableCell>
                                            <TableCell className="text-right">
                                                {notificacion.estado !== 'ENVIADA' && (
                                                    <Button
                                                        size="sm"
                                                        variant="outline"
                                                        disabled={retrying === notificacion.id}
                                                        onClick={() => void reintentar(notificacion.id)}
                                                    >
                                                        <RefreshCw className="h-3.5 w-3.5 mr-1" />
                                                        {retrying === notificacion.id
                                                            ? 'Encolando...'
                                                            : 'Reintentar'}
                                                    </Button>
                                                )}
                                            </TableCell>
                                        </TableRow>
                                    ))}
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
        </div>
    );
}

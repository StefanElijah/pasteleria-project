'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import { PasswordInput } from '@/components/ui/PasswordInput';
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import Link from 'next/link';

export default function LoginPage() {
    const router = useRouter();
    const login = useAuthStore((state) => state.login);
    const isLoading = useAuthStore((state) => state.isLoading);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [rememberMe, setRememberMe] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            await login(email, password, rememberMe);
            router.push('/');
        } catch {
            alert('Credenciales incorrectas');
        }
    };

    return (
        <div className="flex items-center justify-center px-4 py-10 sm:py-16">
            <Card className="w-full max-w-md border border-gold/20 shadow-[0_18px_50px_rgb(58_42_36/0.08)]">
                <CardHeader className="text-center">
                    <p className="font-accent text-2xl text-gold-dark">Bienvenido de nuevo</p>
                    <CardTitle className="mt-1 text-center text-2xl sm:text-3xl font-semibold text-chocolate">
                        Iniciar sesión
                    </CardTitle>
                    <span className="mx-auto mt-3 block h-px w-14 bg-gold/70" />
                </CardHeader>
                <CardContent>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="space-y-1.5">
                            <label htmlFor="email" className="block text-sm font-medium text-foreground">
                                Email
                            </label>
                            <Input
                                id="email"
                                type="email"
                                placeholder="tu@correo.cl"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                                autoComplete="email"
                            />
                        </div>

                        <div className="space-y-1.5">
                            <label htmlFor="password" className="block text-sm font-medium text-foreground">
                                Contraseña
                            </label>
                            <PasswordInput
                                id="password"
                                placeholder="••••••••"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                                autoComplete="current-password"
                            />
                        </div>

                        <div className="flex items-center gap-2">
                            <Checkbox
                                id="remember"
                                checked={rememberMe}
                                onCheckedChange={(checked) => setRememberMe(checked === true)}
                            />
                            <label
                                htmlFor="remember"
                                className="text-sm text-muted-foreground cursor-pointer select-none"
                            >
                                Mantener sesión iniciada
                            </label>
                        </div>

                        <Button
                            type="submit"
                            disabled={isLoading}
                            className="w-full"
                        >
                            {isLoading ? 'Cargando...' : 'Ingresar'}
                        </Button>
                    </form>
                </CardContent>
                <CardFooter className="justify-center border-t-0 pt-0">
                    <p className="text-sm text-muted-foreground">
                        ¿No tienes cuenta?{' '}
                        <Link href="/auth/register" className="font-medium text-wine hover:underline">
                            Regístrate
                        </Link>
                    </p>
                </CardFooter>
            </Card>
        </div>
    );
}

import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getPerfilById, crearPerfil } from '@/lib/db/queries/perfiles';
import { PerfilForm } from '@/components/perfil/perfil-form';
import { CambiarPasswordForm } from '@/components/perfil/cambiar-password-form';
import { CerrarTodasSesiones } from '@/components/perfil/cerrar-todas-sesiones';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';

export default async function PerfilPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect('/login');

  let perfil = await getPerfilById(user.id);

  if (!perfil) {
    const meta = user.user_metadata as {
      nombres?: string;
      apellidos?: string;
      carrera?: string;
      año_academico?: number;
      telefono?: string;
    };
    try {
      perfil = await crearPerfil({
        id: user.id,
        nombres: meta.nombres ?? '',
        apellidos: meta.apellidos ?? '',
        correoInstitucional: user.email ?? '',
        carrera: meta.carrera ?? null,
        añoAcademico: meta.año_academico ?? null,
        telefono: meta.telefono || null,
      });
    } catch {
      redirect('/dashboard');
    }
  }

  if (!perfil) redirect('/dashboard');

  const camposCompletos = [
    !!perfil.nombres,
    !!perfil.apellidos,
    !!perfil.carrera,
    !!perfil.añoAcademico,
    !!perfil.biografia,
    !!perfil.avatarUrl,
  ].filter(Boolean).length;

  const porcentaje = Math.round((camposCompletos / 6) * 100);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Mi Perfil</h1>
          <p className="text-sm text-muted-foreground">
            Campus Dios Espíritu Santo · UNICAH
          </p>
        </div>
        <Badge
          className={
            porcentaje === 100
              ? 'bg-feedback-success text-white'
              : 'bg-brand-primary/10 text-brand-primary'
          }
        >
          {porcentaje}% completo
        </Badge>
      </div>

      {porcentaje < 100 && (
        <div className="rounded-xl border border-brand-primary/20 bg-brand-primary/5 p-4 text-sm text-brand-primary">
          Completa tu perfil al 100% para tener mayor visibilidad en la comunidad.
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Información personal</CardTitle>
        </CardHeader>
        <CardContent>
          <PerfilForm perfil={perfil} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Seguridad</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <CambiarPasswordForm />
          <Separator />
          <CerrarTodasSesiones />
        </CardContent>
      </Card>
    </div>
  );
}

import { NextResponse, type NextRequest } from 'next/server';
import { getActiveUser } from '@/lib/auth/session';
import { listarUsuarios } from '@/lib/db/queries/perfiles';

export async function GET(request: NextRequest) {
  if (!(await getActiveUser())) {
    return NextResponse.json({ error: 'No autenticado' }, { status: 401 });
  }

  const q = request.nextUrl.searchParams.get('q')?.trim() ?? '';
  if (q.length < 2) return NextResponse.json([]);

  const usuarios = await listarUsuarios(q);
  return NextResponse.json(
    usuarios.slice(0, 5).map((u) => ({
      id: u.id,
      nombre: `${u.nombres} ${u.apellidos}`,
      carrera: u.carrera,
      rol: u.rol,
    }))
  );
}

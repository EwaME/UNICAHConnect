// Demo: solo se valida el formato del correo, no que el buzon exista.
// Mantener sincronizado con la funcion validar_correo_institucional() de la migracion 0002_dominio_unicah_edu.sql.
export const DOMINIO_INSTITUCIONAL = 'unicah.edu';

const DOMINIO_ESCAPADO = DOMINIO_INSTITUCIONAL.replaceAll('.', '\\.');
const CORREO_INSTITUCIONAL_REGEX = new RegExp(`^[a-z0-9._%+-]+@${DOMINIO_ESCAPADO}$`);

export function esCorreoInstitucional(correo: string): boolean {
  return CORREO_INSTITUCIONAL_REGEX.test(correo.trim().toLowerCase());
}

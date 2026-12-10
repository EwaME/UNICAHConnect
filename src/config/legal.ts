// Versión preliminar: la redacción final debe revisarla la UNICAH antes del piloto.
// Si cambia el fondo de un documento, volver a pedir la aceptación poniendo
// perfiles.normas_aceptadas_at en NULL.

export type DocumentoLegal = { titulo: string; resumen: string; secciones: { titulo: string; texto: string }[] };

export const DOCUMENTOS_LEGALES = {
  normas: {
    titulo: 'Normas de uso',
    resumen: 'Cómo convivir en UNICAH Connect.',
    secciones: [
      {
        titulo: 'Respeto',
        texto:
          'No se permiten insultos, acoso, discriminación, amenazas ni contenido sexual o violento. Trata a los demás como en un aula.',
      },
      {
        titulo: 'Contenido académico',
        texto:
          'Publica dudas, consejos, materiales y experiencias relacionadas con la vida universitaria. No publiques publicidad, cadenas ni datos personales de otras personas.',
      },
      {
        titulo: 'Honestidad académica',
        texto:
          'No compartas exámenes en curso, respuestas de evaluaciones ni trabajos para que otros los entreguen como propios.',
      },
      {
        titulo: 'Denuncias y moderación',
        texto:
          'Cualquier usuario puede denunciar contenido que incumpla estas normas. Los moderadores pueden retirarlo y, si la falta es grave o se repite, suspender la cuenta. Toda decisión queda registrada.',
      },
    ],
  },
  privacidad: {
    titulo: 'Aviso de privacidad',
    resumen: 'Qué datos guardamos y para qué.',
    secciones: [
      {
        titulo: 'Datos que guardamos',
        texto:
          'Nombre, correo institucional, carrera, campus, foto de perfil y lo que publiques. El teléfono y el número de cuenta son opcionales y no se muestran a otros usuarios.',
      },
      {
        titulo: 'Para qué los usamos',
        texto:
          'Para identificarte dentro de la comunidad, conectar estudiantes con tutores y mantener la seguridad de la plataforma. No vendemos ni compartimos tus datos con terceros.',
      },
      {
        titulo: 'Registro de actividad',
        texto:
          'Las acciones de administración y moderación se guardan en un registro de auditoría para resolver reclamos.',
      },
      {
        titulo: 'Tus derechos',
        texto:
          'Puedes corregir tus datos desde Mi Perfil y pedir a la administración que desactive tu cuenta.',
      },
    ],
  },
  'derechos-autor': {
    titulo: 'Derechos de autor',
    resumen: 'Qué material puedes compartir.',
    secciones: [
      {
        titulo: 'Solo material propio o con permiso',
        texto:
          'Al subir un recurso declaras que eres su autor o que tienes permiso para compartirlo. No subas libros completos, material con derechos reservados ni contenido de pago.',
      },
      {
        titulo: 'Revisión',
        texto: 'Los recursos nuevos los revisa un moderador antes de publicarse.',
      },
      {
        titulo: 'Reclamos',
        texto:
          'Si encuentras material tuyo compartido sin permiso, denúncialo desde el recurso. Se retirará mientras se revisa.',
      },
    ],
  },
} satisfies Record<string, DocumentoLegal>;

export type SlugLegal = keyof typeof DOCUMENTOS_LEGALES;
export const SLUGS_LEGALES = Object.keys(DOCUMENTOS_LEGALES) as SlugLegal[];

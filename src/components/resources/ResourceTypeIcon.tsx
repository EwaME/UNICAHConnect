import {
  FileText,
  FileSpreadsheet,
  Presentation,
  Image as ImageIcon,
  File as FileIcon,
  Video,
} from 'lucide-react';
import type { FormatoRecurso } from '@/lib/helpers/formato-recurso';

type Props = { fileType: string | null; formato?: FormatoRecurso | null; className?: string };

export function ResourceTypeIcon({ fileType, formato, className }: Props) {
  if (formato === 'video' || fileType?.startsWith('video/')) return <Video className={className} />;
  if (formato === 'pdf' || fileType?.includes('pdf')) return <FileText className={className} />;
  if (formato === 'hoja' || fileType?.includes('sheet') || fileType?.includes('excel')) {
    return <FileSpreadsheet className={className} />;
  }
  if (formato === 'presentacion' || fileType?.includes('presentation') || fileType?.includes('powerpoint')) {
    return <Presentation className={className} />;
  }
  if (formato === 'imagen' || fileType?.includes('image')) return <ImageIcon className={className} />;
  return <FileIcon className={className} />;
}

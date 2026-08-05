import {
  FileText,
  FileSpreadsheet,
  Presentation,
  Image as ImageIcon,
  File as FileIcon,
} from 'lucide-react';

export function ResourceTypeIcon({ fileType, className }: { fileType: string | null; className?: string }) {
  if (fileType?.includes('pdf')) return <FileText className={className} />;
  if (fileType?.includes('sheet') || fileType?.includes('excel')) return <FileSpreadsheet className={className} />;
  if (fileType?.includes('presentation') || fileType?.includes('powerpoint')) {
    return <Presentation className={className} />;
  }
  if (fileType?.includes('image')) return <ImageIcon className={className} />;
  return <FileIcon className={className} />;
}

'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { ChevronDown, Download, FileSpreadsheet, FileText, FileType, Loader2, type LucideIcon } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { EXPORT_FORMATS, type ExportFormat } from '@/lib/export/table-export';

const ICONS: Record<ExportFormat, LucideIcon> = { xlsx: FileSpreadsheet, pdf: FileText, docx: FileType, txt: FileText };

/** "Export ▾" with Excel, PDF, Word and TXT. `onExport` builds and downloads the file. */
export function ExportMenu({ onExport, disabled, label = 'Export', formats = EXPORT_FORMATS.map((f) => f.id) }: { onExport: (format: ExportFormat) => Promise<void>; disabled?: boolean; label?: string; formats?: ExportFormat[] }) {
  const [busy, setBusy] = useState<ExportFormat | null>(null);
  const run = async (f: ExportFormat) => {
    setBusy(f);
    try {
      await onExport(f);
    } catch (e) {
      toast.error((e as Error).message || 'Export failed.');
    } finally {
      setBusy(null);
    }
  };
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="outline" size="sm" className="gap-1.5" disabled={disabled || busy !== null} />}>
        {busy ? <Loader2 className="size-3.5 animate-spin" /> : <Download className="size-3.5" />} {label} <ChevronDown className="size-3 opacity-60" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        {EXPORT_FORMATS.filter((f) => formats.includes(f.id)).map((f) => {
          const Icon = ICONS[f.id];
          return (
            <DropdownMenuItem key={f.id} onClick={() => void run(f.id)}>
              <Icon className="size-4" /> {f.label}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

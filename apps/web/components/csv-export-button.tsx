"use client";

import { Button } from "~/components/ui/button";
import { Download } from "lucide-react";

interface CsvExportButtonProps {
  responses: Array<{
    id: string;
    submittedAt: string | Date;
    answers: any;
  }>;
  fields: Array<{
    id: string;
    label: string;
  }>;
  formTitle: string;
}

export function CsvExportButton({ responses, fields, formTitle }: CsvExportButtonProps) {
  const handleExport = () => {
    // 1. Create headers row (escaped)
    const escapeCsvCell = (cell: string) => {
      const escaped = String(cell).replace(/"/g, '""');
      return `"${escaped}"`;
    };

    const headers = [escapeCsvCell("Submitted At"), ...fields.map((f) => escapeCsvCell(f.label))];
    
    // 2. Create data rows
    const rows = responses.map((r) => {
      const submittedAt = escapeCsvCell(new Date(r.submittedAt).toLocaleString());
      const answers = fields.map((f) => {
        const val = (r.answers as Record<string, any>)?.[f.id];
        if (val === undefined || val === null) return '""';
        if (Array.isArray(val)) return escapeCsvCell(val.join(", "));
        if (typeof val === "boolean") return escapeCsvCell(val ? "True" : "False");
        return escapeCsvCell(val);
      });
      return [submittedAt, ...answers];
    });

    // 3. Join with CSV formatting
    const csvContent = [headers, ...rows]
      .map((e) => e.join(","))
      .join("\n");

    // 4. Trigger file download
    const blob = new Blob([new Uint8Array([0xEF, 0xBB, 0xBF]), csvContent], { type: "text/csv;charset=utf-8;" }); // Add UTF-8 BOM
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const filename = `${formTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-responses.csv`;
    
    link.setAttribute("href", url);
    link.setAttribute("download", filename);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <Button variant="outline" onClick={handleExport}>
      <Download className="mr-2 h-4 w-4" /> Export CSV
    </Button>
  );
}

"use client";

import { useState, useEffect } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "~/components/ui/table";
import { Input } from "~/components/ui/input";
import { Button } from "~/components/ui/button";
import { FormField } from "@repo/services/forms/schema";
import { Search, ChevronLeft, ChevronRight } from "lucide-react";

interface ResponsesTableProps {
  responses: Array<{
    id: string;
    formId: string;
    answers: Record<string, any>;
    submittedAt: string | Date;
  }>;
  fields: FormField[];
}

export function ResponsesTable({ responses, fields }: ResponsesTableProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery);
      setCurrentPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Filter responses based on search query matching any answer cell
  const filteredResponses = responses.filter((response) => {
    if (!debouncedQuery) return true;
    const query = debouncedQuery.toLowerCase();
    
    // Check submission date
    const dateStr = new Date(response.submittedAt).toLocaleString().toLowerCase();
    if (dateStr.includes(query)) return true;

    // Check answers
    return fields.some((field) => {
      const val = response.answers[field.id];
      if (val === undefined || val === null) return false;
      
      if (Array.isArray(val)) {
        return val.some(v => String(v).toLowerCase().includes(query));
      }
      return String(val).toLowerCase().includes(query);
    });
  });

  // Pagination logic
  const totalItems = filteredResponses.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage) || 1;
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedResponses = filteredResponses.slice(startIndex, endIndex);

  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  return (
    <div className="space-y-4">
      {/* Search Input */}
      <div className="relative max-w-sm">
        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search submissions..."
          value={searchQuery}
          onChange={(e) => {
            setSearchQuery(e.target.value);
            setCurrentPage(1); // Reset to page 1 on search
          }}
          className="pl-9 h-9"
        />
      </div>

      {/* Table */}
      <div className="rounded-md border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[180px]">Submitted At</TableHead>
              {fields.map((field) => (
                <TableHead key={field.id} className="min-w-[120px]">
                  {field.label}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginatedResponses.map((response) => (
              <TableRow key={response.id}>
                <TableCell className="font-medium whitespace-nowrap text-xs text-muted-foreground">
                  {new Date(response.submittedAt).toLocaleString()}
                </TableCell>
                {fields.map((field) => {
                  const val = response.answers[field.id];
                  let displayVal = "-";
                  if (val !== undefined && val !== null) {
                    if (Array.isArray(val)) {
                      displayVal = val.join(", ");
                    } else if (typeof val === "boolean") {
                      displayVal = val ? "Yes" : "No";
                    } else {
                      displayVal = String(val);
                    }
                  }
                  return (
                    <TableCell key={field.id} className="text-sm">
                      {displayVal}
                    </TableCell>
                  );
                })}
              </TableRow>
            ))}
            {paginatedResponses.length === 0 && (
              <TableRow>
                <TableCell colSpan={fields.length + 1} className="h-24 text-center text-muted-foreground">
                  No submissions found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between px-2">
          <p className="text-xs text-muted-foreground">
            Showing {Math.min(startIndex + 1, totalItems)} to {Math.min(endIndex, totalItems)} of {totalItems} entries
          </p>
          <div className="flex items-center space-x-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
              className="h-8 w-8 p-0"
            >
              <span className="sr-only">Previous Page</span>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="text-xs font-medium">
              Page {currentPage} of {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage === totalPages}
              className="h-8 w-8 p-0"
            >
              <span className="sr-only">Next Page</span>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

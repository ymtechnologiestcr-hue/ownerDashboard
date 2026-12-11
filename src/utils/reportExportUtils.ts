import * as XLSX from "xlsx";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

export interface ExcelSheetConfig {
  sheetName?: string;
  headers: string[];
  data: (string | number | null | undefined)[][];
  totals?: (string | number | null | undefined)[];
}

export interface ExcelExportOptions {
  filename?: string;
  sheets: ExcelSheetConfig[];
}

export function exportToExcel({ filename = "report.xlsx", sheets = [] }: ExcelExportOptions) {
  try {
    const workbook = XLSX.utils.book_new();

    sheets.forEach((sheet) => {
      const { sheetName = "Sheet1", headers = [], data = [], totals = null } = sheet;

      const rows: (string | number | null | undefined)[][] = [];
      rows.push(headers);

      data.forEach((row) => {
        rows.push(row);
      });

      if (totals && Array.isArray(totals)) {
        rows.push(totals);
      }

      const worksheet = XLSX.utils.aoa_to_sheet(rows);

      // Auto column widths
      const colWidths = headers.map((header, colIdx) => {
        let maxLen = String(header || "").length;
        rows.forEach((r) => {
          const val = r[colIdx];
          const len = val !== null && val !== undefined ? String(val).length : 0;
          if (len > maxLen) maxLen = len;
        });
        return { wch: Math.min(Math.max(maxLen + 3, 10), 40) };
      });
      worksheet["!cols"] = colWidths;

      XLSX.utils.book_append_sheet(workbook, worksheet, sheetName.substring(0, 31));
    });

    const safeFilename = filename.endsWith(".xlsx") ? filename : `${filename}.xlsx`;
    XLSX.writeFile(workbook, safeFilename);
    return true;
  } catch (error) {
    console.error("exportToExcel error:", error);
    throw error;
  }
}

export interface PdfExportOptions {
  filename?: string;
  title?: string;
  subtitle?: string;
  dateRange?: string;
  agencyName?: string;
  headers: string[];
  data: (string | number | null | undefined)[][];
  totals?: (string | number | null | undefined)[];
  orientation?: "portrait" | "landscape";
  notes?: string;
}

function resolveOwnerAgencyName(explicitName?: string): string {
  if (explicitName && explicitName.trim()) {
    return explicitName.trim();
  }
  try {
    const raw = typeof window !== "undefined" ? localStorage.getItem("user") : null;
    if (raw) {
      const parsed = JSON.parse(raw);
      const name = parsed?.agency_name || parsed?.company_name || parsed?.agencyName;
      if (name && String(name).trim()) {
        return String(name).trim();
      }
    }
  } catch {
    // Ignore storage read error cleanly
  }
  return "Gas Agency";
}

export function exportToPdf({
  filename = "report.pdf",
  title = "Report",
  subtitle = "Owner Dashboard Official Report",
  dateRange = "",
  agencyName = undefined,
  headers = [],
  data = [],
  totals = undefined,
  orientation = "landscape",
}: PdfExportOptions) {
  try {
    const doc = new jsPDF({
      orientation,
      unit: "pt",
      format: "a4",
    });

    const pageWidth = doc.internal.pageSize.getWidth();
    const resolvedAgencyName = resolveOwnerAgencyName(agencyName);

    // Rich colorful brand header (Indigo gradient feel + vibrant cyan/amber accent bar)
    doc.setFillColor(30, 58, 138); // #1e3a8a royal blue
    doc.rect(0, 0, pageWidth, 56, "F");
    doc.setFillColor(14, 165, 233); // #0ea5e9 sky cyan accent strip
    doc.rect(0, 56, pageWidth, 4, "F");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    doc.setTextColor(255, 255, 255);
    doc.text(`${resolvedAgencyName.toUpperCase()} — OWNER DASHBOARD`, 30, 26);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(224, 242, 254);
    doc.text(subtitle, 30, 44);

    const generatedOn = new Date().toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
      dateStyle: "medium",
      timeStyle: "short",
    });
    doc.text(`Generated: ${generatedOn}`, pageWidth - 30, 44, { align: "right" });

    // Title & colorful period badge
    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    doc.setTextColor(30, 58, 138);
    doc.text(title, 30, 82);

    if (dateRange) {
      doc.setFillColor(236, 253, 245); // soft emerald pill
      doc.setDrawColor(16, 185, 129);
      doc.roundedRect(30, 90, Math.min(260, pageWidth - 60), 18, 4, 4, "FD");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9);
      doc.setTextColor(4, 120, 87);
      doc.text(`Period: ${dateRange}`, 38, 102);
    }

    const startY = dateRange ? 118 : 98;

    // Convert data to string[][] for autoTable
    const bodyRows: string[][] = data.map((row) =>
      row.map((cell) => (cell !== undefined && cell !== null ? String(cell) : ""))
    );
    if (totals && Array.isArray(totals)) {
      bodyRows.push(totals.map((cell) => (cell !== undefined && cell !== null ? String(cell) : "")));
    }

    autoTable(doc, {
      startY,
      head: [headers],
      body: bodyRows,
      theme: "grid",
      headStyles: {
        fillColor: [37, 99, 235], // vibrant cobalt blue #2563eb
        textColor: [255, 255, 255],
        fontSize: 8,
        fontStyle: "bold",
        halign: "center",
      },
      styles: {
        fontSize: 8,
        cellPadding: 4.5,
        overflow: "linebreak",
        textColor: [30, 41, 59],
        lineColor: [203, 213, 225],
      },
      alternateRowStyles: {
        fillColor: [239, 246, 255], // subtle cool sky tint
      },
      didParseCell: (hookData) => {
        if (totals && hookData.section === "body" && hookData.row.index === bodyRows.length - 1) {
          hookData.cell.styles.fontStyle = "bold";
          hookData.cell.styles.fillColor = [219, 234, 254]; // highlighted total band
          hookData.cell.styles.textColor = [30, 58, 138];
          return;
        }
        if (hookData.section === "body") {
          const textVal = String(hookData.cell.text?.[0] || "").trim().toUpperCase();
          if (["PAID", "COMPLETED", "APPROVED", "SETTLED", "ONLINE", "UPI"].includes(textVal)) {
            hookData.cell.styles.textColor = [21, 128, 61];
            hookData.cell.styles.fillColor = [220, 252, 231];
            hookData.cell.styles.fontStyle = "bold";
          } else if (["PENDING", "UNPAID", "PARTIALLY PAID"].includes(textVal)) {
            hookData.cell.styles.textColor = [180, 83, 9];
            hookData.cell.styles.fillColor = [254, 243, 199];
            hookData.cell.styles.fontStyle = "bold";
          }
        }
      },
      margin: { left: 30, right: 30 },
    });

    const safeFilename = filename.endsWith(".pdf") ? filename : `${filename}.pdf`;
    doc.save(safeFilename);
    return true;
  } catch (error) {
    console.error("exportToPdf error:", error);
    throw error;
  }
}

/**
 * ChaiBean Admin CSV Export Utility
 * Generates RFC 4180 compliant CSV files with UTF-8 BOM for Microsoft Excel & Google Sheets compatibility.
 */

/**
 * Escapes a cell value for CSV formatting
 * @param {any} val
 * @returns {string}
 */
function escapeCsvCell(val) {
  if (val === null || val === undefined) return '""';
  if (val instanceof Date) {
    return `"${val.toISOString()}"`;
  }
  if (typeof val === "object") {
    return `"${JSON.stringify(val).replace(/"/g, '""')}"`;
  }
  const str = String(val).replace(/"/g, '""');
  return `"${str}"`;
}

/**
 * Exports data to a CSV file and triggers download in the browser
 * @param {string} filename - Base filename without extension
 * @param {Array<Object>} rows - Data objects
 * @param {Array<{ key: string|Function, label: string }>} columns - Column definitions
 */
export function exportToCsv(filename, rows, columns) {
  if (!Array.isArray(rows) || rows.length === 0) {
    alert("No records to export.");
    return;
  }

  const columnList = columns || Object.keys(rows[0]).map((k) => ({ key: k, label: k }));
  const headerRow = columnList.map((col) => escapeCsvCell(col.label)).join(",");

  const dataRows = rows.map((row) => {
    return columnList
      .map((col) => {
        const val = typeof col.key === "function" ? col.key(row) : row[col.key];
        return escapeCsvCell(val);
      })
      .join(",");
  });

  const csvContent = "\uFEFF" + [headerRow, ...dataRows].join("\r\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  const timestamp = new Date().toISOString().slice(0, 10);
  link.setAttribute("href", url);
  link.setAttribute("download", `${filename}_${timestamp}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

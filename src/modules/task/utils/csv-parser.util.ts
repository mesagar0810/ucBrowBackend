import * as Papa from 'papaparse';
import * as XLSX from 'xlsx';
import {
  CSV_COLUMNS,
  REQUIRED_COLUMNS,
  OPTIONAL_COLUMNS,
  ALLOWED_PRIORITIES,
} from '../constants/csv-columns.constant';

export interface ParsedTaskRow {
  farm: string;
  taskCategory: string;
  crop?: string;
  plot?: string;
  assignee: string;
  /** Required. Assigned date is not in CSV; it is set automatically when the task is created. */
  scheduledDate: string;
  description?: string;
  instructions?: string;
  priority?: string;
}

export interface ValidationResult {
  valid: ParsedTaskRow[];
  errors: Array<{ row: number; errors: string[] }>;
  totalRows: number;
}

interface CsvRow {
  [key: string]: string | number | Date | boolean | undefined | null;
}

export class CsvParserUtil {
  static async parseFile(
    buffer: Buffer,
    fileName: string,
  ): Promise<ParsedTaskRow[]> {
    const format = this.detectFileFormat(fileName);

    if (format === 'csv') {
      return this.parseCsvFile(buffer);
    }

    return this.parseSpreadsheetFile(buffer);
  }

  private static async parseCsvFile(buffer: Buffer): Promise<ParsedTaskRow[]> {
    return new Promise((resolve, reject) => {
      const results: ParsedTaskRow[] = [];

      const text = buffer.toString('utf-8');

      Papa.parse<CsvRow>(text, {
        header: true,
        skipEmptyLines: true,
        transformHeader: (header: string) => header.trim(),
        complete: (parseResults) => {
          parseResults.data.forEach((row) => {
            // Runtime validation
            if (!row || typeof row !== 'object') {
              return;
            }

            // Check if row has any non-empty values
            if (
              Object.values(row).some((val) => val !== '' && val !== undefined)
            ) {
              const farmValue = row[CSV_COLUMNS.FARM];
              const taskCategoryValue = row[CSV_COLUMNS.TASK_CATEGORY];
              const assigneeValue = row[CSV_COLUMNS.ASSIGNEE];
              const cropValue = row[CSV_COLUMNS.CROP];
              const plotValue = row[CSV_COLUMNS.PLOT];
              const scheduledDateValue = row[CSV_COLUMNS.SCHEDULED_DATE];
              const descriptionValue = row[CSV_COLUMNS.DESCRIPTION];
              const instructionsValue = row[CSV_COLUMNS.INSTRUCTIONS];
              const priorityValue = row[CSV_COLUMNS.PRIORITY];

              results.push(
                this.mapRawRowToTaskRow({
                  [CSV_COLUMNS.FARM]: farmValue,
                  [CSV_COLUMNS.TASK_CATEGORY]: taskCategoryValue,
                  [CSV_COLUMNS.CROP]: cropValue,
                  [CSV_COLUMNS.PLOT]: plotValue,
                  [CSV_COLUMNS.ASSIGNEE]: assigneeValue,
                  [CSV_COLUMNS.SCHEDULED_DATE]: scheduledDateValue,
                  [CSV_COLUMNS.DESCRIPTION]: descriptionValue,
                  [CSV_COLUMNS.INSTRUCTIONS]: instructionsValue,
                  [CSV_COLUMNS.PRIORITY]: priorityValue,
                }),
              );
            }
          });
          resolve(results);
        },
        error: (error) => {
          reject(new Error(`CSV parsing error: ${error.message}`));
        },
      });
    });
  }

  private static parseSpreadsheetFile(buffer: Buffer): ParsedTaskRow[] {
    const workbook = XLSX.read(buffer, {
      type: 'buffer',
      cellDates: true,
    });
    const firstSheetName = workbook.SheetNames[0];

    if (!firstSheetName) {
      return [];
    }

    const worksheet = workbook.Sheets[firstSheetName];
    const rows = XLSX.utils.sheet_to_json<(string | number | Date | boolean)[]>(
      worksheet,
      {
        header: 1,
        raw: true,
        defval: '',
        blankrows: false,
      },
    );

    if (rows.length === 0) {
      return [];
    }

    // Find the actual header row (scan up to first 10 rows for "Farm" column)
    const headerRowIdx = this.findHeaderRowIndex(rows);
    if (headerRowIdx === -1) {
      return [];
    }

    const headers = (rows[headerRowIdx] ?? []).map((cell) =>
      this.stringifyCellValue(cell).trim(),
    );

    return rows
      .slice(headerRowIdx + 1)
      .filter((row) =>
        row.some((cell) => {
          const normalized = this.stringifyCellValue(cell).trim();
          return normalized !== '';
        }),
      )
      .map((row) => {
        const rawRow: CsvRow = {};
        headers.forEach((header, index) => {
          rawRow[header] = row[index];
        });
        return this.mapRawRowToTaskRow(rawRow);
      });
  }

  /**
   * Scans the first 10 rows to find the row that contains the "Farm" column header.
   * This handles templates that have a title/legend above the actual headers.
   */
  private static findHeaderRowIndex(
    rows: (string | number | Date | boolean)[][],
  ): number {
    const farmColLower = CSV_COLUMNS.FARM.toLowerCase();
    for (let i = 0; i < Math.min(rows.length, 10); i++) {
      const row = rows[i] ?? [];
      if (
        row.some(
          (cell) => this.stringifyCellValue(cell).trim().toLowerCase() === farmColLower,
        )
      ) {
        return i;
      }
    }
    return -1;
  }

  static validateHeaders(
    buffer: Buffer,
    fileName: string,
  ): {
    valid: boolean;
    missingColumns: string[];
    extraColumns: string[];
  } {
    const headers = this.extractHeaders(buffer, fileName);

    // Create case-insensitive comparison
    const headersLower = headers.map((h) => h.toLowerCase());
    const allColumns = [...REQUIRED_COLUMNS, ...OPTIONAL_COLUMNS];
    const allColumnsLower = allColumns.map((c) => c.toLowerCase());

    const missingRequired = REQUIRED_COLUMNS.filter(
      (col) => !headersLower.includes(col.toLowerCase()),
    );
    const extraColumns = headers.filter(
      (h, idx) => h && !allColumnsLower.includes(headersLower[idx]),
    );

    return {
      valid: missingRequired.length === 0,
      missingColumns: missingRequired,
      extraColumns,
    };
  }

  static async validateRecords(
    records: ParsedTaskRow[],
  ): Promise<ValidationResult> {
    const errors: Array<{ row: number; errors: string[] }> = [];
    const validRecords: ParsedTaskRow[] = [];

    records.forEach((record, index) => {
      const rowErrors: string[] = [];
      const rowNumber = index + 2; // +2 because Excel is 1-based and we skip header

      // Required field validations
      if (!record.farm) {
        rowErrors.push('Farm name is required');
      }

      if (!record.taskCategory) {
        rowErrors.push('Task Category is required');
      }

      if (!record.assignee) {
        rowErrors.push('Assignee is required');
      }

      if (!record.scheduledDate) {
        rowErrors.push('Scheduled Date is required');
      } else {
        const scheduledDate = this.normalizeDateValue(record.scheduledDate);
        if (!scheduledDate) {
          rowErrors.push('Invalid Scheduled Date format');
        }
      }

      // Optional field validations
      if (
        record.priority &&
        !ALLOWED_PRIORITIES.includes(record.priority)
      ) {
        rowErrors.push(
          `Invalid priority. Allowed values: ${ALLOWED_PRIORITIES.filter((p) => p).join(', ')}`,
        );
      }

      if (rowErrors.length > 0) {
        errors.push({ row: rowNumber, errors: rowErrors });
      } else {
        validRecords.push(record);
      }
    });

    return {
      valid: validRecords,
      errors,
      totalRows: records.length,
    };
  }

  static splitIntoBatches<T>(array: T[], batchSize: number): T[][] {
    const batches: T[][] = [];
    for (let i = 0; i < array.length; i += batchSize) {
      batches.push(array.slice(i, i + batchSize));
    }
    return batches;
  }

  private static extractHeaders(buffer: Buffer, fileName: string): string[] {
    const format = this.detectFileFormat(fileName);

    if (format === 'csv') {
      const text = buffer.toString('utf-8');
      const firstLine = text.split('\n')[0] ?? '';
      return firstLine
        .split(',')
        .map((h) => h.trim().replace(/"/g, ''))
        .filter(Boolean);
    }

    const workbook = XLSX.read(buffer, {
      type: 'buffer',
      cellDates: true,
    });
    const firstSheetName = workbook.SheetNames[0];
    if (!firstSheetName) {
      return [];
    }

    const worksheet = workbook.Sheets[firstSheetName];
    const rows = XLSX.utils.sheet_to_json<(string | number | Date | boolean)[]>(
      worksheet,
      {
        header: 1,
        raw: false,
        defval: '',
        blankrows: false,
      },
    );

    // Find actual header row (skip title/legend rows)
    const headerRowIdx = this.findHeaderRowIndex(rows);
    if (headerRowIdx === -1) {
      return [];
    }

    return (rows[headerRowIdx] ?? [])
      .map((cell) => this.stringifyCellValue(cell).trim())
      .filter(Boolean);
  }

  private static detectFileFormat(fileName: string): 'csv' | 'xlsx' | 'xls' {
    const lowerCaseName = fileName.toLowerCase();

    if (lowerCaseName.endsWith('.csv')) {
      return 'csv';
    }

    if (lowerCaseName.endsWith('.xlsx')) {
      return 'xlsx';
    }

    if (lowerCaseName.endsWith('.xls')) {
      return 'xls';
    }

    throw new Error(`Unsupported file format: ${fileName}`);
  }

  private static mapRawRowToTaskRow(row: CsvRow): ParsedTaskRow {
    const farmValue = row[CSV_COLUMNS.FARM];
    const taskCategoryValue = row[CSV_COLUMNS.TASK_CATEGORY];
    const assigneeValue = row[CSV_COLUMNS.ASSIGNEE];
    const cropValue = row[CSV_COLUMNS.CROP];
    const plotValue = row[CSV_COLUMNS.PLOT];
    const scheduledDateValue = row[CSV_COLUMNS.SCHEDULED_DATE];
    const descriptionValue = row[CSV_COLUMNS.DESCRIPTION];
    const instructionsValue = row[CSV_COLUMNS.INSTRUCTIONS];
    const priorityValue = row[CSV_COLUMNS.PRIORITY];

    return {
      farm: this.stringifyCellValue(farmValue).trim(),
      taskCategory: this.stringifyCellValue(taskCategoryValue).trim(),
      crop: this.emptyToUndefined(this.stringifyCellValue(cropValue)),
      plot: this.emptyToUndefined(this.stringifyCellValue(plotValue)),
      assignee: this.stringifyCellValue(assigneeValue).trim(),
      scheduledDate:
        this.normalizeDateValue(scheduledDateValue) ??
        this.stringifyCellValue(scheduledDateValue).trim(),
      description: this.emptyToUndefined(this.stringifyCellValue(descriptionValue)),
      instructions: this.emptyToUndefined(
        this.stringifyCellValue(instructionsValue),
      ),
      priority:
        this.emptyToUndefined(this.stringifyCellValue(priorityValue))?.toUpperCase() ||
        'MEDIUM',
    };
  }

  private static normalizeDateValue(
    value: string | number | Date | boolean | undefined | null,
  ): string | null {
    if (value == null || value === '') {
      return null;
    }

    if (value instanceof Date) {
      return this.formatDateToIso(value);
    }

    if (typeof value === 'number') {
      const parsedDate = XLSX.SSF.parse_date_code(value);
      if (!parsedDate) {
        return null;
      }

      const date = new Date(
        Date.UTC(parsedDate.y, parsedDate.m - 1, parsedDate.d),
      );
      return this.formatDateToIso(date);
    }

    const trimmedValue = this.stringifyCellValue(value).trim();
    if (!trimmedValue) {
      return null;
    }

    const ddMmYyyyMatch = trimmedValue.match(
      /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/,
    );
    if (ddMmYyyyMatch) {
      const [, day, month, year] = ddMmYyyyMatch;
      const date = new Date(
        Date.UTC(Number(year), Number(month) - 1, Number(day)),
      );
      if (
        date.getUTCFullYear() === Number(year) &&
        date.getUTCMonth() === Number(month) - 1 &&
        date.getUTCDate() === Number(day)
      ) {
        return this.formatDateToIso(date);
      }
      return null;
    }

    const yyyyMmDdMatch = trimmedValue.match(
      /^(\d{4})-(\d{1,2})-(\d{1,2})$/,
    );
    if (yyyyMmDdMatch) {
      const [, year, month, day] = yyyyMmDdMatch;
      const date = new Date(
        Date.UTC(Number(year), Number(month) - 1, Number(day)),
      );
      if (
        date.getUTCFullYear() === Number(year) &&
        date.getUTCMonth() === Number(month) - 1 &&
        date.getUTCDate() === Number(day)
      ) {
        return this.formatDateToIso(date);
      }
      return null;
    }

    const parsedDate = new Date(trimmedValue);
    if (isNaN(parsedDate.getTime())) {
      return null;
    }

    return this.formatDateToIso(parsedDate);
  }

  private static formatDateToIso(date: Date): string {
    const year = date.getUTCFullYear();
    const month = `${date.getUTCMonth() + 1}`.padStart(2, '0');
    const day = `${date.getUTCDate()}`.padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  private static stringifyCellValue(
    value: string | number | Date | boolean | undefined | null,
  ): string {
    if (value == null) {
      return '';
    }

    if (value instanceof Date) {
      return this.formatDateToIso(value);
    }

    return String(value);
  }

  private static emptyToUndefined(value: string): string | undefined {
    const trimmedValue = value.trim();
    return trimmedValue ? trimmedValue : undefined;
  }
}

/**
 * CSV Processor - handles reading, analyzing, and writing CSV files
 */

import Papa from 'papaparse';
import * as fs from 'fs';
import * as path from 'path';
import { detectColumnType, type DataType } from './typeDetector.js';
import { Obfuscator } from './obfuscator.js';

export interface ColumnInfo {
  name: string;
  index: number;
  detectedType: DataType;
  sampleValues: string[];
  uniqueValues: number;
}

export interface ObfuscationConfig {
  columnName: string;
  dataType: DataType;
}

export interface ProcessingResult {
  outputPath: string;
  rowsProcessed: number;
  columnsObfuscated: number;
  mappings?: Record<string, Record<string, string>>;
}

export class CsvProcessor {
  private headers: string[] = [];
  private data: string[][] = [];
  private columnInfoCache: ColumnInfo[] | null = null;

  /**
   * Load a CSV file
   */
  async loadFile(filePath: string): Promise<void> {
    const absolutePath = path.resolve(filePath);
    
    if (!fs.existsSync(absolutePath)) {
      throw new Error(`File not found: ${absolutePath}`);
    }

    const fileContent = fs.readFileSync(absolutePath, 'utf-8');
    
    return new Promise((resolve, reject) => {
      Papa.parse(fileContent, {
        complete: (results) => {
          if (results.errors.length > 0) {
            reject(new Error(`CSV parsing error: ${results.errors[0].message}`));
            return;
          }

          const rows = results.data as string[][];
          if (rows.length < 2) {
            reject(new Error('CSV file must have at least a header row and one data row'));
            return;
          }

          this.headers = rows[0].map(h => h.trim());
          this.data = rows.slice(1).filter(row => row.some(cell => cell && cell.trim()));
          this.columnInfoCache = null;
          
          resolve();
        },
        error: (error: Error) => {
          reject(error);
        },
      });
    });
  }

  /**
   * Load CSV from string content
   */
  loadFromString(content: string): void {
    const results = Papa.parse(content);
    
    if (results.errors.length > 0) {
      throw new Error(`CSV parsing error: ${results.errors[0].message}`);
    }

    const rows = results.data as string[][];
    if (rows.length < 2) {
      throw new Error('CSV file must have at least a header row and one data row');
    }

    this.headers = rows[0].map(h => h.trim());
    this.data = rows.slice(1).filter(row => row.some(cell => cell && cell.trim()));
    this.columnInfoCache = null;
  }

  /**
   * Get information about all columns
   */
  getColumnInfo(): ColumnInfo[] {
    if (this.columnInfoCache) {
      return this.columnInfoCache;
    }

    const sampleSize = Math.min(100, this.data.length);
    const sampleRows = this.data.slice(0, sampleSize);

    this.columnInfoCache = this.headers.map((header, index) => {
      const values = sampleRows.map(row => row[index] || '');
      const uniqueValues = new Set(this.data.map(row => row[index] || '')).size;
      
      return {
        name: header,
        index,
        detectedType: detectColumnType(header, values),
        sampleValues: values.slice(0, 5),
        uniqueValues,
      };
    });

    return this.columnInfoCache;
  }

  /**
   * Get headers
   */
  getHeaders(): string[] {
    return [...this.headers];
  }

  /**
   * Get row count
   */
  getRowCount(): number {
    return this.data.length;
  }

  /**
   * Process the CSV with the given obfuscation configuration
   */
  process(
    configs: ObfuscationConfig[],
    outputPath: string,
    options: { saveMappings?: boolean } = {}
  ): ProcessingResult {
    const obfuscator = new Obfuscator();
    
    // Create a map of column names to their configs
    const configMap = new Map<string, ObfuscationConfig>();
    for (const config of configs) {
      configMap.set(config.columnName, config);
    }

    // Process each row
    const processedData = this.data.map(row => {
      return row.map((value, colIndex) => {
        const header = this.headers[colIndex];
        const config = configMap.get(header);
        
        if (config) {
          return obfuscator.obfuscate(value, config.dataType, header);
        }
        return value;
      });
    });

    // Generate output
    const output = Papa.unparse([this.headers, ...processedData]);
    
    // Ensure output directory exists
    const outputDir = path.dirname(outputPath);
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    // Write output file
    fs.writeFileSync(outputPath, output, 'utf-8');

    const result: ProcessingResult = {
      outputPath,
      rowsProcessed: this.data.length,
      columnsObfuscated: configs.length,
    };

    // Optionally save mappings
    if (options.saveMappings) {
      const mappingsPath = outputPath.replace(/\.csv$/i, '_mappings.json');
      fs.writeFileSync(mappingsPath, JSON.stringify(obfuscator.getMappings(), null, 2));
      result.mappings = obfuscator.getMappings();
    }

    return result;
  }

  /**
   * Process the CSV and return as string (for web UI)
   */
  processToString(configs: ObfuscationConfig[]): { csv: string; mappings: Record<string, Record<string, string>> } {
    const obfuscator = new Obfuscator();
    
    // Create a map of column names to their configs
    const configMap = new Map<string, ObfuscationConfig>();
    for (const config of configs) {
      configMap.set(config.columnName, config);
    }

    // Process each row
    const processedData = this.data.map(row => {
      return row.map((value, colIndex) => {
        const header = this.headers[colIndex];
        const config = configMap.get(header);
        
        if (config) {
          return obfuscator.obfuscate(value, config.dataType, header);
        }
        return value;
      });
    });

    // Generate output
    const csv = Papa.unparse([this.headers, ...processedData]);

    return {
      csv,
      mappings: obfuscator.getMappings(),
    };
  }

  /**
   * Generate a default output path
   */
  static generateOutputPath(inputPath: string): string {
    const dir = path.dirname(inputPath);
    const ext = path.extname(inputPath);
    const base = path.basename(inputPath, ext);
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    return path.join(dir, `${base}_obfuscated_${timestamp}${ext}`);
  }
}

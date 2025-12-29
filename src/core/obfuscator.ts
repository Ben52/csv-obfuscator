/**
 * Obfuscator module - generates consistent fake data
 * Uses a mapping to ensure the same original value always maps to the same fake value
 */

import { faker } from '@faker-js/faker';
import type { DataType } from './typeDetector.js';

export class Obfuscator {
  // Maps original values to obfuscated values for consistency
  private mappings: Map<string, Map<string, string>> = new Map();
  
  // Counter for ID generation
  private idCounters: Map<string, number> = new Map();

  constructor() {
    // Set a seed for reproducibility within a session
    faker.seed(Date.now());
  }

  /**
   * Get or create an obfuscated value for a given original value and data type
   */
  obfuscate(originalValue: string, dataType: DataType, columnName: string): string {
    // Don't obfuscate empty values
    if (!originalValue || originalValue.trim() === '') {
      return originalValue;
    }

    const key = `${columnName}:${dataType}`;
    
    // Get or create mapping for this column+type combination
    if (!this.mappings.has(key)) {
      this.mappings.set(key, new Map());
    }
    const columnMapping = this.mappings.get(key)!;

    // Check if we already have a mapping for this value
    if (columnMapping.has(originalValue)) {
      return columnMapping.get(originalValue)!;
    }

    // Generate a new fake value
    const fakeValue = this.generateFakeValue(dataType, originalValue, columnName);
    columnMapping.set(originalValue, fakeValue);
    
    return fakeValue;
  }

  /**
   * Generate a fake value based on the data type
   */
  private generateFakeValue(dataType: DataType, originalValue: string, columnName: string): string {
    switch (dataType) {
      case 'firstName':
        return faker.person.firstName();

      case 'lastName':
        return faker.person.lastName();

      case 'fullName':
        return faker.person.fullName();

      case 'email':
        return faker.internet.email().toLowerCase();

      case 'phone':
        return this.generatePhoneInFormat(originalValue);

      case 'streetAddress':
        return faker.location.streetAddress();

      case 'city':
        return faker.location.city();

      case 'state':
        // If original is a 2-letter code, return a state code
        if (/^[A-Z]{2}$/i.test(originalValue.trim())) {
          return faker.location.state({ abbreviated: true });
        }
        return faker.location.state();

      case 'zipCode':
        return this.generateZipInFormat(originalValue);

      case 'country':
        // If original is a 2-letter code, return a country code
        if (/^[A-Z]{2}$/i.test(originalValue.trim())) {
          return faker.location.countryCode();
        }
        return faker.location.country();

      case 'address':
        return `${faker.location.streetAddress()}, ${faker.location.city()}, ${faker.location.state({ abbreviated: true })} ${faker.location.zipCode()}`;

      case 'ssn':
        return faker.string.numeric({ length: 3 }) + '-' + 
               faker.string.numeric({ length: 2 }) + '-' + 
               faker.string.numeric({ length: 4 });

      case 'creditCard':
        return this.generateCreditCardInFormat(originalValue);

      case 'date':
        return this.generateDateInFormat(originalValue);

      case 'company':
        return faker.company.name();

      case 'jobTitle':
        return faker.person.jobTitle();

      case 'id':
        return this.generateIdInFormat(originalValue, columnName);

      case 'uuid':
        return faker.string.uuid();

      case 'username':
        return faker.internet.username().toLowerCase();

      case 'url':
        return faker.internet.url();

      case 'ip':
        return faker.internet.ip();

      case 'currency':
        return this.generateCurrencyInFormat(originalValue);

      case 'number':
        return this.generateNumberInFormat(originalValue);

      case 'text':
      default:
        // For generic text, generate lorem words of similar length
        const wordCount = originalValue.split(/\s+/).length;
        return faker.lorem.words(Math.max(1, wordCount));
    }
  }

  /**
   * Generate a phone number matching the original format
   */
  private generatePhoneInFormat(original: string): string {
    const digitsOnly = original.replace(/\D/g, '');
    const newDigits = faker.string.numeric({ length: digitsOnly.length || 10 });
    
    // Try to preserve the format
    if (original.includes('(') && original.includes(')')) {
      return `(${newDigits.slice(0, 3)}) ${newDigits.slice(3, 6)}-${newDigits.slice(6, 10)}`;
    }
    if (original.includes('-')) {
      return `${newDigits.slice(0, 3)}-${newDigits.slice(3, 6)}-${newDigits.slice(6, 10)}`;
    }
    if (original.includes('.')) {
      return `${newDigits.slice(0, 3)}.${newDigits.slice(3, 6)}.${newDigits.slice(6, 10)}`;
    }
    return newDigits;
  }

  /**
   * Generate a ZIP code matching the original format
   */
  private generateZipInFormat(original: string): string {
    const cleaned = original.trim();
    // US ZIP+4
    if (/^\d{5}-\d{4}$/.test(cleaned)) {
      return `${faker.string.numeric({ length: 5 })}-${faker.string.numeric({ length: 4 })}`;
    }
    // Canadian postal code
    if (/^[A-Z]\d[A-Z]\s?\d[A-Z]\d$/i.test(cleaned)) {
      const hasSpace = cleaned.includes(' ');
      const code = faker.location.zipCode('?#?#?#').toUpperCase();
      return hasSpace ? `${code.slice(0, 3)} ${code.slice(3)}` : code;
    }
    // Default US ZIP
    return faker.string.numeric({ length: 5 });
  }

  /**
   * Generate a credit card number matching the original format
   */
  private generateCreditCardInFormat(original: string): string {
    const digitsOnly = original.replace(/\D/g, '');
    const newDigits = faker.string.numeric({ length: digitsOnly.length || 16 });
    
    if (original.includes(' ')) {
      return newDigits.match(/.{1,4}/g)?.join(' ') || newDigits;
    }
    if (original.includes('-')) {
      return newDigits.match(/.{1,4}/g)?.join('-') || newDigits;
    }
    return newDigits;
  }

  /**
   * Generate a date matching the original format
   */
  private generateDateInFormat(original: string): string {
    const fakeDate = faker.date.between({ 
      from: '1950-01-01', 
      to: '2024-12-31' 
    });
    
    // Detect and preserve format
    // ISO format: 2024-01-15
    if (/^\d{4}-\d{2}-\d{2}/.test(original)) {
      const rest = original.slice(10); // Preserve time part if exists
      return fakeDate.toISOString().slice(0, 10) + rest;
    }
    // US format: 01/15/2024 or 1/15/2024
    if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(original)) {
      const m = fakeDate.getMonth() + 1;
      const d = fakeDate.getDate();
      const y = fakeDate.getFullYear();
      const pad = original.match(/^(\d{2})\//) ? true : false;
      return pad 
        ? `${String(m).padStart(2, '0')}/${String(d).padStart(2, '0')}/${y}`
        : `${m}/${d}/${y}`;
    }
    // Short year: 01/15/24
    if (/^\d{1,2}\/\d{1,2}\/\d{2}$/.test(original)) {
      const m = fakeDate.getMonth() + 1;
      const d = fakeDate.getDate();
      const y = fakeDate.getFullYear() % 100;
      return `${String(m).padStart(2, '0')}/${String(d).padStart(2, '0')}/${String(y).padStart(2, '0')}`;
    }
    
    // Default to ISO
    return fakeDate.toISOString().slice(0, 10);
  }

  /**
   * Generate an ID matching the original format
   */
  private generateIdInFormat(original: string, columnName: string): string {
    // Get counter for this column
    const counterKey = `id:${columnName}`;
    const counter = (this.idCounters.get(counterKey) || 0) + 1;
    this.idCounters.set(counterKey, counter);

    // Try to detect prefix pattern
    const match = original.match(/^([A-Z]+[-_]?)(\d+)$/i);
    if (match) {
      const prefix = match[1];
      const numLength = match[2].length;
      return `${prefix}${String(counter).padStart(numLength, '0')}`;
    }

    // Pure numeric ID
    if (/^\d+$/.test(original)) {
      return String(1000000 + counter);
    }

    // UUID-like
    if (original.includes('-') && original.length > 20) {
      return faker.string.uuid();
    }

    // Alphanumeric
    return faker.string.alphanumeric({ length: original.length, casing: 'upper' });
  }

  /**
   * Generate a currency value matching the original format
   */
  private generateCurrencyInFormat(original: string): string {
    const hasSymbol = original.includes('$');
    const hasCommas = original.includes(',');
    const decimalMatch = original.match(/\.(\d+)$/);
    const decimals = decimalMatch ? decimalMatch[1].length : 0;

    // Generate a random amount
    const amount = faker.number.float({ min: 0, max: 999999, fractionDigits: decimals });
    
    let result = amount.toFixed(decimals);
    
    // Add commas
    if (hasCommas) {
      const parts = result.split('.');
      parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
      result = parts.join('.');
    }
    
    // Add symbol
    if (hasSymbol) {
      result = '$' + result;
    }
    
    return result;
  }

  /**
   * Generate a number matching the original format
   */
  private generateNumberInFormat(original: string): string {
    const num = parseFloat(original);
    if (isNaN(num)) return original;

    const isInteger = Number.isInteger(num) || !original.includes('.');
    const decimalMatch = original.match(/\.(\d+)$/);
    const decimals = decimalMatch ? decimalMatch[1].length : 0;

    if (isInteger) {
      return String(faker.number.int({ min: 0, max: Math.max(1000, Math.abs(num) * 2) }));
    }

    return faker.number.float({ 
      min: 0, 
      max: Math.max(1000, Math.abs(num) * 2),
      fractionDigits: decimals 
    }).toFixed(decimals);
  }

  /**
   * Get the current mapping for export/debugging
   */
  getMappings(): Record<string, Record<string, string>> {
    const result: Record<string, Record<string, string>> = {};
    for (const [key, map] of this.mappings) {
      result[key] = Object.fromEntries(map);
    }
    return result;
  }

  /**
   * Clear all mappings
   */
  reset(): void {
    this.mappings.clear();
    this.idCounters.clear();
  }
}

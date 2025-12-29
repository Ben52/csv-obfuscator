#!/usr/bin/env node
/**
 * CSV Obfuscator CLI - Interactive console application
 */

import inquirer from 'inquirer';
import chalk from 'chalk';
import * as path from 'path';
import * as fs from 'fs';
import {
  CsvProcessor,
  type ColumnInfo,
  type ObfuscationConfig,
  getTypeLabel,
  getAllDataTypes,
  type DataType,
} from '../core/index.js';

async function main(): Promise<void> {
  console.log(chalk.cyan.bold('\n╔══════════════════════════════════════╗'));
  console.log(chalk.cyan.bold('║       CSV Data Obfuscator CLI        ║'));
  console.log(chalk.cyan.bold('╚══════════════════════════════════════╝\n'));

  // Get input file
  const { inputPath } = await inquirer.prompt<{ inputPath: string }>([
    {
      type: 'input',
      name: 'inputPath',
      message: 'Enter the path to your CSV file:',
      validate: (input: string) => {
        const resolved = path.resolve(input.trim());
        if (!fs.existsSync(resolved)) {
          return `File not found: ${resolved}`;
        }
        if (!resolved.toLowerCase().endsWith('.csv')) {
          return 'File must be a CSV file';
        }
        return true;
      },
    },
  ]);

  // Load and analyze the file
  const processor = new CsvProcessor();
  
  console.log(chalk.gray('\nLoading file...'));
  
  try {
    await processor.loadFile(inputPath.trim());
  } catch (error) {
    console.error(chalk.red(`\nError loading file: ${(error as Error).message}`));
    process.exit(1);
  }

  const columns = processor.getColumnInfo();
  const rowCount = processor.getRowCount();

  console.log(chalk.green(`\n✓ Loaded ${rowCount.toLocaleString()} rows with ${columns.length} columns\n`));

  // Display column analysis
  console.log(chalk.yellow.bold('Column Analysis:'));
  console.log(chalk.gray('─'.repeat(80)));
  
  columns.forEach((col, idx) => {
    const samples = col.sampleValues.filter(v => v).slice(0, 3).join(', ');
    console.log(
      chalk.white(`${(idx + 1).toString().padStart(2)}. `) +
      chalk.cyan(col.name.padEnd(25)) +
      chalk.gray('│ ') +
      chalk.magenta(getTypeLabel(col.detectedType).padEnd(15)) +
      chalk.gray('│ ') +
      chalk.gray(`${col.uniqueValues} unique`) +
      chalk.gray(' │ ') +
      chalk.dim(samples.slice(0, 40) + (samples.length > 40 ? '...' : ''))
    );
  });
  
  console.log(chalk.gray('─'.repeat(80)));

  // Select columns to obfuscate
  const { selectedColumns } = await inquirer.prompt<{ selectedColumns: string[] }>([
    {
      type: 'checkbox',
      name: 'selectedColumns',
      message: 'Select columns to obfuscate:',
      choices: columns.map(col => ({
        name: `${col.name} (${getTypeLabel(col.detectedType)})`,
        value: col.name,
        checked: false,
      })),
      validate: (input: string[]) => {
        if (input.length === 0) {
          return 'Please select at least one column to obfuscate';
        }
        return true;
      },
    },
  ]);

  // Build obfuscation configs with option to override detected types
  const configs: ObfuscationConfig[] = [];
  
  for (const colName of selectedColumns) {
    const col = columns.find(c => c.name === colName)!;
    
    const { useDetectedType } = await inquirer.prompt<{ useDetectedType: boolean }>([
      {
        type: 'confirm',
        name: 'useDetectedType',
        message: `Column "${chalk.cyan(colName)}" detected as ${chalk.magenta(getTypeLabel(col.detectedType))}. Use this type?`,
        default: true,
      },
    ]);

    let dataType = col.detectedType;

    if (!useDetectedType) {
      const { newType } = await inquirer.prompt<{ newType: DataType }>([
        {
          type: 'list',
          name: 'newType',
          message: `Select data type for "${colName}":`,
          choices: getAllDataTypes().map(t => ({
            name: getTypeLabel(t),
            value: t,
          })),
          pageSize: 15,
        },
      ]);
      dataType = newType;
    }

    configs.push({ columnName: colName, dataType });
  }

  // Get output path
  const defaultOutput = CsvProcessor.generateOutputPath(path.resolve(inputPath.trim()));
  
  const { outputPath } = await inquirer.prompt<{ outputPath: string }>([
    {
      type: 'input',
      name: 'outputPath',
      message: 'Output file path:',
      default: defaultOutput,
    },
  ]);

  // Ask about saving mappings
  const { saveMappings } = await inquirer.prompt<{ saveMappings: boolean }>([
    {
      type: 'confirm',
      name: 'saveMappings',
      message: 'Save value mappings to file? (useful for applying same obfuscation later)',
      default: false,
    },
  ]);

  // Process the file
  console.log(chalk.gray('\nProcessing...'));
  
  try {
    const result = processor.process(configs, outputPath.trim(), { saveMappings });
    
    console.log(chalk.green.bold('\n✓ Obfuscation complete!\n'));
    console.log(chalk.white('  Rows processed:      ') + chalk.cyan(result.rowsProcessed.toLocaleString()));
    console.log(chalk.white('  Columns obfuscated:  ') + chalk.cyan(result.columnsObfuscated.toString()));
    console.log(chalk.white('  Output file:         ') + chalk.cyan(result.outputPath));
    
    if (saveMappings) {
      const mappingsPath = result.outputPath.replace(/\.csv$/i, '_mappings.json');
      console.log(chalk.white('  Mappings file:       ') + chalk.cyan(mappingsPath));
    }
    
    console.log('');
  } catch (error) {
    console.error(chalk.red(`\nError processing file: ${(error as Error).message}`));
    process.exit(1);
  }
}

main().catch((error) => {
  console.error(chalk.red(`\nUnexpected error: ${error.message}`));
  process.exit(1);
});

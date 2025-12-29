/**
 * CSV Obfuscator Web Server
 */

import express from 'express';
import multer from 'multer';
import * as path from 'path';
import { fileURLToPath } from 'url';
import {
  CsvProcessor,
  getAllDataTypes,
  getTypeLabel,
  type ObfuscationConfig,
  type DataType,
} from '../core/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const upload = multer({ storage: multer.memoryStorage() });

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Store processors in memory (keyed by session)
const processors = new Map<string, CsvProcessor>();

// Generate session ID
function generateSessionId(): string {
  return Math.random().toString(36).substring(2) + Date.now().toString(36);
}

// Get available data types
app.get('/api/types', (_req, res) => {
  const types = getAllDataTypes().map(t => ({
    value: t,
    label: getTypeLabel(t),
  }));
  res.json(types);
});

// Upload and analyze CSV
app.post('/api/upload', upload.single('file'), (req, res) => {
  try {
    if (!req.file) {
      res.status(400).json({ error: 'No file uploaded' });
      return;
    }

    const sessionId = generateSessionId();
    const processor = new CsvProcessor();
    
    const content = req.file.buffer.toString('utf-8');
    processor.loadFromString(content);
    
    processors.set(sessionId, processor);

    const columns = processor.getColumnInfo().map(col => ({
      name: col.name,
      detectedType: col.detectedType,
      detectedTypeLabel: getTypeLabel(col.detectedType),
      sampleValues: col.sampleValues.filter(v => v).slice(0, 5),
      uniqueValues: col.uniqueValues,
    }));

    res.json({
      sessionId,
      fileName: req.file.originalname,
      rowCount: processor.getRowCount(),
      columns,
    });
  } catch (error) {
    res.status(500).json({ error: (error as Error).message });
  }
});

// Process and download obfuscated CSV
app.post('/api/process', (req, res) => {
  try {
    const { sessionId, configs, originalFileName } = req.body as {
      sessionId: string;
      configs: Array<{ columnName: string; dataType: DataType }>;
      originalFileName: string;
    };

    const processor = processors.get(sessionId);
    if (!processor) {
      res.status(404).json({ error: 'Session not found. Please upload the file again.' });
      return;
    }

    const obfuscationConfigs: ObfuscationConfig[] = configs.map(c => ({
      columnName: c.columnName,
      dataType: c.dataType,
    }));

    const result = processor.processToString(obfuscationConfigs);
    
    // Generate output filename
    const baseName = originalFileName.replace(/\.csv$/i, '');
    const outputFileName = `${baseName}_obfuscated.csv`;

    res.json({
      csv: result.csv,
      mappings: result.mappings,
      fileName: outputFileName,
      rowsProcessed: processor.getRowCount(),
      columnsObfuscated: configs.length,
    });

    // Clean up session after processing
    processors.delete(sessionId);
  } catch (error) {
    res.status(500).json({ error: (error as Error).message });
  }
});

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`\n🔒 CSV Obfuscator Web UI running at http://localhost:${PORT}\n`);
});

# CSV Data Obfuscator

A TypeScript application for obfuscating sensitive data in CSV files with both CLI and Web interfaces.

## Features

- **Type-aware obfuscation**: Automatically detects column types (names, emails, SSNs, addresses, etc.) and generates realistic fake replacements
- **Consistent mapping**: Same original values always map to the same fake values across all rows
- **Interactive CLI**: Select columns and configure obfuscation types via command line
- **Web UI**: Clean, modern interface for drag-and-drop file processing
- **Offline capable**: Web UI works entirely offline
- **Format preservation**: Maintains original data formats (phone formats, date formats, etc.)

## Installation

```bash
cd csv-obfuscator
npm install
```

## Usage

### CLI Mode

Run the interactive command-line interface:

```bash
npm run cli
```

The CLI will:
1. Prompt for your CSV file path
2. Analyze and display all columns with detected types
3. Let you select which columns to obfuscate
4. Allow you to override detected types if needed
5. Generate the obfuscated output file

### Web UI Mode

Start the web server:

```bash
npm run web
```

Then open http://localhost:3000 in your browser.

The Web UI allows you to:
1. Drag and drop or browse for a CSV file
2. See detected column types and sample values
3. Select columns to obfuscate
4. Override data types as needed
5. Download the obfuscated CSV and optional mappings file

## Supported Data Types

| Type | Description | Example |
|------|-------------|---------|
| First Name | Person's first name | John → Michael |
| Last Name | Person's last name | Smith → Williams |
| Full Name | Complete name | John Smith → Michael Williams |
| Email | Email addresses | john@example.com → michael.w@fake.net |
| Phone | Phone numbers (format preserved) | 555-123-4567 → 555-789-0123 |
| SSN | Social Security Numbers | 123-45-6789 → 987-65-4321 |
| Street Address | Street addresses | 123 Main St → 456 Oak Ave |
| City | City names | Chicago → Denver |
| State | State names or codes | IL → TX |
| ZIP Code | ZIP/postal codes (format preserved) | 60601 → 78701 |
| Credit Card | Credit card numbers | 4111-1111-1111-1111 → 5432-1234-5678-9012 |
| Date | Dates (format preserved) | 2024-01-15 → 2023-08-22 |
| Company | Company names | Acme Inc → TechCorp LLC |
| Job Title | Job titles | Developer → Engineer |
| ID | Generic IDs | LN-001 → LN-001 (sequential) |
| UUID | UUIDs | abc-123... → def-456... |
| URL | URLs | https://example.com → https://fake-site.com |
| IP Address | IP addresses | 192.168.1.1 → 10.20.30.40 |
| Currency | Currency amounts | $1,234.56 → $5,678.90 |
| Number | Numeric values | 42 → 73 |
| Text | Generic text | Hello world → Lorem ipsum |

## Output

The obfuscator creates:
1. A new CSV file with `_obfuscated_[timestamp].csv` suffix
2. Optionally, a `_mappings.json` file containing the original → obfuscated value mappings

## Development

```bash
# Build TypeScript
npm run build

# Run CLI in development mode (with hot reload)
npm run cli

# Run Web in development mode (with hot reload)
npm run dev
```

## Project Structure

```
csv-obfuscator/
├── src/
│   ├── core/           # Shared logic
│   │   ├── typeDetector.ts   # Column type detection
│   │   ├── obfuscator.ts     # Fake data generation
│   │   └── csvProcessor.ts   # CSV parsing and processing
│   ├── cli/            # Command-line interface
│   │   └── index.ts
│   └── web/            # Web server and UI
│       ├── server.ts
│       └── public/
│           └── index.html
├── sample-data.csv     # Sample CSV for testing
├── package.json
├── tsconfig.json
└── README.md
```

## License

MIT

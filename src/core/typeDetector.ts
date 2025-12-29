/**
 * Type detection module for CSV columns
 * Analyzes column values and header names to infer data types
 */

export type DataType =
  | 'firstName'
  | 'lastName'
  | 'fullName'
  | 'email'
  | 'phone'
  | 'address'
  | 'streetAddress'
  | 'city'
  | 'state'
  | 'zipCode'
  | 'country'
  | 'ssn'
  | 'creditCard'
  | 'date'
  | 'company'
  | 'jobTitle'
  | 'id'
  | 'uuid'
  | 'username'
  | 'url'
  | 'ip'
  | 'currency'
  | 'number'
  | 'text';

interface TypePattern {
  type: DataType;
  headerPatterns: RegExp[];
  valuePatterns?: RegExp[];
  valueTest?: (value: string) => boolean;
}

const typePatterns: TypePattern[] = [
  {
    type: 'email',
    headerPatterns: [/e[-_]?mail/i, /email[-_]?addr/i],
    valuePatterns: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/],
  },
  {
    type: 'ssn',
    headerPatterns: [/ssn/i, /social[-_]?sec/i, /tax[-_]?id/i],
    valuePatterns: [/^\d{3}[-\s]?\d{2}[-\s]?\d{4}$/],
  },
  {
    type: 'creditCard',
    headerPatterns: [/credit[-_]?card/i, /card[-_]?num/i, /cc[-_]?num/i, /pan/i],
    valuePatterns: [/^\d{4}[-\s]?\d{4}[-\s]?\d{4}[-\s]?\d{4}$/],
  },
  {
    type: 'phone',
    headerPatterns: [/phone/i, /mobile/i, /cell/i, /tel(?:ephone)?/i, /fax/i],
    valuePatterns: [
      /^\+?1?[-.\s]?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}$/,
      /^\d{10,11}$/,
    ],
  },
  {
    type: 'zipCode',
    headerPatterns: [/zip/i, /postal/i, /post[-_]?code/i],
    valuePatterns: [/^\d{5}(-\d{4})?$/, /^[A-Z]\d[A-Z]\s?\d[A-Z]\d$/i],
  },
  {
    type: 'state',
    headerPatterns: [/^state$/i, /province/i, /region/i],
    // Only detect as state if values are 2-letter codes (US/CA state abbreviations)
    valuePatterns: [/^[A-Z]{2}$/i],
  },
  {
    type: 'city',
    headerPatterns: [/^city$/i, /^town$/i, /municipality/i],
  },
  {
    type: 'country',
    headerPatterns: [/^country$/i, /nation/i],
  },
  {
    type: 'streetAddress',
    headerPatterns: [/street/i, /address[-_]?1/i, /^address$/i, /addr[-_]?line/i],
    valueTest: (value) => /^\d+\s+\w+/.test(value), // Starts with number then words
  },
  {
    type: 'address',
    headerPatterns: [/full[-_]?addr/i, /mailing[-_]?addr/i, /address[-_]?2/i],
  },
  {
    type: 'firstName',
    headerPatterns: [/first[-_]?name/i, /fname/i, /given[-_]?name/i, /forename/i],
  },
  {
    type: 'lastName',
    headerPatterns: [/last[-_]?name/i, /lname/i, /surname/i, /family[-_]?name/i],
  },
  {
    type: 'fullName',
    headerPatterns: [/^name$/i, /full[-_]?name/i, /customer[-_]?name/i, /contact[-_]?name/i, /borrower[-_]?name/i],
  },
  {
    type: 'company',
    headerPatterns: [/company/i, /organization/i, /employer/i, /business/i, /corp/i],
  },
  {
    type: 'jobTitle',
    headerPatterns: [/job[-_]?title/i, /position/i, /role/i, /occupation/i, /title/i],
  },
  {
    type: 'username',
    headerPatterns: [/user[-_]?name/i, /login/i, /handle/i, /screen[-_]?name/i],
  },
  {
    type: 'url',
    headerPatterns: [/url/i, /website/i, /link/i, /href/i],
    valuePatterns: [/^https?:\/\//i],
  },
  {
    type: 'ip',
    headerPatterns: [/ip[-_]?addr/i, /^ip$/i],
    valuePatterns: [/^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/],
  },
  {
    type: 'uuid',
    headerPatterns: [/uuid/i, /guid/i],
    valuePatterns: [/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i],
  },
  {
    type: 'id',
    headerPatterns: [/[-_]id$/i, /^id$/i, /^key$/i, /loan[-_]?num/i, /account[-_]?num/i, /ref[-_]?num/i, /number$/i],
    // Only detect as ID if values have letter+number mix or common ID patterns (prefix-number)
    valuePatterns: [
      /^[A-Z]+[-_]?\d+$/i,  // PREFIX-123 or PREFIX123
      /^[A-Z]{2,}\d{2,}$/i, // AB12345
    ],
    valueTest: (value) => {
      // Must have both letters and numbers to be detected as ID from values alone
      const hasLetters = /[A-Z]/i.test(value);
      const hasNumbers = /\d/.test(value);
      return hasLetters && hasNumbers && value.length < 30;
    },
  },
  {
    type: 'date',
    headerPatterns: [/date/i, /[-_]at$/i, /[-_]on$/i, /dob/i, /birth/i, /created/i, /updated/i, /modified/i],
    valuePatterns: [
      /^\d{4}[-/]\d{2}[-/]\d{2}/, // ISO date
      /^\d{1,2}[-/]\d{1,2}[-/]\d{2,4}$/, // US/EU date
    ],
    valueTest: (value) => !isNaN(Date.parse(value)),
  },
  {
    type: 'currency',
    headerPatterns: [/amount/i, /price/i, /cost/i, /fee/i, /balance/i, /salary/i, /income/i, /payment/i],
    // Only detect as currency if values have $ symbol or comma thousands separators
    valuePatterns: [/^\$[\d,]+\.?\d*$/, /^[\d]{1,3}(,\d{3})+(\.\d{2})?$/],
  },
  {
    type: 'number',
    headerPatterns: [/count/i, /qty/i, /quantity/i, /total/i, /score/i, /rating/i],
    valueTest: (value) => !isNaN(parseFloat(value)) && isFinite(parseFloat(value)),
  },
];

/**
 * Detect the data type of a column based on header name and sample values
 */
export function detectColumnType(header: string, sampleValues: string[]): DataType {
  const cleanHeader = header.trim();
  const nonEmptyValues = sampleValues.filter((v) => v && v.trim().length > 0);

  // First, try to match based on header patterns
  for (const pattern of typePatterns) {
    for (const headerPattern of pattern.headerPatterns) {
      if (headerPattern.test(cleanHeader)) {
        return pattern.type;
      }
    }
  }

  // If no header match, try to infer from values
  if (nonEmptyValues.length > 0) {
    for (const pattern of typePatterns) {
      if (pattern.valuePatterns) {
        const matchCount = nonEmptyValues.filter((v) =>
          pattern.valuePatterns!.some((vp) => vp.test(v.trim()))
        ).length;
        if (matchCount / nonEmptyValues.length > 0.7) {
          return pattern.type;
        }
      }
      if (pattern.valueTest) {
        const matchCount = nonEmptyValues.filter((v) => pattern.valueTest!(v.trim())).length;
        if (matchCount / nonEmptyValues.length > 0.7) {
          return pattern.type;
        }
      }
    }
  }

  return 'text';
}

/**
 * Get a human-readable label for a data type
 */
export function getTypeLabel(type: DataType): string {
  const labels: Record<DataType, string> = {
    firstName: 'First Name',
    lastName: 'Last Name',
    fullName: 'Full Name',
    email: 'Email',
    phone: 'Phone Number',
    address: 'Address',
    streetAddress: 'Street Address',
    city: 'City',
    state: 'State/Province',
    zipCode: 'ZIP/Postal Code',
    country: 'Country',
    ssn: 'SSN',
    creditCard: 'Credit Card',
    date: 'Date',
    company: 'Company',
    jobTitle: 'Job Title',
    id: 'ID/Reference',
    uuid: 'UUID',
    username: 'Username',
    url: 'URL',
    ip: 'IP Address',
    currency: 'Currency/Amount',
    number: 'Number',
    text: 'Text',
  };
  return labels[type] || type;
}

/**
 * Get all available data types for manual override
 */
export function getAllDataTypes(): DataType[] {
  return [
    'firstName',
    'lastName',
    'fullName',
    'email',
    'phone',
    'streetAddress',
    'city',
    'state',
    'zipCode',
    'country',
    'address',
    'ssn',
    'creditCard',
    'date',
    'company',
    'jobTitle',
    'id',
    'uuid',
    'username',
    'url',
    'ip',
    'currency',
    'number',
    'text',
  ];
}

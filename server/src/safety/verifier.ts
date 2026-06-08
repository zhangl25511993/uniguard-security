/**
 * Data verification algorithms for L1 rule engine.
 * Used to reduce false positives on regex-based PII detection.
 */

/**
 * Luhn algorithm checksum (used for bank cards, some ID numbers).
 * Returns true if the number passes Luhn check.
 */
export function luhnCheck(digits: string): boolean {
  const cleaned = digits.replace(/\D/g, '');
  if (cleaned.length < 13) return false;

  let sum = 0;
  let alternate = false;
  for (let i = cleaned.length - 1; i >= 0; i--) {
    let n = parseInt(cleaned[i], 10);
    if (alternate) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    alternate = !alternate;
  }
  return sum % 10 === 0;
}

/**
 * Chinese 18-digit ID card checksum verification (GB 11643-1999).
 * Returns true if the checksum is valid.
 */
export function verifyIdCard(idStr: string): boolean {
  // Remove non-digit characters (except X/x)
  const cleaned = idStr.replace(/[^\dXx]/g, '');
  if (cleaned.length !== 18) return false;

  // Validate date of birth
  const year = parseInt(cleaned.substring(6, 10), 10);
  const month = parseInt(cleaned.substring(10, 12), 10);
  const day = parseInt(cleaned.substring(12, 14), 10);
  if (year < 1900 || year > 2100) return false;
  if (month < 1 || month > 12) return false;
  if (day < 1 || day > 31) return false;

  // Checksum verification
  const weights = [7, 9, 10, 5, 8, 4, 2, 1, 6, 3, 7, 9, 10, 5, 8, 4, 2];
  const checkCodes = '10X98765432';

  let sum = 0;
  for (let i = 0; i < 17; i++) {
    sum += parseInt(cleaned[i], 10) * weights[i];
  }

  const expectedCheck = checkCodes[sum % 11];
  return cleaned[17].toUpperCase() === expectedCheck;
}

/**
 * Validate Chinese mobile phone number format.
 * Returns true for valid China mobile prefixes.
 */
export function verifyChinesePhone(phone: string): boolean {
  const cleaned = phone.replace(/\D/g, '');
  if (cleaned.length !== 11) return false;

  // Chinese mobile prefixes (including IoT, satellite)
  const validPrefixes = [
    '130', '131', '132', '133', '134', '135', '136', '137', '138', '139', // China Mobile/Unicom/Telecom
    '145', '146', '147', '148', '149', // IoT
    '150', '151', '152', '153', '155', '156', '157', '158', '159', // 3G/4G
    '162', '165', '166', '167', // Virtual operators
    '170', '171', '172', '173', '174', '175', '176', '177', '178', // Various
    '180', '181', '182', '183', '184', '185', '186', '187', '188', '189', // 4G
    '190', '191', '192', '193', '194', '195', '196', '197', '198', '199', // 5G
  ];

  const prefix = cleaned.substring(0, 3);
  return validPrefixes.includes(prefix);
}

/**
 * Verify if a string looks like a real bank card number.
 * Uses Luhn check + length validation.
 */
export function verifyBankCard(cardNum: string): boolean {
  const cleaned = cardNum.replace(/\D/g, '');
  // Chinese bank cards are 16-19 digits
  if (cleaned.length < 16 || cleaned.length > 19) return false;
  return luhnCheck(cleaned);
}

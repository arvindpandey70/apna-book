/**
 * Utility functions for Intelligent Bank Statement Parsing and Extraction.
 * Handles normalization, multiline joining, transaction type detection,
 * party name extraction, reference removal, and total validation.
 */

/**
 * Normalizes transaction text by replacing newlines and extra spaces.
 */
export const normalizeTransactionText = (text: string): string => {
  if (!text) return "";
  return text
    .replace(/[\r\n]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
};

/**
 * Detects the transaction type from transaction details.
 */
export const detectTransactionType = (details: string): string => {
  if (!details) return "UNKNOWN";
  const upper = details.toUpperCase();
  if (/\bRTGS\b/.test(upper)) return "RTGS";
  if (/\bNEFT\b/.test(upper)) return "NEFT";
  if (/\bIMPS\b/.test(upper)) return "IMPS";
  if (/\bUPI\b/.test(upper)) return "UPI";
  if (/\bCLG\b|\bCLEARING\b/.test(upper)) return "CLG";
  if (/\bTRF\b|\bTRANSFER\b|\bFT\b/.test(upper)) return "TRF";
  if (/\bCHQ\b|\bCHEQUE\b/.test(upper)) return "CHEQUE";
  if (/\bATM\b/.test(upper)) return "ATM";
  if (/\bPOS\b/.test(upper)) return "POS";
  if (/\bINF\b|\bINB\b/.test(upper)) return "NET BANKING";
  return "OTHER";
};

/**
 * Helper to score candidate party names based on likelihood of being a real person/company name.
 */
const getNameScore = (name: string): number => {
  let score = name.length;
  if (/\d/.test(name)) score -= 20;
  // Reward multi-word names (e.g. MANOHAR SINGH)
  if (name.includes(" ")) score += 10;
  // Reward initials with dots or spaces e.g. P.K, M S, R K
  if (/[A-Z]\.[A-Z]/i.test(name) || /\b[A-Z]\s+[A-Z]\b/i.test(name)) score += 15;
  // Reward company terms
  if (
    /TRADERS|CORP|CONSTRUCTIONS|MULTICOM|ENTERPRISES|SERVICES|SOLUTIONS|PVT|LTD|LIMITED|COMPANY|INDUSTRIES|WORKS|STORE|STORES|AGENCY|AGENCIES/i.test(
      name
    )
  ) {
    score += 20;
  }
  return score;
};

/** 4-letter IFSC bank codes seen on SBI UPI lines (SBIN, UTIB, BKID, ...). */
const IFSC_BANK_CODES = new Set([
  "SBIN", "UTIB", "HDFC", "ICIC", "YESB", "KKBK", "BKID", "PUNB", "BARB",
  "CNRB", "UBIN", "IDIB", "IOBA", "MAHB", "UCBA", "PSIB", "INDB", "FDRL",
  "KARB", "CBIN", "AIRP", "IPOS", "FINO", "GBCB", "AUBL", "PYTM", "SIBL",
  "TMBL", "HSBC", "SCBL", "CITI", "IDFB", "RATN", "DBSS", "ESFB", "CIUB",
  "DCBL", "BDBL", "JAKA", "SRCB", "JSFB", "NKGS",
]);

/**
 * SBI description columns wrap mid-word ("VIVE" + "K" + "KU").
 * Glue a 1–2 letter fragment when another token still follows, and keep a trailing initial ("MANOJ P").
 */
const repairWrappedName = (name: string): string => {
  const parts = name
    .replace(/[*]+/g, " ")
    .split(/\s+/)
    .map((part) => part.replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9.]+$/g, ""))
    .filter(Boolean);
  if (parts.length === 0) return "";

  const out: string[] = [];
  for (let i = 0; i < parts.length; i++) {
    const token = parts[i];
    const prev = out[out.length - 1];
    const isLast = i === parts.length - 1;
    const prevIsTitle = !!prev && /^(mr|mrs|ms|dr|shri|smt)\.?$/i.test(prev);
    const prevLetters = prev ? prev.replace(/[^A-Za-z]/g, "").length : 0;
    const glueFragment =
      !!prev &&
      !prevIsTitle &&
      /^[A-Za-z]+$/.test(token) &&
      ((token.length <= 2 && !isLast && prevLetters >= 3) ||
        (token.length === 3 && prevLetters >= 2 && prevLetters <= 3));
    if (glueFragment) {
      out[out.length - 1] = prev + token;
    } else {
      out.push(token);
    }
  }
  return out.join(" ").trim();
};

const isKeywordOnly = (value: string): boolean => {
  const left = value
    .replace(
      /\b(RTGS|NEFT|IMPS|UTR|NO|REMT|THRU|THROUGH|CHQ|CHEQUE|DEP|TFR|CASH|CAS|CR|DR|PAYM|PAYMENT|SENT|UPI|INB|INF|REF|NUMBER|BY|TO|OF|THE|AND|FOR|TRANSFER|DEPOSIT|WITHDRAWAL|ATM|POS|TRF|CLG|FT|BILL|INVOICE)\b/gi,
      " "
    )
    .replace(/[^A-Za-z]+/g, " ")
    .trim();
  return left.length < 2;
};

/**
 * Intelligently extracts the Party/Transaction Name from a Transaction Details string.
 * Handles formats for NEFT, RTGS, IMPS, TRF, CLG, UPI, and common bank statement formats.
 * Removes transaction types, UTR/ref numbers, cheque numbers, account numbers, bank names, branch info, and keywords.
 * Preserves spaces, dots, initials (e.g., M S, P.K, R K) and company suffixes (e.g. CORP L).
 */
export const extractPartyName = (transactionDetails: string): string => {
  if (!transactionDetails) return "";

  let normalized = normalizeTransactionText(transactionDetails);
  // SBI prints the branch under every row: "AT 03011 SURIYA"
  normalized = normalized
    .replace(/\s+AT\s+\d{3,8}\b(?:\s+[A-Za-z]+)*\s*$/i, "")
    .trim();

  const finish = (name: string): string => {
    const repaired = repairWrappedName(name)
      .replace(/^(?:TO|BY)\s+(?:CASH\s+)?/i, "")
      .replace(/\s+(?:DEP\s+TFR|REMT\s+THRU\s+CHQ|CAS\s+CASH\s+CHEQUE)\s*$/i, "")
      .trim();
    if (!repaired || isKeywordOnly(repaired)) return "";
    if (/^(paym|payment|pay|sent|upi|cr|dr)$/i.test(repaired)) return "";
    return repaired;
  };

  // Universal UPI (slash): UPI/(CR|DR|P2M|P2A)/<ref>/<name> and UPI/<ref>/(CR|DR|P2M|P2A)/<name>
  const upi = normalized.match(
    /UPI\s*\/\s*(?:(?:CR|DR|P2M|P2A)\s*\/\s*[^/\s]+|[^/\s]+\s*\/\s*(?:CR|DR|P2M|P2A))\s*\/\s*([^/]+)/i
  );
  if (upi?.[1]) {
    const name = finish(upi[1]);
    if (name) return name;
  }

  // Universal UPI (dash): UPI-NAME-..., UPI-123456-NAME-..., UPI-DR-123456-NAME-...
  const upiDash = normalized.match(
    /\bUPI\s*-\s*(?:(?:CR|DR|P2M|P2A|\d{6,})\s*-\s*)*([A-Za-z][A-Za-z .&']*?)(?:\s*-|$)/i
  );
  if (upiDash?.[1]) {
    const name = finish(upiDash[1]);
    if (name) return name;
  }

  // Universal NEFT / RTGS / IMPS (4+ parts, optional IB/UNAWB prefix & CR/DR/P2A/P2M)
  const neft = normalized.match(
    /(?:IB|UNAWB)?(?:NEFT|IMPS|RTGS)\s*[*\/-]\s*(?:(?:CR|DR|P2A|P2M)\s*[*\/-]\s*(?:[A-Z]{4}0[A-Z0-9]{6}\s*[*\/-]\s*)?[A-Z0-9]+|[A-Z0-9]+\s*[*\/-]\s*[A-Z0-9]+)\s*[*\/-]\s*([A-Za-z][^*/-]*?)(?:\s*[*\/-]|$)/i
  );
  if (neft?.[1]) {
    const name = finish(neft[1]);
    if (name) return name;
  }

  // Universal NACH / ECS / ACH debit/credit
  const nach = normalized.match(
    /\b(?:NACH|ECS|ACH)(?:\s+(?:DR|CR|D|C|INW|OUTW|DEBIT|CREDIT|RETURN|CHQ))*\s*[-:/]\s*([A-Za-z][A-Za-z0-9 .&']*?)(?:\s+\d+\s*$|\s*[-/]|$)/i
  );
  if (nach?.[1] && !/\d{6,}/.test(nach[1])) {
    const name = finish(nach[1]);
    if (name) return name;
  }

  // Universal POS / ATM card spend with masked card number
  const pos = normalized.match(
    /\b(?:POS|ATM\s*WDL)\s+[\dX*]{6,}\s+([A-Za-z][A-Za-z0-9 .&']*)/i
  );
  if (pos?.[1]) {
    const name = finish(pos[1]);
    if (name) return name;
  }

  // Common bank charges
  if (/\bSMS\s*CHRG?S?/i.test(normalized)) return "SMS Charges";
  if (/\bATM\s+(?:CARD\s+)?MAINT(?:ENANCE)?\s+CHARGE/i.test(normalized)) return "ATM Card Maint Charge";
  if (/\bNACH\s+MANDATE\s+REG\s+CHG/i.test(normalized)) return "NACH Mandate Charge";
  if (/\b(?:CONSOLIDATED\s+CHARGES|MIN(?:IMUM)?\s+BAL(?:ANCE)?\s+CHRG?S?)/i.test(normalized)) return "Bank Charges";

  // INB mp 0045... OF BARKATI TRADERS
  const inb = normalized.match(
    /\bINB\b[\s\S]*?\bOF\s+([A-Za-z][A-Za-z .&']{2,})/i
  );
  if (inb?.[1]) {
    const name = finish(inb[1]);
    if (name) return name;
  }

  // CAS CASH CHEQUE CHET LAL KUMHAR
  const cashCheque = normalized.match(
    /\bCASH\s+CHEQUE\s+([A-Za-z][A-Za-z .]{2,})/i
  );
  if (cashCheque?.[1]) {
    const name = finish(cashCheque[1]);
    if (name) return name;
  }

  // TO/BY CASH CHETLAL KUMHAR | BY CASH-4805-SELF | BY CASH-4741- MITHILESH KUMAR JHA
  const toByCash = normalized.match(
    /\b(?:TO|BY)\s+CASH(?:\s*[-/]\s*\d+)?\s*[-/ ]\s*([A-Za-z][A-Za-z .&']{1,})/i
  );
  if (toByCash?.[1]) {
    const name = finish(toByCash[1]);
    if (name) return name;
  }

  // RTGS UTR NO: SBINR... has no beneficiary. If a name is present, keep only that.
  if (/\bRTGS\b/i.test(normalized) && !/[/*]/.test(normalized)) {
    const without = normalized
      .replace(/\b[A-Z]{4}[A-Z0-9]*\d{8,}\b/gi, "")
      .replace(
        /\b(REMT|THRU|THROUGH|CHQ|CHEQUE|RTGS|UTR|NO|DEP|TFR|CAS|CASH)\b/gi,
        " "
      )
      .replace(/[:]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    return finish(without);
  }

  normalized = normalized
    .replace(
      /^(?:DEP(?:OSIT)?\s+TFR|DEPOSIT\s+TRANSFER|REMT\s+THRU\s+CHQ|CAS\s+CASH\s+CHEQUE|(?:TO|BY)\s+CASH)\s+/i,
      ""
    )
    .trim();

  // Split into segments by slashes or NEFT asterisks first
  let segments = normalized.split(/[/*]+/).map((s) => s.trim()).filter(Boolean);

  if (segments.length <= 1) {
    // If no slashes, attempt splitting by dash or colon
    if (normalized.includes(" - ")) {
      segments = normalized.split(" - ").map((s) => s.trim()).filter(Boolean);
    } else if (normalized.includes(":")) {
      segments = normalized.split(":").map((s) => s.trim()).filter(Boolean);
    }
  }

  // Known transaction types and short codes
  const TYPE_CODES = new Set([
    "NEFT",
    "RTGS",
    "IMPS",
    "IBNEFT",
    "IBRTGS",
    "IMPSUAIB",
    "UNAWB",
    "UNAWBNEFT",
    "UNAWBRTGS",
    "TRF",
    "CLG",
    "UPI",
    "INF",
    "INFT",
    "FT",
    "ACH",
    "NACH",
    "ECS",
    "MMT",
    "BIL",
    "ONL",
    "INW",
    "OUTW",
    "EBANK",
    "SOL",
    "DD",
    "INB",
    "MOB",
    "MB",
    "POS",
    "ATM",
    "INT",
    "SK",
    "P2A",
    "P2M",
    "P2V",
    "WDL",
    "DEP",
    "TR",
    "TP",
    "BY",
    "TO",
    "TRANSFER",
    "CLEARING",
    "PAYMENT",
    "RECEIPT",
    "CREDIT",
    "DEBIT",
    "CR",
    "DR",
    "PAYM",
    "SENT",
  ]);

  // Bank name regex patterns
  const BANK_PATTERNS = [
    /HSBC(\s+BANK)?/i,
    /ICICI(\s+BANK)?/i,
    /HDFC(\s+BANK)?/i,
    /STATE\s+BANK(\s+OF\s+INDIA)?/i,
    /\bSBI\b/i,
    /BANK\s+OF\s+INDIA/i,
    /\bBOI\b/i,
    /PUNJAB\s+NATIONAL\s+BANK/i,
    /\bPNB\b/i,
    /BANK\s+OF\s+BARODA/i,
    /\bBOB\b/i,
    /CANARA(\s+BANK)?/i,
    /UNION\s+BANK(\s+OF\s+INDIA)?/i,
    /INDIAN\s+BANK/i,
    /ALLAHABA(D)?(\s+BANK)?/i,
    /AXIS(\s+BANK)?/i,
    /KOTAK(\s+MAHINDRA)?(\s+BANK)?/i,
    /IDBI(\s+BANK)?/i,
    /YES\s+BANK/i,
    /FEDERAL\s+BANK/i,
    /INDUSIND(\s+BANK)?/i,
    /BANDHAN\s+BANK/i,
    /CENTRAL\s+BANK(\s+OF\s+INDIA)?/i,
    /UCO\s+BANK/i,
    /\bBANK\b/i,
  ];

  // Noise keyword regex patterns
  const NOISE_PATTERNS = [
    /^BY\s+CHQ$/i,
    /^CHQ$/i,
    /^CHEQUE$/i,
    /^FUNDTRAN$/i,
    /^FUND\s+TRAN$/i,
    /^FUND\s+TRANSFER$/i,
    /^ATTN$/i,
    /^ATTEN$/i,
    /^INVOICE/i,
    /^VENDOR/i,
    /^REF/i,
    /^NO$/i,
    /^NUM$/i,
    /^\d{4}NEFT/i,
    /^MP\s+TRADERS/i,
    /^PAYM(ENT)?$/i,
    /^SENT$/i,
    /^CR$/i,
    /^DR$/i,
    /^AT\s+\d+/i,
  ];

  const filteredSegments: string[] = [];

  for (const seg of segments) {
    let cleanSeg = seg.trim();
    const uaibMatch = cleanSeg.match(/^UAIB([A-Za-z][A-Za-z .]{1,})$/);
    if (uaibMatch?.[1]) cleanSeg = uaibMatch[1].trim();
    const upperSeg = cleanSeg.toUpperCase();

    // A. Check type codes and 4-letter IFSC bank codes (SBIN, UTIB, BKID)
    if (TYPE_CODES.has(upperSeg)) continue;
    if (IFSC_BANK_CODES.has(upperSeg)) continue;
    if (isKeywordOnly(cleanSeg)) continue;

    // B. Check pure numeric (e.g. cheque numbers, branch codes like 3252, 020580, 030826)
    if (/^\d+$/.test(cleanSeg)) continue;

    const letters = (cleanSeg.match(/[A-Za-z]/g) || []).length;
    const digits = (cleanSeg.match(/\d/g) || []).length;
    if (digits >= 4 && digits >= letters) continue;

    // Filter numeric ref / account / phone numbers (e.g. 91995592...)
    const numericOnly = cleanSeg.replace(/[^0-9]/g, "");
    if (
      numericOnly.length >= 5 &&
      /^\d/.test(cleanSeg) &&
      numericOnly.length >= cleanSeg.replace(/\./g, "").length / 2
    ) {
      continue;
    }

    // C. Check UTR / Reference numbers
    // Alphanumeric strings of length >= 8 containing digits and uppercase letters
    if (
      /^[A-Z0-9]{8,35}$/i.test(cleanSeg) &&
      /\d/.test(cleanSeg) &&
      /[A-Z]/i.test(cleanSeg)
    ) {
      if (!cleanSeg.includes(" ") && !cleanSeg.includes(".")) {
        continue;
      }
    }

    // Check UTR-like strings starting with digits e.g. 0001NEFT - MP TRADERS-502000
    if (/^\d{3,}[A-Z]+/i.test(cleanSeg)) continue;

    // D. Check Bank Names
    let isBank = false;
    for (const bp of BANK_PATTERNS) {
      if (bp.test(cleanSeg)) {
        const withoutBank = cleanSeg.replace(bp, "").trim();
        if (!withoutBank || withoutBank.length < 3) {
          isBank = true;
          break;
        }
      }
    }
    if (isBank) continue;

    // E. Check Noise Keywords
    let isNoise = false;
    for (const np of NOISE_PATTERNS) {
      if (np.test(cleanSeg)) {
        isNoise = true;
        break;
      }
    }
    if (isNoise) continue;

    // F. Check if empty or only non-alphanumeric chars
    if (!/[A-Za-z0-9]/.test(cleanSeg)) continue;

    filteredSegments.push(cleanSeg);
  }

  if (filteredSegments.length === 1) {
    return finish(filteredSegments[0]);
  }

  if (filteredSegments.length > 1) {
    const best = filteredSegments.reduce((acc, curr) => {
      const accScore = getNameScore(acc);
      const currScore = getNameScore(curr);
      return currScore > accScore ? curr : acc;
    }, filteredSegments[0]);
    return finish(best);
  }

  if (segments.length >= 2 && filteredSegments.length === 0) {
    return "";
  }

  // Fallback: clean raw string directly
  let fallback = normalized;
  fallback = fallback.replace(
    /^(RTGS|NEFT|IMPS|TRF|CLG|UPI|INF|FT)\s*[\/\-:]\s*/i,
    ""
  );
  fallback = fallback.replace(
    /[\/\-:]\s*(BY CHQ|FundTran|ATTN|Invoice).*$/i,
    ""
  );
  if (isKeywordOnly(fallback)) return "";
  return finish(fallback);
};

/**
 * Filters out UTR numbers, bank names, branch info, and reference numbers.
 */
export const removeBankAndRefInfo = (details: string): string => {
  return extractPartyName(details);
};

/** Keep narration short (default max 20 words). */
export const limitNarrationWords = (
  text: string,
  maxWords = 20
): string => {
  if (!text) return "";
  const words = String(text)
    .replace(/[\r\n]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length <= maxWords) return words.join(" ");
  return words.slice(0, maxWords).join(" ");
};

/**
 * Validates transaction alignment and summary totals.
 */
export const validateStatementTotals = (
  rows: Array<{ debit?: number; credit?: number; balance?: number | string }>
) => {
  let totalDebit = 0;
  let totalCredit = 0;
  let lastBalance: number | null = null;

  rows.forEach((r) => {
    totalDebit += Number(r.debit || 0);
    totalCredit += Number(r.credit || 0);
    if (r.balance !== undefined && r.balance !== null && r.balance !== "") {
      const b =
        typeof r.balance === "number"
          ? r.balance
          : parseFloat(String(r.balance).replace(/,/g, ""));
      if (!isNaN(b)) {
        lastBalance = b;
      }
    }
  });

  return {
    totalDebit: Number(totalDebit.toFixed(2)),
    totalCredit: Number(totalCredit.toFixed(2)),
    closingBalance: lastBalance,
    rowCount: rows.length,
  };
};

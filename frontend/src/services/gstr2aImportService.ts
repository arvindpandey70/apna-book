import axiosInstance from "../api/axiosInstance";

export interface Gstr2aReturnMetadata {
  gstin?: string;
  fp?: string;
}

export interface Gstr2aB2bInvoiceRow {
  sno: number;
  ctin: string;
  trdnm: string;
  cfs: string;
  inum: string;
  idt: string;
  inv_typ: string;
  pos: string;
  rchrg: string;
  txval: number;
  camt: number;
  samt: number;
  iamt: number;
  csamt: number;
  val: number | null;
}

export interface Gstr2aCdnrNoteRow {
  sno: number;
  ctin: string;
  trdnm: string;
  cfs: string;
  ntnum: string;
  dt: string;
  typ: string;
  pos: string;
  rchrg: string;
  txval: number;
  camt: number;
  samt: number;
  iamt: number;
  csamt: number;
  val: number | null;
}

export interface ParsedGstr2aData {
  id?: number;
  metadata: Gstr2aReturnMetadata;
  b2bInvoices: Gstr2aB2bInvoiceRow[];
  cdnrNotes: Gstr2aCdnrNoteRow[];
  totalB2bTaxable: number;
  totalB2bTax: number;
  totalB2bVal: number;
  totalCdnrTaxable: number;
  totalCdnrTax: number;
  totalCdnrVal: number;
  fileName: string;
  fileSizeBytes: number;
  scannedAt: string;
  importedAt?: string;
}

interface RawItemDetail {
  txval?: number | string;
  camt?: number | string;
  samt?: number | string;
  iamt?: number | string;
  csamt?: number | string;
}

interface RawItemWrapper {
  itm_det?: RawItemDetail;
  txval?: number | string;
  camt?: number | string;
  samt?: number | string;
  iamt?: number | string;
  csamt?: number | string;
}

function sumItemAmounts(obj: Record<string, unknown>) {
  const itms = Array.isArray(obj.itms) ? (obj.itms as RawItemWrapper[]) : [];
  if (itms.length > 0) {
    let txval = 0;
    let camt = 0;
    let samt = 0;
    let iamt = 0;
    let csamt = 0;
    for (const item of itms) {
      const det = item.itm_det || item;
      txval += Number(det.txval || 0) || 0;
      camt += Number(det.camt || 0) || 0;
      samt += Number(det.samt || 0) || 0;
      iamt += Number(det.iamt || 0) || 0;
      csamt += Number(det.csamt || 0) || 0;
    }
    return { txval, camt, samt, iamt, csamt };
  }
  return {
    txval: Number(obj.txval || 0) || 0,
    camt: Number(obj.camt || obj.cgst || 0) || 0,
    samt: Number(obj.samt || obj.sgst || 0) || 0,
    iamt: Number(obj.iamt || obj.igst || 0) || 0,
    csamt: Number(obj.csamt || obj.cess || 0) || 0,
  };
}

export function parseGstr2aJson(
  jsonText: string,
  fileName = "gstr2a.json",
  fileSizeBytes = 0
): ParsedGstr2aData {
  let root: Record<string, unknown>;
  try {
    root = JSON.parse(jsonText) as Record<string, unknown>;
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Malformed JSON";
    throw new Error(`Invalid GSTR-2A JSON: ${msg}`);
  }

  if (!root || typeof root !== "object") {
    throw new Error("Invalid GSTR-2A JSON: Root element is not an object.");
  }

  const data =
    root.data && typeof root.data === "object"
      ? (root.data as Record<string, unknown>)
      : root;

  const metadata: Gstr2aReturnMetadata = {
    gstin: String(data.gstin || root.gstin || "").trim(),
    fp: String(data.fp || data.rtnprd || root.fp || root.rtnprd || "").trim(),
  };

  const b2bList = [
    ...(Array.isArray(data.b2b) ? data.b2b : []),
    ...(Array.isArray(data.b2ba) ? data.b2ba : []),
  ] as Array<Record<string, unknown>>;

  const cdnList = [
    ...(Array.isArray(data.cdn) ? data.cdn : []),
    ...(Array.isArray(data.cdnr) ? data.cdnr : []),
    ...(Array.isArray(data.cdna) ? data.cdna : []),
  ] as Array<Record<string, unknown>>;

  const b2bInvoices: Gstr2aB2bInvoiceRow[] = [];
  let b2bSno = 1;

  for (const supplier of b2bList) {
    if (!supplier || typeof supplier !== "object") continue;
    const ctin = String(supplier.ctin || "").trim();
    const trdnm = String(supplier.trdnm || supplier.cname || "").trim();
    const cfs = String(supplier.cfs || supplier.cfs3b || "").trim();
    const invs = Array.isArray(supplier.inv)
      ? (supplier.inv as Array<Record<string, unknown>>)
      : [];

    for (const inv of invs) {
      if (!inv || typeof inv !== "object") continue;
      const sums = sumItemAmounts(inv);
      const val =
        inv.val !== undefined && inv.val !== null
          ? Number(inv.val) || 0
          : sums.txval + sums.camt + sums.samt + sums.iamt + sums.csamt;

      b2bInvoices.push({
        sno: b2bSno++,
        ctin,
        trdnm,
        cfs,
        inum: String(inv.inum || "").trim(),
        idt: String(inv.idt || inv.dt || "").trim(),
        inv_typ: String(inv.inv_typ || inv.typ || "R").trim(),
        pos: String(inv.pos || "-").trim(),
        rchrg: String(inv.rchrg || inv.rev || "N").trim(),
        txval: sums.txval,
        camt: sums.camt,
        samt: sums.samt,
        iamt: sums.iamt,
        csamt: sums.csamt,
        val,
      });
    }
  }

  const cdnrNotes: Gstr2aCdnrNoteRow[] = [];
  let cdnrSno = 1;

  for (const supplier of cdnList) {
    if (!supplier || typeof supplier !== "object") continue;
    const ctin = String(supplier.ctin || "").trim();
    const trdnm = String(supplier.trdnm || supplier.cname || "").trim();
    const cfs = String(supplier.cfs || supplier.cfs3b || "").trim();
    const notes = Array.isArray(supplier.nt)
      ? (supplier.nt as Array<Record<string, unknown>>)
      : [];

    for (const nt of notes) {
      if (!nt || typeof nt !== "object") continue;
      const sums = sumItemAmounts(nt);
      const val =
        nt.val !== undefined && nt.val !== null
          ? Number(nt.val) || 0
          : sums.txval + sums.camt + sums.samt + sums.iamt + sums.csamt;

      cdnrNotes.push({
        sno: cdnrSno++,
        ctin,
        trdnm,
        cfs,
        ntnum: String(nt.nt_num || nt.ntnum || "").trim(),
        dt: String(nt.nt_dt || nt.dt || "").trim(),
        typ: String(nt.ntty || nt.typ || "C").trim(),
        pos: String(nt.pos || "-").trim(),
        rchrg: String(nt.rchrg || nt.rev || "N").trim(),
        txval: sums.txval,
        camt: sums.camt,
        samt: sums.samt,
        iamt: sums.iamt,
        csamt: sums.csamt,
        val,
      });
    }
  }

  const totalB2bTaxable = b2bInvoices.reduce((s, r) => s + r.txval, 0);
  const totalB2bTax = b2bInvoices.reduce((s, r) => s + r.camt + r.samt + r.iamt + r.csamt, 0);
  const totalB2bVal = b2bInvoices.reduce((s, r) => s + (r.val ?? r.txval + r.camt + r.samt + r.iamt), 0);

  const totalCdnrTaxable = cdnrNotes.reduce((s, r) => s + r.txval, 0);
  const totalCdnrTax = cdnrNotes.reduce((s, r) => s + r.camt + r.samt + r.iamt + r.csamt, 0);
  const totalCdnrVal = cdnrNotes.reduce((s, r) => s + (r.val ?? r.txval + r.camt + r.samt + r.iamt), 0);

  return {
    metadata,
    b2bInvoices,
    cdnrNotes,
    totalB2bTaxable,
    totalB2bTax,
    totalB2bVal,
    totalCdnrTaxable,
    totalCdnrTax,
    totalCdnrVal,
    fileName,
    fileSizeBytes,
    scannedAt: new Date().toLocaleTimeString("en-IN"),
  };
}

export async function saveGstr2aToDatabase(
  data: ParsedGstr2aData,
  companyId: string | number,
  options?: { ownerType?: string; ownerId?: string | number | null; rawJson?: unknown }
) {
  const payload = {
    company_id: companyId,
    owner_type: options?.ownerType || "company",
    owner_id: options?.ownerId || null,
    file_name: data.fileName,
    file_size_bytes: data.fileSizeBytes,
    metadata: data.metadata,
    b2b_invoices: data.b2bInvoices,
    cdnr_notes: data.cdnrNotes,
    total_b2b_taxable: data.totalB2bTaxable,
    total_b2b_tax: data.totalB2bTax,
    total_b2b_val: data.totalB2bVal,
    total_cdnr_taxable: data.totalCdnrTaxable,
    total_cdnr_tax: data.totalCdnrTax,
    total_cdnr_val: data.totalCdnrVal,
    raw_json: options?.rawJson || null,
  };

  const response = await axiosInstance.post<{ success: boolean; message: string; importId?: number }>(
    "/gstr2a/import",
    payload
  );
  return response.data;
}

export async function fetchLatestGstr2aFromDatabase(
  companyId: string | number,
  returnPeriod?: string
): Promise<ParsedGstr2aData | null> {
  const params: Record<string, string | number> = { company_id: companyId };
  if (returnPeriod) params.return_period = returnPeriod;
  const response = await axiosInstance.get<{ success: boolean; data: ParsedGstr2aData | null }>(
    "/gstr2a/latest",
    { params }
  );
  if (response.data?.success && response.data.data) {
    return response.data.data;
  }
  return null;
}

export async function listGstr2aImports(companyId: string | number) {
  const response = await axiosInstance.get<{ success: boolean; data: Array<Record<string, unknown>> }>(
    "/gstr2a/list",
    { params: { company_id: companyId } }
  );
  return response.data?.success ? response.data.data || [] : [];
}

export async function deleteGstr2aFromDatabase(
  companyId: string | number,
  returnPeriod?: string
) {
  const params: Record<string, string | number> = { company_id: companyId };
  if (returnPeriod && returnPeriod !== "ALL") params.return_period = returnPeriod;
  const response = await axiosInstance.delete<{ success: boolean; message: string }>(
    "/gstr2a",
    { params }
  );
  return response.data;
}

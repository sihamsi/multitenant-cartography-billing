import { jsPDF } from 'jspdf';
import type { BillingSummary } from '../api/types';

// Sober, monochrome (economic-document) palette — no color accents.
const NAVY: [number, number, number] = [33, 37, 41];     // near-black ink (headers, bands, emphasis)
const SLATE: [number, number, number] = [82, 88, 96];    // body grey
const MUTED: [number, number, number] = [140, 146, 154]; // labels / secondary
const LIGHT: [number, number, number] = [244, 244, 245]; // neutral zebra fill
const GREEN: [number, number, number] = [33, 37, 41];    // (kept name) → plain ink, no green
const RED: [number, number, number] = [33, 37, 41];      // (kept name) → plain ink, no red
const BORDER: [number, number, number] = [210, 213, 217];
const TOTAL_BLUE: [number, number, number] = [0, 32, 96]; // dark navy blue — only for the TOTAL row

const COMPANY_ADDRESS = '123 Avenue Exemple – Casablanca, Maroc';
const COMPANY_WEBSITE = 'https://geotenant.example';

const eur = (n: number) =>
  `${n.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;
const today = () => new Date().toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' });

/** Fetch the company logo from /public once and cache it as a data URL. */
let logoCache: string | null | undefined;
async function loadLogo(): Promise<string | null> {
  if (logoCache !== undefined) return logoCache;
  try {
    const res = await fetch('/geotenant-logo.png');
    const blob = await res.blob();
    logoCache = await new Promise<string>((resolve, reject) => {
      const fr = new FileReader();
      fr.onload = () => resolve(fr.result as string);
      fr.onerror = reject;
      fr.readAsDataURL(blob);
    });
  } catch {
    logoCache = null;
  }
  return logoCache;
}

/** Official header: company logo (left) + document type/period (right) + navy rule. */
function header(doc: jsPDF, logo: string | null, title: string, subtitle: string) {
  const w = doc.internal.pageSize.getWidth();
  if (logo) {
    doc.addImage(logo, 'PNG', 40, 34, 150, 46); // 600x185 → keep ~3.24 ratio
  } else {
    doc.setTextColor(...NAVY);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(22);
    doc.text('GeoTenant', 40, 66);
  }
  doc.setTextColor(...NAVY);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text(title, w - 40, 54, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(...SLATE);
  doc.text(subtitle, w - 40, 72, { align: 'right' });

  doc.setDrawColor(...NAVY);
  doc.setLineWidth(1);
  doc.line(40, 96, w - 40, 96);
}

/** Official footer: company name, legal address, website, generation date + page number. */
function footer(doc: jsPDF, page = 1, pages = 1) {
  const w = doc.internal.pageSize.getWidth();
  const h = doc.internal.pageSize.getHeight();
  doc.setDrawColor(...BORDER);
  doc.setLineWidth(0.5);
  doc.line(40, h - 74, w - 40, h - 74);

  doc.setTextColor(...NAVY);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('GeoTenant', 40, h - 60);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...SLATE);
  doc.setFontSize(8);
  doc.text(COMPANY_ADDRESS, 40, h - 48);
  doc.setTextColor(...NAVY);
  doc.text(COMPANY_WEBSITE, 40, h - 36);

  doc.setTextColor(...MUTED);
  doc.setFontSize(7.5);
  doc.text('Document confidentiel — usage interne et client.', 40, h - 24);
  doc.setTextColor(...SLATE);
  doc.setFontSize(8);
  doc.text(`Page ${page} / ${pages}`, w - 40, h - 24, { align: 'right' });
  doc.text(`Émis le ${today()}`, w - 40, h - 36, { align: 'right' });
}

/** Single-tenant invoice (tenant view). */
export async function downloadTenantInvoice(
  summary: BillingSummary,
  tenantName: string,
  monthLabel: string,
) {
  const logo = await loadLogo();
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const w = doc.internal.pageSize.getWidth();
  header(doc, logo, 'FACTURE', monthLabel);

  // Client / metadata block
  let y = 132;
  doc.setTextColor(...SLATE);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text('CLIENT', 40, y);
  doc.text('PÉRIODE', w - 40, y, { align: 'right' });
  y += 16;
  doc.setTextColor(...NAVY);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(tenantName || summary.tenantId, 40, y);
  doc.text(monthLabel, w - 40, y, { align: 'right' });
  y += 14;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(...SLATE);
  doc.text(`Identifiant : ${summary.tenantId}`, 40, y);
  doc.text('Service : Plateforme cartographique (refacturation à l’usage)', 40, y + 12);

  // Detail table
  y += 44;
  const rows: [string, string][] = [
    ['Géocodage', String(summary.geocodeCalls)],
    ['Géocodage inverse', String(summary.reverseGeocodeCalls)],
    ['Calcul d’itinéraire', String(summary.routeCalls)],
  ];
  doc.setFillColor(...NAVY);
  doc.rect(40, y, w - 80, 24, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('Service', 52, y + 16);
  doc.text('Appels', w - 52, y + 16, { align: 'right' });
  y += 24;

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...SLATE);
  rows.forEach((r, i) => {
    if (i % 2 === 0) {
      doc.setFillColor(...LIGHT);
      doc.rect(40, y, w - 80, 22, 'F');
    }
    doc.text(r[0], 52, y + 15);
    doc.text(r[1], w - 52, y + 15, { align: 'right' });
    y += 22;
  });

  // Total calls line
  doc.setDrawColor(...NAVY);
  doc.line(40, y, w - 40, y);
  y += 18;
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...NAVY);
  doc.text('Total des appels', 52, y);
  doc.text(String(summary.totalCalls), w - 52, y, { align: 'right' });

  // Amount due — highlighted box
  y += 28;
  doc.setFillColor(...NAVY);
  doc.rect(40, y, w - 80, 46, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(11);
  doc.text('Montant à payer', 52, y + 28);
  doc.setFontSize(18);
  doc.text(eur(summary.tenantPriceEur), w - 52, y + 30, { align: 'right' });

  footer(doc);
  doc.save(`facture-geotenant-${summary.tenantId}-${summary.period}.pdf`);
}

/** A labelled financial figure (label small/grey, value bold/navy), left-aligned. */
function figure(
  doc: jsPDF, x: number, y: number,
  label: string, value: string, valueColor: [number, number, number] = NAVY,
) {
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...MUTED);
  doc.text(label.toUpperCase(), x, y);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(...valueColor);
  doc.text(value, x, y + 18);
}

/** Multi-tenant billing report (admin / executive view). */
export async function downloadAdminReport(rows: BillingSummary[], monthLabel: string, period: string) {
  const logo = await loadLogo();
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const w = doc.internal.pageSize.getWidth();
  header(doc, logo, 'RAPPORT DE FACTURATION', `Période : ${monthLabel}`);

  // ── Aggregates ──
  const tRevenue = rows.reduce((a, r) => a + r.tenantPriceEur, 0);
  const tCost = rows.reduce((a, r) => a + r.googleCostEur, 0);
  const tMargin = rows.reduce((a, r) => a + r.marginEur, 0);
  const tCalls = rows.reduce((a, r) => a + r.totalCalls, 0);
  const marginRate = tRevenue > 0 ? (tMargin / tRevenue) * 100 : 0;
  const avgPerTenant = rows.length > 0 ? tRevenue / rows.length : 0;
  const topTenant = rows.reduce<BillingSummary | null>(
    (best, r) => (best == null || r.tenantPriceEur > best.tenantPriceEur ? r : best), null);

  // ── Document metadata ──
  let y = 120;
  const meta: [string, string][] = [
    ['Période', monthLabel],
    ['Périmètre', `${rows.length} tenant${rows.length > 1 ? 's' : ''}`],
    ['Devise', 'EUR (€)'],
  ];
  const metaColW = (w - 80) / 3;
  meta.forEach(([label, value], i) => {
    const x = 40 + i * metaColW;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(...MUTED);
    doc.text(label.toUpperCase(), x, y);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(...NAVY);
    doc.text(value, x, y + 14);
  });

  // ── Summary (prose, no heading) ──
  y += 38;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(...SLATE);
  const summary =
    `Sur la période ${monthLabel}, la plateforme cartographique a traité `
    + `${tCalls.toLocaleString('fr-FR')} appels d’API facturables répartis sur ${rows.length} tenant`
    + `${rows.length > 1 ? 's' : ''}. Le revenu refacturé s’établit à ${eur(tRevenue)}, pour un coût `
    + `fournisseur (Google Maps) de ${eur(tCost)}, soit une marge nette de ${eur(tMargin)} `
    + `(${marginRate.toFixed(1)} %).`
    + (topTenant
        ? ` Le principal contributeur est « ${topTenant.tenantId} » avec ${eur(topTenant.tenantPriceEur)} facturés.`
        : '');
  doc.text(doc.splitTextToSize(summary, w - 80), 40, y, { lineHeightFactor: 1.45 });

  // ── Key figures strip ──
  y += 56;
  doc.setDrawColor(...BORDER);
  doc.setLineWidth(0.8);
  doc.line(40, y, w - 40, y);
  y += 22;
  const fGap = (w - 80) / 4;
  figure(doc, 40 + fGap * 0, y, 'Revenu refacturé', eur(tRevenue), NAVY);
  figure(doc, 40 + fGap * 1, y, 'Coût fournisseur', eur(tCost), SLATE);
  figure(doc, 40 + fGap * 2, y, 'Marge nette', eur(tMargin), tMargin >= 0 ? GREEN : RED);
  figure(doc, 40 + fGap * 3, y, 'Taux de marge', `${marginRate.toFixed(1)} %`, tMargin >= 0 ? GREEN : RED);
  y += 30;
  doc.setDrawColor(...BORDER);
  doc.line(40, y, w - 40, y);

  // ── Detail table ──
  y += 26;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...NAVY);
  doc.text('Détail par tenant', 40, y);
  y += 12;

  const cols = { tenant: 52, calls: 250, cost: 345, price: 430, margin: 510, rate: w - 52 };
  const rowH = 22;
  doc.setFillColor(...TOTAL_BLUE);
  doc.rect(40, y, w - 80, 24, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('Tenant', cols.tenant, y + 16);
  doc.text('Appels', cols.calls, y + 16, { align: 'right' });
  doc.text('Coût Google', cols.cost, y + 16, { align: 'right' });
  doc.text('Facturé', cols.price, y + 16, { align: 'right' });
  doc.text('Marge', cols.margin, y + 16, { align: 'right' });
  doc.text('Taux', cols.rate, y + 16, { align: 'right' });
  y += 24;

  doc.setFontSize(8.5);
  rows.forEach((r, i) => {
    if (i % 2 === 0) {
      doc.setFillColor(...LIGHT);
      doc.rect(40, y, w - 80, rowH, 'F');
    }
    const rate = r.tenantPriceEur > 0 ? (r.marginEur / r.tenantPriceEur) * 100 : 0;
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...NAVY);
    doc.text(r.tenantId, cols.tenant, y + 15);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...SLATE);
    doc.text(r.totalCalls.toLocaleString('fr-FR'), cols.calls, y + 15, { align: 'right' });
    doc.text(eur(r.googleCostEur), cols.cost, y + 15, { align: 'right' });
    doc.text(eur(r.tenantPriceEur), cols.price, y + 15, { align: 'right' });
    doc.setTextColor(...(r.marginEur >= 0 ? GREEN : RED));
    doc.text(eur(r.marginEur), cols.margin, y + 15, { align: 'right' });
    doc.text(`${rate.toFixed(0)} %`, cols.rate, y + 15, { align: 'right' });
    y += rowH;
  });

  // Totals row — only colored element of the document (dark navy blue band)
  doc.setFillColor(...TOTAL_BLUE);
  doc.rect(40, y, w - 80, rowH, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.text('TOTAL', cols.tenant, y + 15);
  doc.text(tCalls.toLocaleString('fr-FR'), cols.calls, y + 15, { align: 'right' });
  doc.text(eur(tCost), cols.cost, y + 15, { align: 'right' });
  doc.text(eur(tRevenue), cols.price, y + 15, { align: 'right' });
  doc.text(eur(tMargin), cols.margin, y + 15, { align: 'right' });
  doc.text(`${marginRate.toFixed(0)} %`, cols.rate, y + 15, { align: 'right' });
  y += rowH;

  // Secondary indicators line
  y += 14;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...MUTED);
  doc.text(
    `Revenu moyen par tenant : ${eur(avgPerTenant)}   •   `
    + `Coût moyen par appel : ${eur(tCalls > 0 ? tCost / tCalls : 0)}`,
    40, y);

  footer(doc, 1, 1);
  doc.save(`rapport-facturation-geotenant-${period}.pdf`);
}

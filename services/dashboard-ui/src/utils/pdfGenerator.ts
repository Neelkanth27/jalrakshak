import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { TelemetryData } from '../types';

const addPdfFooter = (doc: jsPDF) => {
  const pageCount = doc.getNumberOfPages();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setDrawColor(225, 225, 220);
    doc.line(14, pageHeight - 14, pageWidth - 14, pageHeight - 14);
    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(120, 120, 120);
    doc.text(
      'AquaSure Water Quality SCADA  |  BIS IS 10500:2012 Screening Instrument',
      14,
      pageHeight - 9
    );
    doc.text(`Page ${i} of ${pageCount}`, pageWidth - 14, pageHeight - 9, { align: 'right' });
  }
};

const formatDateTime = (iso?: string) => {
  try {
    const d = iso ? new Date(iso) : new Date();
    return d.toLocaleString('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'medium',
    });
  } catch {
    return new Date().toLocaleString();
  }
};

export const generateInspectionCertificate = (data: TelemetryData) => {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();

  const sampleTimestamp = formatDateTime(data.received_at);
  const generatedAt = formatDateTime();
  const ec25Factor = 1.0 + 0.02 * (data.temp_c - 25.0);
  const reportId = `AQ-${new Date(data.received_at || Date.now())
    .toISOString()
    .replace(/\D/g, '')
    .slice(0, 14)}`;

  // Clean Editorial Header Banner
  doc.setFillColor(17, 17, 17);
  doc.rect(0, 0, pageWidth, 38, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(19);
  doc.setFont('helvetica', 'bold');
  doc.text('AQUASURE WATER QUALITY AUDIT', 14, 18);

  doc.setTextColor(185, 195, 205);
  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'normal');
  doc.text(
    'Multi-Sensor Edge-to-Cloud Anomaly Screening Certificate (BIS IS 10500:2012)',
    14,
    27
  );

  // Metadata Box & Verdict Pill
  doc.setTextColor(35, 35, 35);
  doc.setFontSize(9.5);
  doc.text(`Certificate ID: ${reportId}`, 14, 48);
  doc.text(`Sample Captured: ${sampleTimestamp}`, 14, 54);
  doc.text(`Report Generated: ${generatedAt}`, 14, 60);
  doc.text(`Hardware Node: ${data.device_id || 'ESP32_AQUASURE_01'} (EC25 Factor: ${ec25Factor.toFixed(3)})`, 14, 66);

  const normalizedState = (data.state as string) === 'ALARM' ? 'HIGH ANOMALY' : data.state;
  const isPass = normalizedState === 'NORMAL';
  const isWarn = normalizedState === 'WARNING';
  const verdictText = isPass
    ? 'PASS: POTABLE BASELINE'
    : isWarn
    ? 'CAUTION: LIMIT EXCEEDED'
    : 'FAIL: CRITICAL ANOMALY';
  const verdictColor: [number, number, number] = isPass
    ? [16, 185, 129]
    : isWarn
    ? [217, 119, 6]
    : [225, 29, 72];

  doc.setFillColor(...verdictColor);
  doc.roundedRect(pageWidth - 82, 46, 68, 18, 3, 3, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.text(verdictText, pageWidth - 48, 57, { align: 'center' });

  // Section 1: Detailed Telemetry vs BIS IS 10500:2012
  doc.setTextColor(17, 17, 17);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('1. Analytical Telemetry & BIS IS 10500:2012 Thresholds', 14, 78);

  const turbStatus =
    data.turbidity_ntu <= 1.0
      ? 'DESIRABLE'
      : data.turbidity_ntu <= 5.0
      ? 'PERMISSIBLE'
      : 'EXCEEDED';
  const tdsStatus =
    data.tds_ppm <= 300
      ? 'OPTIMAL'
      : data.tds_ppm <= 500
      ? 'DESIRABLE'
      : data.tds_ppm <= 1000
      ? 'PERMISSIBLE'
      : 'EXCEEDED';

  autoTable(doc, {
    startY: 83,
    head: [['Parameter', 'Measured Value', 'BIS Desirable / Permissible', 'Z-Score / Metric', 'Compliance']],
    body: [
      [
        'Optical Turbidity (940nm)',
        `${data.turbidity_ntu.toFixed(1)} NTU`,
        '<= 1.0 NTU / <= 5.0 NTU',
        `z = +${(data.z_turb ?? 0).toFixed(2)} sigma`,
        turbStatus,
      ],
      [
        'Total Dissolved Solids (EC25)',
        `${data.tds_ppm.toFixed(1)} ppm`,
        '<= 500 ppm / <= 2000 ppm',
        `z = +${(data.z_tds ?? 0).toFixed(2)} sigma`,
        tdsStatus,
      ],
      [
        'Fluid Temperature (DS18B20)',
        `${data.temp_c.toFixed(1)} deg C`,
        '25.0 deg C EC25 Baseline',
        `k = ${ec25Factor.toFixed(3)}`,
        'COMPENSATED',
      ],
      [
        'Composite Anomaly (S_comp)',
        `${(data.anomaly_score ?? 0).toFixed(2)}`,
        '< 1.25 Normal | >= 2.10 Alarm',
        'Euclidean 2D Norm',
        (data.anomaly_score ?? 0) >= 2.1 ? 'ALARM' : (data.anomaly_score ?? 0) >= 1.25 ? 'WARNING' : 'NORMAL',
      ],
      [
        'Water Quality Index (WQI)',
        `${data.wqi.toFixed(1)} / 100`,
        '>= 90 Grade A | >= 75 Potable',
        data.wqi_grade,
        data.wqi >= 75 ? 'NOMINAL' : 'ALERT',
      ],
    ],
    theme: 'grid',
    headStyles: { fillColor: [17, 17, 17], textColor: [255, 255, 255], fontStyle: 'bold' },
    styles: { fontSize: 8.5, cellPadding: 3.5 },
  });

  // Section 2: Smart Diagnosis
  const finalY = (doc as any).lastAutoTable.finalY + 12;
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(17, 17, 17);
  doc.text('2. Root-Cause Contaminant Fingerprint', 14, finalY);

  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(40, 40, 40);
  doc.text(`Identified Signature: ${data.contaminant_signature}`, 14, finalY + 8);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(80, 80, 80);
  doc.text(
    'Engineering Rationale: AquaSure correlates 940nm optical nephelometry with AC electrical conductivity normalized to 25.0 deg C (EC25). Suspended silt drops optical transmittance while keeping dissolved ions steady; ionic/saline intrusion raises conductivity with minimal turbidity drift; severe runoff elevates both domains simultaneously.',
    14,
    finalY + 15,
    { maxWidth: pageWidth - 28 }
  );

  // Disclaimer
  doc.setFontSize(8);
  doc.setTextColor(115, 115, 115);
  const disclaimerY = finalY + 38;
  doc.text(
    'REGULATORY & INSTRUMENTATION NOTICE: AquaSure is an embedded SCADA instrument built for continuous baseline screening and anomaly alerting against BIS IS 10500:2012. It measures optical turbidity, electrical TDS, and temperature; microbiological pathogens (e.g., E. coli) and heavy metals require certified laboratory testing.',
    14,
    disclaimerY,
    { maxWidth: pageWidth - 28 }
  );

  // Sign-off block
  const sigY = disclaimerY + 26;
  doc.setDrawColor(175, 175, 175);
  doc.line(14, sigY, 75, sigY);
  doc.line(pageWidth - 75, sigY, pageWidth - 14, sigY);

  doc.setFontSize(8.5);
  doc.setTextColor(60, 60, 60);
  doc.text('Inspecting Engineer / Operator', 14, sigY + 5);
  doc.text('Facility Owner / Quality Authority', pageWidth - 75, sigY + 5);

  addPdfFooter(doc);
  doc.save(`AquaSure_Audit_Certificate_${reportId}.pdf`);
};

export const generateFullAuditReport = (records: TelemetryData[]) => {
  if (!records || records.length === 0) return;

  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  const sorted = [...records].sort(
    (a, b) => new Date(b.received_at).getTime() - new Date(a.received_at).getTime()
  );

  const count = sorted.length;
  const meanWqi = sorted.reduce((s, r) => s + r.wqi, 0) / count;
  const maxTurb = Math.max(...sorted.map((r) => r.turbidity_ntu));
  const maxTds = Math.max(...sorted.map((r) => r.tds_ppm));
  const minTemp = Math.min(...sorted.map((r) => r.temp_c));
  const maxTemp = Math.max(...sorted.map((r) => r.temp_c));
  const compliantCount = sorted.filter((r) => r.state === 'NORMAL').length;
  const compliancePct = (compliantCount / count) * 100;

  // Header
  doc.setFillColor(17, 17, 17);
  doc.rect(0, 0, pageWidth, 36, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text('AQUASURE COMPREHENSIVE HISTORICAL AUDIT', 14, 17);
  doc.setTextColor(185, 195, 205);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(
    `Generated: ${formatDateTime()}  |  Logged Samples: ${count}  |  Station: ${sorted[0].device_id || 'ESP32_AQUASURE_01'}`,
    14,
    26
  );

  // Executive Period Summary
  doc.setTextColor(17, 17, 17);
  doc.setFontSize(11.5);
  doc.setFont('helvetica', 'bold');
  doc.text('1. Period Executive Summary', 14, 46);

  autoTable(doc, {
    startY: 50,
    head: [['Metric', 'Recorded Value', 'Benchmark / Interpretation']],
    body: [
      ['Total Telemetry Intervals', `${count} logged snapshots`, 'Neon Serverless PostgreSQL Audit Archive'],
      ['Potable Compliance Rate', `${compliancePct.toFixed(1)}% (${compliantCount}/${count})`, 'Share of intervals in NORMAL BIS baseline'],
      ['Average Water Quality Index', `${meanWqi.toFixed(1)} / 100`, meanWqi >= 75 ? 'Overall Potable Period' : 'Sub-optimal / Alerts Recorded'],
      ['Peak Turbidity Recorded', `${maxTurb.toFixed(1)} NTU`, maxTurb <= 5.0 ? 'Within BIS Permissible (<= 5.0 NTU)' : 'Exceeded BIS 5.0 NTU Limit'],
      ['Peak TDS Recorded', `${maxTds.toFixed(1)} ppm`, maxTds <= 500 ? 'Within BIS Desirable (<= 500 ppm)' : 'Elevated Mineral / Saline Event'],
      ['Fluid Temperature Range', `${minTemp.toFixed(1)} - ${maxTemp.toFixed(1)} deg C`, 'EC25 dynamic compensation applied'],
    ],
    theme: 'grid',
    headStyles: { fillColor: [17, 17, 17], textColor: [255, 255, 255], fontStyle: 'bold' },
    styles: { fontSize: 8.5, cellPadding: 3 },
  });

  // Historical Log Table
  const tableStartY = (doc as any).lastAutoTable.finalY + 10;
  doc.setFontSize(11.5);
  doc.setFont('helvetica', 'bold');
  doc.text('2. Chronological Sensor & Anomaly Log (Latest 150 Samples)', 14, tableStartY);

  autoTable(doc, {
    startY: tableStartY + 4,
    head: [['Timestamp', 'WQI', 'State', 'Turb (NTU)', 'TDS (ppm)', 'Temp (C)', 'Diagnosis']],
    body: sorted.slice(0, 150).map((r) => [
      formatDateTime(r.received_at),
      r.wqi.toFixed(1),
      (r.state as string) === 'HIGH ANOMALY' ? 'ALARM' : r.state,
      r.turbidity_ntu.toFixed(1),
      r.tds_ppm.toFixed(1),
      r.temp_c.toFixed(1),
      r.contaminant_signature,
    ]),
    theme: 'striped',
    headStyles: { fillColor: [30, 41, 59], textColor: [255, 255, 255], fontStyle: 'bold' },
    styles: { fontSize: 7.5, cellPadding: 2.5 },
    columnStyles: {
      0: { cellWidth: 34 },
      6: { cellWidth: 48 },
    },
  });

  addPdfFooter(doc);
  doc.save(`AquaSure_Historical_Audit_${new Date().toISOString().slice(0, 10)}.pdf`);
};

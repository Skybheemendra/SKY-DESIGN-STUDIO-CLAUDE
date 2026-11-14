export interface SamplePlanSpec {
  title: string;
  slug: string;
  plotSize: string;
  plotArea: number;
  builtUpArea: number;
  floors: number;
  bedrooms: number;
  bathrooms: number;
  facing: string;
  vastu: boolean;
  estimatedCost: string;
}

function escapePdfText(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

/**
 * Generates a valid PDF 1.4 architectural blueprint specification sheet
 * with vector title block, room schematic lines, compass, and dimensions.
 */
export function generateArchitecturalPdfBuffer(spec: SamplePlanSpec): Buffer {
  const streams: string[] = [];

  // White background and outer architectural frame (A4 Landscape: 842 x 595 pt)
  streams.push('0.98 0.99 1.0 rg 0 0 842 595 re f');
  streams.push('0.06 0.09 0.16 RG 1.5 w 28 28 786 539 re S');
  streams.push('0.05 0.65 0.91 RG 0.75 w 34 34 774 527 re S');

  // Blueprint vector room layout in left/center canvas
  streams.push('0.06 0.09 0.16 RG 2 w 70 120 440 360 re S');
  // Interior partition walls
  streams.push('1.2 w');
  streams.push('70 300 m 310 300 l S');
  streams.push('310 120 m 310 480 l S');
  streams.push('310 270 m 510 270 l S');
  streams.push('190 300 m 190 480 l S');
  streams.push('190 120 m 190 220 l S');

  // Dimension lines in Sky Blue
  streams.push('0.01 0.41 0.63 RG 0.6 w');
  streams.push('70 500 m 510 500 l S');
  streams.push('70 494 m 70 506 l S');
  streams.push('510 494 m 510 506 l S');
  streams.push('54 120 m 54 480 l S');
  streams.push('48 120 m 60 120 l S');
  streams.push('48 480 m 60 480 l S');

  // North Arrow symbol top-right of drawing area
  streams.push('0.06 0.09 0.16 RG 1 w 555 445 m 555 485 l S');
  streams.push('547 472 m 555 485 l 563 472 l S');

  // Title Block Box (Right Column)
  streams.push('0.95 0.97 0.99 rg 585 34 223 527 re f');
  streams.push('0.06 0.09 0.16 RG 1 w 585 34 223 527 re S');
  streams.push('585 485 m 808 485 l S');
  streams.push('585 410 m 808 410 l S');
  streams.push('585 170 m 808 170 l S');

  // Text annotations
  const addText = (x: number, y: number, size: number, text: string, bold = false, rgb = '0.06 0.09 0.16') => {
    const font = bold ? '/F2' : '/F1';
    streams.push(`BT ${rgb} rg ${font} ${size} Tf ${x} ${y} Td (${escapePdfText(text)}) Tj ET`);
  };

  addText(552, 492, 10, 'N', true);
  addText(255, 507, 9, `PLOT WIDTH (${spec.plotSize})`, false, '0.01 0.41 0.63');
  addText(95, 388, 10, 'LIVING & FOYER', true);
  addText(212, 388, 10, 'DINING / KITCHEN', true);
  addText(95, 208, 10, 'MASTER SUITE', true);
  addText(340, 375, 10, `${spec.bedrooms > 2 ? 'BEDROOM 02' : 'STUDY / UTILITY'}`, true);
  addText(340, 195, 10, `${spec.bedrooms >= 3 ? 'BEDROOM 03 & BATH' : 'BATH & VERANDAH'}`, true);

  // Title Block Content
  addText(602, 530, 14, 'SKY DESIGN STUDIO', true, '0.01 0.41 0.63');
  addText(602, 512, 8.5, 'ARCHITECTURE & INTERIOR DESIGN', false, '0.35 0.42 0.52');

  addText(602, 460, 10, 'PROJECT SHEET:', true);
  addText(602, 444, 9.5, spec.title.slice(0, 34), false);
  addText(602, 428, 8.5, `REF: SDS-${spec.slug.toUpperCase().slice(0, 18)}`, false, '0.35 0.42 0.52');

  const specsList: Array<[string, string]> = [
    ['Plot Dimensions', spec.plotSize],
    ['Plot Area', `${spec.plotArea} sq ft`],
    ['Built-up Area', `${spec.builtUpArea} sq ft`],
    ['Floors', `${spec.floors} Level(s)`],
    ['Bedrooms', `${spec.bedrooms} BHK`],
    ['Bathrooms', `${spec.bathrooms} Baths`],
    ['Road Facing', spec.facing],
    ['Vastu Compliance', spec.vastu ? 'Yes (Compliant)' : 'Modern Non-Vastu'],
    ['Est. Build Cost', spec.estimatedCost],
  ];

  let yPos = 382;
  for (const [label, value] of specsList) {
    addText(602, yPos, 8, label.toUpperCase(), false, '0.40 0.46 0.55');
    addText(602, yPos - 12, 9.5, value, true);
    yPos -= 24;
  }

  addText(602, 142, 8.5, 'DRAWING NOTES', true);
  addText(602, 126, 7.5, '1. Dimensions in feet/inches unless noted.', false, '0.35 0.42 0.52');
  addText(602, 114, 7.5, '2. Verify soil bearing prior to footing.', false, '0.35 0.42 0.52');
  addText(602, 102, 7.5, '3. Licensed for personal residential build.', false, '0.35 0.42 0.52');
  addText(602, 54, 8, 'www.skydesignstudio.in', true, '0.01 0.41 0.63');

  const contentStream = streams.join('\n');

  const objects: string[] = [];
  objects.push('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
  objects.push('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');
  objects.push(
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 842 595] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n'
  );
  objects.push('4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n');
  objects.push('5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n');
  objects.push(
    `6 0 obj\n<< /Length ${Buffer.byteLength(contentStream, 'utf8')} >>\nstream\n${contentStream}\nendstream\nendobj\n`
  );

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, 'utf8'));
    pdf += obj;
  }

  const xrefOffset = Buffer.byteLength(pdf, 'utf8');
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return Buffer.from(pdf, 'utf8');
}

/**
 * Generates a valid AutoCAD DXF ASCII CAD drawing file containing
 * layer definitions, structural perimeter lines, interior partition lines, and text annotations.
 */
export function generateArchitecturalCadBuffer(spec: SamplePlanSpec): Buffer {
  const dxfLines = [
    '0',
    'SECTION',
    '2',
    'HEADER',
    '9',
    '$ACADVER',
    '1',
    'AC1015',
    '0',
    'ENDSEC',
    '0',
    'SECTION',
    '2',
    'TABLES',
    '0',
    'TABLE',
    '2',
    'LAYER',
    '70',
    '2',
    '0',
    'LAYER',
    '2',
    'A-WALL',
    '70',
    '0',
    '62',
    '7',
    '6',
    'CONTINUOUS',
    '0',
    'LAYER',
    '2',
    'A-ANNO-TEXT',
    '70',
    '0',
    '62',
    '4',
    '6',
    'CONTINUOUS',
    '0',
    'ENDTAB',
    '0',
    'ENDSEC',
    '0',
    'SECTION',
    '2',
    'ENTITIES',
    // Outer Boundary Box (30x40 scaled)
    '0', 'LINE', '8', 'A-WALL', '10', '0.0', '20', '0.0', '11', '30.0', '21', '0.0',
    '0', 'LINE', '8', 'A-WALL', '10', '30.0', '20', '0.0', '11', '30.0', '21', '40.0',
    '0', 'LINE', '8', 'A-WALL', '10', '30.0', '20', '40.0', '11', '0.0', '21', '40.0',
    '0', 'LINE', '8', 'A-WALL', '10', '0.0', '20', '40.0', '11', '0.0', '21', '0.0',
    // Interior Partition Walls
    '0', 'LINE', '8', 'A-WALL', '10', '0.0', '20', '18.0', '11', '18.0', '21', '18.0',
    '0', 'LINE', '8', 'A-WALL', '10', '18.0', '20', '0.0', '11', '18.0', '21', '40.0',
    '0', 'LINE', '8', 'A-WALL', '10', '18.0', '20', '22.0', '11', '30.0', '21', '22.0',
    // Title Annotation
    '0', 'TEXT', '8', 'A-ANNO-TEXT', '10', '2.0', '20', '42.5', '40', '1.2',
    '1', `SKY DESIGN STUDIO - ${spec.title} (${spec.plotSize} | ${spec.facing} Facing)`,
    '0', 'TEXT', '8', 'A-ANNO-TEXT', '10', '2.0', '20', '9.0', '40', '0.9',
    '1', 'MASTER BEDROOM',
    '0', 'TEXT', '8', 'A-ANNO-TEXT', '10', '2.0', '20', '28.0', '40', '0.9',
    '1', 'LIVING & DINING HALL',
    '0', 'TEXT', '8', 'A-ANNO-TEXT', '10', '20.0', '20', '11.0', '40', '0.9',
    '1', 'KITCHEN & UTILITY',
    '0', 'ENDSEC',
    '0', 'EOF',
    '',
  ];

  return Buffer.from(dxfLines.join('\n'), 'utf8');
}

import fs from 'fs';
import path from 'path';
import zlib from 'zlib';

// Precomputed CRC32 table for pure-Node ZIP creation (no shell execution)
const CRC_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let k = 0; k < 8; k++) {
    c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC_TABLE[i] = c >>> 0;
}

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

interface ZipEntry {
  name: string;
  data: Buffer;
}

function buildZipBuffer(entries: ZipEntry[]): Buffer {
  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBuf = Buffer.from(entry.name.replace(/\\/g, '/'), 'utf8');
    const uncompressed = entry.data;
    const compressed = zlib.deflateRawSync(uncompressed, { level: 6 });
    const crc = crc32(uncompressed);

    // Local file header (30 bytes + name)
    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4);
    localHeader.writeUInt16LE(0x0800, 6);
    localHeader.writeUInt16LE(8, 8);
    localHeader.writeUInt16LE(0, 10);
    localHeader.writeUInt16LE(0x5521, 12);
    localHeader.writeUInt32LE(crc, 14);
    localHeader.writeUInt32LE(compressed.length, 18);
    localHeader.writeUInt32LE(uncompressed.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28);

    localParts.push(localHeader, nameBuf, compressed);

    // Central directory header (46 bytes + name)
    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4);
    centralHeader.writeUInt16LE(20, 6);
    centralHeader.writeUInt16LE(0x0800, 8);
    centralHeader.writeUInt16LE(8, 10);
    centralHeader.writeUInt16LE(0, 12);
    centralHeader.writeUInt16LE(0x5521, 14);
    centralHeader.writeUInt32LE(crc, 16);
    centralHeader.writeUInt32LE(compressed.length, 20);
    centralHeader.writeUInt32LE(uncompressed.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE(0, 38);
    centralHeader.writeUInt32LE(offset, 42);

    centralParts.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + compressed.length;
  }

  const centralDirSize = centralParts.reduce((s, b) => s + b.length, 0);
  const endRecord = Buffer.alloc(22);
  endRecord.writeUInt32LE(0x06054b50, 0);
  endRecord.writeUInt16LE(0, 4);
  endRecord.writeUInt16LE(0, 6);
  endRecord.writeUInt16LE(entries.length, 8);
  endRecord.writeUInt16LE(entries.length, 10);
  endRecord.writeUInt32LE(centralDirSize, 12);
  endRecord.writeUInt32LE(offset, 16);
  endRecord.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, ...centralParts, endRecord]);
}

const EXACT_FILES = [
  'index.html',
  'package.json',
  'tsconfig.json',
  'vercel.json',
  'vite.config.ts',
  '.env.example',
  '.gitignore',
  'server.ts',
  'api/admin.ts',
  'api/auth.ts',
  'api/orders.ts',
  'api/store.ts',
  'lib/storeBackend.ts',
  'lib/storeSchema.ts',
  'lib/siteZipExport.ts',
  'data/store-db.json',
  'src/main.tsx',
  'src/App.tsx',
  'src/index.css',
  'src/utils/storeApi.ts',
  'src/components/MagicAmbientBackground.tsx',
  'src/components/MagicCurtainIntro.tsx',
  'src/components/MagicVisuals.tsx',
];

function addIfExists(rootDir: string, relPath: string, out: ZipEntry[]): void {
  const absPath = path.join(rootDir, relPath);
  if (!fs.existsSync(absPath)) return;
  const stat = fs.statSync(absPath);
  if (!stat.isFile()) return;

  let data = fs.readFileSync(absPath);
  if (relPath === 'data/store-db.json') {
    try {
      const parsed = JSON.parse(data.toString('utf8')) as Record<string, unknown>;
      delete parsed.adminAuth;
      data = Buffer.from(JSON.stringify(parsed, null, 2), 'utf8');
    } catch {
      // keep raw
    }
  }
  out.push({ name: relPath.replace(/\\/g, '/'), data });
}

function addDirMatching(
  rootDir: string,
  relDir: string,
  filter: (fileName: string) => boolean,
  out: ZipEntry[]
): void {
  const absDir = path.join(rootDir, relDir);
  if (!fs.existsSync(absDir)) return;
  for (const dirent of fs.readdirSync(absDir, { withFileTypes: true })) {
    if (!dirent.isFile()) continue;
    if (!filter(dirent.name)) continue;
    addIfExists(rootDir, `${relDir}/${dirent.name}`, out);
  }
}

export function createSiteExportZip(rootDir = process.cwd()): {
  buffer: Buffer;
  fileCount: number;
} {
  const entries: ZipEntry[] = [];

  for (const rel of EXACT_FILES) {
    addIfExists(rootDir, rel, entries);
  }

  // All storefront & admin React components
  addDirMatching(rootDir, 'src/components/store', (f) => /\.(tsx|ts)$/.test(f), entries);

  // Only the Mostafa Magic store images (exclude old unrelated logos)
  addDirMatching(
    rootDir,
    'src/assets/images',
    (f) => /^(mostafa_magic_logo|magic_hero_stage|product_).*\.(jpg|jpeg|png|webp)$/i.test(f),
    entries
  );

  return {
    buffer: buildZipBuffer(entries),
    fileCount: entries.length,
  };
}

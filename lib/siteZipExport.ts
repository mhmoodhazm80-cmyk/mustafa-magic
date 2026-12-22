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
    localHeader.writeUInt32LE(0x04034b50, 0); // signature
    localHeader.writeUInt16LE(20, 4); // version needed
    localHeader.writeUInt16LE(0x0800, 6); // UTF-8 flag
    localHeader.writeUInt16LE(8, 8); // deflate method
    localHeader.writeUInt16LE(0, 10); // mod time
    localHeader.writeUInt16LE(0x5521, 12); // mod date
    localHeader.writeUInt32LE(crc, 14);
    localHeader.writeUInt32LE(compressed.length, 18);
    localHeader.writeUInt32LE(uncompressed.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28); // extra len

    localParts.push(localHeader, nameBuf, compressed);

    // Central directory header (46 bytes + name)
    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0); // signature
    centralHeader.writeUInt16LE(20, 4); // version made by
    centralHeader.writeUInt16LE(20, 6); // version needed
    centralHeader.writeUInt16LE(0x0800, 8); // UTF-8 flag
    centralHeader.writeUInt16LE(8, 10); // deflate method
    centralHeader.writeUInt16LE(0, 12); // mod time
    centralHeader.writeUInt16LE(0x5521, 14); // mod date
    centralHeader.writeUInt32LE(crc, 16);
    centralHeader.writeUInt32LE(compressed.length, 20);
    centralHeader.writeUInt32LE(uncompressed.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30); // extra len
    centralHeader.writeUInt16LE(0, 32); // comment len
    centralHeader.writeUInt16LE(0, 34); // disk number
    centralHeader.writeUInt16LE(0, 36); // internal attrs
    centralHeader.writeUInt32LE(0, 38); // external attrs
    centralHeader.writeUInt32LE(offset, 42); // relative offset

    centralParts.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + compressed.length;
  }

  const centralDirSize = centralParts.reduce((s, b) => s + b.length, 0);
  const endRecord = Buffer.alloc(22);
  endRecord.writeUInt32LE(0x06054b50, 0); // signature
  endRecord.writeUInt16LE(0, 4);
  endRecord.writeUInt16LE(0, 6);
  endRecord.writeUInt16LE(entries.length, 8);
  endRecord.writeUInt16LE(entries.length, 10);
  endRecord.writeUInt32LE(centralDirSize, 12);
  endRecord.writeUInt32LE(offset, 16);
  endRecord.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, ...centralParts, endRecord]);
}

const IGNORED_DIRS = new Set([
  'node_modules',
  'dist',
  'build',
  'release',
  '.git',
  'coverage',
  '.vercel',
]);

const IGNORED_REL_PREFIXES = ['public/downloads'];

const IGNORED_FILES = new Set(['.DS_Store', '.env', '.env.local', '.env.production', '.env.development']);

function shouldIncludeFile(relPath: string): boolean {
  const norm = relPath.replace(/\\/g, '/');
  const base = path.basename(norm);
  if (IGNORED_FILES.has(base)) return false;
  if (base.startsWith('.env.') && base !== '.env.example') return false;
  if (/\.(exe|deb|dmg|AppImage|msi|zip|log)$/i.test(base)) return false;
  for (const prefix of IGNORED_REL_PREFIXES) {
    if (norm === prefix || norm.startsWith(`${prefix}/`)) return false;
  }
  return true;
}

function walkFiles(rootDir: string, currentDir: string, out: ZipEntry[]): void {
  const dirents = fs.readdirSync(currentDir, { withFileTypes: true });
  for (const dirent of dirents) {
    if (dirent.isSymbolicLink()) continue;
    const absPath = path.join(currentDir, dirent.name);
    const relPath = path.relative(rootDir, absPath).replace(/\\/g, '/');

    if (dirent.isDirectory()) {
      if (IGNORED_DIRS.has(dirent.name)) continue;
      if (IGNORED_REL_PREFIXES.includes(relPath)) continue;
      walkFiles(rootDir, absPath, out);
      continue;
    }

    if (!dirent.isFile() || !shouldIncludeFile(relPath)) continue;

    let fileData = fs.readFileSync(absPath);

    // Strip any local adminAuth secrets before exporting store-db.json
    if (relPath === 'data/store-db.json') {
      try {
        const parsed = JSON.parse(fileData.toString('utf8')) as Record<string, unknown>;
        delete parsed.adminAuth;
        fileData = Buffer.from(JSON.stringify(parsed, null, 2), 'utf8');
      } catch {
        // Keep raw file if JSON parsing fails
      }
    }

    out.push({ name: relPath, data: fileData });
  }
}

export function createSiteExportZip(rootDir = process.cwd()): {
  buffer: Buffer;
  fileCount: number;
} {
  const entries: ZipEntry[] = [];
  walkFiles(rootDir, rootDir, entries);
  return {
    buffer: buildZipBuffer(entries),
    fileCount: entries.length,
  };
}

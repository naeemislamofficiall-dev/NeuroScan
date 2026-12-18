import { deflateSync } from "node:zlib";

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const IMAGE_SIDE_PX = 160;
const GRAY_VALUE = 90;
const BIT_DEPTH = 8;
const CRC_POLYNOMIAL = 0xedb88320;
const CRC_START = 0xffffffff;
const BYTE_MASK = 0xff;
const BITS_PER_BYTE = 8;
const TABLE_SIZE = 256;
const IHDR_LENGTH = 13;

const CRC_TABLE = Array.from({ length: TABLE_SIZE }, (_, n) => {
  let c = n;
  for (let k = 0; k < BITS_PER_BYTE; k += 1) c = c & 1 ? CRC_POLYNOMIAL ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(data: Buffer): number {
  let c = CRC_START;
  for (const byte of data) c = CRC_TABLE[(c ^ byte) & BYTE_MASK] ^ (c >>> BITS_PER_BYTE);
  return (c ^ CRC_START) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, crc]);
}

/** A plain gray PNG that passes the upload checks. No image file is committed. */
export function makeGrayPng(side = IMAGE_SIDE_PX, value = GRAY_VALUE): Buffer {
  const header = Buffer.alloc(IHDR_LENGTH);
  header.writeUInt32BE(side, 0);
  header.writeUInt32BE(side, 4);
  header[8] = BIT_DEPTH;
  const row = Buffer.concat([Buffer.from([0]), Buffer.alloc(side, value)]);
  const raw = Buffer.concat(Array.from({ length: side }, () => row));
  return Buffer.concat([
    PNG_SIGNATURE,
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

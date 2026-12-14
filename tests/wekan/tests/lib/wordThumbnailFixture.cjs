'use strict';

const { writeCompoundFile } = require('./outlookMsgFixture.cjs');

function sampleDoc({ encrypted = false } = {}) {
  const word = Buffer.alloc(8192);
  const text = Buffer.from('Workshop order\rPart 100', 'utf16le');
  word.writeUInt16LE(0xa5ec, 0);
  word.writeUInt16LE(0x00c1, 2);
  word.writeUInt16LE(0x0200 | (encrypted ? 0x0100 : 0), 10);
  word.writeUInt16LE(14, 32);
  word.writeUInt16LE(22, 62);
  word.writeUInt32LE(text.length / 2, 76);
  word.writeUInt16LE(93, 152);
  word.writeUInt32LE(21, 0x1a6);
  text.copy(word, 4096);
  const table = Buffer.alloc(21);
  table[0] = 2;
  table.writeUInt32LE(16, 1);
  table.writeUInt32LE(text.length / 2, 9);
  table.writeUInt32LE(4096, 15);
  return Buffer.from(writeCompoundFile({ WordDocument: word, '1Table': table }));
}

module.exports = { sampleDoc };

'use strict';

const { writeCompoundFile } = require('./outlookMsgFixture.cjs');

function biffRecord(type, body = Buffer.alloc(0)) {
  const header = Buffer.alloc(4);
  header.writeUInt16LE(type);
  header.writeUInt16LE(body.length, 2);
  return Buffer.concat([header, body]);
}

function biffBof(type) {
  const body = Buffer.alloc(16);
  body.writeUInt16LE(0x0600);
  body.writeUInt16LE(type, 2);
  return biffRecord(0x0809, body);
}

function sampleXls({ encrypted = false } = {}) {
  const descriptor = Buffer.alloc(13);
  descriptor[6] = 5;
  descriptor.write('Order', 8);
  const header = Buffer.alloc(11);
  header.writeUInt32LE(1, 0);
  header.writeUInt32LE(1, 4);
  header.writeUInt16LE(10, 8);
  const globals = () => [
    biffBof(5), ...(encrypted ? [biffRecord(0x002f, Buffer.alloc(4))] : []),
    biffRecord(0x0085, descriptor), biffRecord(0x00fc, Buffer.concat([header, Buffer.from('Part ')])),
    biffRecord(0x003c, Buffer.concat([Buffer.from([1]), Buffer.from('Å-100', 'utf16le')])),
    biffRecord(0x000a),
  ];
  descriptor.writeUInt32LE(globals().reduce((length, record) => length + record.length, 0));
  const quantity = Buffer.alloc(10);
  quantity.writeUInt16LE(1, 2);
  quantity.writeInt32LE((42 << 2) | 2, 6);
  const workbook = Buffer.concat([
    ...globals(), biffBof(0x10), biffRecord(0x00fd, Buffer.alloc(10)),
    biffRecord(0x027e, quantity), biffRecord(0x000a),
  ]);
  return Buffer.from(writeCompoundFile({ Workbook: workbook }));
}

module.exports = { sampleXls };

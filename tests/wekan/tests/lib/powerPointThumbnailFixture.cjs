'use strict';

const { writeCompoundFile } = require('./outlookMsgFixture.cjs');

function pptRecord(type, body, version = 0, instance = 0) {
  const header = Buffer.alloc(8);
  header.writeUInt16LE((instance << 4) | version);
  header.writeUInt16LE(type, 2);
  header.writeUInt32LE(body.length, 4);
  return Buffer.concat([header, body]);
}

function samplePpt() {
  const persist = id => {
    const body = Buffer.alloc(20);
    body.writeUInt32LE(id);
    return pptRecord(1011, body);
  };
  const text = value => pptRecord(4000, Buffer.from(value, 'utf16le'));
  const list = pptRecord(4080, Buffer.concat([
    persist(2), text('First slide'), persist(3), text('Second slide'),
  ]), 15);
  const document = pptRecord(1000, list, 15);
  const shapeText = pptRecord(0xf00d, text('Workshop'), 0);
  const slide = pptRecord(1006, shapeText, 15);
  const directory = Buffer.alloc(12);
  directory.writeUInt32LE((2 << 20) | 1);
  directory.writeUInt32LE(document.length, 8);
  const persistDirectory = pptRecord(6002, directory);
  const edit = Buffer.alloc(28);
  edit.writeUInt32LE(document.length + slide.length, 12);
  edit.writeUInt32LE(1, 16);
  const currentUser = Buffer.alloc(24);
  currentUser.writeUInt32LE(0xe391c05f, 4);
  currentUser.writeUInt32LE(document.length + slide.length + persistDirectory.length, 8);
  return Buffer.from(writeCompoundFile({
    'Current User': pptRecord(4086, currentUser),
    'PowerPoint Document': Buffer.concat([document, slide, persistDirectory, pptRecord(4085, edit)]),
  }));
}

module.exports = { samplePpt };

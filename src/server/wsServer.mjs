// Zero-Dependency RFC 6455 WebSocket Upgrade & Framing Server for Node.js (v20+)

import crypto from 'node:crypto';

const WS_GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
const MAX_CLIENT_BUFFER_BYTES = 32 * 1024; // 32 KB cap against public oversized payload DoS

export function attachWebSocketServer(httpServer, { path = '/ws', onConnect, onMessage, onClose }) {
  const clients = new Set();

  httpServer.on('upgrade', (req, socket) => {
    const reqPath = (req.url || '/').split('?')[0];
    if (reqPath !== path) {
      socket.destroy();
      return;
    }

    const key = req.headers['sec-websocket-key'];
    if (!key) {
      socket.destroy();
      return;
    }

    const accept = crypto.createHash('sha1').update(key + WS_GUID).digest('base64');
    const headers = [
      'HTTP/1.1 101 Switching Protocols',
      'Upgrade: websocket',
      'Connection: Upgrade',
      `Sec-WebSocket-Accept: ${accept}`,
      '\r\n',
    ].join('\r\n');

    socket.setNoDelay(true);
    socket.write(headers);

    const client = {
      id: `ws_${crypto.randomBytes(6).toString('hex')}`,
      socket,
      isOpen: true,
      meta: {},
      send(payloadObj) {
        if (!this.isOpen || socket.destroyed) return;
        const json = typeof payloadObj === 'string' ? payloadObj : JSON.stringify(payloadObj);
        const data = Buffer.from(json, 'utf8');
        const frame = encodeFrame(0x1, data);
        try {
          socket.write(frame);
        } catch (_) {}
      },
      close() {
        if (!this.isOpen) return;
        this.isOpen = false;
        try {
          socket.end(encodeFrame(0x8, Buffer.alloc(0)));
        } catch (_) {
          socket.destroy();
        }
      },
    };

    clients.add(client);
    if (onConnect) onConnect(client, req);

    let buffer = Buffer.alloc(0);

    socket.on('data', chunk => {
      if (buffer.length + chunk.length > MAX_CLIENT_BUFFER_BYTES) {
        client.isOpen = false;
        socket.destroy();
        return;
      }
      buffer = Buffer.concat([buffer, chunk]);
      while (buffer.length >= 2) {
        const parsed = tryDecodeFrame(buffer);
        if (!parsed) break;
        buffer = buffer.subarray(parsed.totalBytes);

        if (parsed.opcode === 0x8) {
          // Close frame
          client.isOpen = false;
          socket.end();
          break;
        } else if (parsed.opcode === 0x9) {
          // Ping -> Pong
          if (client.isOpen && !socket.destroyed) {
            socket.write(encodeFrame(0xa, parsed.payload));
          }
        } else if (parsed.opcode === 0x1) {
          // Text frame
          try {
            const text = parsed.payload.toString('utf8');
            const msg = JSON.parse(text);
            if (onMessage) onMessage(client, msg);
          } catch (_) {}
        }
      }
    });

    const cleanup = () => {
      if (!clients.has(client)) return;
      client.isOpen = false;
      clients.delete(client);
      if (onClose) onClose(client);
    };

    socket.on('close', cleanup);
    socket.on('error', cleanup);
  });

  return { clients };
}

function encodeFrame(opcode, payloadBuf) {
  const len = payloadBuf.length;
  let header;
  if (len < 126) {
    header = Buffer.alloc(2);
    header[0] = 0x80 | opcode;
    header[1] = len;
  } else if (len < 65536) {
    header = Buffer.alloc(4);
    header[0] = 0x80 | opcode;
    header[1] = 126;
    header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.alloc(10);
    header[0] = 0x80 | opcode;
    header[1] = 127;
    header.writeBigUInt64BE(BigInt(len), 2);
  }
  return Buffer.concat([header, payloadBuf]);
}

function tryDecodeFrame(buf) {
  if (buf.length < 2) return null;
  const byte0 = buf[0];
  const byte1 = buf[1];
  const opcode = byte0 & 0x0f;
  const masked = (byte1 & 0x80) !== 0;
  let payloadLen = byte1 & 0x7f;
  let offset = 2;

  if (payloadLen === 126) {
    if (buf.length < 4) return null;
    payloadLen = buf.readUInt16BE(2);
    offset = 4;
  } else if (payloadLen === 127) {
    if (buf.length < 10) return null;
    payloadLen = Number(buf.readBigUInt64BE(2));
    offset = 10;
  }

  const maskLen = masked ? 4 : 0;
  const totalBytes = offset + maskLen + payloadLen;
  if (buf.length < totalBytes) return null;

  let payload;
  if (masked) {
    const mask = buf.subarray(offset, offset + 4);
    const encrypted = buf.subarray(offset + 4, totalBytes);
    payload = Buffer.allocUnsafe(payloadLen);
    for (let i = 0; i < payloadLen; i++) {
      payload[i] = encrypted[i] ^ mask[i & 3];
    }
  } else {
    payload = Buffer.from(buf.subarray(offset, totalBytes));
  }

  return { opcode, payload, totalBytes };
}

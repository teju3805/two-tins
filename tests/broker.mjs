import { Aedes } from 'aedes'; import { WebSocketServer, createWebSocketStream } from 'ws'; import http from 'http';
const a = await Aedes.createBroker(); const s = http.createServer(); new WebSocketServer({ server: s, handleProtocols: () => 'mqtt' }).on('connection', (w, r) => a.handle(createWebSocketStream(w), r)); s.listen(9001);

const WebSocket = require('ws');
const PORT = process.env.PORT || 8080;

const wss = new WebSocket.Server({ port: PORT });

const listeners = {}; // { id: [ws, ...] }
const senders = {};   // { id: ws }

wss.on('connection', function connection(ws) {
  ws.on('message', function incoming(message) {
    try {
      const msg = JSON.parse(message);
      // Se for um ouvinte
      if (msg.listen) {
        if (!listeners[msg.listen]) listeners[msg.listen] = [];
        listeners[msg.listen].push(ws);
        ws._listenId = msg.listen;
      }
      // Se for um envio de áudio
      if (msg.id && msg.audio) {
        // Salva o sender para esse id
        senders[msg.id] = ws;
        // Repassa para todos os ouvintes desse id
        if (listeners[msg.id]) {
          listeners[msg.id].forEach(client => {
            if (client.readyState === WebSocket.OPEN) {
              client.send(JSON.stringify({ id: msg.id, audio: msg.audio }));
            }
          });
        }
      }
    } catch (e) {}
  });

  ws.on('close', function () {
    // Remove dos listeners
    if (ws._listenId && listeners[ws._listenId]) {
      listeners[ws._listenId] = listeners[ws._listenId].filter(client => client !== ws);
    }
    // Remove dos senders
    Object.keys(senders).forEach(id => {
      if (senders[id] === ws) delete senders[id];
    });
  });
});

console.log('WebSocket relay server running on port', PORT);
import { Injectable } from "@angular/core";
import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import * as Y from 'yjs';
import { Awareness } from 'y-protocols/awareness.js';

@Injectable({
  providedIn: 'any'
})
export class SharedTypingService {
  ydoc = new Y.Doc();
  ytext = this.ydoc.getText('shared');
  awareness = new Awareness(this.ydoc);
  client: Client;

  constructor() {
    this.client = new Client({
      webSocketFactory: () => new SockJS('http://10.10.10.45:8080/ws-edit'),
      reconnectDelay: 3000,
    });

    this.client.onConnect = () => {
      console.log('✅ Conectado ao WebSocket!');

      // Recebe atualizações do servidor e aplica ao documento Yjs
      this.client.subscribe('/topic/documento-1', (msg) => {
        const update = new Uint8Array(JSON.parse(msg.body));
        Y.applyUpdate(this.ydoc, update);
      });

      // Sempre que houver atualização local, publica para o servidor
      this.ydoc.on('update', (update: Uint8Array) => {
        this.client.publish({
          destination: '/app/update',
          body: JSON.stringify(Array.from(update)),
        });
      });
    };

    this.client.activate();
  }
}

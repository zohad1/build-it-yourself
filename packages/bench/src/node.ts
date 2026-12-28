import { Worker } from 'node:worker_threads';
import type { Message, Order } from './messages.ts';

/** Runs a program outside a browser, for our own tests. */
export function runInNode(source: string, order: Order, patience = 5000): Promise<Message[]> {
  const bridge = `const { parentPort } = require('node:worker_threads');
globalThis.postMessage = (m) => parentPort.postMessage(m);
globalThis.addEventListener = (_, hear) => parentPort.on('message', (data) => hear({ data }));
`;
  // The lines of the bridge must not move the lines of the learner.
  const program = `${bridge.replaceAll('\n', ' ')}${source}`;
  const worker = new Worker(program, { eval: true });
  const messages: Message[] = [];
  return new Promise((resolve) => {
    const end = () => {
      clearTimeout(timer);
      void worker.terminate();
      resolve(messages);
    };
    const timer = setTimeout(end, patience);
    worker.on('message', (message: Message) => {
      messages.push(message);
      if (message.kind === 'end') end();
    });
    worker.on('error', (error) => {
      messages.push({ kind: 'broken', message: String(error), line: 0 });
      end();
    });
    worker.postMessage(order);
  });
}

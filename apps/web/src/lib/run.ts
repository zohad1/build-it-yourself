import runtime from 'virtual:runtime';
import { assemble, type Message, type Order, type Part } from '@build-it/bench';

/** How long the code may be silent. A test that needs longer never ends. */
const PATIENCE = 3000;

type Task = { kind: 'test'; step: number } | Omit<Extract<Order, { kind: 'shell' }>, 'lines'>;

/**
 * Runs a program in a fresh sandbox and passes on what it says. Returns false if it had to be
 * stopped. Removing the frame also ends its worker, even in the middle of an endless loop.
 */
export function run(
  parts: Part[],
  current: number,
  task: Task,
  hear: (message: Message) => void,
): Promise<boolean> {
  const { source, lines } = assemble(runtime, parts, current);
  const frame = document.createElement('iframe');
  frame.sandbox.add('allow-scripts');
  frame.hidden = true;
  frame.title = 'Sandbox';
  frame.src = '/sandbox.html';

  return new Promise((resolve) => {
    let timer = 0;
    const end = (isDone: boolean) => {
      clearTimeout(timer);
      removeEventListener('message', listen);
      frame.remove();
      resolve(isDone);
    };
    const wait = (time: number) => {
      clearTimeout(timer);
      timer = window.setTimeout(() => end(false), time);
    };
    const listen = (event: MessageEvent<Message | { kind: 'ready' }>) => {
      if (event.source !== frame.contentWindow) return;
      const { data } = event;
      wait(PATIENCE);
      if (data.kind === 'ready') {
        // The frame has no origin that could be named here, and nobody else can be in it.
        frame.contentWindow?.postMessage({ source, order: { ...task, lines } }, '*');
      } else if (data.kind === 'end') end(true);
      else if (data.kind === 'broken') {
        const line = Math.min(Math.max(data.line, lines.first), lines.last) - lines.first + 1;
        hear({ ...data, message: data.message.replace(/^Uncaught /, ''), line });
        end(true);
      } else hear(data);
    };
    addEventListener('message', listen);
    // The first frame also has to be downloaded.
    wait(15_000);
    document.body.append(frame);
  });
}

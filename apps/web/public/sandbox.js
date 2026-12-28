/**
 * Runs the learner's code. This page is loaded in a frame with sandbox="allow-scripts", so it has
 * no origin: no storage, no cookies, no access to the page around it. Its policy also forbids every
 * connection, and workers that it starts inherit that.
 */
addEventListener('message', ({ data, source }) => {
  if (source !== parent) return;
  const program = new Blob([data.source], { type: 'text/javascript' });
  const worker = new Worker(URL.createObjectURL(program));
  worker.onmessage = (event) => parent.postMessage(event.data, '*');
  worker.onerror = (event) => {
    event.preventDefault();
    parent.postMessage({ kind: 'broken', message: event.message, line: event.lineno }, '*');
  };
  worker.postMessage(data.order);
});
parent.postMessage({ kind: 'ready' }, '*');

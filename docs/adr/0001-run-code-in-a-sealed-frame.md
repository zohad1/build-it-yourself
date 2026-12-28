# 1. Run code in a worker, inside a sealed frame

**Status:** accepted, December 2026

## The question

People write code on this site, and it must run. It can have endless loops, and it can be copied from somewhere. Where does it run?

## What was compared

Measured in Chrome on one laptop.

| | Worker | **Worker in a sealed frame** | QuickJS (WebAssembly) | Pyodide (Python) |
| --- | --- | --- | --- | --- |
| Download, compressed | none | none | 0.23 MB | 6.4 MB |
| First start | 8 ms | 38 ms | 18 ms | 1,718 ms |
| 100 million steps of a simple loop | 0.7 s | not measured, same engine as the worker | 11.9 s | not measured (10 million: 2.4 s) |
| Can read files of this site | **yes** | no | not tested | not tested |
| Can open its storage | **yes** | no | not tested | not tested |
| Can send to other places | **yes** | no | not tested | not tested |
| Endless loop | can be stopped | can be stopped | not tested | not tested |
| Names the line of a mistake | yes | yes | not tested | not tested |

A server with containers, as some learning sites use, was not measured. It costs money for every visitor, and needs protection of its own.

## Decision

A worker inside a frame with `sandbox="allow-scripts"` and a content policy without connections. Every run gets a new frame.

QuickJS is a good box too: nothing goes in or out unless it is handed over. But it was 16 times slower, and people would learn an engine that differs a little from their browser.

## Consequences

- 30 ms more for each run. Nobody notices this.
- A policy without connections also means that the last lesson cannot use the network. The files of the other repository are handed in instead.
- Workers in such a frame cannot be modules. In the experiment, they did not start. So the parts are put together as one classic script.

import { useEffect, useRef, useState } from 'react';
import { Terminal } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import '@xterm/xterm/css/xterm.css';
import { io } from 'socket.io-client';
import { Terminal as TerminalIcon, RefreshCw } from 'lucide-react';
import { API_BASE_URL } from '../lib/api.js';

export default function TerminalPanel({ projectId }) {
  const containerRef = useRef(null);
  const termRef = useRef(null);
  const fitRef = useRef(null);
  const socketRef = useRef(null);
  const [status, setStatus] = useState('connecting');
  const [restartKey, setRestartKey] = useState(0);

  useEffect(() => {
    if (!containerRef.current || !projectId) return;

    const term = new Terminal({
      cursorBlink: true,
      fontSize: 12.5,
      fontFamily: "'JetBrains Mono', ui-monospace, monospace",
      theme: {
        background: '#09090b',
        foreground: '#e4e4e7',
        cursor: '#818cf8',
        selectionBackground: '#4f46e555',
      },
      scrollback: 5000,
    });

    const fitAddon = new FitAddon();
    term.loadAddon(fitAddon);
    term.open(containerRef.current);
    fitAddon.fit();

    termRef.current = term;
    fitRef.current = fitAddon;

    term.writeln('\x1b[38;5;141mConnecting to local workspace terminal...\x1b[0m');

    const socket = io(API_BASE_URL || undefined, {
      path: '/api/terminal/socket.io',
      withCredentials: true,
      transports: ['polling', 'websocket'],
      reconnectionAttempts: 8,
      reconnectionDelay: 2500,
    });
    socketRef.current = socket;

    let showedWakeMessage = false;

    socket.on('connect', () => {
      showedWakeMessage = false;
      setStatus('connected');
      socket.emit('terminal:start', {
        projectId,
        cols: term.cols,
        rows: term.rows,
      });
    });

    socket.on('terminal:ready', ({ shell }) => {
      setStatus(`ready (${shell})`);
      fitAddon.fit();
      socket.emit('terminal:resize', { cols: term.cols, rows: term.rows });
    });

    socket.on('terminal:output', (data) => {
      term.write(data);
    });

    socket.on('terminal:error', ({ error }) => {
      setStatus('error');
      term.writeln(`\r\n\x1b[31mError: ${error}\x1b[0m\r\n`);
    });

    socket.on('terminal:exit', ({ exitCode }) => {
      setStatus('exited');
      term.writeln(`\r\n\x1b[33mProcess exited with code ${exitCode}\x1b[0m`);
    });

    socket.on('connect_error', (err) => {
      setStatus('reconnecting');
      if (!showedWakeMessage) {
        showedWakeMessage = true;
        term.writeln(
          '\r\n\x1b[33mWaking up backend server... please wait a few seconds.\x1b[0m'
        );
      } else if (err?.message && !/xhr poll|websocket/i.test(err.message)) {
        term.writeln(`\r\n\x1b[31mConnection error: ${err.message}\x1b[0m`);
      }
    });

    const inputDisposable = term.onData((data) => {
      socket.emit('terminal:input', data);
    });

    const resizeObserver = new ResizeObserver(() => {
      try {
        fitAddon.fit();
        socket.emit('terminal:resize', { cols: term.cols, rows: term.rows });
      } catch {
        // ignore
      }
    });
    resizeObserver.observe(containerRef.current);

    return () => {
      resizeObserver.disconnect();
      inputDisposable.dispose();
      socket.disconnect();
      term.dispose();
    };
  }, [projectId, restartKey]);

  return (
    <div className="h-full flex flex-col bg-zinc-950 border-t border-zinc-800">
      <div className="h-8 px-3 border-b border-zinc-800 bg-zinc-900/90 flex items-center justify-between text-[11px] text-zinc-400 shrink-0">
        <div className="flex items-center gap-2">
          <TerminalIcon className="w-3.5 h-3.5 text-emerald-400" />
          <span className="font-semibold uppercase tracking-wider">Terminal</span>
          <span className="text-[10px] px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-300">
            {status}
          </span>
        </div>
        <button
          onClick={() => setRestartKey((k) => k + 1)}
          className="flex items-center gap-1 px-2 py-0.5 rounded hover:bg-zinc-800 text-zinc-300"
          title="Restart terminal & sync files"
          type="button"
        >
          <RefreshCw className="w-3 h-3" /> Sync & Restart
        </button>
      </div>
      <div ref={containerRef} className="flex-1 min-h-0 overflow-hidden" />
    </div>
  );
}

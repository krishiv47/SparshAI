'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { bootBoard, handleCommand, initialBoard, lineTooLong, raisedDots, readSerial, type BoardCommand, type BoardResult } from './virtual-board';

export type SerialEntry = { id: number; direction: 'host' | 'board'; text: string; ok: boolean };
const MAX_LOG = 60;

/** Runs the virtual board: one command at a time, replying after the servos settle. */
export function useVirtualBoard() {
  const [board, setBoard] = useState(initialBoard);
  const [busy, setBusy] = useState(true);
  const [ready, setReady] = useState(false);
  const [log, setLog] = useState<SerialEntry[]>([]);
  const state = useRef(initialBoard());
  const queue = useRef<(string | null)[]>([]);
  const running = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const nextId = useRef(0);
  const requested = useRef<number[]>([]); // dots the last queued command will leave raised

  const record = useCallback((direction: SerialEntry['direction'], text: string, ok = true) => {
    const id = nextId.current++;
    setLog(entries => [...entries, { id, direction, text, ok }].slice(-MAX_LOG));
  }, []);

  const execute = useCallback((next: BoardResult, done: () => void) => {
    running.current = true;
    setBusy(true);
    // Servos start moving at once; the cell index and reply follow after the settle delay.
    setBoard(current => ({ ...current, angles: next.state.angles }));
    timer.current = setTimeout(() => {
      state.current = next.state;
      setBoard(next.state);
      record('board', JSON.stringify(next.ack), next.ack.ok);
      running.current = false;
      setBusy(false);
      done();
    }, next.settleMs);
  }, [record]);

  const pump = useCallback(() => {
    if (running.current) return;
    const line = queue.current.shift();
    if (line === undefined) { requested.current = raisedDots(state.current.angles); return; }
    execute(line === null ? lineTooLong(state.current) : handleCommand(state.current, line), pump);
  }, [execute]);

  const boot = useCallback(() => {
    clearTimeout(timer.current);
    queue.current = [];
    requested.current = [];
    state.current = initialBoard();
    setReady(false);
    setLog([]);
    execute(bootBoard(), () => { setReady(true); pump(); });
  }, [execute, pump]);

  useEffect(() => { boot(); return () => clearTimeout(timer.current); }, [boot]);

  const sendRaw = useCallback((text: string) => {
    if (!text.trim()) return;
    record('host', text.trim());
    queue.current.push(...readSerial(text));
    pump();
  }, [pump, record]);

  const send = useCallback((command: BoardCommand) => {
    requested.current = command.action === 'SET_CELL' ? command.dots ?? [] : [];
    sendRaw(JSON.stringify(command));
  }, [sendRaw]);

  const toggleDot = useCallback((dot: number) => {
    const dots = requested.current;
    send({ action: 'SET_CELL', dots: dots.includes(dot) ? dots.filter(d => d !== dot) : [...dots, dot].sort() });
  }, [send]);

  return { ...board, raised: raisedDots(board.angles), busy, ready, log, send, sendRaw, toggleDot, reboot: boot };
}
export type VirtualBoard = ReturnType<typeof useVirtualBoard>;

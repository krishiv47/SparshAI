// Software model of firmware/esp32_sparsh_board/esp32_sparsh_board.ino.
// Keep the constants, replies and command rules in step with that sketch.
export const SERVO_PINS = [13, 14, 25, 26, 27, 32];
export const DOT_DOWN_ANGLE = 15;
export const DOT_UP_ANGLE = 75;
export const SERVO_SETTLE_MS = 220;
export const MAX_CELL_INDEX = 19;
const MAX_LINE_LENGTH = 500;

export type BoardState = { angles: number[]; currentCell: number };
export type BoardAck = { ok: boolean; action: string; message: string; cell_index: number };
export type BoardCommand = { action: 'SET_CELL' | 'CLEAR' | 'NEXT' | 'PREV' | 'STOP'; dots?: number[]; cell_index?: number };
/** `settleMs` is how long the sketch blocks before it replies. */
export type BoardResult = { state: BoardState; ack: BoardAck; settleMs: number };

const lowered = () => SERVO_PINS.map(() => DOT_DOWN_ANGLE);
export const initialBoard = (): BoardState => ({ angles: lowered(), currentCell: 0 });
export const raisedDots = (angles: number[]) => angles.flatMap((angle, i) => (angle === DOT_UP_ANGLE ? [i + 1] : []));

const result = (state: BoardState, ok: boolean, action: string, message: string, settleMs = 0): BoardResult =>
  ({ state, ack: { ok, action, message, cell_index: state.currentCell }, settleMs });

export const bootBoard = () => result(initialBoard(), true, 'BOOT', 'SparshAI six-dot cell ready', SERVO_SETTLE_MS);
export const lineTooLong = (state: BoardState) => result(state, false, 'INPUT', 'Command too long');

/** Mirrors loop(): split incoming text into lines; `null` marks an overflowed buffer. */
export function readSerial(text: string): (string | null)[] {
  const lines: (string | null)[] = [];
  let buffer = '';
  for (const ch of text + '\n') {
    if (ch === '\n') {
      if (buffer.trim()) lines.push(buffer.trim());
      buffer = '';
    } else if (ch !== '\r') {
      if (buffer.length < MAX_LINE_LENGTH) buffer += ch;
      else { buffer = ''; lines.push(null); }
    }
  }
  return lines;
}

/** Mirrors handleCommand(). */
export function handleCommand(state: BoardState, line: string): BoardResult {
  let request: Record<string, unknown> | null;
  try { request = JSON.parse(line); } catch { return result(state, false, 'PARSE', 'Invalid JSON command'); }
  const action = request?.action;

  if (action === 'SET_CELL') {
    const dots: unknown[] = Array.isArray(request?.dots) ? request.dots : [];
    if (dots.some(dot => !Number.isInteger(dot) || (dot as number) < 1 || (dot as number) > 6))
      return result(state, false, 'SET_CELL', 'Dot positions must be integers 1 through 6');
    const cell = request?.cell_index;
    const validCell = Number.isInteger(cell) && (cell as number) >= 0 && (cell as number) <= 255; // uint8_t
    return result({
      angles: SERVO_PINS.map((_, i) => (dots.includes(i + 1) ? DOT_UP_ANGLE : DOT_DOWN_ANGLE)),
      currentCell: validCell ? (cell as number) : state.currentCell,
    }, true, 'SET_CELL', 'Braille cell updated', SERVO_SETTLE_MS);
  }
  if (action === 'CLEAR' || action === 'STOP')
    return result({ ...state, angles: lowered() }, true, action, 'Cell lowered to safe default', SERVO_SETTLE_MS);
  if (action === 'NEXT')
    return result({ angles: lowered(), currentCell: Math.min(state.currentCell + 1, MAX_CELL_INDEX) }, true, 'NEXT', 'Advanced cell index; cell cleared for next symbol', SERVO_SETTLE_MS);
  if (action === 'PREV')
    return result({ angles: lowered(), currentCell: Math.max(state.currentCell - 1, 0) }, true, 'PREV', 'Moved to previous cell index; cell cleared', SERVO_SETTLE_MS);
  return result(state, false, 'UNKNOWN', 'Unsupported action');
}

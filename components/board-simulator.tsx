'use client';
import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, OctagonX, Power } from 'lucide-react';
import { BenzeneTactile, pictureCell } from './benzene-tactile';
import { describeCell } from '@/lib/benzene-tactile';
import { toBraille } from '@/lib/braille';
import { DOT_UP_ANGLE, MAX_CELL_INDEX, SERVO_PINS } from '@/lib/virtual-board';
import type { VirtualBoard } from '@/lib/use-virtual-board';

const dotList = (dots: number[]) => (dots.length ? `dots ${dots.join(', ')} raised` : 'all dots lowered');

function BoardDiagram({ board }: { board: VirtualBoard }) {
  return <svg viewBox="0 0 760 430" className="vb-diagram" role="img" aria-label={`Virtual board: ESP32 driving six servos. ${dotList(board.raised)}.`}>
    <rect x="20" y="40" width="160" height="250" rx="14" className="vb-pcb"/>
    <rect x="70" y="26" width="60" height="26" rx="5" className="vb-metal"/>
    <text x="100" y="43" textAnchor="middle" className="vb-tiny vb-on-metal">USB</text>
    <rect x="46" y="84" width="92" height="76" rx="6" className="vb-metal"/>
    <text x="92" y="127" textAnchor="middle" className="vb-chip vb-on-metal">ESP32</text>
    <circle cx="50" cy="190" r="6" className={board.ready ? 'vb-led-on' : 'vb-led-off'}/><text x="64" y="194" className="vb-tiny vb-on-pcb">READY</text>
    <circle cx="50" cy="214" r="6" className={board.busy ? 'vb-led-busy' : 'vb-led-off'}/><text x="64" y="218" className="vb-tiny vb-on-pcb">MOVING</text>
    <text x="40" y="266" className="vb-tiny vb-on-pcb">115200 baud</text>
    <rect x="20" y="342" width="160" height="58" rx="12" className="vb-box"/>
    <text x="100" y="366" textAnchor="middle" className="vb-label">External servo</text><text x="100" y="384" textAnchor="middle" className="vb-label">power supply</text>
    <path d="M100 342V290" className="vb-wire"/><text x="110" y="320" className="vb-tiny">shared ground</text>
    {SERVO_PINS.map((pin, i) => {
      const y = 45 + i * 68, pinY = 75 + i * 36, portY = 125 + i * 36;
      const up = board.angles[i] === DOT_UP_ANGLE;
      return <g key={pin}>
        <path d={`M180 ${pinY}C245 ${pinY} 235 ${y} 300 ${y}`} className={`vb-wire ${up ? 'vb-active' : ''}`}/>
        <rect x="174" y={pinY - 4} width="12" height="8" className="vb-pin"/>
        <path d={`M464 ${y}C515 ${y} 490 ${portY} 550 ${portY}`} className={`vb-link ${up ? 'vb-active' : ''}`}/>
        <rect x="300" y={y - 25} width="164" height="50" rx="9" className="vb-box"/>
        <text x="312" y={y - 4} className="vb-label">Servo {i + 1}</text>
        <text x="312" y={y + 13} className="vb-tiny">GPIO {pin} · {board.angles[i]}°</text>
        <circle cx="432" cy={y + 6} r="11" className="vb-metal"/>
        <g className="vb-horn" style={{ transformOrigin: `432px ${y + 6}px`, transform: `rotate(${-board.angles[i]}deg)` }}><rect x="429" y={y + 3} width="25" height="6" rx="3" className={up ? 'vb-horn-up' : 'vb-horn-down'}/></g>
      </g>;
    })}
    <rect x="550" y="90" width="180" height="250" rx="22" className="vb-box"/>
    <text x="640" y="70" textAnchor="middle" className="vb-label">Braille cell</text>
    {SERVO_PINS.map((_, i) => {
      const cx = i < 3 ? 604 : 676, cy = 145 + (i % 3) * 70;
      const up = board.angles[i] === DOT_UP_ANGLE;
      return <g key={i}><circle cx={cx} cy={cy} r="25" className="vb-hole"/><circle cx={cx} cy={cy} r="21" className={`vb-dot ${up ? 'vb-dot-up' : ''}`} style={{ transformOrigin: `${cx}px ${cy}px` }}/><text x={cx} y={cy + 5} textAnchor="middle" className={`vb-label ${up ? 'vb-on-dot' : ''}`}>{i + 1}</text></g>;
    })}
    <text x="640" y="366" textAnchor="middle" className="vb-tiny">Cell index {board.currentCell}</text>
  </svg>;
}

export function BoardSimulator({ board }: { board: VirtualBoard }) {
  const [word, setWord] = useState('carbon');
  const [raw, setRaw] = useState('{"action":"SET_CELL","dots":[1,2,4],"cell_index":0}');
  const logRef = useRef<HTMLDivElement>(null);
  useEffect(() => { logRef.current?.scrollTo({ top: logRef.current.scrollHeight }); }, [board.log]);

  const [round, setRound] = useState(0); // remounts the picture so Stop and Restart also end playback
  const shown = pictureCell(board);
  const letters = toBraille(word);
  const showLetter = (index: number, step?: 'NEXT' | 'PREV') => {
    if (board.busy || !letters[index]) return;
    if (step) board.send({ action: step }); // the firmware clears the cell, then waits for the next pattern
    board.send({ action: 'SET_CELL', dots: letters[index].dots, cell_index: index });
  };

  return <section className="vb" aria-labelledby="vb-title">
    <div className="vb-head"><div><h3 id="vb-title">Virtual board</h3><p>Simulates the ESP32 firmware on screen. These controls never move a physical board.</p></div>
      <div className="vb-row"><button className="button-quiet" onClick={() => { setRound(round + 1); board.reboot(); }}><Power size={15}/> Restart</button><button className="vb-stop" onClick={() => { setRound(round + 1); board.send({ action: 'STOP' }); }}><OctagonX size={15}/> Stop</button></div></div>
    <div className="vb-scroll" tabIndex={0} role="group" aria-label="Board diagram"><BoardDiagram board={board}/></div>
    <p className="vb-status" role="status">{!board.ready ? 'Starting up…' : `Cell ${board.currentCell}: ${dotList(board.raised)}.${shown < 0 ? '' : ` Benzene picture: ${describeCell(shown)}.`}`}</p>
    <BenzeneTactile key={round} board={board}/>
    <div className="vb-controls">
      <div><h4>Spell a word</h4>
        <label htmlFor="vb-word">Letters a–z and spaces, up to {MAX_CELL_INDEX + 1}</label>
        <input id="vb-word" value={word} maxLength={MAX_CELL_INDEX + 1} autoComplete="off" onChange={e => setWord(e.target.value.toLowerCase().replace(/[^a-z ]/g, ''))}/>
        <div className="vb-letters" aria-hidden="true">{letters.map((letter, i) => <span key={i} className={i === board.currentCell ? 'vb-current' : ''}>{letter.char === ' ' ? '␣' : letter.char}</span>)}</div>
        <div className="vb-row"><button className="button-primary" disabled={!word} onClick={() => showLetter(0)}>Start word</button>
          <button className="icon-button" aria-label="Previous letter" onClick={() => showLetter(board.currentCell - 1, 'PREV')}><ChevronLeft size={16}/></button>
          <button className="icon-button" aria-label="Next letter" onClick={() => showLetter(board.currentCell + 1, 'NEXT')}><ChevronRight size={16}/></button></div></div>
      <div><h4>Move single dots</h4><p>Each press sends a new pattern.</p>
        <div className="vb-toggles">{[1, 4, 2, 5, 3, 6].map(dot => <button key={dot} aria-label={`Dot ${dot}`} aria-pressed={board.raised.includes(dot)} onClick={() => board.toggleDot(dot)}>{dot}</button>)}</div>
        <button className="button-quiet" onClick={() => board.send({ action: 'CLEAR' })}>Lower all dots</button></div>
    </div>
    <h4>Serial monitor</h4>
    <div className="vb-log" ref={logRef} tabIndex={0} role="group" aria-label="Serial messages">{board.log.map(entry => <div key={entry.id} className={entry.ok ? '' : 'vb-error'}><b>{entry.direction === 'host' ? 'App →' : 'Board ←'}</b> {entry.text}</div>)}</div>
    <form className="vb-row" onSubmit={e => { e.preventDefault(); board.sendRaw(raw); }}><input aria-label="JSON command" value={raw} spellCheck={false} onChange={e => setRaw(e.target.value)}/><button className="button-quiet" type="submit">Send JSON</button></form>
  </section>;
}

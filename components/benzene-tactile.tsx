'use client';
import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { ATOM_CELLS, PICTURE_CELLS, RING_PATH, describeCell } from '@/lib/benzene-tactile';
import type { VirtualBoard } from '@/lib/use-virtual-board';

const STEP_MS = 1400;

/** The picture cell the board is showing, or -1 if it is showing something else. */
export const pictureCell = (board: VirtualBoard) =>
  board.raised.length > 0 && PICTURE_CELLS[board.currentCell]?.join() === board.raised.join() ? board.currentCell : -1;

export function BenzeneTactile({ board }: { board: VirtualBoard }) {
  const [playing, setPlaying] = useState(false);
  const [step, setStep] = useState(0);
  const active = pictureCell(board);
  const { send } = board;

  const show = (index: number) => {
    const ringStep = RING_PATH.indexOf(index);
    if (ringStep >= 0) setStep(ringStep);
    send({ action: 'SET_CELL', dots: PICTURE_CELLS[index], cell_index: index });
  };
  const move = (by: number) => { setPlaying(false); show(RING_PATH[(step + by + RING_PATH.length) % RING_PATH.length]); };

  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => {
      const next = step + 1;
      if (next >= RING_PATH.length) { setPlaying(false); return; }
      setStep(next);
      send({ action: 'SET_CELL', dots: PICTURE_CELLS[RING_PATH[next]], cell_index: RING_PATH[next] });
    }, STEP_MS);
    return () => clearTimeout(timer);
  }, [playing, step, send]);

  return <div className="bt">
    <div className="bt-stage" role="group" aria-label="Benzene ring in Braille dots, 5 cells wide and 4 cells tall">
      <div className="bt-grid">{PICTURE_CELLS.map((dots, index) => <button key={index} className={`bt-cell ${index === active ? 'bt-active' : ''}`} aria-pressed={index === active} aria-label={`Cell ${index}, ${describeCell(index)}`} onClick={() => { setPlaying(false); show(index); }}>{[1, 4, 2, 5, 3, 6].map(dot => <i key={dot} className={dots.includes(dot) ? 'bt-up' : ''}/>)}</button>)}</div>
      {ATOM_CELLS.map((cell, i) => <button key={cell} className={`bt-atom bt-c${i + 1} ${cell === active ? 'bt-active' : ''}`} aria-label={`Go to carbon ${i + 1}`} onClick={() => { setPlaying(false); show(cell); }}>C{i + 1}</button>)}
    </div>
    <div className="bt-info"><h4>Benzene in Braille dots</h4>
      <p>The outer ring is the six carbons and their bonds. The small inner ring stands for the shared electrons.</p>
      <p>The board has one physical cell, so it shows the outlined part of the picture. Follow the ring to feel the whole shape.</p>
      <p className="bt-now">{active < 0 ? 'Press Follow the ring or pick a carbon to begin.' : `Now showing: ${describeCell(active)}`}</p>
      <div className="vb-row"><button className="button-primary" onClick={() => { if (playing) { setPlaying(false); return; } show(RING_PATH[0]); setPlaying(true); }}>{playing ? <><Pause size={14}/> Stop following</> : <><Play size={14}/> Follow the ring</>}</button>
        <button className="icon-button" aria-label="Previous part of the ring" onClick={() => move(-1)}><ChevronLeft size={16}/></button>
        <button className="icon-button" aria-label="Next part of the ring" onClick={() => move(1)}><ChevronRight size={16}/></button></div>
      <p>Demo picture, not a standard Braille chemistry notation.</p></div>
  </div>;
}

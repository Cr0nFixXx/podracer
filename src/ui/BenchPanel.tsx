import { useState } from 'react';
import { benchText, type BenchResult } from '../game/bench';
import { Btn, Panel } from './common';

/** The test run (bench.ts): how far it is, then its numbers to copy or to save. */
export function BenchPanel({ progress, seconds, result, onExit, onAgain }: { progress: number; seconds: number; result: BenchResult | null; onExit: () => void; onAgain: () => void }) {
  const [copied, setCopied] = useState(false);
  if (!result) return (
    <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 w-80 bg-black/70 clip-corner px-4 py-3 text-sm text-amber-100" role="status">
      <div className="flex justify-between tabular-nums"><span>Messlauf</span><span>{Math.round(progress * seconds)} von {seconds} s</span></div>
      <div className="mt-2 h-1.5 bg-white/15"><div className="h-full bg-amber-400" style={{ width: `${progress * 100}%` }} /></div>
    </div>
  );
  const save = () => { const a = document.createElement('a'), u = URL.createObjectURL(new Blob([JSON.stringify(result, null, 1)], { type: 'application/json' })); a.href = u; a.download = `messlauf-${result.track}-${result.engine}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(u), 1000); };
  const copy = async () => { try { await navigator.clipboard.writeText(benchText(result)); setCopied(true); } catch { setCopied(false); } };
  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/60 p-6">
      <Panel title="Ergebnis des Messlaufs" className="w-[720px] max-w-full">
        <pre className="select-text whitespace-pre-wrap font-mono text-[13px] leading-6 text-stone-100">{benchText(result)}</pre>
        <div className="mt-4 flex flex-wrap gap-2">
          <Btn pad="default" active onClick={() => void copy()}>{copied ? 'Kopiert' : 'Text kopieren'}</Btn><Btn onClick={save}>Als JSON speichern</Btn><Btn onClick={onAgain}>Noch einmal messen</Btn><Btn pad="back" onClick={onExit}>Zurück</Btn>
        </div>
      </Panel>
    </div>
  );
}

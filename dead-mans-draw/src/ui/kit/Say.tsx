/** Shows what say.ts says. Mounted once, above every screen. */
import { useEffect, useRef, useState } from 'preact/hooks';
import { useStore } from '../hooks';
import { Plate, sprite, Surface } from './index';
import { hushTip, said, type Toast } from './say';

const PLACES = {
  top: 'top:calc(var(--safe-top, 0px) + 3.6rem);left:50%;translate:-50% 0',
  bottom: 'bottom:calc(var(--safe-bottom, 0px) + 1.2rem);left:50%;translate:-50% 0',
  left: 'left:var(--edge-l);bottom:calc(var(--safe-bottom, 0px) + 1.2rem)',
  right: 'right:var(--edge-r);bottom:calc(var(--safe-bottom, 0px) + 1.2rem)',
};
export function Say() {
  const { toast, question, tip } = useStore(said);
  const [shown, setShown] = useState<Toast | null>(null);
  useEffect(() => {
    if (toast) { setShown(toast); return; }
    const t = setTimeout(() => setShown(null), 180);
    return () => clearTimeout(t);
  }, [toast]);
  const row = useRef<HTMLDivElement>(null);
  useEffect(() => { if (question) row.current?.querySelector('button')?.focus({ preventScroll: true }); }, [question]);
  return (
    <>
      {tip && <button type="button" data-press data-cue="ui.paper" class="tip stack" style={PLACES[tip.at]} onClick={hushTip}><Surface kind="slip" seed={6} class="cover" /><span class="note">{tip.text}</span></button>}
      <div class="toasts" role="status">{shown && <Surface key={shown.id} kind="slip" seed={3} class={`toast on-paper ${toast ? '' : 'leaving'}`}>{shown.icon && <img src={sprite(shown.icon)} alt="" />}{shown.text}</Surface>}</div>
      {question && (
        <div class="over" role="alertdialog" aria-label={question.title} onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); question.answer(false); } }}>
          <Surface kind="paper" seed={14} class="sheet on-paper">
            <h2 class="show">{question.title}</h2>
            <p>{question.text}</p>
            <div class="row" ref={row}><Plate iron={!question.grave} onClick={() => question.answer(false)} cue="ui.back">{question.no}</Plate><Plate iron={question.grave ?? false} onClick={() => question.answer(true)}>{question.yes}</Plate></div>
          </Surface>
        </div>
      )}
    </>
  );
}

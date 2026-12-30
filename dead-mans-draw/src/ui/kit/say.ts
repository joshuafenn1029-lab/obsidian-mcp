/** Things the interface says on its own: a passing remark, a question that needs an answer, a hint that is given once. */
import { createStore } from '../../core/store';
import { systems } from '../../systems';

export interface Toast { id: number; text: string; icon?: string }
export interface Question { title: string; text: string; yes: string; no: string; /** The dangerous answer is not the shiny one. */ grave?: boolean; answer(ok: boolean): void }
export type TipPlace = 'top' | 'bottom' | 'left' | 'right';
export interface Tip { flag: string; text: string; at: TipPlace }
export const said = createStore<{ toast: Toast | null; question: Question | null; tip: Tip | null }>({ toast: null, question: null, tip: null });

let ids = 0;
let timer = 0;
export function toast(text: string, icon?: string, seconds = 2.6): void {
  clearTimeout(timer);
  const t: Toast = { id: ++ids, text, ...(icon ? { icon } : {}) };
  said.set({ toast: t });
  timer = window.setTimeout(() => { if (said.get().toast?.id === t.id) said.set({ toast: null }); }, seconds * 1000);
}
export const ask = (q: Omit<Question, 'answer'>): Promise<boolean> => new Promise((resolve) => {
  said.set({ question: { ...q, answer: (ok) => { said.set({ question: null }); resolve(ok); } } });
});
/** Never the same tip twice, never two at once. Seen the moment it is shown: nobody owes a hint an answer. */
export function tip(flag: string, text: string, at: TipPlace = 'bottom'): void {
  if (said.get().tip || systems.hasSeen(flag)) return;
  systems.see(flag);
  said.set({ tip: { flag, text, at } });
}
export const hushTip = (): void => said.set({ tip: null });

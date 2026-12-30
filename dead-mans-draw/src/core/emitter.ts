// CONTRACT: typed events. `E` is a union of { type: '...' } objects.
export class Emitter<E extends { type: string }> {
  private any = new Set<(e: E) => void>();
  private by = new Map<string, Set<(e: never) => void>>();

  on<T extends E['type']>(type: T, fn: (e: Extract<E, { type: T }>) => void): () => void {
    const set = this.by.get(type) ?? new Set();
    this.by.set(type, set);
    set.add(fn as (e: never) => void);
    return () => { set.delete(fn as (e: never) => void); };
  }
  onAny(fn: (e: E) => void): () => void { this.any.add(fn); return () => { this.any.delete(fn); }; }
  emit(e: E): void {
    for (const fn of [...(this.by.get(e.type) ?? [])]) (fn as (e: E) => void)(e);
    for (const fn of [...this.any]) fn(e);
  }
  clear(): void { this.any.clear(); this.by.clear(); }
}

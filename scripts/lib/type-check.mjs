// Type-checks lesson JSON against src/types/lesson.ts, so the schema has exactly one definition.
import path from 'node:path';
import ts from 'typescript';
import { ROOT } from './rules.mjs';

const HEADER = "import type { Lesson } from '../src/types/lesson';\nconst lesson: Lesson =\n";

/** @returns {Map<string, string[]>} type errors by lesson file */
export function typeErrors(files) {
  const virtual = new Map(files.map(({ file, text }) => [path.join(ROOT, '.lesson-check', `${path.basename(file, '.json')}.ts`), { file, text }]));
  const options = {
    strict: true, noEmit: true, skipLibCheck: true, types: [], lib: ['lib.es2022.d.ts'],
    target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler,
  };
  const host = ts.createCompilerHost(options);
  const { readFile, fileExists, getSourceFile } = host;
  const source = (name) => (virtual.has(name) ? `${HEADER}${virtual.get(name).text}\n;export default lesson;` : undefined);
  host.fileExists = (name) => virtual.has(name) || fileExists.call(host, name);
  host.readFile = (name) => source(name) ?? readFile.call(host, name);
  host.getSourceFile = (name, target, ...rest) => {
    const text = source(name);
    return text === undefined ? getSourceFile.call(host, name, target, ...rest) : ts.createSourceFile(name, text, target, true);
  };
  const program = ts.createProgram([...virtual.keys()], options, host);
  const result = new Map(files.map(({ file }) => [file, []]));
  for (const [name, { file }] of virtual) {
    const sf = program.getSourceFile(name);
    for (const d of [...program.getSyntacticDiagnostics(sf), ...program.getSemanticDiagnostics(sf)]) {
      const line = sf.getLineAndCharacterOfPosition(d.start ?? 0).line - 1;
      const message = ts.flattenDiagnosticMessageText(d.messageText, '\n').split('\n').slice(0, 4).map((l) => l.trim()).join(' ');
      result.get(file).push(`line ${line}: ${message.length > 420 ? `${message.slice(0, 420)}...` : message}`);
    }
  }
  return result;
}

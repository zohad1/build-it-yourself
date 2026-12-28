import { autocompletion, type Completion, completeFromList } from '@codemirror/autocomplete';
import { indentWithTab } from '@codemirror/commands';
import { javascript, javascriptLanguage } from '@codemirror/lang-javascript';
import { HighlightStyle, indentUnit, syntaxHighlighting } from '@codemirror/language';
import { StateEffect, StateField } from '@codemirror/state';
import { Decoration, type DecorationSet, EditorView, keymap } from '@codemirror/view';
import { tags } from '@lezer/highlight';
import { basicSetup } from 'codemirror';
import { useEffect, useRef } from 'react';

const WORDS: Completion[] = [
  'disk.read',
  'disk.write',
  'disk.remove',
  'disk.exists',
  'disk.isFolder',
  'disk.list',
  'join',
  'text',
  'bytes',
  'sha1',
  'deflate',
  'inflate',
  'hexToBytes',
  'bytesToHex',
].map((label) => ({ label, type: 'function' }));

const look = EditorView.theme({
  '&': {
    backgroundColor: '#fff',
    border: '2px solid var(--ink)',
    borderRadius: '6px',
    fontSize: '15px',
  },
  '&.cm-focused': { outline: '3px solid var(--ink)', outlineOffset: '1px' },
  '.cm-scroller': { fontFamily: 'var(--code)', lineHeight: '1.6', maxHeight: '62vh' },
  '.cm-content': { minHeight: '230px', padding: '10px 0' },
  '.cm-gutters': { backgroundColor: '#fff', color: '#6b737c', border: 'none' },
  '.cm-activeLine, .cm-activeLineGutter': { backgroundColor: '#f1f4f6' },
  '.cm-bad': { backgroundColor: '#ffd9cc' },
  '&.cm-focused .cm-selectionBackground, .cm-selectionBackground': { backgroundColor: '#ffc7b3' },
});

const colours = syntaxHighlighting(
  HighlightStyle.define([
    { tag: tags.comment, color: '#5a636c' },
    { tag: [tags.keyword, tags.controlKeyword, tags.definitionKeyword], fontWeight: '700' },
    { tag: [tags.string, tags.special(tags.string), tags.regexp], color: '#b23307' },
    { tag: [tags.number, tags.bool, tags.null], color: '#1553a3' },
    { tag: tags.function(tags.variableName), color: '#1553a3' },
  ]),
);

const markLine = StateEffect.define<number | undefined>();
const markedLine = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(marks, { effects, state, docChanged }) {
    for (const effect of effects) {
      if (!effect.is(markLine)) continue;
      const line = effect.value;
      if (!line || line > state.doc.lines) return Decoration.none;
      const mark = Decoration.line({ class: 'cm-bad' });
      return Decoration.set([mark.range(state.doc.line(line).from)]);
    }
    return docChanged ? Decoration.none : marks;
  },
  provide: (field) => EditorView.decorations.from(field),
});

interface Props {
  code: string;
  label: string;
  badLine: number | undefined;
  onChange: (code: string) => void;
  onRun: () => void;
}

/** The first `code` is used, later ones come from the editor itself. */
export default function Editor({ code, label, badLine, onChange, onRun }: Props) {
  const holder = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
  const latest = useRef({ onChange, onRun });
  latest.current = { onChange, onRun };
  const first = useRef({ code, label });

  useEffect(() => {
    if (!holder.current) return;
    const { code, label } = first.current;
    const run = () => {
      latest.current.onRun();
      return true;
    };
    const editor = new EditorView({
      doc: code,
      parent: holder.current,
      extensions: [
        // Before the others, because Ctrl + Enter already means something there.
        keymap.of([{ key: 'Mod-Enter', run }, indentWithTab]),
        basicSetup,
        javascript(),
        javascriptLanguage.data.of({ autocomplete: completeFromList(WORDS) }),
        autocompletion({ activateOnTyping: true }),
        indentUnit.of('  '),
        EditorView.contentAttributes.of({
          'aria-label': `${label}. Press Escape and then Tab to leave the editor`,
        }),
        EditorView.lineWrapping,
        EditorView.updateListener.of(({ docChanged, state }) => {
          if (docChanged) latest.current.onChange(state.doc.toString());
        }),
        markedLine,
        look,
        colours,
      ],
    });
    view.current = editor;
    return () => editor.destroy();
  }, []);

  useEffect(() => {
    view.current?.dispatch({ effects: markLine.of(badLine) });
  }, [badLine]);

  return <div ref={holder} />;
}

/** 그대로 넣어도 되는 HTML. html`` 과 raw() 만 만들 수 있다. */
export class Html {
  readonly text: string;
  constructor(text: string) {
    this.text = text;
  }
}
type Value = string | number | Html | Value[] | false | null | undefined;

const ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

function render(value: Value): string {
  if (value instanceof Html) return value.text;
  if (Array.isArray(value)) return value.map(render).join('');
  if (value === false || value === null || value === undefined) return '';
  return String(value).replace(/[&<>"']/g, (letter) => ESCAPES[letter]!);
}

/** 끼워 넣는 글은 모두 안전한 글자로 바꾼다. */
export const html = (parts: TemplateStringsArray, ...values: Value[]) =>
  new Html(parts.reduce((all, part, i) => all + render(values[i - 1]) + part));

/** 우리가 만든 그림 파일에만 쓴다. */
export const raw = (text: string) => new Html(text);

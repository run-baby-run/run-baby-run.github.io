/**
 * Builds an edit form from a collection's field list (collections.ts) and
 * reads it back as a JSON document. Plain DOM, no framework: each field
 * renders itself and returns a function that reads its current value.
 */
import { thumbnail, type Selection } from '../data/photoSelection';
import { clean, type Field } from './collections';
import { api, toastNext } from './client';

type Getter = () => any;
interface State {
  collection: string;
  restricted: string[];
  library: (Selection & { date: string })[];
  fields: Field[];
  id: string | null;
  data: Record<string, any>;
  suggestions: { names: string[]; raceSlugs: string[] };
  back: string;
}

let state: State;
let uid = 0;
const nextId = () => `f${++uid}`;

function h<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, any> = {}, ...children: (Node | string | null | undefined)[]) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k in el && typeof v !== 'string') (el as any)[k] = v;
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  for (const c of children) if (c != null) el.append(c);
  return el;
}

function datalist(options: string[]): { id: string; el: HTMLDataListElement } {
  const id = nextId();
  return { id, el: h('datalist', { id }, ...options.map((o) => h('option', { value: o }))) };
}

function labelled(field: Field, control: HTMLElement, id: string, extra?: Node) {
  const required = 'required' in field && field.required;
  return h(
    'div',
    { class: 'field', 'data-key': field.key },
    h('label', { for: id }, field.label, required ? h('span', { class: 'req', title: 'Required' }, ' *') : null),
    control,
    extra,
    field.help ? h('p', { class: 'help' }, field.help) : null,
  );
}

function renderField(field: Field, value: any, mount: HTMLElement): Getter {
  const id = nextId();
  switch (field.type) {
    case 'object': {
      const box = h('fieldset', { class: 'group' }, h('legend', {}, field.label));
      const required = field.fields.some((f) => 'required' in f && f.required);
      if (required) box.append(h('p', { class: 'help' }, 'Leave every box blank to leave this out.'));
      if (field.help) box.append(h('p', { class: 'help' }, field.help));
      const grid = h('div', { class: field.fields.some((f) => f.type === 'textarea' || f.type === 'object' || f.type === 'list') ? 'fields' : 'row-grid' });
      box.append(grid);
      const getters = field.fields.map((f) => [f.key, renderField(f, value?.[f.key], grid)] as const);
      mount.append(box);
      return () => Object.fromEntries(getters.map(([k, g]) => [k, g()]));
    }
    case 'list': {
      const box = h('fieldset', { class: 'group' }, h('legend', {}, field.label));
      const compact = field.fields.length <= 2;
      // Compact rows hide their own help text, so give it once for the list.
      const helps = [field.help, ...(compact ? field.fields.map((f) => f.help && `${f.label}: ${f.help}`) : [])].filter(Boolean);
      for (const text of helps) box.append(h('p', { class: 'help' }, text as string));
      const items = h('div', { class: 'fields' });
      const getters = new Map<HTMLElement, Getter>();
      const add = (v: any) => {
        const grid = h('div', { class: compact ? 'row-grid' : 'fields' });
        const g = renderField({ key: '_', label: '', type: 'object', fields: field.fields } as Field, v, grid);
        // The nested object renders its own fieldset; unwrap it for a lighter look.
        const fs = grid.querySelector('fieldset')!;
        fs.querySelector('legend')?.remove();
        fs.querySelectorAll(':scope > p.help').forEach((p) => p.remove());
        fs.className = compact ? 'row-grid' : 'fields';
        fs.style.border = '0';
        fs.style.padding = '0';
        fs.style.margin = '0';
        const item = h(
          'div',
          { class: `list-item${compact ? ' compact' : ''}` },
          grid,
          h(
            'div',
            { class: 'item-tools' },
            h('button', { type: 'button', class: 'btn small', 'aria-label': 'Move up', onclick: () => item.previousElementSibling?.before(item) }, '↑'),
            h('button', { type: 'button', class: 'btn small', 'aria-label': 'Move down', onclick: () => item.nextElementSibling?.after(item) }, '↓'),
            h('button', { type: 'button', class: 'btn small danger', 'aria-label': `Remove ${field.itemLabel}`, onclick: () => { getters.delete(item); item.remove(); } }, '✕'),
          ),
        );
        getters.set(item, g);
        items.append(item);
        return item;
      };
      for (const v of value ?? []) add(v);
      box.append(
        items,
        h('div', {}, h('button', {
          type: 'button',
          class: 'btn small',
          onclick: () => add({}).querySelector<HTMLElement>('input, select, textarea')?.focus(),
        }, `+ Add ${field.itemLabel}`)),
      );
      mount.append(box);
      return () => [...items.children].map((el) => getters.get(el as HTMLElement)?.()).filter(Boolean);
    }
    case 'select': {
      const required = 'required' in field && field.required;
      const sel = h('select', { id, name: field.key },
        required && value ? null : h('option', { value: '' }, '—'),
        ...field.options.map((o) => h('option', { value: o, selected: o === value }, o)),
      );
      mount.append(labelled(field, sel, id));
      return () => sel.value;
    }
    case 'tags': {
      const input = h('input', { id, type: 'text', value: (value ?? []).join(', '), placeholder: field.placeholder ?? 'Separate with commas' });
      mount.append(labelled(field, input, id));
      return () => input.value.split(',').map((s) => s.trim()).filter(Boolean);
    }
    case 'pictures':
      return renderPictures(field, value ?? [], mount, id);
    case 'image':
      return renderImage(field, value, mount, id);
    case 'textarea':
    case 'markdown': {
      const ta = h('textarea', { id, class: field.type === 'markdown' ? 'markdown' : '', placeholder: field.placeholder, spellcheck: true });
      ta.value = value ?? '';
      mount.append(labelled(field, ta, id));
      return () => ta.value;
    }
    default: {
      const input = h('input', {
        id,
        type: field.type,
        step: field.type === 'number' ? 'any' : undefined,
        placeholder: field.placeholder,
        autocomplete: 'off',
      });
      input.value = value ?? '';
      let list: HTMLDataListElement | undefined;
      if (field.suggest) {
        const options = Array.isArray(field.suggest) ? field.suggest : state.suggestions[field.suggest];
        const dl = datalist(options);
        input.setAttribute('list', dl.id);
        list = dl.el;
      }
      mount.append(labelled(field, input, id, list));
      return () => (field.type === 'number' ? (input.value === '' ? '' : input.valueAsNumber) : input.value);
    }
  }
}

function renderImage(field: Extract<Field, { type: 'image' }>, value: string | undefined, mount: HTMLElement, id: string): Getter {
  let url = value ?? '';
  const preview = h('img', { alt: '', width: 120, height: 120 });
  const status = h('span', { class: 'help' });
  const input = h('input', { id, type: 'file', accept: 'image/*' });
  const remove = h('button', { type: 'button', class: 'btn small', hidden: !url }, 'Use the previous photo');

  const showRepoPhoto = async () => {
    // Before any upload, show the photo the site already has for this name.
    const name = state.data.name;
    if (!name) return void (status.textContent = 'No photo yet.');
    try {
      const map = await fetch('/admin-photos.json').then((r) => r.json());
      const src = map[field.folder]?.[name];
      if (src) {
        preview.src = src;
        status.textContent = 'The photo currently on the site.';
      } else status.textContent = 'No photo yet.';
    } catch {
      status.textContent = '';
    }
  };
  if (url) {
    preview.src = url;
    status.textContent = 'Uploaded through the admin.';
  } else showRepoPhoto();

  remove.addEventListener('click', () => {
    url = '';
    remove.hidden = true;
    input.value = '';
    showRepoPhoto();
  });

  input.addEventListener('change', async () => {
    const file = input.files?.[0];
    if (!file) return;
    status.textContent = 'Resizing…';
    try {
      const jpeg = await toJpeg(file, 1600);
      status.textContent = 'Uploading…';
      const body = new FormData();
      body.set('file', jpeg, 'photo.jpg');
      body.set('folder', field.folder);
      const res = await api('/api/admin/upload', { method: 'POST', body });
      url = res.url;
      preview.src = url;
      remove.hidden = false;
      status.textContent = 'Uploaded. Save to use it.';
    } catch (e) {
      status.textContent = 'Upload failed.';
      if ((e as Error).message !== 'network') console.error(e);
    }
  });

  mount.append(labelled(field, h('div', { class: 'image-field' }, preview, h('div', { class: 'fields' }, input, status, remove)), id));
  return () => url;
}

/** Downscale and re-encode in the browser: phones produce 5–10 MB photos and serverless uploads stop at 4.5 MB. */
async function toJpeg(file: File, max: number): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not read that image'))), 'image/jpeg', 0.88),
  );
}

function showErrors(errors: string[]) {
  const box = document.querySelector<HTMLUListElement>('[data-errors]')!;
  box.replaceChildren(...errors.map((e) => h('li', {}, e)));
  box.hidden = errors.length === 0;
  if (errors.length) box.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

export function mountEditor() {
  state = JSON.parse(document.querySelector('[data-editor-state]')!.textContent!);
  const form = document.querySelector<HTMLFormElement>('[data-editor]')!;
  const root = form.querySelector<HTMLElement>('[data-root]')!;
  const getters = state.fields.map((f) => [f.key, renderField(f, state.data[f.key], root)] as const);
  const read = () => Object.fromEntries(getters.map(([k, g]) => [k, g()]));
  const initial = JSON.stringify(read());
  let saving = false;

  window.addEventListener('beforeunload', (e) => {
    if (!saving && JSON.stringify(read()) !== initial) e.preventDefault();
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (form.inert) return;
    const { errors } = clean(state.fields.filter(f => f.type !== 'pictures' || !pendingPhotos.size), read());
    showErrors(errors);
    if (errors.length) return;
    const button = form.querySelector<HTMLButtonElement>('button[type=submit]')!;
    button.disabled = true;
    form.inert = true;
    const original = button.textContent;
    try {
      await uploadPending(button);
      const res = await api('/api/admin/items', { method: 'POST', json: { collection: state.collection, id: state.id, data: read() } });
      saving = true;
      toastNext(`Saved. ${res.publish.detail}`);
      location.href = state.collection === 'settings' ? '/admin/settings' : state.back;
    } catch (err: any) {
      showErrors(err.body?.errors ?? [err.message || 'Could not save. Try again.']);
    } finally {
      button.textContent = original;
      form.inert = false;
      button.disabled = false;
    }
  });

  const del = form.querySelector<HTMLButtonElement>('[data-delete]');
  del?.addEventListener('click', async () => {
    // Two clicks rather than a confirm() dialog.
    if (!del.dataset.armed) {
      del.dataset.armed = '1';
      del.textContent = 'Click again to delete';
      setTimeout(() => {
        delete del.dataset.armed;
        del.textContent = 'Delete';
      }, 4000);
      return;
    }
    del.disabled = true;
    try {
      const res = await api(`/api/admin/items?collection=${state.collection}&id=${encodeURIComponent(state.id!)}`, { method: 'DELETE' });
      saving = true;
      toastNext(`Deleted. ${res.publish.detail}`);
      location.href = state.back;
    } catch {
      del.disabled = false;
    }
  });

  if (!state.id) root.querySelector<HTMLElement>('input, select, textarea')?.focus();
}

// Keep local previews out of storage until the editor saves.
const pendingPhotos = new Map<Selection, File>();

async function uploadPending(button: HTMLButtonElement) {
  const total = pendingPhotos.size;
  for (const [photo, file] of pendingPhotos) {
    button.textContent = `Uploading ${total - pendingPhotos.size + 1} of ${total}…`;
    const body = new FormData();
    body.set('folder', 'photos');
    try {
      const jpeg = await toJpeg(file, 1920);
      const bitmap = await createImageBitmap(jpeg);
      photo.width = bitmap.width;
      photo.height = bitmap.height;
      bitmap.close();
      body.set('file', jpeg, 'photo.jpg');
      body.set('thumb', await toJpeg(file, 480), 'thumb.jpg');
    } catch {
      throw new Error(`Cannot read ${file.name}. Remove it or choose a JPEG, PNG or WebP image.`);
    }
    const uploaded = await api('/api/admin/upload', { method: 'POST', body });
    URL.revokeObjectURL(photo.url!);
    Object.assign(photo, uploaded);
    pendingPhotos.delete(photo);
  }
  button.textContent = 'Saving…';
}

function renderPictures(field: Extract<Field, { type: 'pictures' }>, selected: Selection[], mount: HTMLElement, id: string): Getter {
  const files = h('input', { id, type: 'file', accept: 'image/*', multiple: true });
  const count = h('strong', { 'aria-live': 'polite' });
  const previews = h('div', { class: 'photo-grid' });
  const grid = h('div', { class: 'photo-grid choices' });
  const month = h('select', { 'aria-label': 'Filter by month' }, h('option', { value: '' }, 'All months'));
  for (const key of new Set(state.library.map(p => p.date.slice(0, 7)))) {
    month.append(h('option', { value: key }, new Date(key + '-01T12:00:00').toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })));
  }
  const browse = h('details', { class: 'photo-browser' },
    h('summary', {}, state.collection === 'gallery' ? 'Choose from diary uploads' : 'Choose from photo library'), month, grid);
  const control = h('div', { class: 'photo-picker' }, files, count, previews, browse);
  mount.append(labelled(field, control, id));

  function remove(p: Selection) {
    if (pendingPhotos.delete(p)) URL.revokeObjectURL(p.url!);
    selected.splice(selected.indexOf(p), 1);
    draw();
  }

  function draw() {
    count.textContent = selected.length ? `${selected.length} selected` : 'No photos selected';
    previews.replaceChildren();
    selected.forEach((p, index) => {
      const move = (offset: number) => {
        selected.splice(index, 1);
        selected.splice(index + offset, 0, p);
        draw();
      };
      const action = (label: string, text: string, onclick: () => void, disabled = false) =>
        h('button', { type: 'button', 'aria-label': `${label} photo ${index + 1}`, title: label, onclick, disabled }, text);
      previews.append(h('div', { class: 'photo-card' },
        h('img', { src: thumbnail(p), alt: pendingPhotos.get(p)?.name ?? `Photo ${index + 1}` }),
        state.restricted.includes(p.id) ? h('a', { href: '/admin/gallery?show=only', target: '_blank' }, 'Gallery only') : null,
        h('div', { class: 'photo-actions' },
          action('Move earlier', '←', () => move(-1), index === 0),
          action('Move later', '→', () => move(1), index === selected.length - 1),
          action('Remove', '×', () => remove(p)))));
    });
    const ids = new Set(selected.map(p => p.id));
    grid.querySelectorAll<HTMLButtonElement>('[data-photo]').forEach(btn =>
      btn.setAttribute('aria-pressed', String(ids.has(btn.dataset.photo!))));
  }

  function showLibrary() {
    grid.replaceChildren();
    for (const p of state.library.filter(p => p.date.startsWith(month.value))) {
      const onclick = () => {
        const existing = selected.find(s => s.id === p.id);
        if (existing) remove(existing);
        else { selected.push({ ...p }); draw(); }
      };
      grid.append(h('button', { type: 'button', class: 'photo-card', 'data-photo': p.id, onclick },
        h('img', { src: thumbnail(p), alt: '', loading: 'lazy' }), p.date));
    }
    if (!grid.childElementCount) grid.append(h('p', { class: 'help' }, 'No new diary uploads to add.'));
    draw();
  }
  browse.ontoggle = () => { if (browse.open && !grid.childElementCount) showLibrary(); };
  month.onchange = showLibrary;
  files.onchange = () => {
    for (const file of Array.from(files.files ?? [])) {
      const p = { id: crypto.randomUUID(), url: URL.createObjectURL(file) };
      pendingPhotos.set(p, file);
      selected.push(p);
    }
    files.value = '';
    draw();
  };
  draw();
  return () => selected;
}

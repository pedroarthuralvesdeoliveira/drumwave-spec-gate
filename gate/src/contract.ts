import type { ContractDiff } from './types';

interface FlatEntry {
  type: string;
}

type Flat = Map<string, FlatEntry>;

const METHODS = ['get', 'post', 'put', 'patch', 'delete'];
const MAX_DEPTH = 6;

function deref(doc: any, schema: any): any {
  let current = schema;
  let guard = 0;
  while (current && guard++ < 10) {
    if (typeof current.$ref === 'string') {
      const name = current.$ref.split('/').pop() as string;
      current = doc.components?.schemas?.[name];
      continue;
    }
    // O Swagger envolve enums em allOf: [{ $ref }]; com uma entrada só, é a própria referência.
    if (Array.isArray(current.allOf) && current.allOf.length === 1) {
      current = current.allOf[0];
      continue;
    }
    break;
  }
  return current ?? {};
}

function typeOf(doc: any, schema: any): string {
  if (!schema) return 'unknown';
  if (schema.type === 'array') {
    const items = deref(doc, schema.items ?? {});
    return `array<${items.type ?? 'object'}>`;
  }
  if (schema.type) return schema.type;
  if (schema.properties) return 'object';
  if (schema.enum) return 'string';
  return 'unknown';
}

function enumOf(doc: any, schema: any): string[] | undefined {
  if (Array.isArray(schema?.enum)) return schema.enum.map(String);
  if (schema?.type === 'array' && schema.items) {
    const items = deref(doc, schema.items);
    if (Array.isArray(items.enum)) return items.enum.map(String);
  }
  return undefined;
}

/** Respostas que o contrato declara, no formato "MÉTODO rota > status". */
export function declaredResponses(doc: any): Set<string> {
  const out = new Set<string>();
  for (const [path, item] of Object.entries<any>(doc.paths ?? {})) {
    for (const method of METHODS) {
      const op = item?.[method];
      if (!op) continue;
      for (const status of Object.keys(op.responses ?? {})) out.add(`${method.toUpperCase()} ${path} > ${status}`);
    }
  }
  return out;
}

function walk(doc: any, schema: any, prefix: string, out: Flat, depth: number): void {
  if (!schema || depth > MAX_DEPTH) return;
  const resolved = deref(doc, schema);
  if (resolved.type === 'array' && resolved.items) {
    const items = deref(doc, resolved.items);
    if (items.properties) walk(doc, items, `${prefix}[]`, out, depth + 1);
    return;
  }
  if (!resolved.properties) return;
  for (const [name, rawProp] of Object.entries<any>(resolved.properties)) {
    const prop = deref(doc, rawProp);
    const path = prefix ? `${prefix}.${name}` : name;
    const enumValues = enumOf(doc, prop);
    const type = typeOf(doc, prop) + (enumValues ? ` enum:${enumValues.join('|')}` : '');
    out.set(path, { type });
    if (prop.properties) walk(doc, prop, path, out, depth + 1);
    if (prop.type === 'array' && prop.items) {
      const items = deref(doc, prop.items);
      if (items.properties) walk(doc, items, `${path}[]`, out, depth + 1);
    }
  }
}

/** Achata um documento OpenAPI em pares "local -> tipo", para comparar dois documentos campo a campo. */
export function flattenOpenApi(doc: any): Flat {
  const out: Flat = new Map();
  for (const [path, item] of Object.entries<any>(doc.paths ?? {})) {
    for (const method of METHODS) {
      const op = item?.[method];
      if (!op) continue;
      const base = `${method.toUpperCase()} ${path}`;
      out.set(base, { type: 'endpoint' });
      const body = op.requestBody?.content?.['application/json']?.schema;
      if (body) {
        out.set(`${base} > body`, { type: 'request' });
        walk(doc, body, `${base} > body > `, out, 0);
      }
      for (const [status, response] of Object.entries<any>(op.responses ?? {})) {
        out.set(`${base} > ${status}`, { type: 'response' });
        const schema = response?.content?.['application/json']?.schema;
        if (schema) walk(doc, schema, `${base} > ${status} > `, out, 0);
      }
    }
  }
  return out;
}

export function diffContracts(specDoc: any, deliveredDoc: any): ContractDiff[] {
  const a = flattenOpenApi(specDoc);
  const b = flattenOpenApi(deliveredDoc);
  const diffs: ContractDiff[] = [];

  for (const [loc, entry] of a) {
    const other = b.get(loc);
    if (!other) {
      diffs.push({
        kind: 'removed',
        location: loc,
        spec: entry.type,
        text: `A spec pede ${loc} e a entrega não tem.`,
      });
      continue;
    }
    if (other.type !== entry.type) {
      diffs.push({
        kind: 'changed',
        location: loc,
        spec: entry.type,
        delivered: other.type,
        text: `${loc}: a spec define ${entry.type} e a entrega devolve ${other.type}.`,
      });
    }
  }
  for (const [loc, entry] of b) {
    if (a.has(loc)) continue;
    diffs.push({
      kind: 'added',
      location: loc,
      delivered: entry.type,
      text: `A entrega acrescenta ${loc}, que não está no contrato congelado.`,
    });
  }
  // Rota que entrou ou saiu inteira já está no achado da rota: os campos dela não viram achados separados.
  const wholeRoutes = new Set(
    diffs.filter((d) => d.kind !== 'changed' && !d.location.includes(' > ')).map((d) => d.location),
  );
  return diffs.filter((d) => {
    const route = d.location.split(' > ')[0];
    return d.location === route || !wholeRoutes.has(route);
  });
}

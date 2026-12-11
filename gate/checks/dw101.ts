import { ACTORS, Harness, type HttpCall, type HttpResult } from '../src/harness';
import type { HttpStep } from '../src/types';

export interface CheckOutcome {
  pass: boolean;
  expected: string;
  actual: string;
  finding?: string;
  steps: HttpStep[];
}

export type CheckFn = (h: Harness) => Promise<CheckOutcome>;

class Flow {
  readonly steps: HttpStep[] = [];

  constructor(private readonly h: Harness) {}

  async call(label: string, call: HttpCall): Promise<HttpResult> {
    const result = await this.h.http(call);
    this.steps.push({ ...result.step, label });
    return result;
  }

  create(key: string, scope: string[] = ['name', 'email'], token: string = ACTORS.ana.apiKey): Promise<HttpResult> {
    return this.call('criar solicitação', {
      method: 'POST',
      path: '/v1/data-requests',
      route: '/v1/data-requests',
      token,
      headers: { 'Idempotency-Key': key },
      body: { companyId: ACTORS.mercado.id, scope, purpose: 'Provar a titularidade dos meus dados' },
    });
  }

  accept(id: string, token: string = ACTORS.mercado.apiKey): Promise<HttpResult> {
    return this.call('aceitar solicitação', {
      method: 'POST',
      path: `/v1/data-requests/${id}/acceptance`,
      route: '/v1/data-requests/{id}/acceptance',
      token,
    });
  }

  certify(
    id: string,
    scope: string[] = ['name', 'email'],
    token: string = ACTORS.mercado.apiKey,
  ): Promise<HttpResult> {
    return this.call('emitir certificado', {
      method: 'POST',
      path: `/v1/data-requests/${id}/certificates`,
      route: '/v1/data-requests/{id}/certificates',
      token,
      body: {
        dataRef: 'https://dados.mercado.exemplo/pessoas/ana/2026-12',
        payloadHash: 'sha256:9f2c1d7a4b6e8f0a1c3d5e7f9a0b2c4d',
        scope,
      },
    });
  }

  getCertificate(id: string, token: string = ACTORS.ana.apiKey): Promise<HttpResult> {
    return this.call('ler certificado', { method: 'GET', path: `/v1/certificates/${id}`, route: '/v1/certificates/{id}', token });
  }

  revoke(id: string, token: string = ACTORS.ana.apiKey): Promise<HttpResult> {
    return this.call('revogar certificado', {
      method: 'POST',
      path: `/v1/certificates/${id}/revocation`,
      route: '/v1/certificates/{id}/revocation',
      token,
    });
  }
}

const sameList = (a: unknown, b: string[]): boolean =>
  Array.isArray(a) && a.length === b.length && a.every((v, i) => v === b[i]);

function outcome(flow: Flow, pass: boolean, expected: string, actual: string, finding?: string): CheckOutcome {
  return { pass, expected, actual, finding: pass ? undefined : finding, steps: flow.steps };
}

const ac01: CheckFn = async (h) => {
  const f = new Flow(h);
  const created = await f.create('ac01-chave');
  const noKey = await f.call('criar sem chave de idempotência', {
    method: 'POST',
    path: '/v1/data-requests',
    route: '/v1/data-requests',
    token: ACTORS.ana.apiKey,
    body: { companyId: ACTORS.mercado.id, scope: ['name'], purpose: 'Provar a titularidade dos meus dados' },
  });
  const pass =
    created.status === 201 &&
    created.body?.status === 'REQUESTED' &&
    sameList(created.body?.scope, ['name', 'email']) &&
    created.body?.companyId === ACTORS.mercado.id &&
    created.body?.subjectId === ACTORS.ana.id &&
    noKey.status === 400;
  return outcome(
    f,
    pass,
    '201 com status REQUESTED e escopo [name, email]; sem Idempotency-Key, 400',
    `${created.status} com status ${created.body?.status} e escopo [${created.body?.scope?.join(', ')}]; sem chave, ${noKey.status}`,
    'A criação não devolve o estado ou o escopo pedidos, ou aceita criação sem chave de idempotência.',
  );
};

const ac02: CheckFn = async (h) => {
  const f = new Flow(h);
  const first = await f.create('ac02-chave');
  const second = await f.create('ac02-chave');
  const count = await h.db.dataRequest.count({ where: { subjectId: ACTORS.ana.id } });
  const pass = first.status === 201 && second.status === 201 && first.body?.id === second.body?.id && count === 1;
  return outcome(
    f,
    pass,
    'mesmo id nas duas chamadas e 1 solicitação no banco',
    `ids ${first.body?.id} e ${second.body?.id}, ${count} solicitação(ões) no banco`,
    'A chave de idempotência repetida criou um segundo pedido.',
  );
};

const ac03: CheckFn = async (h) => {
  const f = new Flow(h);
  const created = await f.create('ac03-chave');
  const id = created.body?.id;
  const wrong = await f.accept(id, ACTORS.banco.apiKey);
  const afterWrong = await f.call('ler solicitação após tentativa indevida', {
    method: 'GET',
    path: `/v1/data-requests/${id}`,
    route: '/v1/data-requests/{id}',
    token: ACTORS.ana.apiKey,
  });
  const accepted = await f.accept(id);
  const pass =
    wrong.status === 403 &&
    afterWrong.body?.status === 'REQUESTED' &&
    accepted.status === 200 &&
    accepted.body?.status === 'ACCEPTED' &&
    Boolean(accepted.body?.acceptedAt);
  return outcome(
    f,
    pass,
    'empresa destinatária: 200 ACCEPTED; outra empresa: 403 sem mudar o estado',
    `outra empresa: ${wrong.status} (estado ${afterWrong.body?.status}); destinatária: ${accepted.status} ${accepted.body?.status}`,
    'O aceite não está restrito à empresa destinatária, ou não registra o horário do aceite.',
  );
};

const ac04: CheckFn = async (h) => {
  const f = new Flow(h);
  const created = await f.create('ac04-chave');
  const certified = await f.certify(created.body?.id);
  const count = await h.db.certificate.count();
  const pass = certified.status === 409 && count === 0;
  return outcome(
    f,
    pass,
    '409 e nenhum certificado criado',
    `${certified.status} e ${count} certificado(s) no banco`,
    'A empresa conseguiu certificar um pedido que ela ainda não aceitou.',
  );
};

const ac05: CheckFn = async (h) => {
  const f = new Flow(h);
  const created = await f.create('ac05-chave');
  await f.accept(created.body?.id);
  const certified = await f.certify(created.body?.id);
  const body = certified.body ?? {};
  const pass =
    certified.status === 201 &&
    body.status === 'ACTIVE' &&
    body.requestId === created.body?.id &&
    sameList(body.scope, ['name', 'email']) &&
    body.payloadHash === 'sha256:9f2c1d7a4b6e8f0a1c3d5e7f9a0b2c4d' &&
    body.dataRef === 'https://dados.mercado.exemplo/pessoas/ana/2026-12' &&
    typeof body.id === 'string';
  return outcome(
    f,
    pass,
    '201 ACTIVE, escopo [name, email], mesma referência e mesmo hash enviados',
    `${certified.status} ${body.status}, escopo [${body.scope?.join(', ')}], hash ${body.payloadHash}`,
    'O certificado emitido não corresponde ao pedido aceito ou perde a referência e o hash do dado.',
  );
};

const ac06: CheckFn = async (h) => {
  const f = new Flow(h);
  const created = await f.create('ac06-chave');
  await f.accept(created.body?.id);
  const wider = await f.certify(created.body?.id, ['name', 'email', 'phone']);
  const countAfterWider = await h.db.certificate.count();
  const subset = await f.certify(created.body?.id, ['name']);
  const pass =
    wider.status === 422 &&
    countAfterWider === 0 &&
    subset.status === 201 &&
    sameList(subset.body?.scope, ['name']);
  return outcome(
    f,
    pass,
    'escopo maior que o pedido: 422 sem certificado; subconjunto do pedido: 201 com escopo [name]',
    `escopo maior: ${wider.status} (${countAfterWider} certificado(s)); subconjunto: ${subset.status} com escopo [${subset.body?.scope?.join(', ')}]`,
    'O certificado saiu com campo que a pessoa não pediu, ou um subconjunto legítimo foi recusado.',
  );
};

const ac07: CheckFn = async (h) => {
  const f = new Flow(h);
  const created = await f.create('ac07-chave');
  await f.accept(created.body?.id);
  const certified = await f.certify(created.body?.id);
  const certificateId = certified.body?.id;
  const before = await f.getCertificate(certificateId);
  const byCompany = await f.revoke(certificateId, ACTORS.mercado.apiKey);
  const revoked = await f.revoke(certificateId);
  const after = await f.getCertificate(certificateId);
  const pass =
    Boolean(before.body?.dataRef) &&
    byCompany.status === 403 &&
    revoked.status === 200 &&
    revoked.body?.status === 'REVOKED' &&
    after.body?.status === 'REVOKED' &&
    after.body?.dataRef === null;
  return outcome(
    f,
    pass,
    'empresa: 403; pessoa: 200 REVOKED; leitura posterior sem dataRef',
    `empresa: ${byCompany.status}; pessoa: ${revoked.status} ${revoked.body?.status}; leitura posterior com dataRef ${JSON.stringify(after.body?.dataRef)}`,
    'A revogação não encerrou a entrega da referência aos dados, ou a empresa conseguiu revogar.',
  );
};

const ac08: CheckFn = async (h) => {
  const f = new Flow(h);
  const created = await f.create('ac08-chave');
  await f.accept(created.body?.id);
  const path = `/v1/data-requests/${created.body?.id}/certificates`;
  const body = {
    dataRef: 'https://dados.mercado.exemplo/pessoas/ana/2026-12',
    payloadHash: 'sha256:9f2c1d7a4b6e8f0a1c3d5e7f9a0b2c4d',
    scope: ['name', 'email'],
  };
  const [a, b] = await Promise.all([
    h.http({ method: 'POST', path, route: '/v1/data-requests/{id}/certificates', token: ACTORS.mercado.apiKey, body }),
    h.http({ method: 'POST', path, route: '/v1/data-requests/{id}/certificates', token: ACTORS.mercado.apiKey, body }),
  ]);
  f.steps.push({ ...a.step, label: 'certificar (chamada simultânea 1)' });
  f.steps.push({ ...b.step, label: 'certificar (chamada simultânea 2)' });
  const count = await h.db.certificate.count({ where: { requestId: created.body?.id } });
  const statuses = [a.status, b.status].sort((x, y) => x - y).join(' e ');
  const pass = statuses === '201 e 409' && count === 1;
  return outcome(
    f,
    pass,
    'um 201 e um 409, com 1 certificado no banco',
    `${statuses}, com ${count} certificado(s) no banco`,
    'Duas emissões simultâneas produziram mais de um certificado para o mesmo pedido.',
  );
};

const ac09: CheckFn = async (h) => {
  const f = new Flow(h);
  const created = await f.create('ac09-chave');
  await f.accept(created.body?.id);
  const certified = await f.certify(created.body?.id);
  await f.revoke(certified.body?.id);
  const audit = await f.call('ler trilha de auditoria', {
    method: 'GET',
    path: `/v1/data-requests/${created.body?.id}/audit-events`,
    route: '/v1/data-requests/{id}/audit-events',
    token: ACTORS.ana.apiKey,
  });
  const events: any[] = audit.body?.events ?? [];
  const types = events.map((e) => e.type).join(' > ');
  const expectedTypes = 'REQUEST_CREATED > REQUEST_ACCEPTED > CERTIFICATE_ISSUED > CERTIFICATE_REVOKED';
  const actorsOk = events.every(
    (e) =>
      (e.type === 'REQUEST_CREATED' && e.actorType === 'SUBJECT') ||
      (e.type === 'REQUEST_ACCEPTED' && e.actorType === 'COMPANY') ||
      (e.type === 'CERTIFICATE_ISSUED' && e.actorType === 'COMPANY') ||
      (e.type === 'CERTIFICATE_REVOKED' && e.actorType === 'SUBJECT'),
  );
  const logs = h.logs().join('\n').toLowerCase();
  const hasLogs = h.logs().length > 0;
  const leaks = [ACTORS.ana.name, ACTORS.ana.email].filter((v) => logs.includes(v.toLowerCase()));
  const pass = audit.status === 200 && types === expectedTypes && actorsOk && hasLogs && leaks.length === 0;
  return outcome(
    f,
    pass,
    `eventos ${expectedTypes}; nenhum log com nome ou e-mail da pessoa`,
    `eventos ${types || '(nenhum)'}; ${h.logs().length} linha(s) de log${leaks.length ? `, com vazamento de ${leaks.join(' e ')}` : ', sem dado pessoal'}`,
    leaks.length
      ? 'A aplicação escreveu nome ou e-mail da pessoa no log.'
      : 'A trilha de auditoria não tem um evento por transição, na ordem, com o ator certo.',
  );
};

export const checks: Record<string, CheckFn> = {
  'ac01-criar-solicitacao': ac01,
  'ac02-idempotencia': ac02,
  'ac03-aceite-destinataria': ac03,
  'ac04-certificado-exige-aceite': ac04,
  'ac05-emitir-certificado': ac05,
  'ac06-escopo-limitado': ac06,
  'ac07-revogacao': ac07,
  'ac08-emissao-unica': ac08,
  'ac09-auditoria-sem-pii': ac09,
};

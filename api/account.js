const crypto = require('crypto');

const SUPABASE_URL = (process.env.SUPABASE_URL || '').replace(/\/$/, '');
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const ACCOUNT_CODE_SALT = process.env.ACCOUNT_CODE_SALT;

const send = (res, status, body) => {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Access-Control-Allow-Origin', process.env.ALLOWED_ORIGIN || '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.end(JSON.stringify(body));
};

const readBody = (req) => new Promise((resolve, reject) => {
  let raw = '';
  req.on('data', (chunk) => { raw += chunk; if (raw.length > 1_500_000) reject(new Error('資料內容過大。')); });
  req.on('end', () => { try { resolve(JSON.parse(raw || '{}')); } catch { reject(new Error('請提供有效的 JSON。')); } });
  req.on('error', reject);
});

const ready = () => SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY && ACCOUNT_CODE_SALT;
const validCode = (value) => /^\d{4}$/.test(String(value || ''));
const codeHash = (code) => crypto.createHash('sha256').update(`${ACCOUNT_CODE_SALT}:${code}`).digest('hex');
const headers = { apikey: SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`, 'Content-Type': 'application/json' };
const tableUrl = `${SUPABASE_URL}/rest/v1/diet_accounts`;
const supabaseError = async (response, fallback) => {
  let detail = '';
  try { const body = await response.json(); detail = body.message || body.error || body.hint || ''; } catch { detail = ''; }
  return `${fallback}（Supabase HTTP ${response.status}${detail ? `：${detail.slice(0, 160)}` : ''}）`;
};

const queryAccount = async (code) => {
  const response = await fetch(`${tableUrl}?code_hash=eq.${codeHash(code)}&select=id,records,profile,insight`, { headers });
  if (!response.ok) throw new Error(await supabaseError(response, '雲端帳號查詢失敗'));
  const rows = await response.json();
  return rows[0] || null;
};

const createAccount = async () => {
  for (let attempt = 0; attempt < 12; attempt += 1) {
    const code = String(crypto.randomInt(0, 10000)).padStart(4, '0');
    const response = await fetch(tableUrl, { method: 'POST', headers: { ...headers, Prefer: 'return=minimal' }, body: JSON.stringify({ code_hash: codeHash(code), records: [], profile: null, insight: null }) });
    if (response.ok) return code;
    if (response.status !== 409) throw new Error(await supabaseError(response, '雲端帳號建立失敗'));
  }
  throw new Error('暫時無法產生新的個人代碼，請稍後再試。');
};

module.exports = async (req, res) => {
  if (req.method === 'OPTIONS') return send(res, 204, {});
  if (req.method !== 'POST') return send(res, 405, { error: 'Only POST is supported.' });
  if (!ready()) return send(res, 503, { error: '雲端帳號尚未設定 Supabase 環境變數。' });
  try {
    const body = await readBody(req);
    if (body.action === 'create') return send(res, 200, { code: await createAccount() });
    if (!validCode(body.code)) return send(res, 400, { error: '個人代碼必須是四位數字。' });
    const account = await queryAccount(body.code);
    if (!account) return send(res, 404, { error: '找不到這組個人代碼。' });
    if (body.action === 'login') return send(res, 200, { code: body.code, records: account.records || [], profile: account.profile || null, insight: account.insight || null });
    if (body.action === 'save') {
      const records = Array.isArray(body.records) ? body.records.slice(0, 5000) : [];
      const response = await fetch(`${tableUrl}?code_hash=eq.${codeHash(body.code)}`, { method: 'PATCH', headers: { ...headers, Prefer: 'return=minimal' }, body: JSON.stringify({ records, profile: body.profile || null, insight: body.insight || null, updated_at: new Date().toISOString() }) });
      if (!response.ok) throw new Error(await supabaseError(response, '雲端紀錄儲存失敗'));
      return send(res, 200, { ok: true });
    }
    return send(res, 400, { error: '不支援的帳號操作。' });
  } catch (error) {
    return send(res, 500, { error: error.message || '雲端帳號服務發生錯誤。' });
  }
};

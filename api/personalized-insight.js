const CGU_BASE_URL = (process.env.CGU_BASE_URL || 'https://air.cgu.edu.tw/cgullmapi/v1').replace(/\/$/, '');
const CGU_API_KEY = process.env.CGU_API_KEY;
const CGU_MODEL = process.env.CGU_VISION_MODEL || 'gpt-6.1-terra';

const send = (res, status, body) => {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Access-Control-Allow-Origin', process.env.ALLOWED_ORIGIN || '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.end(JSON.stringify(body));
};

const schema = {
  type: 'object',
  additionalProperties: false,
  properties: {
    summary: { type: 'string' },
    gaps: { type: 'array', items: { type: 'string' } },
    swaps: { type: 'array', items: { type: 'string' } },
    add_ons: { type: 'array', items: { type: 'string' } },
    next_step: { type: 'string' }
  },
  required: ['summary', 'gaps', 'swaps', 'add_ons', 'next_step']
};

module.exports = async (req, res) => {
  if (req.method === 'OPTIONS') return send(res, 204, {});
  if (req.method !== 'POST') return send(res, 405, { error: 'Only POST is supported.' });
  if (!CGU_API_KEY) return send(res, 503, { error: '後端尚未設定 CGU_API_KEY。' });
  try {
    const body = req.body || await new Promise((resolve, reject) => {
      let raw = ''; req.on('data', (chunk) => { raw += chunk; }); req.on('end', () => resolve(JSON.parse(raw || '{}'))); req.on('error', reject);
    });
    if (!Array.isArray(body.records) || body.records.length === 0) return send(res, 400, { error: '請先提供飲食紀錄。' });
    const openai = await fetch(`${CGU_BASE_URL}/responses`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${CGU_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: CGU_MODEL,
        temperature: 0.2,
        input: [{ role: 'user', content: [{ type: 'input_text', text: `你是台灣飲食紀錄分析助手。請依照使用者最近三天飲食和每日建議量，產出務實、具體、友善的繁體中文建議。請引用使用者常吃的品項做替換或加購，例如把常吃的便當、早餐店、麻辣鍋或手搖飲改成更容易執行的選擇。不要做醫療診斷，不要責備，不要捏造店家或精確營養數字。只回傳 JSON。\n資料：${JSON.stringify({targets: body.targets, records: body.records})}` }] }],
        text: { format: { type: 'json_schema', name: 'personalized_insight', strict: true, schema } }
      })
    });
    const result = await openai.json();
    if (!openai.ok) return send(res, 502, { error: result.error?.message || 'AI 分析失敗。' });
    const text = result.output_text || result.output?.flatMap((item) => item.content || []).find((item) => item.type === 'output_text')?.text;
    if (!text) return send(res, 502, { error: 'AI 沒有回傳分析結果。' });
    return send(res, 200, JSON.parse(text));
  } catch (error) {
    return send(res, 500, { error: error.message || '個人化分析服務發生錯誤。' });
  }
};

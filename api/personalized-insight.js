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
    reasons: { type: 'array', items: { type: 'string' } },
    gaps: { type: 'array', items: { type: 'string' } },
    swaps: { type: 'array', items: { type: 'string' } },
    add_ons: { type: 'array', items: { type: 'string' } },
    next_step: { type: 'string' }
  },
  required: ['summary', 'reasons', 'gaps', 'swaps', 'add_ons', 'next_step']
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
        reasoning: { effort: 'low' },
        temperature: 0.2,
        max_output_tokens: 650,
        input: [{ role: 'user', content: [{ type: 'input_text', text: `請根據最近三天飲食和每日建議量，寫一段有理由但容易閱讀的繁體中文建議。只能引用資料中真的出現過的品項，不要猜測使用者平常喜歡吃什麼。summary 一句話，reasons 最多 3 項，gaps 最多 2 項，swaps 最多 2 項，add_ons 最多 2 項，每項 40 字內，next_step 一句話。理由要指出是哪些紀錄或數值造成建議。不要醫療診斷、責備、店家名稱或虛構數字。\n資料：${JSON.stringify({targets: body.targets, records: body.records})}` }] }],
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

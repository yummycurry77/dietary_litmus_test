const fs = require('fs');
const path = require('path');

const send = (res, status, body) => {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Access-Control-Allow-Origin', process.env.ALLOWED_ORIGIN || '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.end(JSON.stringify(body));
};

const parseCsv = (text) => {
  const lines = text.split(/\r?\n/).filter(Boolean);
  const headers = lines.shift().split(',');
  return lines.map((line) => {
    const values = line.split(',');
    return Object.fromEntries(headers.map((header, index) => [header, (values[index] || '').trim()]));
  });
};

module.exports = async (req, res) => {
  if (req.method === 'OPTIONS') return send(res, 204, {});
  if (req.method !== 'POST') return send(res, 405, { error: 'Only POST is supported.' });
  try {
    const body = typeof req.body === 'object' ? req.body : JSON.parse(req.body || '{}');
    const itemName = typeof body.item_name === 'string' ? body.item_name.trim() : '';
    if (!itemName) return send(res, 400, { error: '請提供品名。' });
    const dbPath = path.join(process.cwd(), 'references', 'food_nutrition_db.csv');
    const rows = parseCsv(fs.readFileSync(dbPath, 'utf8').replace(/^\uFEFF/, ''));
    const normalized = itemName.toLowerCase();
    const exact = rows.find((row) => row.item_name.toLowerCase() === normalized);
    const partial = exact || rows.find((row) => row.item_name.toLowerCase().includes(normalized) || normalized.includes(row.item_name.toLowerCase()));
    if (!partial) return send(res, 200, { db_match_status: 'UNMATCHED', db_item_name: '', db_source: '', db_match_confidence: 0, candidates: [] });
    const confidence = exact ? 1 : 0.75;
    return send(res, 200, {
      db_match_status: exact ? 'MATCHED' : 'PARTIAL_MATCH',
      db_item_name: partial.item_name,
      db_source: partial.source,
      db_match_confidence: confidence,
      nutrition_reference: {
        unit_type: partial.unit_type,
        base_amount: Number(partial.base_amount),
        kcal: Number(partial.kcal),
        protein_g: Number(partial.protein_g),
        fat_g: Number(partial.fat_g),
        carbs_g: Number(partial.carbs_g),
        sugar_g: Number(partial.sugar_g)
      },
      note: exact
        ? (partial.source.includes('待官方來源核對') ? '找到完全匹配品項，但資料來源仍需官方資料核對。' : '已找到資料庫完全匹配品項。')
        : '找到可能相符品項，請確認品牌與份量。'
    });
  } catch (error) {
    return send(res, 500, { error: error.message || '資料庫比對失敗。' });
  }
};

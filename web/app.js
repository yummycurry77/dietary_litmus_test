const demoRecords = Array.from({length:30}, (_, index) => {
  const date = `2026-11-${String(index + 1).padStart(2, '0')}`;
  const scale = [0.72, 0.88, 1.02, 1.16, 0.82, 0.96, 1.08, 0.76, 0.91, 1.2][index % 10];
  const multiply = (meal) => Object.fromEntries(Object.entries(meal).map(([key, value]) => [key, ['kcal','protein_g','fat_g','carbs_g','sugar_g','fiber_g'].includes(key) ? Math.round(value * scale * 10) / 10 : value]));
  const breakfasts = [
    ['早餐吃到飽：炒蛋、培根、麵包與薯餅', 1280, 42, 55, 138, 18, 4, 0.5],
    ['火腿蛋吐司＋冰豆漿', 620, 24, 23, 72, 15, 2, 0.2],
    ['鮪魚蛋餅＋無糖紅茶', 470, 20, 16, 54, 5, 2, 0.2],
    ['飯糰＋茶葉蛋＋無糖豆漿', 430, 24, 12, 55, 4, 3, 0.3],
    ['燒餅夾蛋＋生菜沙拉', 540, 19, 22, 65, 6, 4, 1],
  ];
  const lunches = [
    ['便利商店雞胸餐盒＋茶葉蛋', 720, 48, 22, 76, 8, 7, 1.5],
    ['排骨飯便當', 880, 32, 34, 108, 7, 3, 0.5],
    ['牛肉麵加滷蛋', 760, 34, 24, 92, 7, 3, 0.5],
    ['自助餐：三菜一肉＋半碗飯', 680, 38, 20, 72, 6, 7, 2],
    ['麥當勞雙層牛肉堡＋玉米濃湯', 840, 36, 35, 94, 12, 3, 0.5],
  ];
  const dinners = [
    ['鼎王麻辣鍋：豆腐、鴨血、肉片與白飯', 1480, 58, 68, 128, 12, 5, 1],
    ['鹽酥雞＋滷味拼盤', 1180, 38, 48, 120, 8, 2, 0.3],
    ['雞腿便當加燙青菜', 920, 42, 32, 108, 8, 5, 1.2],
    ['日式豬排定食', 980, 39, 36, 112, 9, 3, 0.5],
    ['番茄肉醬義大利麵＋沙拉', 760, 28, 22, 105, 12, 5, 1],
  ];
  const make = (meal, meal_type) => { const [item_name,kcal,protein_g,fat_g,carbs_g,sugar_g,fiber_g,vegetable_servings] = meal; return multiply({date,meal_type,item_name,kcal,protein_g,fat_g,carbs_g,sugar_g,fiber_g,vegetable_servings}); };
  const rows = [make(breakfasts[index % breakfasts.length], '早餐'), make(lunches[(index + 1) % lunches.length], '午餐'), make(dinners[(index + 2) % dinners.length], '晚餐')];
  if (index % 6 === 4) rows.push(make(['香蕉一根＋無糖優格', 180, 7, 3, 34, 18, 4, 0], '點心'));
  if (index % 4 === 0) rows.push(make(['珍珠奶茶（半糖，中杯）', 280, 3, 5, 54, 32, 0, 0], '飲料'));
  else if (index % 3 === 0) rows.push(make(['冰水一壺（無糖）', 0, 0, 0, 0, 0, 0, 0], '飲料'));
  return rows;
}).flat();
const recordsKey = 'dietary-litmus-records';
let records = JSON.parse(localStorage.getItem(recordsKey) || '[]'); let period = 'week';
const profileKey = 'dietary-litmus-profile';
let profile = JSON.parse(localStorage.getItem(profileKey) || 'null');
let aiInsight = null;
let selectedFoodDate = null;
const $ = (selector) => document.querySelector(selector);
const sum = (rows, key) => rows.reduce((total, row) => total + Number(row[key] || 0), 0);
const escapeHtml = (value) => String(value ?? '').replace(/[&<>'"]/g, (character) => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', "'":'&#39;', '"':'&quot;' }[character]));
const todayISO = () => new Date().toISOString().slice(0, 10);
const saveRecords = () => localStorage.setItem(recordsKey, JSON.stringify(records));
const parseCSVLine = (line) => { const cells=[]; let cell=''; let quoted=false; for(let i=0;i<line.length;i+=1){ const ch=line[i]; if(ch==='"' && line[i+1]==='"'){cell+='"';i+=1;} else if(ch==='"'){quoted=!quoted;} else if(ch===','&&!quoted){cells.push(cell.trim());cell='';} else cell+=ch; } cells.push(cell.trim()); return cells; };
const foodGroupSummary = (rows, divisor) => { const text = rows.map(row => row.item_name || '').join(''); const has = (words) => words.some(word => text.includes(word)); const grain = sum(rows,'carbs_g') / 45 / divisor; const protein = sum(rows,'protein_g') / 7 / divisor; const dairy = rows.filter(row => /牛奶|豆漿|奶茶|拿鐵|優格|起司/.test(row.item_name || '')).length / divisor; const vegetables = (sum(rows,'vegetable_servings') + rows.filter(row => /青菜|蔬菜|沙拉|生菜|番茄|菇/.test(row.item_name || '')).length * 0.5) / divisor; const fruit = rows.filter(row => /水果|香蕉|蘋果|芭樂|橘子|葡萄|木瓜|果汁/.test(row.item_name || '')).length / divisor; const oils = sum(rows,'fat_g') / 10 / divisor; return [{name:'全穀雜糧類',value:grain,hint:'飯、麵、吐司、地瓜'},{name:'豆魚蛋肉類',value:protein,hint:'豆漿、蛋、肉、魚、豆腐'},{name:'乳品類',value:dairy,hint:'牛奶、優格、起司'},{name:'蔬菜類',value:vegetables,hint:'深色蔬菜、菇類、沙拉'},{name:'水果類',value:fruit,hint:'水果或無糖水果'},{name:'油脂與堅果種子類',value:oils,hint:'烹調油、堅果、芝麻'}].map(group => ({...group,status:group.value >= (group.name === '蔬菜類' ? 1 : 0.5) ? '有記錄' : group.value > 0 ? '可以補充' : '尚未記錄'})); };
const grouped = (rows = records) => Object.values(rows.reduce((acc, row) => { (acc[row.date] ||= []).push(row); return acc; }, {})).map(rows => ({ date:rows[0].date, kcal:sum(rows,'kcal'), protein_g:sum(rows,'protein_g'), fat_g:sum(rows,'fat_g'), carbs_g:sum(rows,'carbs_g'), sugar_g:sum(rows,'sugar_g') }));
const displayRows = () => { const dates = records.map(row => row.date).filter(Boolean).sort(); if (!dates.length) return []; const latest = new Date(`${dates.at(-1)}T00:00:00`); if (period === 'day') return records.filter(row => row.date === dates.at(-1)); if (period === 'month') return records.filter(row => row.date?.slice(0, 7) === dates.at(-1).slice(0, 7)); const start = new Date(latest); start.setDate(start.getDate() - 6); return records.filter(row => { const date = new Date(`${row.date}T00:00:00`); return date >= start && date <= latest; }); };
function render() {
  const rows = displayRows(); const days = grouped(rows); const kcal = sum(rows,'kcal'); const sugar = sum(rows,'sugar_g'); const protein = sum(rows,'protein_g'); const fat = sum(rows,'fat_g'); const carbs = sum(rows,'carbs_g'); const fiber = sum(rows,'fiber_g'); const vegetables = sum(rows,'vegetable_servings');
  const divisor = period === 'day' ? 1 : Math.max(days.length, 1); const avgKcal = kcal / divisor; const warning = sugar / divisor > 50;
  $('#periodTitle').textContent = period === 'day' ? '今日概況' : period === 'month' ? '本月概況' : '本週概況';
  $('#trendHeading').textContent = period === 'month' ? '每週飲食摘要' : '每日飲食檢查站';
  $('#trendExplanation').textContent = period === 'month' ? '本月改用每週平均和需要留意的天數，避免一次顯示太多卡片。' : '每張卡片是一天，進度條直接和你的每日建議量比較。';
  const targets = profile ? calculateTargets(profile) : null;
  $('#metricGrid').innerHTML = [['熱量',Math.round(avgKcal),`/ ${targets?.kcal || '—'} kcal／日`, '平均攝取'],['蛋白質',Math.round(protein/divisor),`/ ${targets?.protein || '—'} g／日`, '平均攝取'],['糖分',Math.round(sugar/divisor),`/ ${targets?.sugar || '—'} g／日`,warning?'超過建議上限':'每日上限內'],['有效紀錄',rows.length,'筆','已確認資料']].map((m,i)=>`<div class="metric ${i===2&&warning?'warn':''}"><span class="metric-label">${m[0]}</span><div class="metric-value">${m[1]}<small>${m[2]}</small></div><span class="metric-note">${m[3]}</span></div>`).join('');
  const kcalTarget = targets?.kcal || 2000; const sugarTarget = targets?.sugar || 50; const monthWeeks = Object.values(days.reduce((acc, day) => { const week = `第${Math.ceil(Number(day.date.slice(8)) / 7)}週`; (acc[week] ||= []).push(day); return acc; }, {}));
  if (period === 'month') {
    $('#trendChart').innerHTML = monthWeeks.map(week => { const weekKcal = sum(week, 'kcal'); const weekSugar = sum(week, 'sugar_g'); const avgWeekKcal = weekKcal / week.length; const avgWeekSugar = weekSugar / week.length; const overDays = week.filter(day => day.sugar_g > sugarTarget || day.kcal > kcalTarget * 1.1).length; const weekRows=rows.filter(row=>week.some(day=>day.date===row.date)); const mealList=weekRows.map(row=>`<li><span>${escapeHtml(row.date.slice(5))} · ${escapeHtml(row.item_name)}</span><b>${Math.round(Number(row.kcal)||0)} kcal</b></li>`).join(''); return `<details class="daily-card month-card"><summary><strong>${week[0].date.slice(5)}–${week.at(-1).date.slice(5)}</strong><span>${overDays ? `${overDays} 天需留意` : '整體穩定'}</span></summary><div class="month-total">${Math.round(avgWeekKcal)}<small> kcal／日平均</small></div><div class="month-detail"><span>平均糖分 <b>${Math.round(avgWeekSugar)}g</b></span><span>有紀錄 <b>${week.length} 天</b></span></div><div class="month-detail"><span>本週總熱量 <b>${Math.round(weekKcal)} kcal</b></span><span>本週總糖分 <b>${Math.round(weekSugar)}g</b></span></div><ul class="day-food-list">${mealList}</ul></details>`; }).join('') || '<p class="record-meta">目前沒有足夠資料可以顯示每週摘要。</p>';
  } else $('#trendChart').innerHTML = days.map(d=>{ const kcalPct=Math.round(d.kcal/kcalTarget*100); const sugarPct=Math.round(d.sugar_g/sugarTarget*100); const kcalClass=kcalPct>110?'over':kcalPct>90?'near':'ok'; const sugarClass=sugarPct>110?'over':sugarPct>90?'near':'ok'; const dayRows=rows.filter(row=>row.date===d.date); const mealList=dayRows.map(row=>`<li><span>${escapeHtml(row.meal_type)} · ${escapeHtml(row.item_name)}</span><b>${Math.round(Number(row.kcal)||0)} kcal</b></li>`).join(''); return `<details class="daily-card"><summary><strong>${d.date.slice(5)}</strong><span>${kcalPct>110||sugarPct>110?'需要留意':kcalPct<80?'偏少':'接近目標'}</span></summary><div class="daily-stat"><div class="daily-stat-row"><span>熱量</span><b>${Math.round(d.kcal)} <small>/ ${kcalTarget} kcal</small></b></div><div class="progress-track"><i class="${kcalClass}" style="width:${Math.min(kcalPct,100)}%"></i></div></div><div class="daily-stat"><div class="daily-stat-row"><span>糖分</span><b>${Math.round(d.sugar_g)} <small>/ ${sugarTarget} g</small></b></div><div class="progress-track"><i class="${sugarClass}" style="width:${Math.min(sugarPct,100)}%"></i></div></div><ul class="day-food-list">${mealList}</ul></details>`; }).join('') || '<p class="record-meta">目前沒有足夠資料可以顯示每日卡片。</p>';
  const foodDates = [...new Set(rows.map(row => row.date).filter(Boolean))].sort(); if (!selectedFoodDate || !foodDates.includes(selectedFoodDate)) selectedFoodDate = foodDates.at(-1) || null; $('#foodDatePicker').innerHTML = foodDates.map(date => `<button class="food-date-button ${date === selectedFoodDate ? 'active' : ''}" data-food-date="${date}">${date.slice(5)}</button>`).join('') || '<span class="record-meta">有紀錄後可以選日期。</span>'; document.querySelectorAll('.food-date-button').forEach(button => button.addEventListener('click',()=>{ selectedFoodDate=button.dataset.foodDate; render(); }));
  const selectedRows = rows.filter(row => row.date === selectedFoodDate); const selectedGroups = foodGroupSummary(selectedRows, 1); $('#sixGroupList').innerHTML = selectedGroups.map(group => `<div class="food-group-card"><div class="food-group-head"><strong>${group.name}</strong><span class="food-group-status ${group.status === '有記錄' ? 'good' : ''}">${group.status}</span></div><div class="food-group-value">${group.value.toFixed(1)}<small> 份估算</small></div><p>${group.hint}</p></div>`).join('') || '<p class="record-meta">選擇一天後會顯示六大類食物線索。</p>';
  const selectedKcal = sum(selectedRows,'kcal'); const selectedSugar = sum(selectedRows,'sugar_g'); const groupGaps = selectedGroups.filter(group => group.status === '尚未記錄').length; const kcalRatio = targets ? selectedKcal / targets.kcal : 1; let healthScore = 100; if (kcalRatio > 1.25) healthScore -= 20; else if (kcalRatio > 1.1) healthScore -= 10; else if (kcalRatio < 0.7) healthScore -= 10; if (targets && selectedSugar > targets.sugar * 1.3) healthScore -= 20; else if (targets && selectedSugar > targets.sugar) healthScore -= 10; healthScore -= Math.min(25, groupGaps * 5); if (new Set(selectedRows.map(row => row.item_name)).size < 3) healthScore -= 5; healthScore = Math.max(1, Math.min(100, healthScore)); const scoreLabel = healthScore >= 80 ? '今天整體很穩定' : healthScore >= 60 ? '今天有幾個地方可以調整' : '今天需要多留意份量與均衡'; $('#healthScore').innerHTML = selectedRows.length ? `<div class="score-number">${healthScore}<small>/100</small></div><div><strong>飲食均衡分數</strong><p>${selectedFoodDate}　${scoreLabel}</p><span>依熱量、糖分、食物類別記錄與品項多樣性估算。</span></div>` : '';
  $('#recordsList').innerHTML = rows.slice().sort((a,b)=>`${b.date}${b.meal_type}`.localeCompare(`${a.date}${a.meal_type}`)).map(r=>`<div class="record"><div><div class="record-name">${r.item_name}</div><div class="record-meta"><span class="record-date">${r.date}</span>${r.meal_type} · 糖分 ${r.sugar_g}g</div></div><div class="record-kcal">${r.kcal} kcal</div></div>`).join('') || '<p class="record-meta">目前沒有紀錄，請按「載入示範資料」或新增一筆飲食。</p>';
  const gapCards = ['<div class="insight neutral"><strong>準備好分析你的飲食</strong><p>按下「AI 分析近三天」後，才會根據你真的記錄過的品項找出缺口與替換方式。</p></div>'];
  if (aiInsight) {
    const list = (items) => items.map(item => `<li>${escapeHtml(item)}</li>`).join('');
    $('#insightList').innerHTML = `<div class="insight ai-insight"><strong>${escapeHtml(aiInsight.summary)}</strong><p>最近三天的原因</p><ul>${list(aiInsight.reasons || [])}</ul>${aiInsight.gaps.length ? `<p class="insight-subtitle">需要留意</p><ul>${list(aiInsight.gaps)}</ul>` : ''}${aiInsight.swaps.length ? `<p class="insight-subtitle">可以替換</p><ul>${list(aiInsight.swaps)}</ul>` : ''}${aiInsight.add_ons.length ? `<p class="insight-subtitle">可以加買</p><ul>${list(aiInsight.add_ons)}</ul>` : ''}<span class="insight-meta">下一步：${escapeHtml(aiInsight.next_step)}</span></div>`;
  } else $('#insightList').innerHTML = gapCards.join('');
}
function calculateTargets(data) {
  const bmr = 10*data.weight_kg + 6.25*data.height_cm - 5*data.age + (data.sex === 'male' ? 5 : -161);
  const maintenance = bmr * Number(data.activity || 1.2); const goalFactor = data.goal === 'lose' ? .85 : data.goal === 'gain' ? 1.1 : 1;
  const kcal = Math.round(maintenance * goalFactor); const proteinFactor = data.goal === 'gain' || data.goal === 'lose' ? 1.6 : 1.2; const protein = Math.round(data.weight_kg * proteinFactor); const fat = Math.round(kcal*.27/9); const sugar = Math.round(Math.min(50,kcal*.1/4));
  return { kcal, protein, fat, sugar };
}
function openProfile(fill = true) { const form = $('#profileForm'); if (fill && profile) Object.entries(profile).forEach(([key,value])=>{ if(form.elements[key]) form.elements[key].value=value; }); $('#profileDialog').showModal(); }
const demoProfile = { height_cm:175, weight_kg:92, age:35, sex:'male', activity:'1.2', goal:'maintain' };
$('#demoButton').addEventListener('click',()=>{ records=demoRecords.map(row=>({...row,source_type:'demo_case',user_confirmed:true})); profile={...demoProfile}; localStorage.setItem(profileKey,JSON.stringify(profile)); saveRecords(); $('#profileName').textContent=`${profile.height_cm}cm／${profile.weight_kg}kg`; period='month'; document.querySelectorAll('.period-tab').forEach(button=>button.classList.toggle('active',button.dataset.period==='month')); render(); });
$('#clearButton').addEventListener('click',()=>{ if(confirm('確定要刪除這個瀏覽器裡的所有飲食紀錄嗎？身體指數會保留。')) { records=[]; aiInsight=null; saveRecords(); render(); } });
$('#manualButton').addEventListener('click',()=>{ $('#manualForm').reset(); $('#manualForm input[name=date]').value=todayISO(); $('#manualDialog').showModal(); });
$('#manualClose').addEventListener('click',()=>$('#manualDialog').close());
$('#profileClose').addEventListener('click',()=>{ if (profile) $('#profileDialog').close(); });
$('#photoButton').addEventListener('click',()=>$('#photoInput').click());
$('#galleryButton').addEventListener('click',()=>$('#galleryInput').click());
$('#photoClose').addEventListener('click',()=>$('#photoDialog').close());
const prepareImage = (file) => new Promise((resolve,reject) => { const reader=new FileReader(); reader.onerror=()=>reject(new Error('image read failed')); reader.onload=()=>{ const image=new Image(); image.onerror=()=>reject(new Error('image decode failed')); image.onload=()=>{ const max=1600; const scale=Math.min(1,max/Math.max(image.naturalWidth,image.naturalHeight)); const canvas=document.createElement('canvas'); canvas.width=Math.max(1,Math.round(image.naturalWidth*scale)); canvas.height=Math.max(1,Math.round(image.naturalHeight*scale)); canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height); resolve(canvas.toDataURL('image/jpeg',.82)); }; image.src=reader.result; }; reader.readAsDataURL(file); });
const analyzePhoto = async (file) => { if(!file)return; const form=$('#photoForm'); form.reset(); form.elements.date.value=todayISO(); $('#photoPreview').src=URL.createObjectURL(file); $('#photoStatus').textContent='正在準備照片並送交 AI 分析；請稍候。'; $('#photoDialog').showModal(); try { const imageData=await prepareImage(file); const apiBase=window.DIETARY_API_BASE||'/api'; const response=await fetch(`${apiBase}/analyze-image`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({image_data:imageData,filename:file.name})}); if(!response.ok){const detail=await response.json().catch(()=>({})); throw new Error(detail.error||'AI API unavailable');} const result=await response.json(); Object.entries(result).forEach(([key,value])=>{if(form.elements[key]&&value!==null)form.elements[key].value=value;}); $('#photoStatus').textContent=`AI 分析完成，信心度 ${Math.round(Number(result.confidence||0)*100)}%。請確認內容後加入。`; form.dataset.confidence=String(result.confidence||0); } catch (error) { $('#photoStatus').textContent=`AI 分析目前無法完成（${error.message}）。你仍可手動修正欄位後加入；確認前請核對營養數字。`; form.dataset.confidence='0'; } };
$('#photoInput').addEventListener('change',(e)=>{ analyzePhoto(e.target.files[0]); });
$('#galleryInput').addEventListener('change',(e)=>{ analyzePhoto(e.target.files[0]); });
document.querySelectorAll('.period-tab').forEach(button=>button.addEventListener('click',()=>{ document.querySelectorAll('.period-tab').forEach(b=>b.classList.remove('active')); button.classList.add('active'); period=button.dataset.period; render(); }));
const numericRecord = (data, source_type, confidence=1) => ({...data, source_type, confidence, user_confirmed:true, kcal:Number(data.kcal||0), sugar_g:Number(data.sugar_g||0), protein_g:Number(data.protein_g||0), fat_g:Number(data.fat_g||0), carbs_g:Number(data.carbs_g||0), fiber_g:Number(data.fiber_g||0), vegetable_servings:Number(data.vegetable_servings||0)});
$('#manualForm').addEventListener('submit',(event)=>{ event.preventDefault(); const data=Object.fromEntries(new FormData(event.target)); records.push(numericRecord(data,'manual')); saveRecords(); $('#manualDialog').close(); render(); });
$('#photoForm').addEventListener('submit',(event)=>{ event.preventDefault(); const data=Object.fromEntries(new FormData(event.target)); records.push(numericRecord(data,'ai_image',Number(event.target.dataset.confidence||0))); saveRecords(); $('#photoDialog').close(); $('#photoInput').value=''; render(); });
$('#insightAiButton').addEventListener('click',async()=>{ const status=$('#insightAiStatus'); const dates=[...new Set(records.map(row=>row.date).filter(Boolean))].sort().slice(-3); const recent=records.filter(row=>dates.includes(row.date)).map(({date,meal_type,item_name,kcal,protein_g,fat_g,carbs_g,sugar_g,fiber_g,vegetable_servings})=>({date,meal_type,item_name,kcal,protein_g,fat_g,carbs_g,sugar_g,fiber_g,vegetable_servings})); if(!profile){status.textContent='請先完成身體指數設定，AI 才能比較你的每日建議量。';return;} if(recent.length===0){status.textContent='目前還沒有飲食紀錄，請先拍照或手動新增。';return;} status.textContent='正在分析最近三天飲食，請稍候。'; try { const response=await fetch('/api/personalized-insight',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({targets:calculateTargets(profile),records:recent})}); const result=await response.json(); if(!response.ok)throw new Error(result.error||'AI 分析失敗'); aiInsight=result; status.textContent='AI 已根據最近三天紀錄完成建議。'; render(); } catch(error) { status.textContent=`AI 分析目前無法完成（${error.message}）。`; } });
$('#profileButton').addEventListener('click',()=>openProfile());
$('#profileForm').addEventListener('submit',(event)=>{ event.preventDefault(); const data=Object.fromEntries(new FormData(event.target)); data.height_cm=Number(data.height_cm); data.weight_kg=Number(data.weight_kg); data.age=Number(data.age); profile=data; localStorage.setItem(profileKey,JSON.stringify(profile)); $('#profileDialog').close(); $('#profileName').textContent=`${profile.height_cm}cm／${profile.weight_kg}kg`; render(); });
$('#profileDialog').addEventListener('cancel',(event)=>{ if (!profile) event.preventDefault(); });
$('#profileForm .close-button').addEventListener('click',(event)=>{ if (!profile) event.preventDefault(); });
if (profile) { $('#profileName').textContent=`${profile.height_cm}cm／${profile.weight_kg}kg`; } else { setTimeout(()=>openProfile(false),250); }
render();

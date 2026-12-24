{
const $ = id => document.getElementById(id);
const put = (id, a, f) => { $(id).innerHTML = a.map(f).join(''); };
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const pct = (x, d = 1) => (x < 0 ? '−' : '') + Math.abs(x * 100).toFixed(d) + '%';
const num = (x, d = 2) => (x < 0 ? '−' : '') + Math.abs(x).toFixed(d);
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
// 表格資料：每列的欄位名稱供手機版顯示
const rows = (id, cols, a) => put(id, a, r => '<tr>' + r.map((c, i) => `<td data-l="${cols[i]}">${c}</td>`).join('') + '</tr>');
// 橫條：[名稱, 數值, 顯示文字, 顏色]
const bars = (id, a, max) => { const m = max || Math.max(...a.map(r => Math.abs(r[1]))); put(id, a, r => `<div class="hb"><span>${r[0]}</span><span><i style="width:${Math.max(1, Math.abs(r[1]) / m * 100)}%;background:var(--${r[3]})"></i></span><b>${r[2]}</b></div>`); };

/* ---------- 頁面切換 ---------- */
const VIEWS = [['home', '首頁', 'red'], ['roles', '在做什麼', 'red'], ['path', '學習路線', 'blue'], ['concepts', '核心觀念', 'ink'], ['traps', '陷阱博物館', 'amber'], ['cases', '真實案例', 'red'], ['library', '論文與資料', 'green'], ['projects', '台股專案', 'blue'], ['career', '作品集與面試', 'ink']];
put('nav', VIEWS, v => `<a href="#${v[0]}" style="--c:var(--${v[2]})">${v[1]}</a>`);
let target = null;
const route = () => {
  const h = location.hash.slice(1), v = VIEWS.some(x => x[0] === h) ? h : 'home';
  for (const [k] of VIEWS) $('v-' + k).hidden = k !== v;
  for (const a of $('nav').children) { if (a.hash === '#' + v) { a.setAttribute('aria-current', 'page'); $('nav').scrollLeft = a.offsetLeft - 60; } else a.removeAttribute('aria-current'); }
  if (target) $(target)?.scrollIntoView(); else scrollTo(0, 0);
  target = null;
};
addEventListener('hashchange', route);

/* ---------- 科目 ---------- */
// [id, 名稱, 時數, 為什麼, 學到哪裡, 教材]
const OCW = 'https://ocw.mit.edu/courses/18-s096-topics-in-mathematics-with-applications-in-finance-fall-2013/pages/syllabus', NEW = 'https://ocw.mit.edu/courses/18-642-topics-in-mathematics-with-applications-in-finance-fall-2024/pages/syllabus';
const STAGES = [
  { t: '階段 0　基礎', c: 'blue', m: '第 1–4 個月', goal: '用 pandas 下載台股日線，算出年化報酬、波動度和最大回撤，並畫出報酬分佈。', s: [
    ['calc', '微積分', 135, '找最佳權重、理解機率密度，都建立在微分和積分上。', '偏微分、鏈鎖律、泰勒展開、多重積分、拉格朗日乘數。', 'MIT OCW 18.01 與 18.02'],
    ['la', '線性代數', 90, '投資組合、共變異數矩陣和迴歸，寫出來都是矩陣。', '矩陣運算、特徵值分解、正定矩陣、最小平方法的幾何意義。', 'MIT OCW 18.06（Gilbert Strang）'],
    ['py', 'Python', 60, '業界研究的主要語言。', '函式、串列與字典、讀寫檔案、看懂錯誤訊息、使用 Git。', 'Python 官方教學'],
    ['pd', 'pandas', 90, '研究時間多半花在整理資料。', '熟練 groupby、rolling、merge_asof，不用迴圈處理多檔股票。', 'pandas 官方文件；直接做專案一']] },
  { t: '階段 1　統計與金融', c: 'red', m: '第 5–9 個月', goal: '自己跑 CAPM 和 Fama-French 三因子迴歸，並正確解讀 alpha 的 t 值。', s: [
    ['prob', '機率', 100, '報酬是隨機的，面試也最常考這一科。', '條件機率、貝氏定理、期望值與變異數、中央極限定理、厚尾分佈。', 'MIT OCW 18.05'],
    ['stat', '統計計量', 205, '判斷訊號是真的還是運氣。這是投資報酬最高的一科。', 'OLS、Newey-West 標準誤、Fama-MacBeth、ARMA 與 GARCH、共整合、多重檢定；會用 statsmodels。', `<a href="${OCW}">MIT 18.S096</a> 的迴歸與時間序列講次`],
    ['port', '投資組合', 40, '訊號要變成權重才能交易。', '均值變異數、效率前緣、共變異數的估計誤差與收縮、風險平價。', 'Markowitz（1952）；MIT 18.S096'],
    ['factor', '因子模型', 80, '分辨你賺的是真本事，還是大盤和已知風險給的。', 'CAPM、三因子、動量四因子、五因子，並用 French 資料庫重現一次。', '<a href="https://mba.tuck.dartmouth.edu/pages/faculty/ken.french/data_library.html">Kenneth French 資料庫</a>；專案二']] },
  { t: '階段 2　研究方法', c: 'amber', m: '第 10–15 個月', goal: '完成一個含交易成本和樣本外檢驗的因子策略，並算出 Deflated Sharpe Ratio。', s: [
    ['bt', '回測方法', 80, '這是你的實驗室，先確定它沒有漏洞。', '先用 pandas 自己寫一個，再學 walk-forward 和現成框架。', '專案三；QuantConnect（LEAN）'],
    ['tc', '交易成本', 40, '決定策略是紙上富貴，還是真的能賺。', '委託簿、買賣價差、市場衝擊、換手率與策略容量。', 'Budish、Cramton 與 Shim（2015）'],
    ['of', '過度擬合', 60, '多數漂亮回測失敗的原因。', '多重檢定修正、purged 交叉驗證、Deflated Sharpe Ratio。', '<a href="#traps">陷阱博物館</a>；專案五'],
    ['risk', '風險管理', 40, '先活下來，才等得到策略發揮。', 'VaR、Expected Shortfall、壓力測試、槓桿、流動性與擁擠風險。', 'MIT 18.S096 的 VaR 講次'],
    ['sql', 'SQL', 40, '公司的資料放在資料庫裡。', 'join、window function，以及避免偷看未來的時間條件查詢。', '任一線上練習平台'],
    ['opt', '最佳化', 60, '在限制條件下決定權重。', '凸最佳化、二次規劃，會用 cvxpy。', 'Boyd 與 Vandenberghe《Convex Optimization》']] },
  { t: '分流　賣方定價線', c: 'green', m: '第 16 個月起', goal: '從頭寫一個選擇權定價模型，和市場價格比較，並解釋差異。', s: [
    ['sde', '隨機微積分', 200, '衍生品定價的語言。走買方路線約 80 小時即可。', '布朗運動、伊藤引理、測度變換、Girsanov 定理。', 'Shreve《Stochastic Calculus for Finance》I、II'],
    ['deriv', '衍生品定價', 100, '選擇權造市和結構型商品都靠它。', '無套利、二項樹、Black-Scholes、希臘字母、波動度曲面。', 'Hull《Options, Futures, and Other Derivatives》']] },
  { t: '分流　買方研究線', c: 'red', m: '第 16 個月起', goal: '完成一份可公開的研究報告，並說明機器學習模型是否真的贏過線性迴歸。', s: [
    ['ml', '機器學習', 100, '捕捉變數之間的非線性關係。', '正則化、樹模型、時間序列交叉驗證；會用 scikit-learn。', 'López de Prado《Advances in Financial Machine Learning》'],
    ['alt', '另類資料', 40, '新聞、供應鏈等資料可能比較少人用過。', '時間戳對齊、涵蓋率偏誤、授權條款。', '從公開資訊觀測站的重大訊息練起']] },
  { t: '分流　高頻交易線', c: 'blue', m: '第 16 個月起', goal: '在 GitHub 發表一個委託簿撮合或模擬器，附上延遲測試。', s: [
    ['cpp', 'C++', 300, '低延遲系統的主要語言。', '記憶體管理、多執行緒、網路程式。', 'Meyers《Effective Modern C++》'],
    ['micro', '市場微結構', 60, '高頻策略的獲利來源和風險都在這裡。', '逆選擇、造市模型、排隊位置、延遲競爭。', "Harris《Trading and Exchanges》"]] }];
let done = new Set(store.get('qr-done') || []);
$('subs').innerHTML = STAGES.map(g => `<div class="stage ${g.c}"><h2 style="margin:0">${g.t}</h2><span>${g.m}</span></div><p style="margin:16px 0"><b>里程碑：</b>${g.goal}</p>` + g.s.map(s => `<div class="sub" id="s-${s[0]}"><div><h3>${s[1]}</h3><label class="ck"><input type="checkbox" id="d-${s[0]}" ${done.has(s[0]) ? 'checked' : ''}>已經會了</label></div><dl><dt>為什麼</dt><dd>${s[3]}</dd><dt>學到哪裡</dt><dd>${s[4]}</dd><dt>教材</dt><dd>${s[5]}</dd></dl><div><span class="hr">${s[2]}</span> 小時<div class="bar ${g.c}" style="width:${s[2] / 3}%"></div></div></div>`).join('')).join('');
const plan = () => {
  const w = +$('hpw').value; $('hpwv').textContent = w;
  const left = STAGES.slice(0, 3).map(g => g.s.reduce((a, s) => a + (done.has(s[0]) ? 0 : s[2]), 0)), mo = h => h / w / 4.345, tot = left.reduce((a, b) => a + b, 0);
  $('plan').innerHTML = `<div class="read"><div><b>${mo(tot).toFixed(0)} 個月</b>走完三個階段，共 ${tot.toLocaleString()} 小時</div></div><div id="planb"></div>`;
  bars('planb', STAGES.slice(0, 3).map((g, i) => [g.t.split('　')[1], left[i], mo(left[i]).toFixed(1) + ' 個月', g.c]), Math.max(...left, 1));
};
$('hpw').addEventListener('input', plan);
$('subs').addEventListener('change', e => { const k = e.target.id.slice(2); e.target.checked ? done.add(k) : done.delete(k); store.set('qr-done', [...done]); plan(); map(); });

/* ---------- 路線圖 ---------- */
function map() {
  const el = $('map'), W = el.clientWidth; if (!W) return;
  const L = 34, R = W - 44, X = [0, 1, 2, 3].map(i => L + (R - L) * i / 3), G = 112, T = 40, B = 88, fs = W < 420 ? 14.5 : 17, k = 22;
  const y = [T, T + G, T + 2 * G], b = [0, 1, 2].map(i => T + 3 * G + 6 + i * B), H = b[2] + 48;
  const line = (d, c) => `<path d="${d}" fill="none" stroke="var(--${c})" stroke-width="14" stroke-linejoin="round" stroke-linecap="round"/>`;
  const out = W - 14, inn = 12;
  let s = '';
  // 分流線先畫，外圈的線走到最下面
  [['green', 0], ['red', 1], ['blue', 2]].forEach(([c, i]) => { const vx = X[3] + (i - 1) * 16; s += line(`M${X[3]} ${y[2]}L${vx} ${y[2] + 18}V${b[i] - k}L${vx - k} ${b[i]}H${X[0]}`, c); });
  s += line(`M${X[0]} ${y[0]}H${out - k}L${out} ${y[0] + k}V${y[1] - k}L${out - k} ${y[1]}H${X[3]}`, 'blue');
  s += line(`M${X[3]} ${y[1]}H${inn + k}L${inn} ${y[1] + k}V${y[2] - k}L${inn + k} ${y[2]}H${X[0]}`, 'red');
  s += line(`M${X[0]} ${y[2]}H${X[3]}`, 'amber');
  const head = (yy, a, m) => `<text x="${L - 8}" y="${yy - 18}" font-size="${fs}" font-weight="900">${a}<tspan dx="8" font-weight="400" font-size="14" style="fill:var(--mute)">${m}</tspan></text>`;
  const stop = (x, yy, u, col) => { const f = done.has(u[0]); return `<a href="#path" data-s="s-${u[0]}"><rect x="${x - 40}" y="${yy - 14}" width="80" height="52" fill="transparent"/><circle cx="${x}" cy="${yy}" r="10" stroke="var(--ink)" stroke-width="4" style="fill:var(--${f ? 'ink' : 'bg'})"/><text x="${x}" y="${u[0] === 'risk' ? yy - 20 : yy + 32}" text-anchor="${['start', 'middle', 'middle', 'end'][col]}" dx="${[-14, 0, 0, 14][col]}" font-size="${fs}">${u[1]}</text></a>`; };
  STAGES.slice(0, 3).forEach((g, i) => { s += head(y[i], g.t.split('　')[1], g.m); g.s.slice(0, 4).forEach((u, j) => { const c = i === 1 ? 3 - j : j; s += stop(X[c], y[i], u, c); }); });
  STAGES.slice(3).forEach((g, i) => { s += head(b[i], g.t.split('　')[1], ''); g.s.forEach((u, j) => { s += stop(X[2 - j], b[i], u, 2 - j); }); s += `<rect x="${X[0] - 9}" y="${b[i] - 13}" width="18" height="26" style="fill:var(--ink)"/><text x="${X[0] - 14}" y="${b[i] + 32}" font-size="${fs}">${['定價模型', '研究報告', '開源專案'][i]}</text>`; });
  el.setAttribute('viewBox', `0 0 ${W} ${H}`); el.style.height = H + 'px'; el.innerHTML = s;
}
$('map').addEventListener('click', e => { const a = e.target.closest('a'); if (a) target = a.dataset.s; });

/* ---------- 工作內容 ---------- */
put('steps', [['假設', '先寫出道理：投資人對營收成長反應太慢，所以營收大增的公司，股價可能還會繼續漲。'], ['資料', '下載月營收和股價，還原除權息，並記下每筆營收實際公告的日子。'], ['建模', '從最簡單的做起：每個月按營收年增率排序，買前 20%。'], ['回測', '扣掉手續費和證交稅，和同一份名單的等權組合比較，再看沒用過的那段資料。'], ['上線', '先模擬交易，再用小額資金。比較實際成交價和回測假設差多少。'], ['監控', '事先寫好停損規則：回撤多少要減碼，訊號弱到什麼程度就下架。']], s => `<li><h3>${s[0]}</h3><p style="margin:4px 0 0">${s[1]}</p></li>`);
rows('roles', ['角色', '每天做的事', '能力', '交出什麼'], [['<b>量化研究員</b>', '提出假設、找訊號、建模和回測', '統計、Python、金融直覺', '交易訊號、研究報告'], ['<b>量化交易員</b>', '管理實際部位、執行與報價', '機率、快速判斷、風險意識', '損益與執行品質'], ['<b>量化開發者</b>', '建資料管線、回測引擎、交易系統', 'C++ 或 Python、系統設計', '穩定運作的系統'], ['<b>風險量化</b>', '驗證模型、壓力測試、計算資本', '統計、衍生品、法規', '風險報告、驗證文件']]);

/* ---------- 觀念 ---------- */
const TERMS = [['報酬率', '這段時間賺或賠了百分之幾？', '今日價 ÷ 昨日價 − 1', '100 元漲到 103 元是 3%。先賠 50% 要再賺 100% 才回本。'], ['波動度', '報酬上下跳動得多厲害？', '日報酬標準差 × √252', '每天標準差 1%，一年約 15.9%。'], ['Sharpe ratio', '每承受一單位波動，換到多少超額報酬？', '（報酬 − 無風險利率）÷ 波動度', '年賺 8%、無風險 1%、波動 14%，Sharpe 是 0.5。回測超過 3 時，先懷疑有錯。'], ['最大回撤', '從最高點到最低點，最慘跌多少？', '最低淨值 ÷ 先前高點 − 1', '從 120 萬跌到 90 萬，回撤是 25%。'], ['Beta', '大盤動 1%，它跟著動多少？', '共變異數（股票, 大盤）÷ 大盤變異數', 'Beta 1.2 代表大盤漲 1% 時，它平均漲 1.2%。'], ['Alpha', '扣掉大盤和已知因子後，還剩多少報酬？', '迴歸的截距項', '大盤漲 10%、beta 為 1、你賺 12%，alpha 約 2%。還要看 t 值。'], ['因子', '哪個共同特徵能解釋一群股票的漲跌？', '依特徵排序後，高分組減低分組的報酬', '常見的有規模、價值、動量、獲利能力和投資。'], ['t 值', '結果離「純屬運氣」有多遠？', '估計值 ÷ 標準誤', '月均報酬 0.5%、標準誤 0.2%，t 值是 2.5。'], ['p 值', '如果其實沒效果，看到這麼極端結果的機率多大？', '由 t 值換算', '0.05 不代表策略有 95% 的機率是真的。'], ['多重檢定', '測了很多次，要怎麼修正門檻？', 'Bonferroni：0.05 ÷ 測試次數', '測 20 個無效策略，至少一個 p 值小於 0.05 的機率是 64%。'], ['樣本外', '在沒看過的資料上還有效嗎？', '挑參數和驗證用不同時段', '看過結果又回頭改參數，那段就不再是樣本外。'], ['Walk-forward', '如果每年都只用當時的資料重新決定，結果如何？', '滾動：過去三年挑參數，套用下一年', '最接近真實使用情況的回測方式。'], ['前視偏誤', '回測有沒有用到當時還不知道的資訊？', '資料可得日 ≤ 交易日', '用 12 月 31 日的財報在 1 月 1 日交易，就是偷看。'], ['存活者偏誤', '名單裡是不是只剩下成功的公司？', '使用包含下市股票的資料', '拿今天的 0050 成分股回測十年，結果會偏高。'], ['多空組合', '能不能不靠大盤漲跌賺錢？', '買進高分組，同時放空低分組', '台股放空有借券和平盤下限制，回測要反映。'], ['換手率', '多久換一次部位？', '期間買賣金額 ÷ 資產', '換手率越高，成本吃掉的報酬越多。'], ['滑價', '實際成交價比預期差多少？', '成交價 − 決策時價格', '小型股和大單特別嚴重。'], ['共整合', '兩檔股票的價差會不會回到平均？', '價差通過定態檢定', '這是配對交易的基礎，和「相關係數高」不同。'], ['VaR', '在正常情況下，最多賠多少？', '損失分佈的 95% 或 99% 分位數', '它不告訴你超過之後會賠多少，那要看 Expected Shortfall。'], ['Deflated Sharpe', '考慮我試過這麼多次，這個 Sharpe 還可信嗎？', '用嘗試次數、偏態、峰態調整後的機率', '<a href="https://papers.ssrn.com/abstract=2460551">Bailey 與 López de Prado 的原始論文</a>；專案五有程式。']];
const terms = () => { const q = $('q').value.trim().toLowerCase(), a = TERMS.filter(t => t.join(' ').toLowerCase().includes(q)); $('terms').innerHTML = a.map(t => `<div class="two" style="gap:4px 40px"><div><h3>${t[0]}</h3><p style="margin:4px 0 0">${t[1]}</p></div><div><div class="formula">${t[2]}</div><p style="margin:4px 0 0">${t[3]}</p></div></div>`).join('') || '<p>找不到這個詞。試試比較短的關鍵字。</p>'; };
$('q').addEventListener('input', terms); terms();
const years = () => { const s = +$('sr').value; $('srv').textContent = s.toFixed(1); const f = t => { const y = (t / s) ** 2; return y < 1 ? (y * 12).toFixed(0) + ' 個月' : y.toFixed(y < 10 ? 1 : 0) + ' 年'; }; $('srout').innerHTML = `<div><b>${f(2)}</b>達到 t = 2（傳統門檻）</div><div style="color:var(--rtx)"><b>${f(3)}</b>達到 t = 3（新因子門檻）</div>`; };
$('sr').addEventListener('input', years); years();

/* ---------- 模擬 ---------- */
const rng = seed => { let a = seed; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const gauss = r => () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
const sharpe = a => { const m = a.reduce((x, y) => x + y, 0) / a.length; return m / Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / (a.length - 1)) * Math.sqrt(252); };
const cum = a => { let s = 0; return [0, ...a.map(x => s += x)]; };
// 折線圖。S: [{d, c, w, o, t}]，t 為線尾標籤
function chart(id, S, split) {
  const el = $(id), W = el.clientWidth; if (!W) return;
  const H = +el.getAttribute('height'), pr = 92, pl = 46, n = S[0].d.length, all = S.flatMap(s => s.d), lo = Math.min(...all), hi = Math.max(...all), X = i => pl + (W - pl - pr) * i / (n - 1), Y = v => H - 24 - (H - 50) * (v - lo) / (hi - lo);
  const raw = (hi - lo) / 4, p = 10 ** Math.floor(Math.log10(raw)), st = [1, 2, 5, 10].map(k => k * p).find(k => k >= raw);
  let s = ''; for (let v = Math.ceil(lo / st) * st; v <= hi; v += st) s += `<line x1="${pl}" x2="${W - pr}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--rule)"/><text x="${pl - 6}" y="${Y(v) + 5}" text-anchor="end" font-size="13">${pct(v, 0)}</text>`;
  if (split) s += `<rect x="${X(split)}" y="12" width="${X(n - 1) - X(split)}" height="${H - 36}" style="fill:var(--ink)" opacity=".07"/><text x="${X(split) - 8}" y="10" text-anchor="end" font-size="14">挑選期</text><text x="${X(split) + 8}" y="10" font-size="14">之後兩年</text>`;
  const step = Math.max(1, Math.floor(n / 500));
  for (const q of S) s += `<path fill="none" stroke="var(--${q.c})" stroke-width="${q.w}" opacity="${q.o || 1}" stroke-linejoin="round" d="${q.d.map((v, i) => i % step && i < n - 1 ? '' : (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(v).toFixed(1)).join('')}"/>`;
  const L = S.filter(q => q.t).map(q => ({ t: q.t, y: Y(q.d[n - 1]) })).sort((a, b) => a.y - b.y); L.forEach((q, i) => { if (i && q.y - L[i - 1].y < 20) q.y = L[i - 1].y + 20; s += `<text x="${W - pr + 8}" y="${q.y + 5}" font-size="14" font-weight="700">${q.t}</text>`; });
  el.setAttribute('viewBox', `0 0 ${W} ${H}`); el.innerHTML = s;
}
const D = 504; let s1 = 7, pool;
const mkpool = () => { const g = gauss(rng(s1)); pool = Array.from({ length: 500 }, () => { const a = Array.from({ length: 2 * D }, () => g() * .01); return { a, i: sharpe(a.slice(0, D)) }; }); };
const over = () => {
  const n = +$('n').value; $('nv').textContent = n;
  const b = pool.slice(0, n).reduce((x, y) => y.i > x.i ? y : x), o = sharpe(b.a.slice(D));
  $('ofout').innerHTML = `<div><b>${num(b.i)}</b>挑選期的 Sharpe</div><div style="color:var(--rtx)"><b>${num(o)}</b>之後兩年的 Sharpe</div>`;
  chart('of', [...pool.slice(0, Math.min(n, 40)).filter(x => x !== b).map(x => ({ d: cum(x.a), c: 'mute', w: 1, o: .28 })), { d: cum(b.a), c: 'red', w: 4, t: '被挑中的' }], D);
};
$('n').addEventListener('input', over); $('again1').addEventListener('click', () => { s1++; mkpool(); over(); }); mkpool();
let s2 = 3;
const look = () => {
  const g = gauss(rng(s2 * 101)), r = Array.from({ length: 1020 }, () => g() * .012), p = cum(r), A = [], B = [];
  for (let i = 20; i < r.length; i++) { const on = j => p[j] > p.slice(j - 19, j + 1).reduce((a, b) => a + b, 0) / 20; A.push(on(i + 1) ? r[i] : 0); B.push(i > 20 && on(i) ? r[i] : 0); }
  chart('la', [{ d: cum(B), c: 'btx', w: 3, t: '隔天才賺' }, { d: cum(A), c: 'red', w: 4, t: '偷看今天' }]);
};
$('again2').addEventListener('click', () => { s2++; look(); });
let s3 = 1;
const surv = () => {
  const g = gauss(rng(s3 * 977)), w = Array.from({ length: 300 }, () => { let x = 0; for (let m = 0; m < 120; m++) { x += -.001 + g() * .1; if (x < Math.log(.2)) return [Math.exp(x), 0]; } return [Math.exp(x), 1]; });
  const avg = a => a.reduce((x, y) => x + y[0], 0) / a.length, live = w.filter(x => x[1]), all = avg(w), l = avg(live);
  bars('sv', [['只算活著的 ' + live.length + ' 檔', l - 1, pct(l - 1, 0), 'red'], ['全部 300 檔', all - 1, pct(all - 1, 0), 'blue']]);
  $('sv').innerHTML += `<small>十年平均總報酬。有 ${300 - live.length} 檔中途下市。</small>`;
};
$('again3').addEventListener('click', () => { s3++; surv(); }); surv();
const cost = () => {
  const n = +$('trips').value, d = +$('disc').value, tax = +$('kind').value, f = .1425 * 2 * d / 10;
  $('tripsv').textContent = n; $('discv').textContent = d === 10 ? '無折扣' : d + ' 折';
  $('costout').innerHTML = `<div style="color:var(--rtx)"><b>${(n * (f + tax)).toFixed(1)}%</b>每年要先賺回來的成本</div><div><b>${(f + tax).toFixed(3)}%</b>每次來回</div>`;
  bars('costbar', [['證交稅', tax * n, (tax * n).toFixed(1) + '%', 'red'], ['手續費', f * n, (f * n).toFixed(1) + '%', 'blue']]);
};
for (const k of ['trips', 'disc', 'kind']) $(k).addEventListener('input', cost); cost();
bars('mp', [['原始樣本', 100, '100', 'blue'], ['樣本外', 74, '74', 'amber'], ['發表後', 42, '42', 'red']]);
bars('sb', [['上市前回測', 3, '約 3%', 'blue'], ['上市後', -1, '約 −1%', 'red']]);
const saved = store.get('qr-chk') || [];
put('chk', ['有沒有說得通的經濟理由？', '每筆資料在交易當下都已經公開了嗎？', '名單包含後來下市的股票嗎？', '股價還原除權息了嗎？', '扣掉手續費、稅和滑價了嗎？', '一共試過幾個版本？有沒有記錄？', '有一段從頭到尾沒看過的資料嗎？', '參數稍微改一點，結果還成立嗎？', '獲利是不是集中在少數幾天或幾檔？', '停牌、漲跌停時真的買賣得到嗎？'], (t, i) => `<label class="ck"><input type="checkbox" id="k${i}" ${saved.includes(i) ? 'checked' : ''}>${t}</label>`);
$('chk').style.gap = '4px 40px';
$('chk').addEventListener('change', () => store.set('qr-chk', [...$('chk').querySelectorAll('input')].flatMap((e, i) => e.checked ? [i] : [])));

/* ---------- 案例 ---------- */
bars('mom', [['放空的輸家', 163, '+163%', 'red'], ['整體市場', 26, '+26%', 'mute'], ['買進的贏家', 8, '+8%', 'blue']]);
bars('ltcm', [['1994 年', 20, '+20%', 'blue'], ['1995 年', 43, '+43%', 'blue'], ['1996 年', 41, '+41%', 'blue'], ['1997 年', 17, '+17%', 'blue'], ['1998 年 8 月', -44, '−44%', 'red']]);
put('cases', [
  ['blue', '文藝復興的 Medallion 基金', '據 Zuckerman 的書整理，1988 到 2018 年費前年報酬平均約 66%，費後約 39%。它只開放給內部人，並長期限制規模。', '高報酬策略通常容量很小。這些數字是外部重建，不是官方公布。', 'https://www.institutionalinvestor.com/article/2bswymr8cih3jeaslxc00/portfolio/famed-medallion-fund-stretches-explanation-to-the-limit-professor-claims', 'Institutional Investor'],
  ['red', '2007 年 8 月的量化地震', '8 月 6 日那一週，多家股票多空量化基金同時大虧。研究推測，是有人被迫快速出清類似部位，連帶打到其他人。', '你的風險也來自持有相同部位的人。擁擠度要列入監控。', 'https://www.nber.org/papers/w14465', 'Khandani 與 Lo'],
  ['blue', '配對交易的黃金年代', '找兩檔走勢相近的股票，價差拉開時賭它縮回。1962 到 2002 年美股的最佳配對組合，年化超額報酬最高約 11%。', '簡單規則也能有效，前提是有清楚的經濟理由。', 'https://econpapers.repec.org/RePEc:oup:rfinst:v:19:y:2006:i:3:p:797-827', 'Gatev、Goetzmann 與 Rouwenhorst，2006'],
  ['red', '配對交易後來怎麼了', '計入手續費、市場衝擊和放空成本後，1963 到 2009 年較佳配對每月只剩約 0.3%，而且 2002 年之後大致無利可圖。', '公開的策略會衰退。看長期平均時，一定要分段看近年表現。', 'https://strathprints.strath.ac.uk/41722/', 'Do 與 Faff，2012'],
  ['blue', '機器學習選股', '用近 3 萬檔美股、1957 到 2016 年的資料比較多種模型。神經網路多空組合的樣本外 Sharpe，市值加權為 1.35，傳統迴歸為 0.61。', '增益來自變數間的非線性關係。改用等權重會升到 2.45，顯示小型股貢獻很大，實際成本要另外檢查。', 'https://www.nber.org/papers/w25398', 'Gu、Kelly 與 Xiu，2020'],
  ['red', '因子投資的寒冬', '2018 到 2020 年，價值等因子長期落後，AQR 經歷創立以來最艱難的時期，資金大量流出。2021 年頭三個月，它的 Absolute Return 策略又漲了 21.6%。', '有根據的策略也可能連輸三年。上線前先決定，你和投資人能忍受多久。', 'https://www.institutionalinvestor.com/article/b1rlvd4dqdwzm4/after-its-toughest-period-ever-aqr-is-making-a-big-comeback', 'Institutional Investor']],
  c => `<article class="case" style="--k:var(--${c[0]})"><h3>${c[1]}</h3><p>${c[2]}</p><p><b>教訓：</b>${c[3]}</p><small><a href="${c[4]}">${c[5]}</a></small></article>`);
put('tw', [
  ['動量在台股不太靈', '多數研究認為台股沒有明顯的動量效應。有學者歸因於台股空頭較頻繁；另有研究發現，只挑「持續」的贏家和輸家時，效果會出現。國外有效的因子，不能直接搬來用。', '<a href="https://ideas.repec.org/a/eee/jebusi/v61y2009i2p140-152.html">Du 等人，2009</a>、<a href="https://ideas.repec.org/a/eee/pacfin/v78y2023ics0927538x23000094.html">Chen 等人，2023</a>'],
  ['當沖贏家極少，但真的存在', '1992 到 2006 年，前一年排名前 500 的當沖客，隔年扣費後每日仍有約 0.38% 的超額報酬。排名最後的則每日約虧 0.29%。', '<a href="https://ideas.repec.org/a/eee/finmar/v18y2014icp1-24.html">Barber 等人，2014</a>'],
  ['臺大學生拿下國際第三', 'WorldQuant 2026 年國際量化競賽約有 156,000 人報名，國立臺灣大學的 Chang Yen Tsai 獲得第三名。學生也能從公開平台累積研究經驗。', '<a href="https://www.webull.com/news/15707857555309568">WorldQuant 新聞稿</a>']],
  c => `<div><h3>${c[0]}</h3><p style="margin-top:8px">${c[1]}</p><small style="color:inherit">${c[2]}</small></div>`);

/* ---------- 論文與資料 ---------- */
const doi = d => 'https://doi.org/' + d;
const PAPERS = [['資產定價', 'Sharpe（1964）Capital Asset Prices', doi('10.1111/j.1540-6261.1964.tb02865.x'), '承擔大盤風險應該得到多少報酬？', '中'], ['資產定價', 'Fama 與 French（1993）Common Risk Factors', doi('10.1016/0304-405X(93)90023-5'), '加上規模和價值，能不能更好地解釋報酬？', '中'], ['選股規律', 'Jegadeesh 與 Titman（1993）Returns to Buying Winners', doi('10.1111/j.1540-6261.1993.tb04702.x'), '過去漲的股票會繼續漲嗎？', '入門'], ['研究方法', 'Harvey、Liu 與 Zhu（2016）…and the Cross-Section of Expected Returns', 'https://nber.org/papers/w20592', '幾百個已發表的因子，有多少是假的？', '中'], ['選股規律', 'McLean 與 Pontiff（2016）Does Academic Research Destroy Predictability?', doi('10.1111/jofi.12365'), '論文發表後，規律還在嗎？', '入門'], ['研究方法', 'Bailey 與 López de Prado（2014）The Deflated Sharpe Ratio', 'https://papers.ssrn.com/abstract=2460551', '試了很多次之後，Sharpe 要打幾折？', '中'], ['選股規律', 'Gatev 等人（2006）Pairs Trading', 'https://nber.org/papers/w7032', '最簡單的配對交易賺錢嗎？（連結為較早的工作論文版）', '入門'], ['風險', 'Khandani 與 Lo（2011）What Happened to the Quants?', 'https://www.nber.org/papers/w14465', '為什麼大家會在同一週虧錢？', '中'], ['風險', 'Daniel 與 Moskowitz（2016）Momentum Crashes', 'https://www.nber.org/papers/w20439', '動量什麼時候會崩盤？', '中'], ['資產定價', 'Carhart（1997）On Persistence in Mutual Fund Performance', doi('10.1111/j.1540-6261.1997.tb03808.x'), '好基金的成績是本事，還是動量？', '中'], ['資產定價', 'Fama 與 French（2015）A Five-Factor Model', doi('10.1016/j.jfineco.2014.10.010'), '獲利能力和投資也算因子嗎？', '中'], ['研究方法', 'Fama 與 MacBeth（1973）Risk, Return, and Equilibrium', doi('10.1086/260061'), '如何檢定一個特徵能不能預測報酬？', '進階'], ['機器學習', 'Gu、Kelly 與 Xiu（2020）Empirical Asset Pricing via Machine Learning', 'https://www.nber.org/papers/w25398', '神經網路選股真的比較好嗎？', '進階'], ['市場結構', 'Budish、Cramton 與 Shim（2015）The High-Frequency Trading Arms Race', doi('10.1093/qje/qjv027'), '搶快是市場設計造成的嗎？', '進階'], ['衍生品', 'Black 與 Scholes（1973）The Pricing of Options', doi('10.1086/260062'), '選擇權的合理價格是多少？', '進階']];
$('topic').innerHTML = ['全部', ...new Set(PAPERS.map(p => p[0]))].map(t => `<option>${t}</option>`).join('');
const papers = () => rows('papers', ['論文', '問題', '難度'], PAPERS.filter(p => $('topic').value === '全部' || p[0] === $('topic').value).map(p => [`<a href="${p[2]}">${p[1]}</a>`, p[3], p[4]]));
$('topic').addEventListener('input', papers); papers();
const a = (u, t) => `<a href="${u}"><b>${t}</b></a>`;
rows('data', ['來源', '有什麼', '要注意'], [[a('https://finmind.github.io/', 'FinMind'), '台股日價、除權息、月營收、財報、法人買賣', '部分資料需付費；月營收的日期欄不是實際公告日'], [a('https://mba.tuck.dartmouth.edu/pages/faculty/ken.french/data_library.html', 'Kenneth French 資料庫'), '美國與各地區因子報酬，免費下載', '新興市場因子包含台灣，但沒有單獨的台灣因子'], [a('https://openapi.twse.com.tw/', '證交所 OpenAPI'), '官方盤後與公司資料', '以近期資料為主，歷史要自己累積'], [a('https://mops.twse.com.tw/', '公開資訊觀測站'), '財報、月營收、重大訊息原始公告', '確認公告時間最可靠的來源'], [a('https://www.tejwin.com/', 'TEJ 台灣經濟新報'), '含下市公司的台灣財經資料庫', '付費；許多大學圖書館有提供'], [a('https://www.quantconnect.com/', 'QuantConnect'), '雲端回測平台，引擎 LEAN 為開源', '以美股等國際市場為主'], [a('https://www.worldquant.com/brain/', 'WorldQuant BRAIN'), '線上研究訊號並參加競賽', '公開成果前先看平台條款']]);
rows('books', ['教材', '適合', '怎麼用'], [[a(NEW, 'MIT 18.642（2024）'), '有微積分和線性代數基礎', '18.S096 的更新版，數學課和業界應用課交錯'], [a(OCW, 'MIT 18.S096（2013）'), '想看完整課程影片', '搭配 18.642 的新講義，優先看迴歸、時間序列和 VaR'], ['<b>Ernest Chan《Quantitative Trading》第 2 版</b>', '個人投資者', '最好讀的實作入門，先讀這本'], ['<b>López de Prado《Advances in Financial Machine Learning》</b>', '階段 2 以後', '先讀交叉驗證和回測過度擬合的章節'], ['<b>Hull《Options, Futures, and Other Derivatives》</b>', '賣方路線', '衍生品的標準教科書，讀到 Black-Scholes 和希臘字母'], ['<b>Shreve《Stochastic Calculus for Finance》I、II</b>', '賣方定價', '第一冊用二項樹建立直覺，第二冊進入連續時間'], ['<b>Zhou《A Practical Guide to Quantitative Finance Interviews》</b>', '準備面試', '每天做兩題，機率章節優先']]);

/* ---------- 專案 ---------- */
const box = k => `<details><summary>${k === 'tw' ? 'tw.py' : k + '.py'} 完整程式碼</summary><div class="cp"><button data-k="${k}">複製程式碼</button><pre><code>${esc(CODE[k])}</code></pre></div></details>`;
$('c-tw').innerHTML = box('tw');
put('proj', [
  ['p1', '幫一檔股票做體檢', 'pandas、還原股價、報酬分佈', '算出台積電還原前後的報酬差多少，並數出極端漲跌的天數。', '能用自己的話解釋，為什麼常態分佈會低估大跌的機率。', '忘記還原除權息，會把每次配息都當成虧損。'],
  ['p2', '它贏大盤，是本事還是 beta？', 'CAPM、Newey-West、t 值', '用含息的加權報酬指數做迴歸，拆出 alpha 和 beta。', '寫一段話說明 alpha 的 t 值是否跨過 2，以及為什麼一檔事後挑出來的股票不能當證據。', '拿還原股價去比不含息的加權指數，alpha 會被灌水。'],
  ['p3', '月營收成長因子', '橫斷面排序、公告日、換倉成本', '每月買進營收年增率最高的 20%，和同名單等權比較。', '把換倉日改成每月 1 日再跑一次，說明多出來的報酬為什麼是假的。', '示範名單來自現在的大型股，有存活者偏誤。進階版請換成歷史成分股。'],
  ['p4', '兩檔金控的配對交易', '共整合、形成期與交易期、放空', '用兩年資料找關係，接下來半年交易，再往前滾動。', '列出每半年是否通過檢定，並比較扣成本前後的差別。', '用整段歷史估計價差平均，就等於偷看未來。實際放空還有借券費和券源問題。'],
  ['p5', '誠實回測報告', 'walk-forward、Deflated Sharpe', '測七組動量參數，比較「事後挑最好的」和「每年只用過去資料挑」。', '交出一份報告，寫明試了幾次、門檻多高、最後結論是否為「沒有效果」。', '沒列入嘗試次數的失敗版本，會讓 Deflated Sharpe 過度樂觀。']],
  (p, i) => `<article style="margin-bottom:44px"><h2>專案${'一二三四五'[i]}　${p[1]}</h2><div class="two"><div><p>${p[3]}</p><p><b>會練到：</b>${p[2]}</p></div><div><p><b>完成標準：</b>${p[4]}</p><p><b>小心：</b>${p[5]}</p></div></div>${box(p[0])}</article>`);
document.addEventListener('click', async e => { const b = e.target.closest('button[data-k]'); if (!b) return; try { await navigator.clipboard.writeText(CODE[b.dataset.k]); b.textContent = '已複製'; } catch { getSelection().selectAllChildren(b.nextElementSibling); b.textContent = '已選取，請按複製鍵'; } setTimeout(() => { b.textContent = '複製程式碼'; }, 2500); });

/* ---------- 職涯 ---------- */
put('report', ['一句話結論，包含沒有效果的結論', '假設與經濟理由', '資料來源、期間、名單怎麼決定、何時可得', '方法，以及一共試過幾個版本', '扣成本前後的報酬、Sharpe、最大回撤和換手率', '樣本外結果和分年表現', '參數敏感度與已知限制', '下一步，以及什麼情況會讓你放棄'], t => `<li>${t}</li>`);
rows('jobs', ['職位', '常考', '作品'], [['<b>量化研究員</b>', '機率、統計、迴歸假設、回測漏洞', '專案三或專案五的完整報告'], ['<b>量化交易員</b>', '心算、期望值、快速決策、市場時事', '附決策紀錄的模擬交易'], ['<b>量化開發者</b>', '資料結構、系統設計、C++ 或 Python', '有測試的資料管線或回測引擎'], ['<b>投顧與證券分析</b>', '財報解讀、產業邏輯、表達能力', '把營收因子結果寫成客戶看得懂的兩頁報告'], ['<b>金融科技</b>', 'SQL、API 串接、產品思維', '能操作的儀表板，附資料更新流程']]);
put('quiz', [['擲一顆公正骰子，平均要幾次才會第一次出現 6？', '6 次。每次成功機率 1/6，幾何分佈的期望值是 1 ÷（1/6）。'], ['連續擲硬幣，平均幾次才會出現連續兩個正面？', '6 次。設期望值為 E。第一次反面（1/2）回到原點；正面後反面（1/4）也回到原點；兩次正面（1/4）完成。E = ½(1+E) + ¼(2+E) + ¼·2，解得 E = 6。'], ['假設你想到的點子只有 5% 真的有效，檢定力 80%，顯著水準 5%。一個策略通過檢定，它真的有效的機率是多少？', '約 46%。有效且通過：0.05 × 0.8 = 0.04；無效卻通過：0.95 × 0.05 = 0.0475。0.04 ÷ 0.0875 ≈ 0.457。所以光有 p &lt; 0.05 還不夠。'], ['兩個策略的 Sharpe 都是 1，波動相同，各放一半資金。相關係數為 0 和 0.5 時，組合的 Sharpe 各是多少？', '約 1.41 和 1.15。公式是 2 ÷ √(2 + 2ρ)。低相關的普通策略，往往比再找一個相似的好策略更有價值。'], ['日報酬平均 0.05%，標準差 1%，年化 Sharpe 約是多少？', '約 0.79，也就是 0.05 × √252。這裡假設無風險利率為 0，且每日報酬獨立。'], ['你的回測 Sharpe 是 4，第一件事做什麼？', '先假設有錯。依序檢查：訊號有沒有用到當天收盤、資料是否在交易時已公開、名單是否含下市股票、成本是否扣除，再把訊號延後一天重跑。如果結果瞬間消失，多半是時間沒對齊。']], q => `<details><summary>${q[0]}</summary><div><p>${q[1]}</p></div></details>`);

/* ---------- 啟動 ---------- */
plan(); map();
const roMap = new ResizeObserver(map); roMap.observe($('v-home'));
const roTr = new ResizeObserver(() => { over(); look(); }); roTr.observe($('of'));
route();
}

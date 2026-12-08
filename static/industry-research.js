/* 独立行业研究中心；无服务端数据写入。 */
const industrySections = [
["all","全球行业报告数据库","按来源、年份、地区、主题查找原始报告"],
["trends","全球行业发展趋势","体检产业、预防医疗、健康寿命、支付与经济学"],
["benchmarks","全球标杆机构研究","服务模式、运营及可验证成效"],
["china","中国健康体检行业研究","政策、竞争、采购与消费需求"],
["corporate","团体体检与企业健康管理","员工与教师健康、投入回报、风险干预"],
["strategy","公立医院健康管理战略研究","个性化、长期趋势、检后闭环与医疗协同"],
["ai","AI与健康管理创新实验室","工具、真实案例、安全、成本及效率"],
["translation","行业研究成果转化中心","客户沟通、方案、投标、汇报与培训"]
];
const industry = {section:"all", q:"", org:"", year:"", region:"", saved:false, reports:null, selected:null, error:""};
function industryStore(){
  try {const x=JSON.parse(localStorage.getItem("evidence-industry-progress-v1")||"{}"); return x && typeof x==="object" && !Array.isArray(x)?x:{};} catch (_) {return {};}
}
function industrySave(id,patch){
  const x=industryStore(); x[id]={...(x[id]||{}),...patch};
  try {localStorage.setItem("evidence-industry-progress-v1",JSON.stringify(x)); return true;} catch (_) {notify("浏览器存储不可用，未保存。");return false;}
}
function industryLink(url,label){
  try {const u=new URL(url); if(u.protocol==="https:"||u.protocol==="http:") return '<a href="'+esc(u.href)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+'</a>';} catch (_) {}
  return "";
}
async function renderIndustry(){
  const request=state.request;
  const root=$("#main");
  if(industry.reports===null){
    root.innerHTML='<div class="loading">正在读取行业研究资料…</div>';
    try {
      const response=await fetch("/static/industry-reports.json",{cache:"no-cache"});
      if(!response.ok)throw Error("报告索引读取失败");
      const data=await response.json(); if(!Array.isArray(data.reports))throw Error("报告索引格式错误");
      industry.reports=data.reports;
    }catch(e){if(state.page==="industry"&&state.request===request)root.innerHTML='<p class="notice">'+esc(e.message)+'</p><button class="btn" onclick="renderIndustry()">重试</button>';return;}
  }
  if(state.page!=="industry"||state.request!==request)return;
  if(industry.selected){const report=industry.reports.find(r=>r.id===industry.selected);if(report){industryDetail(report);return;}industry.selected=null;}
  const opts=(items,current)=>'<option value="">全部</option>'+items.map(x=>'<option value="'+esc(x)+'" '+(x===current?'selected':'')+'>'+esc(x)+'</option>').join("");
  const years=[...new Set(industry.reports.map(r=>r.date.slice(0,4)))].sort().reverse();
  const orgs=[...new Set(industry.reports.map(r=>r.institution))].sort();
  const regions=[...new Set(industry.reports.map(r=>r.region))].sort();
  root.innerHTML='<section class="home-hero"><h1>全球行业研究中心</h1><p>权威报告 · 全球标杆 · 行业战略 · 成果转化</p><p class="sub">首批资料为核验过的原文入口和初步摘要；检索覆盖已入库字段与阅读稿，不包含未取得的原始全文。收藏与阅读状态仅保存在当前浏览器。</p><p>'+industryLink(location.origin+"/static/industry-research-instructions.md","查看完整研究及建设总指令")+'</p></section>'+
    '<div class="category-filters" role="group" aria-label="研究模块">'+industrySections.map(([id,name])=>'<button class="btn secondary" data-section="'+id+'" aria-pressed="'+(id===industry.section)+'">'+esc(name)+'</button>').join("")+'</div>'+
    '<h2>'+esc(industrySections.find(x=>x[0]===industry.section)[1])+'</h2><p class="sub">'+esc(industrySections.find(x=>x[0]===industry.section)[2])+'</p>'+
    '<div class="card"><label for="industry-q">检索报告及阅读稿</label><input class="search" id="industry-q" type="search" placeholder="报告名、机构、关键词" value="'+esc(industry.q)+'"><div class="formrow"><div><label for="industry-org">机构</label><select id="industry-org">'+opts(orgs,industry.org)+'</select></div><div><label for="industry-year">年份</label><select id="industry-year">'+opts(years,industry.year)+'</select></div><div><label for="industry-region">地区</label><select id="industry-region">'+opts(regions,industry.region)+'</select></div></div><label><input id="industry-saved" type="checkbox" '+(industry.saved?'checked':'')+'> 仅显示收藏</label></div><p id="industry-count" class="sub" role="status"></p><div id="industry-list" class="list"></div>'+
    '<section class="card"><h3>研究更新节奏</h3><p>每周追踪 · 每月月报 · 每季度战略观察 · 每年年度报告。实际更新依赖研究和部署流程，当前未接入自动发布。</p></section>';
  root.querySelectorAll("[data-section]").forEach(b=>b.addEventListener("click",()=>{industry.section=b.dataset.section;renderIndustry();}));
  [["industry-q","q","input"],["industry-org","org","change"],["industry-year","year","change"],["industry-region","region","change"],["industry-saved","saved","change"]].forEach(([id,key,event])=>$("#"+id).addEventListener(event,e=>{industry[key]=key==="saved"?e.target.checked:e.target.value;industryList();}));
  industryList();
}
function industryList(){
  const saved=industryStore(),q=industry.q.normalize("NFKC").toLowerCase().trim();
  const list=industry.reports.filter(r=>(industry.section==="all"||r.topics.includes(industry.section))&&(!industry.org||r.institution===industry.org)&&(!industry.year||r.date.startsWith(industry.year))&&(!industry.region||r.region===industry.region)&&(!industry.saved||saved[r.id]?.saved)&&(!q||JSON.stringify(r).normalize("NFKC").toLowerCase().includes(q))).sort((a,b)=>b.date.localeCompare(a.date));
  $("#industry-count").textContent="共 "+list.length+" 份报告";
  $("#industry-list").innerHTML=list.map(r=>'<div class="listrow"><div><small>'+esc(r.institution+" · "+r.date+" · "+r.grade)+'</small><strong>'+esc(r.title)+'</strong><p>'+esc(r.summary)+'</p><small>'+esc(r.access)+'</small></div><button class="btn secondary" data-report="'+esc(r.id)+'">'+(saved[r.id]?.done?'已读 · 查看':'查看详情')+'</button></div>').join("")||'<div class="empty"><h3>暂无符合条件的已核验资料</h3><p>不使用占位或虚构报告填充。</p></div>';
  $("#industry-list").querySelectorAll("[data-report]").forEach(b=>b.addEventListener("click",()=>{industry.selected=b.dataset.report;renderIndustry();window.scrollTo(0,0);}));
}
function industryDetail(r){
  const x=industryStore()[r.id]||{};
  const fields=[["原文题名",r.original],["报告类型",r.type],["发布地区",r.region],["统计期",r.period],["研究方法与样本",r.method],["权威性评级依据",r.basis],["关键数据",r.data],["数据定位",r.locator],["研究局限",r.limits],["初步阅读稿",r.reading],["实际应用建议（编辑建议）",r.application],["全文获取状态",r.access],["核验日期",r.verified],["DOI",r.doi||"未录入"]];
  $("#main").innerHTML='<div class="actions"><button id="industry-back" class="btn secondary">← 返回报告库</button><button id="industry-fav" class="btn secondary">'+(x.saved?'取消收藏':'收藏')+'</button><button id="industry-done" class="btn">'+(x.done?'取消已读':'标记已读')+'</button></div><div class="course"><p class="eyebrow">'+esc(r.institution+" · "+r.date+" · "+r.grade)+'</p><h1>'+esc(r.title)+'</h1><div class="card"><h2>30秒速览</h2><p>'+esc(r.summary)+'</p></div><div class="actions">'+industryLink(r.url,"阅读官方原文")+' '+industryLink(r.source,"核心数据来源")+' '+industryLink(r.pdf,"原始PDF")+'</div><p class="sub">初步摘要不等于全文精读；报告评级不等于临床证据等级。</p>'+fields.map(([name,value])=>'<section><h2>'+esc(name)+'</h2><p style="white-space:pre-wrap">'+esc(value||"待补充")+'</p></section>').join("")+'</div>';
  $("#industry-back").onclick=()=>{industry.selected=null;renderIndustry();window.scrollTo(0,0);};
  $("#industry-fav").onclick=()=>{if(industrySave(r.id,{saved:!x.saved}))industryDetail(r);};
  $("#industry-done").onclick=()=>{if(industrySave(r.id,{done:!x.done}))industryDetail(r);};
}

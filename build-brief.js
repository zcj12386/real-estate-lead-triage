// ============================================================
//  把评分结果转成经纪人早上会看的简报
// ============================================================

const leads = $input.all().map(i => i.json);

const hot     = leads.filter(l => l.final_score >= 4 && l.urgency === 'high');
const nurture = leads.filter(l => l.final_score <= 2);
const warm    = leads.filter(l => !hot.includes(l) && !nurture.includes(l));
const broken  = leads.filter(l => l.data_issues && l.data_issues.length > 0);

const money = n => n ? '$' + Number(n).toLocaleString() : '—';

let brief = '';

brief += `DAILY LEAD BRIEF — ${new Date().toISOString().slice(0, 10)}\n`;
brief += `${leads.length} qualified leads reviewed\n`;
brief += `${'='.repeat(60)}\n\n`;

// ---------- 需要立刻处理的数据问题 ----------
if (broken.length) {
  brief += `!! ACTION REQUIRED — ${broken.length} lead(s) with contact issues\n\n`;
  broken.forEach(l => {
    brief += `   ${l.name} (score ${l.final_score}) — ${l.data_issues}\n`;
    brief += `   ${l.email}  |  ${l.phone || 'no phone'}\n`;
    brief += `   ${l.insight}\n\n`;
  });
  brief += `${'-'.repeat(60)}\n\n`;
}

// ---------- 高优先级 ----------
brief += `CALL TODAY (${hot.length})\n\n`;
hot.forEach((l, i) => {
  brief += `${i + 1}. ${l.name} — score ${l.final_score} / urgency ${l.urgency}\n`;
  brief += `   ${l.property}\n`;
  brief += `   ${l.insight}\n`;
  brief += `   ${l.phone || 'NO PHONE'}  |  ${l.email}\n\n`;
});

// ---------- 中优先级 ----------
if (warm.length) {
  brief += `${'-'.repeat(60)}\n\n`;
  brief += `EMAIL THIS WEEK (${warm.length})\n\n`;
  warm.forEach(l => {
    brief += `   ${l.name} — ${l.insight}\n`;
  });
  brief += `\n`;
}

// ---------- 低优先级 ----------
if (nurture.length) {
  brief += `${'-'.repeat(60)}\n\n`;
  brief += `NURTURE — no action needed (${nurture.length})\n\n`;
  nurture.forEach(l => {
    brief += `   ${l.name} — ${l.insight}\n`;
  });
  brief += `\n`;
}

// ---------- 时间账 ----------
const MINUTES_PER_LEAD = 4;
const saved = Math.round(leads.length * MINUTES_PER_LEAD);

brief += `${'='.repeat(60)}\n`;
brief += `Manual review of ${leads.length} leads: ~${saved} min\n`;
brief += `Automated: 40 sec\n`;

return [{
  json: {
    brief,
    total: leads.length,
    hot_count: hot.length,
    warm_count: warm.length,
    nurture_count: nurture.length,
    broken_count: broken.length,
    minutes_saved: saved,
  }
}];

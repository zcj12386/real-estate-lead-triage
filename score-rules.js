// ============================================================
//  第一层：确定性评分
//  只处理规则明确的判断，模糊的语义留给下游 AI
// ============================================================

// 经纪人当前在售房源。
// 真实项目里这张表来自客户的 MLS 或 CRM，这里先写死。
const LISTINGS = {
  '4127 Windmere Ln':    749000,
  '2210 Cedar Bend Dr':  565000,
  '1804 Palmera Ct':     639000,
  '3390 Lakeshore Blvd': 610000,
};

// 明显不是「买房」意图的信号词
const WRONG_SERVICE_KEYWORDS = ['rental', 'renting', 'for rent', 'apartment for'];

// 邮箱格式校验：必须有 @，且域名后缀至少两位字母
function isValidEmail(email) {
  if (!email) return false;
  return /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(email);
}

return $input.all().map(item => {
  const lead   = item.json;
  const issues = [];   // 数据质量问题
  const flags  = [];   // 业务硬性标记
  let points   = 0;

  // ---------- 1. 数据质检 ----------
  if (!isValidEmail(lead.email))            issues.push('EMAIL_INVALID');
  if (!lead.phone)                          issues.push('PHONE_MISSING');
  if (!lead.message || !lead.message.trim()) issues.push('MESSAGE_EMPTY');
  if (lead.budget_max === null)             issues.push('BUDGET_UNKNOWN');

  // ---------- 2. 业务硬性标记 ----------
  const msg = (lead.message || '').toLowerCase();

  if (WRONG_SERVICE_KEYWORDS.some(k => msg.includes(k))) {
    flags.push('WRONG_SERVICE');        // 问的不是买房
  }

  if (lead.has_agent === true) {
    flags.push('HAS_AGENT');            // 已有合作经纪人
  }

  const askingPrice = LISTINGS[lead.property_interest];
  if (askingPrice && lead.budget_max && lead.budget_max < askingPrice * 0.7) {
    flags.push('BUDGET_MISMATCH');      // 预算低于挂牌价七成
  }

  // ---------- 3. 加权计分 ----------
  // 融资准备度：最强的成交信号
  if (lead.financing === 'pre_approved')      points += 2;
  else if (lead.financing === 'in_progress')  points += 1;
  else                                        points -= 1;

  // 购买时间线
  if (lead.timeline === 'ASAP')               points += 2;
  else if (lead.timeline === '1-3 months')    points += 1;
  else if (lead.timeline === '3-6 months')    points += 0;
  else                                        points -= 1;   // just browsing / null

  // 来源渠道质量
  if (lead.source === 'referral' || lead.source === 'website_form') points += 1;
  else if (lead.source === 'facebook_ad')                           points -= 1;

  // 问的是具体房源，而不是泛泛而谈
  if (lead.property_interest && lead.property_interest !== 'general') points += 1;

  // 愿意花时间写详细留言 = 意愿强
  if ((lead.message || '').length > 80) points += 1;

  // 连预算都没填
  if (lead.budget_max === null) points -= 1;

  // ---------- 4. 映射到 1-5 分 ----------
  let base_score;
  if      (points >= 6) base_score = 5;
  else if (points >= 4) base_score = 4;
  else if (points >= 2) base_score = 3;
  else if (points >= 0) base_score = 2;
  else                  base_score = 1;

  // 硬性标记直接压低分数（覆盖上面的计算）
  if (flags.includes('WRONG_SERVICE'))   base_score = 1;
  if (flags.includes('HAS_AGENT'))       base_score = Math.min(base_score, 2);
  if (flags.includes('BUDGET_MISMATCH')) base_score = Math.min(base_score, 2);

  // ---------- 5. 输出 ----------
  return {
    json: {
      ...lead,
      base_score,
      raw_points: points,
      data_issues: issues,
      flags: flags,
      reachable_by_email: isValidEmail(lead.email),
      reachable_by_phone: !!lead.phone,
    }
  };
});

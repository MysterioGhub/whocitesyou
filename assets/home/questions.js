// Turns what a visitor types into buyer questions. Pure text in, pure text out.
// The page only ever writes the result with textContent, so markup typed by a visitor stays text.
(function (root) {
  const clean = (s, max) =>
    String(s || '')
      .normalize('NFC')
      .replace(/[\p{Cc}\p{Cf}]/gu, ' ')
      .replace(/\s*[\u2013\u2014]\s*/g, ', ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, max)
      .trim()
  const hasWord = (s) => /[\p{L}\p{N}]/u.test(s)

  // Names keep the visitor's own spelling. A pasted web address becomes its domain.
  function name(raw) {
    let s = clean(raw, 60).replace(/^["'“”‘’]+|["'“”‘’]+$/g, '')
    const url = s.match(/^(?:https?:\/\/)?(?:www\.)?([a-z0-9-]+(?:\.[a-z0-9-]+)+)(?:[/?#].*)?$/i)
    let site = ''
    if (url && (/^(https?:\/\/|www\.)/i.test(s) || /\.(com|io|ai|co|net|org|app|dev|us|so|tech|cloud)\b/i.test(s))) {
      site = url[1].toLowerCase()
      s = /^(https?:\/\/|www\.)|\//i.test(s) ? site : url[1]
    }
    s = s.replace(/[\s.,;:!?]+$/, (end) => (/^[!?]/.test(end) && s.length < 25 ? end.trim() : ''))
    return { text: hasWord(s) ? s : '', site }
  }

  // Uncountable or countable, one or many: decides "a CRM", "running shoes" and "payroll software".
  const countable =
    /^(platform|tool|app|application|system|api|crm|erp|cms|sdk|service|agency|product|solution|network|marketplace|provider|firm|bank|card|account|laptop|phone|camera|course|program|plugin|extension|chatbot|bot|assistant|agent|dashboard|database|builder|editor|tracker|calendar|planner|website|site|store|shop|mattress|bike|bicycle|car|desk|chair|watch|newsletter|podcast|subscription|plan|kit|machine|robot|drone|sensor|device|generator|scheduler|gateway|wallet|loan|mortgage|school|clinic|hotel|studio|lawyer|accountant|consultant|coach|developer|designer|engine|warehouse|integration|vpn|browser|template|framework|suite|hub|portal)$/i
  const singularS = /(ss|us|is|ics|news|saas|sms|gps|dns|aws|ios|cms|pos|sass|gas|chess|glass|express|business|analytics|logistics|lens|canvas|atlas|always)$/i
  const proper =
    /^(shopify|salesforce|wordpress|amazon|google|apple|microsoft|excel|slack|hubspot|english|spanish|french|german|italian|japanese|chinese|american|british|canadian|mexican|korean|indian|python|java|javascript|quickbooks|notion|airtable|stripe|linkedin|instagram|facebook|tiktok|youtube|medicare|medicaid|texas|california|christmas|bluetooth|kubernetes|android)$/i

  function product(raw) {
    let s = clean(raw, 90)
      .replace(/^["'“”‘’]+|["'“”‘’]+$/g, '')
      .replace(/[\s.,;:!?]+$/, '')
    if (!hasWord(s)) return { error: 'Type what you sell in a few words, for example payroll software.' }
    s = s
      .replace(/^(we|i)(['’](re|m)| are| am)?\s+(also\s+|mainly\s+|currently\s+)?(sell|selling|make|making|offer|offering|provide|providing|build|building|do|develop|developing|run|running)\s+/i, '')
      .replace(/^(selling|offering|providing)\s+/i, '')
      .replace(/^(our|the|an?|some|my)\s+(?=\S)/i, '')
      .trim()
    if (!hasWord(s)) return { error: 'Type what you sell in a few words, for example payroll software.' }
    if (/^(we|i|it|they|you|us)(['’]\w+)?\s/i.test(s) || /^(help|helps|helping|enable|enabling|empower|empowering|connect|connecting|allow|allowing)\s/i.test(s) || /^https?:|^www\./i.test(s))
      return { error: 'Name the product itself, the way a buyer would search for it. For example inventory software for restaurants.' }

    const words = s.split(' ')
    // PAYROLL SOFTWARE reads as shouting. Keep short ones such as CRM and HR.
    if (words.length > 1 && s === s.toUpperCase() && /[A-Z]{5}/.test(s))
      s = words.map((w) => (w.length > 4 ? w.toLowerCase() : w)).join(' ')
    // Someone who types "Payroll software" means payroll software. Brand names stay as typed.
    const first = s.split(' ')[0]
    if (/^\p{Lu}[\p{Ll}'’-]+$/u.test(first) && !proper.test(first)) s = first.toLowerCase() + s.slice(first.length)
    s = s.replace(/^E(-?)(?=commerce\b|mail\b|learning\b|signature)/, 'e$1')

    const phrase = s.split(/\s(?:for|that|which|with|to|in|on|of|from|by|at|without|using|aimed)\s/i)[0]
    const many = /\s(and|or|&|\+)\s|[,/&+]/.test(phrase)
    const head = phrase.split(' ').pop().replace(/[^\p{L}\p{N}]/gu, '')
    let kind = 'mass'
    if (many) kind = 'plural'
    else if (countable.test(head)) kind = 'one'
    else if (/s$/i.test(head) && !singularS.test(head)) kind = 'plural'
    else if (/^(people|children|women|men|teeth|feet|mice)$/i.test(head)) kind = 'plural'
    else if (/^\p{Lu}{2,5}s$/u.test(head)) kind = 'plural'
    if (many && !/s$/i.test(head)) kind = 'mass'

    const start = s.split(' ')[0]
    const vowelSound = /^[A-Z]{2,5}$/.test(start)
      ? /^[AEFHILMNORSX]/.test(start) && !/^(SAAS|HIPAA|NASA|LAN|RAM)$/i.test(start)
      : /^(8|11|18|[aeio]|u(?!ni|se|sa|ser|ti|k\b|s\b)|hour|honest|heir)/i.test(start) && !/^(one|eu)/i.test(start)
    // "Best CRM" is fine, but options are compared as "CRMs".
    const ends = /[^aeiou]y$/i.test(phrase) ? phrase.slice(0, -1) + 'ies' : /(s|x|ch|sh)$/i.test(phrase) ? phrase + 'es' : phrase + 's'
    const group = kind === 'one' ? ends + s.slice(phrase.length) : s
    const some = kind === 'one' ? (vowelSound ? 'an ' : 'a ') + s : s
    return {
      text: s,
      some,
      group,
      mass: kind === 'mass',
      are: kind === 'plural' ? 'are' : 'is',
      software: /\b(software|platform|app|apps|tool|tools|api|apis|crm|erp|cms|saas|system|systems|platforms|sdk|plugin|plugins|chatbot|chatbots|dashboard|automation)\b/i.test(phrase),
      narrowed: /\s(for|in|to)\s/i.test(s),
    }
  }

  function rivals(list, own) {
    const seen = new Set([own.toLowerCase()])
    const out = []
    for (const part of list.flatMap((r) => String(r || '').split(/[,;]|\s(?:and|or)\s/i))) {
      const n = name(part).text
      if (n && !seen.has(n.toLowerCase())) {
        seen.add(n.toLowerCase())
        out.push(n)
      }
    }
    return out.slice(0, 2)
  }

  // Twelve questions across the same types we use in an audit.
  function questions(company, x, r, year) {
    const [a, b] = r
    const q = (type, text, page) => ({ type, text, page })
    const list = [
      q('Shortlist', `Best ${x.text} in ${year}`, `Why ${company} belongs on the shortlist, with facts`),
      a
        ? q('Comparison', `${company} vs ${a}, which one should I choose?`, `${company} and ${a}, compared fairly`)
        : q('Comparison', x.mass ? `How do the main options for ${x.text} compare?` : `How do the top ${x.group} compare?`, `The main options, compared fairly`),
      q('How to', `What should I look for when choosing ${x.some}?`, `What to look for when choosing ${x.some}`),
      a
        ? q('Alternatives', `What are the best alternatives to ${a}?`, `Alternatives to ${a}, and who each one suits`)
        : q('Alternatives', x.mass ? `Which lesser known options for ${x.text} are worth a look?` : `Which lesser known ${x.group} are worth a look?`, `Good options buyers often miss`),
      q('Price', `How much should I expect to pay for ${x.some}?`, `What ${x.some} should cost, with your real prices`),
      x.software
        ? q('Shortlist', x.narrowed ? `Which ${x.text} ${x.are} easiest to set up?` : `Which ${x.text} ${x.are} easiest to set up for a small team?`, `How long setup takes, step by step`)
        : q('Shortlist', `Which companies are best known for ${x.group}?`, `Who ${company} is, in plain facts`),
      b
        ? q('Comparison', `${a} vs ${b}, and is there a better option?`, `${a}, ${b} and ${company}, side by side`)
        : q('Shortlist', x.mass ? `Which options for ${x.text} do people recommend most?` : `Which ${x.group} do people recommend most?`, `Where to find independent reviews`),
      q('How to', `What mistakes do people make when buying ${x.some}?`, `Mistakes to avoid when buying ${x.some}`),
      q('Trust', `Is ${company} any good?`, `Clear facts about ${company} on one page`),
      b
        ? q('Alternatives', `What is a cheaper alternative to ${b}?`, `When ${company} costs less than ${b}, and when it does not`)
        : q('Price', x.mass ? `Is cheap ${x.text} good enough?` : `Are cheap ${x.group} good enough?`, `When the cheap option is enough, and when it is not`),
      q('How to', `What should I ask before I pay for ${x.some}?`, `Questions to ask before you buy`),
      q('Trust', `What is ${company}, and who is it for?`, `What ${company} does, and who it suits`),
    ]
    return list
  }

  root.WCYQuestions = { name, product, rivals, questions }
})(typeof window === 'undefined' ? globalThis : window)

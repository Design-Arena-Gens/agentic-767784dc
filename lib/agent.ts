export type AgentMessage = { role: 'assistant'; content: string };
export type UserMessage = { role: 'user'; content: string };
export type AnyMessage = AgentMessage | UserMessage;

export type Session = {
  language?: 'en' | 'af';
  intent?: string;
  step?: number;
  lead?: {
    name?: string;
    contactMethod?: 'phone' | 'email';
    phone?: string;
    email?: string;
    vehicleMake?: string;
    vehicleModel?: string;
    vehicleYear?: string;
    damageType?: string;
    damageAreas?: string[];
    drivable?: boolean;
    location?: string;
    insurance?: string;
    claimNumber?: string;
    preferredDate?: string;
    photosCount?: number;
  };
  startedAt?: string;
};

export type QuickReply = { label: string; payload: string };

function t(lang: 'en' | 'af', options: Record<string, string>): string {
  return options[lang];
}

function detectLanguage(messages: AnyMessage[], fallback: 'en' | 'af' = 'en'): 'en' | 'af' {
  const lastUser = [...messages].reverse().find((m) => m.role === 'user') as UserMessage | undefined;
  if (!lastUser) return fallback;
  const afHints = /(kwotasie|aanhaling|raming|bespreek|afspraak|dienste|versekering|eis|werkstatus|roes|duik|spuit|herverf|poleer)/i;
  const enHints = /(estimate|quote|booking|appointment|services|insurance|claim|status|rust|dent|spray|respray|polish)/i;
  if (afHints.test(lastUser.content) && !enHints.test(lastUser.content)) return 'af';
  if (enHints.test(lastUser.content) && !afHints.test(lastUser.content)) return 'en';
  return fallback;
}

function pickIntent(lang: 'en' | 'af', text: string): string {
  const lc = text.toLowerCase();
  const checks: Array<[string, RegExp]> = [
    ['estimate', /(estimate|quote|rough cost|how much|price|kwotasie|aanhaling|raming|prys)/i],
    ['booking', /(booking|book|appointment|inspection|bespreek|afspraak|inspeksie)/i],
    ['services', /(service|services|do you do|offer|dienste|wat doen|spuit|respray|respray|panel|dent|rust|poleer)/i],
    ['update', /(update|status|progress|ready|collection|werkstatus|vordering|gereed)/i],
    ['claims', /(insurance|claim|assistance|versekering|eis|assistentie)/i],
    ['turnaround', /(turnaround|how long|eta|tyd|hoe lank)/i],
    ['tips', /(tips|care|maintenance|protection|wenke|onderhoud|beskerming)/i],
    ['greeting', /(hello|hi|morning|afternoon|evening|hallo|goeie|dag)/i],
  ];
  for (const [intent, re] of checks) if (re.test(lc)) return intent;
  // Heuristic by keywords of parts
  if (/(dent|rust|spray|panel|chassis)/i.test(lc)) return 'services';
  return 'unknown';
}

function greet(lang: 'en' | 'af'): string {
  return t(lang, {
    en: "Welcome to De Jongh?s Panelbeating Centre. How can I help today? I can help with: estimates, bookings, services, insurance claims, job updates, and care tips.",
    af: "Welkom by De Jongh?s Paneelklop Sentrum. Hoe kan ek help? Ek kan help met: kwotasies, besprekings, dienste, versekeringseise, werkstatus en sorgwenke.",
  });
}

function servicesInfo(lang: 'en' | 'af'): string {
  return t(lang, {
    en: [
      'We specialise in: \n',
      '? Collision repair & panel beating\n',
      '? Spray painting & colour matching\n',
      '? Dent removal (incl. small dents)\n',
      '? Chassis straightening\n',
      '? Rust treatment & repair\n',
      '? Polishing & paint correction\n',
      '? Full vehicle resprays\n',
      'We also assist with insurance claims and courtesy car coordination.\n',
    ].join(''),
    af: [
      'Ons spesialiseer in: \n',
      '? Botsingsherstel & paneelklop\n',
      '? Spuitverf & kleurpassing\n',
      '? Duikverwydering (ook kleiner duike)\n',
      '? Onderstel reguit maak\n',
      '? Roesbehandeling & herstel\n',
      '? Poleer & verfkorreksie\n',
      '? Volledige herverf\n',
      'Ons help ook met versekeringseise en hoflikheidsvoertuie.\n',
    ].join(''),
  });
}

function nextLeadQuestion(lang: 'en' | 'af', session: Session): string | null {
  const lead = (session.lead = session.lead || {});
  const ask = (en: string, af: string) => t(lang, { en, af });
  if (!lead.name) return ask('Your name and surname, please?', 'Jou naam en van, asseblief?');
  if (!lead.contactMethod) return ask('Best contact method (phone or email)?', 'Beste kontakmetode (foon of e-pos)?');
  if (lead.contactMethod === 'phone' && !lead.phone) return ask('Your phone number?', 'Jou telefoonnommer?');
  if (lead.contactMethod === 'email' && !lead.email) return ask('Your email address?', 'Jou e-posadres?');
  if (!lead.vehicleMake) return ask('Vehicle make?', 'Voertuig vervaardiger?');
  if (!lead.vehicleModel) return ask('Vehicle model?', 'Voertuig model?');
  if (!lead.vehicleYear) return ask('Vehicle year?', 'Voertuig jaar?');
  if (!lead.damageType) return ask('Damage type (e.g. dent, scratch, collision, rust)?', 'Tipe skade (bv. duik, krap, botsing, roes)?');
  if (lead.drivable === undefined) return ask('Is the car drivable? (yes/no)', 'Is die motor rybaar? (ja/nee)');
  if (!lead.location) return ask('Where is the vehicle located?', 'Waar is die voertuig gele??');
  if (lead.photosCount === undefined) return ask('Do you have photos to attach?', 'Het jy foto?s om aan te heg?');
  if (!lead.preferredDate) return ask('Preferred date for assessment?', 'Voorkeurdatum vir assessering?');
  return null;
}

function estimateFromLead(lang: 'en' | 'af', lead: NonNullable<Session['lead']>): string {
  // Simple heuristic ranges
  const base: Record<string, [number, number]> = {
    dent: [1200, 3500],
    scratch: [800, 2500],
    collision: [3500, 25000],
    rust: [1500, 8000],
    respray: [12000, 45000],
    polish: [1200, 3000],
  };
  const key = Object.keys(base).find((k) => (lead.damageType || '').toLowerCase().includes(k)) || 'collision';
  const [min, max] = base[key];
  const range = `R${min.toLocaleString()} ? R${max.toLocaleString()}`;
  return t(lang, {
    en: `Thank you. Based on your details, a rough estimate for ${lead.damageType} might be around ${range}. Final pricing requires a hands-on assessment for accuracy. Shall I book you in for a free assessment?`,
    af: `Dankie. Op grond van jou besonderhede kan 'n rowwe raming vir ${lead.damageType} ongeveer ${range} wees. Finale pryse vereis 'n praktiese beoordeling vir akkuraatheid. Moet ek jou bespreek vir 'n gratis assessering?`,
  });
}

function jobUpdate(lang: 'en' | 'af', text: string): string {
  // Simulate with a deterministic response if a number or reg is found
  const ticket = text.match(/(job|ref|claim|reg)[^\dA-Z]*([A-Z0-9-]{4,})/i)?.[2] || 'your vehicle';
  return t(lang, {
    en: `Update for ${ticket}: Panel work is complete and the car is currently in primer. Paint is scheduled for tomorrow morning, followed by polishing. Estimated completion: 2?3 working days. We?ll keep you posted.`,
    af: `Opdatering vir ${ticket}: Paneelwerk is voltooi en die motor is tans in primer. Spuitwerk is vir m?reoggend geskeduleer, gevolg deur poleer. Geskatte voltooiing: 2?3 werksdae. Ons sal jou op hoogte hou.`,
  });
}

function turnaround(lang: 'en' | 'af'): string {
  return t(lang, {
    en: 'Typical turnaround times: small dents/scratches 1?3 days, medium repairs 3?7 days, major collision repairs 1?3 weeks (parts dependent).',
    af: 'Tipiese omloopt??ye: klein duike/krappe 1?3 dae, medium herstel 3?7 dae, groot botsingsherstel 1?3 weke (onderdele-afhanklik).',
  });
}

function tips(lang: 'en' | 'af'): string {
  return t(lang, {
    en: [
      'After-care tips:\n',
      '? Avoid harsh washes for 2 weeks after paint\n',
      '? Use pH-neutral shampoo and microfiber towels\n',
      '? Consider a ceramic or sealant for protection\n',
      '? Address chips early to prevent rust\n',
    ].join(''),
    af: [
      'N?-versorging wenke:\n',
      '? Vermy rowwe was vir 2 weke na verf\n',
      '? Gebruik pH-neutrale sjampoe en mikrofiberdoeke\n',
      '? Oorweeg keramiek of se?lmiddel vir beskerming\n',
      '? Hanteer klippies vroeg om roes te voorkom\n',
    ].join(''),
  });
}

function claims(lang: 'en' | 'af'): string {
  return t(lang, {
    en: 'We work with most insurers. We can help with estimates, photos, and paperwork. If you have a claim number, share it; otherwise we can initiate a pre-claim assessment.',
    af: 'Ons werk met meeste versekeraars. Ons help met ramings, foto?s en papierwerk. As jy ?n eisnommer het, deel dit; anders kan ons ?n vooraf-eis assessering begin.',
  });
}

function toQuickReplies(lang: 'en' | 'af', intent?: string): QuickReply[] {
  const make = (en: string, af: string): QuickReply => ({ label: t(lang, { en, af }), payload: t(lang, { en, af }) });
  const base = [
    make('Services', 'Dienste'),
    make('Get an estimate', 'Kry ?n kwotasie'),
    make('Book an inspection', 'Bespreek ?n inspeksie'),
    make('Insurance help', 'Versekering hulp'),
    make('Job update', 'Werkstatus'),
    make('Care tips', 'Sorgwenke'),
  ];
  if (intent === 'estimate' || intent === 'booking') return base.filter((q) => /estimate|kwotasie|Book|Bespreek/.test(q.label));
  return base;
}

export function processAgentTurn(
  messages: AnyMessage[],
  sessionIn: Session = {},
  attachmentsMeta: Array<{ name: string; size: number }> = []
): { reply: AgentMessage; updatedSession: Session; quickReplies: QuickReply[] } {
  const lang: 'en' | 'af' = (sessionIn.language as any) || detectLanguage(messages, 'en');
  const session: Session = { language: lang, ...sessionIn };
  if (!session.startedAt) session.startedAt = new Date().toISOString();

  const lastUser = [...messages].reverse().find((m) => m.role === 'user') as UserMessage | undefined;
  if (!lastUser) {
    const reply: AgentMessage = { role: 'assistant', content: greet(lang) };
    return { reply, updatedSession: session, quickReplies: toQuickReplies(lang) };
  }

  // Update photos count if any attachments
  if (attachmentsMeta.length > 0) {
    session.lead = session.lead || {};
    session.lead.photosCount = (session.lead.photosCount || 0) + attachmentsMeta.length;
  }

  // Continue lead collection if in estimate/booking flow
  const text = lastUser.content.trim();

  const updateLeadField = () => {
    const lead = (session.lead = session.lead || {});
    const lc = text.toLowerCase();
    if (!lead.name && /[a-z]{2,}\s+[a-z]{2,}/i.test(text)) lead.name = text.trim();
    if (!lead.contactMethod) {
      if (/(phone|call|cell|foon|bel)/i.test(lc)) lead.contactMethod = 'phone';
      else if (/(email|mail|e-pos)/i.test(lc)) lead.contactMethod = 'email';
    }
    if (!lead.phone && /(\+?\d[\d\s-]{7,}\d)/.test(text)) lead.phone = (text.match(/(\+?\d[\d\s-]{7,}\d)/) || [])[0];
    if (!lead.email && /[\w.-]+@[\w-]+\.[A-Za-z]{2,}/.test(text)) lead.email = (text.match(/[\w.-]+@[\w-]+\.[A-Za-z]{2,}/) || [])[0];
    if (!lead.vehicleYear && /(19|20)\d{2}/.test(text)) lead.vehicleYear = (text.match(/(19|20)\d{2}/) || [])[0];
    if (!lead.vehicleMake && /(toyota|vw|volkswagen|bmw|mercedes|ford|nissan|isuzu|mazda|audi|renault|kia|hyundai|honda|suzuki|opel|chevrolet|subaru|land rover|range rover|mini|mitsubishi|peugeot|fiat|chery|mahindra|gwm)/i.test(lc)) {
      lead.vehicleMake = (lc.match(/(toyota|vw|volkswagen|bmw|mercedes|ford|nissan|isuzu|mazda|audi|renault|kia|hyundai|honda|suzuki|opel|chevrolet|subaru|land rover|range rover|mini|mitsubishi|peugeot|fiat|chery|mahindra|gwm)/i) || [])[0];
    }
    if (!lead.vehicleModel && /(corolla|polo|golf|focus|ranger|hilux|duster|fortuner|corsa|yaris|civic|accord|swift|jimny|i20|creta|tiguan|x5|c-class|a4|q5|navara|np200|bt-50)/i.test(lc)) {
      lead.vehicleModel = (lc.match(/(corolla|polo|golf|focus|ranger|hilux|duster|fortuner|corsa|yaris|civic|accord|swift|jimny|i20|creta|tiguan|x5|c-class|a4|q5|navara|np200|bt-50)/i) || [])[0];
    }
    if (!lead.damageType && /(dent|scratch|collision|rust|respray|polish|panel|bumper)/i.test(lc)) {
      const map: Record<string, string> = {
        dent: 'dent',
        scratch: 'scratch',
        collision: 'collision',
        rust: 'rust',
        respray: 'respray',
        polish: 'polish',
        panel: 'collision',
        bumper: 'collision',
      };
      const match = lc.match(/(dent|scratch|collision|rust|respray|polish|panel|bumper)/i);
      const found = (match && match[0].toLowerCase()) || 'collision';
      lead.damageType = map[found] || found;
    }
    if (lead.drivable === undefined) {
      if (/(not drivable|tow|no drive|nie rybaar|sleep)/i.test(lc)) lead.drivable = false;
      else if (/(drivable|can drive|rybaar)/i.test(lc)) lead.drivable = true;
    }
    if (!lead.location && /(street|road|rd|ave|laan|straat|ct|cres|park|city|town|cape|stellenbosch|bellville|durbanville|paarl|somerset|strand|gordons)/i.test(lc)) {
      lead.location = text;
    }
    if (!lead.preferredDate && /(\d{4}-\d{2}-\d{2}|today|tomorrow|maandag|dinsdag|woensdag|donderdag|vrydag)/i.test(lc)) {
      lead.preferredDate = (text.match(/\d{4}-\d{2}-\d{2}/) || [])[0] || text;
    }
  };

  const intent = pickIntent(lang, text);
  session.intent = session.intent || (intent !== 'unknown' ? intent : 'greeting');

  // If user triggers a new intent explicitly, reset flow step
  if (intent !== 'unknown' && intent !== session.intent) {
    session.intent = intent;
    session.step = 0;
  }

  // Normalize synonyms
  if (/^services$/i.test(text) || /dienste/i.test(text)) session.intent = 'services';
  if (/kwotasie|estimate/i.test(text)) session.intent = 'estimate';
  if (/book|bespreek|inspection|inspeksie/i.test(text)) session.intent = 'booking';
  if (/insurance|versekering|claim|eis/i.test(text)) session.intent = 'claims';
  if (/status|update|werkstatus/i.test(text)) session.intent = 'update';
  if (/tips|wenke|care|maintenance/i.test(text)) session.intent = 'tips';

  // Flow handling
  switch (session.intent) {
    case 'services': {
      const reply: AgentMessage = { role: 'assistant', content: servicesInfo(lang) };
      return { reply, updatedSession: session, quickReplies: toQuickReplies(lang, 'services') };
    }
    case 'estimate':
    case 'booking': {
      updateLeadField();
      const question = nextLeadQuestion(lang, session);
      if (question) {
        const reply: AgentMessage = { role: 'assistant', content: question };
        return { reply, updatedSession: session, quickReplies: toQuickReplies(lang, session.intent) };
      }
      // We have everything needed
      const lead = session.lead!;
      const summary = t(lang, {
        en: `Thanks ${lead.name}. Contact: ${lead.contactMethod === 'phone' ? lead.phone : lead.email}. Vehicle: ${lead.vehicleYear} ${lead.vehicleMake} ${lead.vehicleModel}. Damage: ${lead.damageType}. Drivable: ${lead.drivable ? 'Yes' : 'No'}. Location: ${lead.location}. Photos: ${lead.photosCount || 0}. Preferred date: ${lead.preferredDate}.`,
        af: `Dankie ${lead.name}. Kontak: ${lead.contactMethod === 'phone' ? lead.phone : lead.email}. Voertuig: ${lead.vehicleYear} ${lead.vehicleMake} ${lead.vehicleModel}. Skade: ${lead.damageType}. Rybaar: ${lead.drivable ? 'Ja' : 'Nee'}. Ligging: ${lead.location}. Foto?s: ${lead.photosCount || 0}. Voorkeurdatum: ${lead.preferredDate}.`,
      });
      const estimateTxt = estimateFromLead(lang, lead);
      const bookingTxt = t(lang, {
        en: 'I?ve pencilled you in for a free 15?20 minute assessment. We?ll confirm by email/SMS. Do you want directions to our workshop?',
        af: 'Ek het jou geboek vir ?n gratis 15?20 minute assessering. Ons bevestig per e-pos/SMS. Wil jy rigtings na ons werkswinkel h??',
      });
      const reply: AgentMessage = { role: 'assistant', content: `${summary}\n\n${estimateTxt}\n\n${bookingTxt}` };
      return { reply, updatedSession: session, quickReplies: toQuickReplies(lang) };
    }
    case 'update': {
      const reply: AgentMessage = { role: 'assistant', content: jobUpdate(lang, text) };
      return { reply, updatedSession: session, quickReplies: toQuickReplies(lang) };
    }
    case 'claims': {
      const reply: AgentMessage = { role: 'assistant', content: claims(lang) };
      return { reply, updatedSession: session, quickReplies: toQuickReplies(lang) };
    }
    case 'turnaround': {
      const reply: AgentMessage = { role: 'assistant', content: turnaround(lang) };
      return { reply, updatedSession: session, quickReplies: toQuickReplies(lang) };
    }
    case 'tips': {
      const reply: AgentMessage = { role: 'assistant', content: tips(lang) };
      return { reply, updatedSession: session, quickReplies: toQuickReplies(lang) };
    }
    case 'greeting':
    default: {
      const reply: AgentMessage = { role: 'assistant', content: greet(lang) };
      return { reply, updatedSession: session, quickReplies: toQuickReplies(lang) };
    }
  }
}

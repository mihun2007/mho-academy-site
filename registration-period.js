(function () {
  const COURSE_IDS = ['ORNI', 'Coarde', 'Aerofone', 'Dirijor'];
  const DEFAULT_TIME_ZONE = 'Europe/Chisinau';
  const asDate = value => {
    try { const date = value?.toDate ? value.toDate() : new Date(value); return Number.isNaN(date.getTime()) ? null : date; } catch { return null; }
  };
  function status(setting, now = new Date()) {
    if (!setting) return { key:'unconfigured', open:true };
    if (setting.manuallyClosed === true || setting.mode === 'closed') return { key:'closed', open:false };
    const start = asDate(setting.startAt), end = asDate(setting.endAt);
    if (!start || !end || end <= start) return { key:'invalid', open:false };
    if (now < start) return { key:'scheduled', open:false, start, end };
    if (now > end) return { key:'expired', open:false, start, end };
    return { key:'open', open:true, start, end };
  }
  function zoneParts(date, timeZone = DEFAULT_TIME_ZONE) {
    const parts = new Intl.DateTimeFormat('en-CA',{ timeZone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23' }).formatToParts(date);
    return Object.fromEntries(parts.filter(part => part.type !== 'literal').map(part => [part.type,part.value]));
  }
  function toDateTimeLocal(value, timeZone = DEFAULT_TIME_ZONE) {
    const date=asDate(value); if(!date)return ''; const p=zoneParts(date,timeZone); return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
  }
  function fromDateTimeLocal(value, timeZone = DEFAULT_TIME_ZONE) {
    const match=String(value||'').match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/); if(!match)return null;
    const [,y,m,d,h,min]=match.map(Number); const target=Date.UTC(y,m-1,d,h,min); let candidate=new Date(target);
    for(let i=0;i<3;i+=1){const p=zoneParts(candidate,timeZone);const represented=Date.UTC(+p.year,+p.month-1,+p.day,+p.hour,+p.minute);candidate=new Date(candidate.getTime()+(target-represented));}
    const check=zoneParts(candidate,timeZone); return +check.year===y&&+check.month===m&&+check.day===d&&+check.hour===h&&+check.minute===min?candidate:null;
  }
  function format(value, locale='ro-RO', timeZone=DEFAULT_TIME_ZONE) {
    const date=asDate(value); return date ? new Intl.DateTimeFormat(locale,{timeZone,day:'numeric',month:'long',year:'numeric',hour:'2-digit',minute:'2-digit'}).format(date) : '—';
  }
  window.MHORegistrationPeriod={COURSE_IDS,DEFAULT_TIME_ZONE,asDate,status,toDateTimeLocal,fromDateTimeLocal,format};
})();

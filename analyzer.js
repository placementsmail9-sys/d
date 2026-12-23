// BriefReady analyser: rule-based, never guesses. Every Confirmed/Unclear item quotes the original text.
const N="one|two|three|four|five|six|seven|eight|nine|ten|single|\\d+";
const MON="(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*";
const CATS=[
{k:"Deliverable type",pri:1,verb:"Deliver:",conf:[/\b(landing page|website|web site|web app|mobile app|online store|e-?commerce (?:site|store)|portfolio site|blog|dashboard|redesign|chatbot|booking system|app)\b/gi],miss:"The request does not say exactly what is being delivered.",q:"What exactly should be delivered?"},
{k:"Pages / screens",pri:1,verb:"Create pages:",conf:[new RegExp("\\b(?:"+N+")[- ]pages?\\b","gi"),/\b(?:home|about(?: us)?|contact(?: us)?|services|pricing|gallery|portfolio|faq|blog|shop|products)(?:\s*(?:,|and|&)\s*(?:home|about(?: us)?|contact(?: us)?|services|pricing|gallery|portfolio|faq|blog|shop|products))+(?:\s+pages?)?/gi],miss:"No page count or page list is given.",q:"How many pages or screens are needed, and which ones?"},
{k:"Features",pri:1,verb:"Implement:",conf:[/\b(login|sign[- ]?up|user accounts?|contact form|booking|appointments?|online payments?|payment gateway|checkout|shopping cart|search|admin (?:panel|dashboard)|newsletter|live chat|chat|multi-?language|multilingual|seo|analytics|whatsapp|notifications?|reviews?|testimonials?|map)\b/gi],unc:[/\b(etc\.?|and so on|and more|some|a few|several|various|basic|standard|everything)\b/gi],why:"Scope word that does not say what is included.",miss:"No features are stated.",q:"Which features are must-have for launch, and which can wait?"},
{k:"Deadline",pri:1,verb:"Meet deadline:",conf:[new RegExp("\\b(?:by|before|on|until|due)\\s+(?:(?:next\\s+)?(?:mon|tues|wednes|thurs|fri|satur|sun)day|(?:\\d{1,2}(?:st|nd|rd|th)?\\s+)?"+MON+"(?:\\s+\\d{1,2}(?:st|nd|rd|th)?)?|\\d{1,2}[/-]\\d{1,2}(?:[/-]\\d{2,4})?|(?:the )?end of (?:the )?(?:week|month))|\\b(?:within|in)\\s+(?:"+N+")\\s+(?:days?|weeks?|months?)\\b","gi")],unc:[/\b(asap|as soon as possible|quickly|quick|urgent(?:ly)?|soon|fast|rush|immediately|right away|shortly)\b/gi],why:"Time word with no date attached.",miss:"No deadline or milestones are given.",q:"What is the exact delivery date, and are there milestones?"},
{k:"Budget",pri:2,verb:"Stay within:",conf:[/(?:[$€£₹]|rs\.?\s|inr\s|usd\s)\s?\d[\d,.]*\s?(?:k|lakhs?)?|\b\d[\d,.]*\s?(?:dollars|usd|inr|rupees)\b/gi],unc:[/\b(cheap|affordable|low[- ]cost|budget[- ]friendly|reasonable (?:price|rate))\b/gi],why:"Price word with no amount.",miss:"No budget or fee is mentioned.",q:"What is the budget or fee range?"},
{k:"Content & responsibilities",pri:1,verb:"Responsibility:",conf:[/\b(?:i|we|you|client|they)\s+(?:will|'ll|can|shall)\s+(?:provide|send|supply|share|write|give|handle|take care of)[^.\n]*/gi],miss:"It is not stated who provides text, images or logo.",q:"Who provides the text, images and logo, and by when?"},
{k:"Design direction",pri:2,verb:"Follow reference:",conf:[/\b(?:similar to|inspired by|like)\s+(?:https?:\/\/\S+|[A-Z][\w.]*\w)/g,/https?:\/\/\S+/g],unc:[/\b(modern|simple|clean|nice|good[- ]looking|beautiful|attractive|professional|sleek|minimal(?:ist)?|premium|elegant|catchy|user[- ]friendly|intuitive|easy(?: to use)?|engaging|stylish|fresh|cool|great|awesome|high[- ]quality|top[- ]notch)\b/gi],why:"Subjective term; different people picture different things.",miss:"No style, brand or example references are given.",q:"Can you share 2–3 example sites you like and describe the look you want?"},
{k:"Platform / constraints",pri:2,verb:"Use / comply:",conf:[/\b(wordpress|shopify|wix|squarespace|webflow|react|next\.?js|vue|angular|laravel|django|flutter|figma|html|node|php|python|ios|android|mobile[- ]friendly|responsive|accessible|wcag|gdpr)\b/gi],miss:"No platform, hosting or technical constraints are given.",q:"Is there a required platform, hosting or domain, and any device or accessibility needs?"},
{k:"Audience",pri:3,verb:"Design for:",conf:[/\b(?:for|targeting|aimed at|audience is)\s+(?:our\s+|my\s+)?(?:customers|students|clients|users|patients|parents|small businesses|startups|restaurants|developers|teachers|members|visitors|shoppers)\b/gi],miss:"The target audience is not stated.",q:"Who will use this, and what should they be able to do?"},
{k:"Definition of done",pri:1,verb:"Accept when:",conf:[/\b(?:done when|complete when|acceptance criteria|definition of done|sign[- ]off|approved by)\b[^.\n]*/gi],miss:"There is no definition of done.",q:"How will we both agree the work is finished and accepted?"},
{k:"Revisions & support",pri:3,verb:"Include:",conf:[new RegExp("\\b(?:"+N+")\\s+(?:rounds? of )?(?:revisions?|changes)|\\bmaintenance\\b[^.\\n]*","gi")],miss:"Revision rounds and post-launch support are not mentioned.",q:"How many revision rounds are included, and is post-launch support part of this?"}
];
function find(re,t){re.lastIndex=0;const o=[];let m;while((m=re.exec(t))){o.push({q:m[0].replace(/[\s,;.]+$/,""),i:m.index});if(!m[0].length)re.lastIndex++}return o}
function dedupe(a){const s=new Set();return a.sort((x,y)=>x.i-y.i).filter(m=>{const k=m.q.toLowerCase();if(s.has(k))return false;s.add(k);return true})}

function analyze(t){
 const res=CATS.map(c=>({...c,conf:dedupe((c.conf||[]).flatMap(r=>find(r,t))),unc:dedupe((c.unc||[]).flatMap(r=>find(r,t)))}));
 const cnt={Confirmed:0,Unclear:0,Missing:0},rows=[],ranges=[];
 res.forEach(c=>{
  c.conf.forEach(m=>{cnt.Confirmed++;rows.push({cat:c.k,status:"Confirmed",quote:m.q,note:"Stated in the request."});ranges.push({i:m.i,len:m.q.length,t:"c"})});
  c.unc.forEach(m=>{cnt.Unclear++;rows.push({cat:c.k,status:"Unclear",quote:m.q,note:c.why});ranges.push({i:m.i,len:m.q.length,t:"u"})});
  if(!c.conf.length&&!c.unc.length){cnt.Missing++;rows.push({cat:c.k,status:"Missing",quote:null,note:c.miss})}
 });
 ranges.sort((a,b)=>a.i-b.i);
 const b=["PROJECT BRIEF (draft)","Built only from details stated in the request. Anything else is To be confirmed.",""];
 res.forEach(c=>b.push(c.k+": "+(c.conf.length?c.conf.map(m=>m.q).join("; "):"To be confirmed")+(c.unc.length?"  (vague wording to clarify: "+c.unc.map(m=>m.q).join(", ")+")":"")));
 const l=["DELIVERABLES CHECKLIST",""];
 res.forEach(c=>{c.conf.forEach(m=>l.push("[ ] "+c.verb+" "+m.q));if(!c.conf.length||c.unc.length)l.push("[ ] To be confirmed: "+c.k)});
 const P={1:"High",2:"Medium",3:"Low"};
 const q=res.filter(c=>!c.conf.length||c.unc.length).sort((a,b)=>a.pri-b.pri).map((c,i)=>{
  const w=c.unc.slice(0,2).map(m=>"\u201c"+m.q+"\u201d").join(" and ");
  return (i+1)+". ["+P[c.pri]+"] "+(w?"You wrote "+w+". ":"")+c.q});
 const qs=["Hi, before I start, a few quick questions so we both expect the same result:",""].concat(q).join("\n");
 return{rows,cnt,ranges,brief:b.join("\n"),chk:l.join("\n"),qs};
}
module.exports={analyze};

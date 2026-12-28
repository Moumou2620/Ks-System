// ── SUPABASE CONFIG ──
const SB_URL='https://oiumrheethkalyohvjvr.supabase.co';
const SB_KEY='sb_publishable_DWyEFCtPZZyPkqgJnXF-ZQ_ItUHSsRb';

// "Husk mig": med flueben bliver man logget ind, uden glemmes login, når appen lukkes.
// Adgangskoden gemmes aldrig her. Det klarer telefonens egen kodehusker.
const huskMig=()=>localStorage.getItem('huskMig')!=='0';
const loginLager={
  getItem:k=>sessionStorage.getItem(k)??localStorage.getItem(k),
  setItem:(k,v)=>{const h=huskMig();(h?localStorage:sessionStorage).setItem(k,v);(h?sessionStorage:localStorage).removeItem(k);},
  removeItem:k=>{sessionStorage.removeItem(k);localStorage.removeItem(k);}
};
const sb=supabase.createClient(SB_URL,SB_KEY,{auth:{storage:loginLager}});

// ── FAGGRUPPER ──
const FAGS=[
  {id:'toemrer',kode:'TØ',navn:'Tømrer',emoji:'🪚',farve:'#e67e22',desc:'Træ, konstruktioner, vinduer, døre'},
  {id:'murer',kode:'MU',navn:'Murer',emoji:'🧱',farve:'#c0392b',desc:'Murværk, beton, puds, fliser'},
  {id:'vvs',kode:'VVS',navn:'VVS',emoji:'🔧',farve:'#2980b9',desc:'Rør, sanitet, varme, ventilation'},
  {id:'el',kode:'EL',navn:'Elektriker',emoji:'⚡',farve:'#f39c12',desc:'El-installation, belysning, tavler'},
  {id:'maler',kode:'MA',navn:'Maler',emoji:'🎨',farve:'#8e44ad',desc:'Maling, tapetsering, spartling'},
  {id:'gulv',kode:'GU',navn:'Gulvlægger',emoji:'🪵',farve:'#795548',desc:'Gulve, parket, vinyl, tæpper'},
  {id:'smed',kode:'SM',navn:'Smed',emoji:'⚙️',farve:'#607d8b',desc:'Metal, stål, gelændere, beslag'},
  {id:'stillads',kode:'ST',navn:'Stillads',emoji:'🏗️',farve:'#ff7043',desc:'Stillads, lift, adgang'},
  {id:'isolering',kode:'IS',navn:'Isolering',emoji:'🌡️',farve:'#00bcd4',desc:'Isolering, dampspærre'},
  {id:'tag',kode:'TAG',navn:'Tagdækker',emoji:'🏠',farve:'#4caf50',desc:'Tag, tagpap, inddækning'},
  {id:'blik',kode:'BL',navn:'Blikkenslager',emoji:'💧',farve:'#26c6da',desc:'Tagrender, nedløb'},
  {id:'kloak',kode:'KL',navn:'Kloakmester',emoji:'🚰',farve:'#5d4037',desc:'Kloak, dræn, brønde'},
  {id:'glar',kode:'GL',navn:'Glarmester',emoji:'🪟',farve:'#80cbc4',desc:'Ruder, facadeglas'},
  {id:'beton',kode:'BE',navn:'Beton/Støb',emoji:'🏛️',farve:'#90a4ae',desc:'Betonstøbning'},
  {id:'facade',kode:'FA',navn:'Facade',emoji:'🏢',farve:'#66bb6a',desc:'Facadeentreprise'},
  {id:'lift',kode:'LI',navn:'Lift/Kran',emoji:'🦺',farve:'#ffa726',desc:'Liftoperatør'},
  {id:'jord',kode:'JO',navn:'Jordarbejde',emoji:'🚜',farve:'#a1887f',desc:'Udgravning, jord'},
  {id:'andet',kode:'AN',navn:'Andet',emoji:'🔩',farve:'#9e9e9e',desc:'Andre faggrupper'},
];

// ── STATUSSER ──
// Farver der kan skelnes ved farveblindhed (Okabe-Ito). Form og tegn: se access.js
const STS=[
  {id:'fejl',navn:'Fejl & Mangler',farve:'#c43c00'},
  {id:'fremtid',navn:'Fremtidigt arbejde',farve:'#0072b2'},
  {id:'godkendt',navn:'Godkendt',farve:'#009e73'},
  {id:'igangvaer',navn:'Igangværende',farve:'#e69f00'},
  {id:'afventer',navn:'Afventer materialer',farve:'#cc79a7'},
];

// Role colors
const RC={admin:'#ffa502',bruger:'#4a9eff',gaest:'#7a8aaa'};

// ── PERMISSIONS ──
const PERMS={
  admin:['view','add','edit_own','edit_any','delete','approve','export','rename','upload','edit_proj','manage'],
  bruger:['view','add','edit_own','export'],
  gaest:['view']
};

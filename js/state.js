// ── GLOBAL STATE ──
// Delt mellem alle moduler.

// Current user (login)
let CU=null;

// Current project
let CP=null;

// Current markers for åbnet projekt
let CMkrs=[];

// Current page names: {pageNum: name}
let CPgN={};

// User profile cache (id -> display_name)
let CPrf={};

// All profiles (loaded fra dashboard)
let AllProf=[];

// Realtime subscriptions
let CSubs=[];

// Chat state
let actCT=null;     // 'project' | 'direct'
let actCId=null;    // id af projekt eller modtager
let cPendImgs=[];   // ventende billeder før send
let unread={};      // {senderId: count}

// App state - alt der hører til tegning/canvas
const A={
  zoom:1,           // canvas zoom
  mode:'add',       // 'add' | 'select'
  sF:'toemrer',     // selected fag (default)
  sS:'fejl',        // selected status (default)
  sM:null,          // selected marker id
  eMId:null,        // editing marker id
  pC:null,          // pending coordinate ved klik
  mPh:[],           // photos i åben modal
  fM:'all',         // filter mode: 'all' | 'fag' | 'st'
  fV:'all',         // filter value
  pdfd:null,        // PDF document
  pgR:false,        // page rendering in progress
  rF:new Set(),     // rapport: valgte fag
  rS:new Set(),     // rapport: valgte status
  rP:new Set(),     // rapport: valgte sider
  rPg:null,         // rename page num
  tP:0,             // total pages
  cP:1,             // current page
};

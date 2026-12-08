/* PennRadiant.com website — shared components (React 18 + Babel).
   Exported to window for every page. Catalog links point to catalog.pennradiant.com. */
const { useState, useEffect } = React;

/* ---- icons (Lucide-style inline SVG) ---- */
const I = {
  search:(p)=><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>,
  phone:(p)=><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.9.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/></svg>,
  user:(p)=><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>,
  menu:(p)=><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M4 6h16M4 12h16M4 18h16"/></svg>,
  chevR:(p)=><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}><path d="m9 18 6-6-6-6"/></svg>,
  chevD:(p)=><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}><path d="m6 9 6 6 6-6"/></svg>,
  x:(p)=><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M18 6 6 18M6 6l12 12"/></svg>,
  check:(p)=><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M20 6 9 17l-5-5"/></svg>,
};
const A = "../assets";
const CAT = "https://catalog.pennradiant.com";
/* internal site search — routes to search.html (finds parts on our site, not the catalog) */
function goSearch(v){ const t=(v||"").trim(); window.location.href = "search.html" + (t ? "?q="+encodeURIComponent(t) : ""); }

function Button({ variant="red", size, children, ...rest }) {
  return <button className={["btn","btn-"+variant,size==="lg"?"btn-lg":size==="sm"?"btn-sm":""].join(" ")} {...rest}>{children}</button>;
}

/* ---- navigation model (real PRP nav) ---- */
const NAV = [
  { label:"Home", href:"index.html" },
  { label:"Gas Heating", href:"gas-heating.html" },
  { label:"Electric Heating", href:"electric-heating.html" },
  { label:"Parts", href:"parts.html", sub:[
    ["Heater Parts", null],
    ["Space Ray Heater Parts", "space-ray-parts.html"],
    ["Heat Wagon Heater Parts", "heat-wagon-parts.html"],
    ["Sure Flame Heater Parts", "sure-flame-parts.html"],
    ["Replacement Elements", null],
    ["Aitken Replacement Elements", "aitken-elements.html"],
    ["Fostoria / TPI Elements", "fostoria-elements.html"],
  ]},
  { label:"Cooling", href:"cooling.html" },
  { label:"Services", sub:[
    ["History", "history.html"],
    ["Sample Quote / Invoice", "quote-invoice.html"],
    ["Product Manuals", "product-manuals.html"],
    ["Spec Sheets", "spec-sheets.html"],
    ["Territories", "territories.html"],
    ["Railcar Thaw Sheds", "railcar-thaw-shed.html"],
    ["Penn Radiant YouTube", "https://www.youtube.com/@PennRadiant"],
    ["Privacy Policy", "privacy.html"],
  ]},
  { label:"Contact", href:"contact.html" },
];

function Header({ active }) {
  const ext = (h)=> /^https?:/.test(h);
  /* phone/tablet menu (see mobile.css) — desktop keeps the hover dropdowns */
  const [open,setOpen] = useState(false);
  const [sub,setSub] = useState(null);
  const toggleSub = (label)=> setSub(s=> s===label ? null : label);
  useEffect(()=>{
    document.documentElement.classList.toggle("menu-open", open);
    if(!open){ setSub(null); return; }
    const key = (e)=>{ if(e.key==="Escape") setOpen(false); };
    const mq = window.matchMedia("(min-width:901px)");
    const wide = ()=>{ if(mq.matches) setOpen(false); };
    document.addEventListener("keydown", key);
    mq.addEventListener("change", wide);
    return ()=>{ document.removeEventListener("keydown", key); mq.removeEventListener("change", wide); document.documentElement.classList.remove("menu-open"); };
  },[open]);
  return (
    <header className={"hdr hdr-blue"+(open?" open":"")}>
      <div className="wrap hdr-main">
        <div className="left">
          <button className="burger" aria-label={open?"Close menu":"Open menu"} aria-expanded={open} aria-controls="site-nav" onClick={()=>setOpen(o=>!o)}>{open ? <I.x width="26" height="26"/> : <I.menu width="26" height="26"/>}</button>
          <a href="index.html"><img className="hdr-logo" src={A+"/logos/pennradiant-red.png"} alt="PennRadiant.com"/></a>
          <img className="lf" src={A+"/logos/usa-flag.png"} alt="USA"/>
        </div>
        <a className="contact" href="tel:18004382503" aria-label="Call 1.800.438.2503">
          <span className="phone"><I.phone/>1.800.438.2503</span>
        </a>
      </div>
      <nav className="hdr-nav navy" id="site-nav"><div className="wrap">
        {NAV.map((n,idx)=>(
          <div className={"navitem"+(sub===n.label?" sub-open":"")} key={idx}>
            <a className={active===n.label?"active":""} href={n.href||"#"} {...(n.external?{target:"_blank",rel:"noreferrer"}:{})} onClick={e=>{ if(!n.href){ e.preventDefault(); toggleSub(n.label); } }}>
              {n.label}{n.sub && <I.chevD className="caret"/>}
            </a>
            {n.sub && <button className="navsub" aria-label={(sub===n.label?"Hide ":"Show ")+n.label+" menu"} aria-expanded={sub===n.label} onClick={()=>toggleSub(n.label)}><I.chevD width="22" height="22"/></button>}
            {n.sub && (
              <div className={"dropdown"+(n.sub.length>9?" two":"")}>
                {n.sub.map(([label,href,mod],j)=>(
                  href
                    ? <a key={j} className={mod==="sub"?"dd-sub":undefined} href={href} {...(ext(href)?{target:"_blank",rel:"noreferrer"}:{})}>{label}</a>
                    : <div key={j} className="dd-head">{label}</div>
                ))}
              </div>
            )}
          </div>
        ))}
        <div className="nav-cta">
          <a className="btn btn-red" href="contact.html">Request a Quote</a>
          <a className="btn btn-ghost" href="tel:18004382503"><I.phone width="18" height="18"/>1.800.438.2503</a>
        </div>
        <span className="nav-tagline">Built to Last in the USA · <b>Since 1965</b></span>
      </div></nav>
      <div className="nav-shade" onClick={()=>setOpen(false)}></div>
      <div className="searchbar"><div className="wrap inner">
        <I.search width="18" height="18" style={{color:"var(--prp-gray-500)"}}/>
        <input id="site-search" aria-label="Search parts" enterKeyHint="search" autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder="Search parts — part # or item name…" onKeyDown={e=>{if(e.key==="Enter")goSearch(e.target.value);}}/>
        <a className="btn btn-red btn-sm" onClick={()=>goSearch(document.getElementById("site-search").value)} style={{cursor:"pointer"}}><I.search className="btn-ic" width="20" height="20"/><span className="btn-tx">Search</span></a>
        <a className="btn btn-outline btn-sm" href="contact.html">Request a Quote</a>
      </div></div>
    </header>
  );
}

/* ---- rotating banners ---- */
const BANNERS = [
  { img:A+"/headers/parts.jpg",        alt:"Infrared Tube Heater Parts",                            href:"parts.html" },
  { img:A+"/headers/elements.jpg",     alt:"Metal Sheath Replacement Heating Elements",             href:"electric-heating.html" },
  { img:A+"/headers/restaurant.jpg",   alt:"Restaurant & Hospitality Heaters — Wind Blocker Series",href:"gas-heating.html" },
  { img:A+"/headers/cng.jpg",          alt:"CNG Approved Infrared Tube Heaters",                    href:"gas-heating.html" },
  { img:A+"/headers/railcar.jpg",      alt:"Railcar Thaw Sheds",                                    href:"railcar-thaw-shed.html" },
  { img:A+"/headers/direct-fired.jpg", alt:"Industrial Radiant Heaters",                            href:"gas-heating.html" },
  { img:A+"/headers/carwash.jpg",      alt:"Car / Truck Wash Tube Heaters — Built for Harsh Environments", href:"gas-heating.html" },
  { img:A+"/headers/electric.jpg",     alt:"Electric Infrared & Space Heaters",                     href:"electric-heating.html" },
];
function BannerCarousel() {
  const [i,setI]=useState(0); const [paused,setPaused]=useState(false);
  useEffect(()=>{ if(paused)return; const t=setInterval(()=>setI(p=>(p+1)%BANNERS.length),5000); return ()=>clearInterval(t); },[paused]);
  const go=(n)=>setI((n+BANNERS.length)%BANNERS.length);
  const open=(h)=> /^https?:/.test(h)?window.open(h,"_blank"):(window.location.href=h);
  /* phones: swipe left/right to change banners */
  const touch=React.useRef(null);
  const swipeStart=(e)=>{ const t=e.touches[0]; touch.current=[t.clientX,t.clientY]; };
  const swipeEnd=(e)=>{ if(!touch.current)return; const t=e.changedTouches[0]; const dx=t.clientX-touch.current[0], dy=t.clientY-touch.current[1]; touch.current=null; if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)*1.5){ setPaused(true); go(i+(dx<0?1:-1)); } };
  return (
    <section className="carousel" onMouseEnter={()=>setPaused(true)} onMouseLeave={()=>setPaused(false)} onTouchStart={swipeStart} onTouchEnd={swipeEnd}>
      <div className="carousel-track">
        {BANNERS.map((b,idx)=>(
          <button key={idx} className={"slide"+(idx===i?" active":"")} tabIndex={idx===i?0:-1} aria-hidden={idx!==i} aria-label={b.alt} onClick={()=>open(b.href)}>
            <picture><source media="(max-width:430px)" srcSet={b.img.replace("/headers/","/headers/phone/")}/><img src={b.img} alt={b.alt}/></picture>
          </button>
        ))}
        <button className="car-arrow left" aria-label="Previous" onClick={()=>go(i-1)}><I.chevR width="24" height="24" style={{transform:"rotate(180deg)"}}/></button>
        <button className="car-arrow right" aria-label="Next" onClick={()=>go(i+1)}><I.chevR width="24" height="24"/></button>
        <div className="car-dots">{BANNERS.map((_,idx)=>(<button key={idx} className={"dot"+(idx===i?" on":"")} aria-label={"Banner "+(idx+1)} onClick={()=>go(idx)}/>))}</div>
      </div>
      <div className="car-cap">
        <button aria-label="Previous banner" onClick={()=>{setPaused(true);go(i-1);}}><I.chevR width="24" height="24" style={{transform:"rotate(180deg)"}}/></button>
        <a href={BANNERS[i].href}>{BANNERS[i].alt.split(" — ").map((t,j)=>(j?<small key={j}>{t}</small>:<b key={j}>{t}</b>))}</a>
        <button aria-label="Next banner" onClick={()=>{setPaused(true);go(i+1);}}><I.chevR width="24" height="24"/></button>
      </div>
    </section>
  );
}

function IntroBand() {
  return (
    <section className="introband"><div className="wrap intro-inner">
      <div className="intro-copy">
        <h1 className="intro-h1">Industrial Infrared <span>Heating &amp; Cooling</span> Solutions</h1>
        <p>Serving industrial heating &amp; cooling since 1965 — gas-fired and electric heaters, replacement parts, fans and portable cooling. Built to last, in the USA.</p>
      </div>
    </div></section>
  );
}

function PartsFinder() {
  return (
    <section className="pf"><div className="wrap pf-inner">
      <img className="pf-icon" src={A+"/products/cat-parts.jpg"} alt=""/>
      <div className="pf-lbl">Replacement<b>Parts Finder</b></div>
      <div className="pf-field">
        <div className="h">Quickly find parts from our entire catalog!</div>
        <div className="pf-input">
          <I.search width="20" height="20"/>
          <input id="pf-search" aria-label="Part number or item name" enterKeyHint="search" autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder="Part # or Item Name" onKeyDown={e=>{if(e.key==="Enter")goSearch(e.target.value);}}/>
          <a className="btn btn-red btn-sm" onClick={()=>goSearch(document.getElementById("pf-search").value)} style={{cursor:"pointer"}}>Find</a>
        </div>
      </div>
    </div></section>
  );
}

const BRANDS = ["space-ray.png","heat-wagon.png","sure-flame.png","sunstar.png","fostoria.jpg","tpi.png","aitken.png","schaefer.png","prokool.png","waycool.png"].map(f=>A+"/brands/"+f);
function BrandWall() {
  return (
    <section className="wrap section">
      <div className="wall-title">Authorized distributor &amp; parts source for</div>
      <div className="wall">{BRANDS.map((s,i)=>(<div className="cell" key={i}><img src={s} alt=""/></div>))}</div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="ft">
      <div className="wrap ft-grid">
        <div>
          <img className="ft-logo" src={A+"/logos/pennradiant-logo.png"} alt="PennRadiant.com"/>
          <p>Penn Radiant's broad range of commercial &amp; industrial HVAC products spans gas-fired and electric heaters, replacement parts, and cooling equipment — fans, portable A/C and evaporative coolers.</p>
        </div>
        <div><h4>Products</h4><ul>
          <li><a href="gas-heating.html">Gas Heating</a></li>
          <li><a href="electric-heating.html">Electric Heating</a></li>
          <li><a href="parts.html">Parts</a></li>
          <li><a href="cooling.html">Cooling</a></li>
          <li><a href="railcar-thaw-shed.html">Thaw Sheds</a></li>
        </ul></div>
        <div><h4>Company</h4><ul>
          <li><a href="history.html">History</a></li>
          <li><a href="contact.html">Contact</a></li>
          <li><a href="product-manuals.html">Product Manuals</a></li>
          <li><a href="territories.html">Territories</a></li>
          <li><a href="https://www.youtube.com/@PennRadiant" target="_blank" rel="noreferrer">YouTube</a></li>
        </ul></div>
        <div>
          <h4>Contact</h4>
          <div className="contact-meta" style={{fontSize:"14.5px"}}>
            <div><a href="tel:18004382503" style={{color:"#fff",fontWeight:800}}>1.800.438.2503</a></div>
            <div style={{color:"#9aa6b0"}}>Fax: 412.635.8016</div>
            <div><a href="mailto:info@pennradiant.com">info@pennradiant.com</a></div>
          </div>
          <div className="ft-addr">
            <b>Shipping</b>8105 Perry Highway, Pittsburgh PA 15237
            <b>Mailing</b>PO Box 1354, Wexford PA 15090
          </div>
        </div>
      </div>
      <div className="wrap ft-bottom">
        <span>© 2025 Penn Radiant Products. All rights reserved.</span>
        <span>Proudly American-made since 1965</span>
      </div>
    </footer>
  );
}

/* ---- phones & tablets: never leave a single word alone on a last line ----
   Ties the last two words of headings, paragraphs and card text together.
   Runs after each render; desktop text is left alone. */
(function keepLastWordsTogether(){
  const SEL = "h1,h2,h3,h4,p,li,td,dd,figcaption,.desc,.sub,.nm,.d,.t,.v,.h,.cf,.cap,.lbl,.eb,.eyebrow,.wall-title,.iw-note,.spec,.consent span,.m b,.tx b,.tx span,.mk-item span,.legend a,.doc-list a";
  const tie = (el)=>{
    if(el.closest(".hdr") || !/\S\s+\S+\s+\S/.test(el.textContent)) return;
    const nodes=[]; const w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT); while(w.nextNode()) nodes.push(w.currentNode);
    nodes.forEach(n=>{                             // keep 26k–160k whole, and never start a line with "·"
      const v=n.data.replace(/(\w)–(?=\w)/g,"$1\u2060–\u2060").replace(/ · /g,"\u00a0· ");
      if(v!==n.data) n.data=v;
    });
    let tail="";                                   // text seen so far, reading backwards
    for(let i=nodes.length-1;i>=0;i--){
      const d=nodes[i].data;
      for(let j=d.length-1;j>=0;j--){
        if(d[j]==="\u00a0" && tail) return;        // already tied
        if(/\s/.test(d[j])){
          if(!tail) continue;
          const before=(el.textContent.slice(0,el.textContent.lastIndexOf(tail)).trim().split(/\s/).pop()||"");
          if(before.length+tail.length<=24) nodes[i].data=d.slice(0,j).replace(/\s+$/,"")+"\u00a0"+d.slice(j+1);
          return;
        }
        tail=d[j]+tail;
      }
    }
  };
  let t=null;
  const run = ()=>{ t=null; if(window.innerWidth<=900) document.querySelectorAll("#root :is("+SEL+")").forEach(tie); };
  const root=document.getElementById("root");
  if(root) new MutationObserver(()=>{ if(!t) t=setTimeout(run,60); }).observe(root,{childList:true,subtree:true});
})();

Object.assign(window, { PRP_I:I, PRPButton:Button, Header, Footer, BannerCarousel, IntroBand, PartsFinder, BrandWall, PRP_CAT:CAT, PRP_A:A });

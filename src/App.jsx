import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Activity, ArrowLeft, ArrowRight, BarChart3, Check, ChevronRight, Copy, Dumbbell, ExternalLink, Eye, Link2, LogOut, Plus, Save, Settings2, Sparkles, Star, Trophy, Users, X, Volume2, VolumeX } from 'lucide-react';
import { defaultSlides, emptyEmployee } from './data';
import { deleteEmployee, getPublishedEmployee, listEmployees, saveEmployee } from './store';
import { hasSupabase, supabase } from './supabase';

const money = n => new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0}).format(Number(n)||0);
const num = n => new Intl.NumberFormat('en-US').format(Number(n)||0);
const baseUrl = () => window.location.origin + window.location.pathname;

export default function App() {
  const [route,setRoute] = useState(window.location.hash || '#/admin');
  const [rows,setRows] = useState([]);
  const [editing,setEditing] = useState(null);
  const [busy,setBusy] = useState(false);
  const [notice,setNotice] = useState('');
  const [session,setSession] = useState(null);
  const [authEmail,setAuthEmail] = useState('');
  const [authPassword,setAuthPassword] = useState('');
  const [authError,setAuthError] = useState('');
  const [publicEmployee,setPublicEmployee] = useState(null);
  const [publicError,setPublicError] = useState('');
  const [showEditor,setShowEditor] = useState(false);
  const [activeTab,setActiveTab] = useState('overview');

  useEffect(() => {
    const change = () => setRoute(window.location.hash || '#/admin');
    window.addEventListener('hashchange',change);
    return () => window.removeEventListener('hashchange',change);
  },[]);
  useEffect(() => {
    if (!hasSupabase) return;
    supabase.auth.getSession().then(({data}) => setSession(data.session));
    const {data:{subscription}} = supabase.auth.onAuthStateChange((_event,s) => setSession(s));
    return () => subscription.unsubscribe();
  },[]);
  const isPublic = route.startsWith('#/wrapped/');
  const slug = isPublic ? decodeURIComponent(route.replace('#/wrapped/','').split('?')[0]) : '';
  useEffect(() => {
    if (isPublic) getPublishedEmployee(slug).then(x => {setPublicEmployee(x);setPublicError(x?'':'This Fit Wrapped is unavailable or has not been published yet.');})
      .catch(e => setPublicError(e.message));
    else setPublicEmployee(null);
  },[isPublic,slug]);
  async function refresh() {
    try { setRows(await listEmployees()); }
    catch(e) { setNotice(e.message); }
  }
  useEffect(() => { if (!isPublic) refresh(); },[isPublic,session]);
  async function signIn(e) {
    e.preventDefault(); setAuthError('');
    const {error} = await supabase.auth.signInWithPassword({email:authEmail,password:authPassword});
    if (error) setAuthError(error.message);
  }
  async function signOut() { await supabase.auth.signOut(); }
  async function save(item) {
    setBusy(true);
    try {
      const saved = await saveEmployee(item);
      setEditing(saved); await refresh();
      setNotice(saved.status === 'published' ? 'Wrapped published. Your employee link is ready.' : 'Draft saved.');
      return saved;
    } catch(e) { setNotice(e.message); throw e; }
    finally { setBusy(false); }
  }
  async function remove(id) {
    if (!confirm('Delete this employee Wrapped? This cannot be undone.')) return;
    try { await deleteEmployee(id); await refresh(); setNotice('Employee Wrapped deleted.'); }
    catch(e) { setNotice(e.message); }
  }
  function openEditor(item) { setEditing(item ? structuredClone(item) : emptyEmployee()); setShowEditor(true); }
  function goAdmin() { window.location.hash = '#/admin'; }

  if (isPublic) return publicEmployee ? <WrappedPlayer employee={publicEmployee}/> : <div className="public-loading"><div className="brand-mark">F</div><h2>{publicError || 'Loading your year...'}</h2><p>FIT ATHLETIC · FIT WRAPPED 2026</p></div>;

  if (hasSupabase && !session) return <div className="auth-shell"><div className="auth-card"><div className="brand-mark">F</div><p className="eyebrow">FIT ATHLETIC · LITTLE ITALY</p><h1>Fit Wrapped<span> 2026</span></h1><p className="muted">Sign in to manage employee stories.</p><form onSubmit={signIn} className="stack"><label>Email<input type="email" value={authEmail} onChange={e=>setAuthEmail(e.target.value)} required/></label><label>Password<input type="password" value={authPassword} onChange={e=>setAuthPassword(e.target.value)} required/></label>{authError && <p className="error">{authError}</p>}<button className="btn primary full">Sign in <ArrowRight size={16}/></button></form></div></div>;

  return <div className="admin-shell">
    <aside className="sidebar">
      <div className="brand-lockup"><div className="brand-mark">F</div><div><b>FIT WRAPPED</b><small>2026 · LITTLE ITALY</small></div></div>
      <div className="side-label">WORKSPACE</div>
      <button className={`side-link ${activeTab==='overview'?'active':''}`} onClick={()=>setActiveTab('overview')}><BarChart3 size={17}/> Overview</button>
      <button className={`side-link ${activeTab==='employees'?'active':''}`} onClick={()=>setActiveTab('employees')}><Users size={17}/> Employees</button>
      <div className="sidebar-bottom"><div className="location-pill"><span className="pulse-dot"/> LITTLE ITALY CLUB</div>{hasSupabase && <button className="side-link logout" onClick={signOut}><LogOut size={16}/> Sign out</button>}</div>
    </aside>
    <main className="main">
      <header className="topbar"><div><span className="eyebrow">EMPLOYEE RECOGNITION</span><h1>{activeTab==='overview'?'Your team,':'Employee'} <em>{activeTab==='overview'?'recapped.':'library.'}</em></h1></div><button className="btn primary" onClick={()=>openEditor(null)}><Plus size={17}/> Create Wrapped</button></header>
      {!hasSupabase && <div className="demo-banner"><Sparkles size={16}/><span><b>Preview mode:</b> Changes save in this browser only. Connect Supabase to enable secure accounts and links that work across devices.</span></div>}
      {notice && <div className="notice"><Check size={16}/>{notice}<button onClick={()=>setNotice('')}><X size={15}/></button></div>}
      {activeTab==='overview' && <><section className="stats-row">
        <div className="metric-card"><span>EMPLOYEE PROFILES</span><strong>{rows.length}</strong><small>In your Little Italy workspace</small></div>
        <div className="metric-card"><span>PUBLISHED WRAPPED</span><strong>{rows.filter(x=>x.status==='published').length}</strong><small>Ready to share with employees</small></div>
        <div className="metric-card"><span>IN PROGRESS</span><strong>{rows.filter(x=>x.status!=='published').length}</strong><small>Drafts to finish</small></div>
      </section>
      <section className="section-head"><div><h2>{activeTab==='overview'?'Workspace overview':'Employee library'}</h2><p>{activeTab==='overview'?'A snapshot of your team’s 2026 Wrapped progress.':'Build, preview, and share each person’s year.'}</p></div><span className="year-chip">2026 EDITION</span></section>
      {activeTab==='overview' && <div className="overview-panel"><div><strong>{rows.length}</strong><span>employee profiles created</span></div><div><strong>{rows.filter(x=>x.status==='published').length}</strong><span>stories ready to share</span></div><button className="btn subtle" onClick={()=>setActiveTab('employees')}>Manage employees <ArrowRight size={15}/></button></div>}</>}
      {activeTab==='employees' && <section className="employee-grid">
        {rows.map((r,i)=><article className="employee-card" key={r.id}>
          <div className="employee-card-top"><div className="avatar">{r.name.split(' ').map(s=>s[0]).slice(0,2).join('').toUpperCase()}</div><span className={r.status==='published'?'status published':'status draft'}>{r.status==='published'?'PUBLISHED':'DRAFT'}</span></div>
          <h3>{r.name}</h3><p className="role">{r.role || 'Fit Athletic team member'}</p>
          <div className="mini-metrics"><div><b>{num(r.membership?.total)}</b><small>MEMBERSHIPS</small></div><div><b>{money(r.pt?.total)}</b><small>PT SALES</small></div><div><b>{num(r.referrals?.total)}</b><small>REFERRALS</small></div></div>
          <div className="card-actions"><button className="btn subtle" onClick={()=>openEditor(r)}>Edit <Settings2 size={15}/></button>{r.status==='published' && <button className="btn subtle" onClick={()=>window.open(`#/wrapped/${r.slug}`,'_blank')}><Eye size={15}/> Preview</button>}<button className="icon-btn danger" title="Delete" onClick={()=>remove(r.id)}><X size={16}/></button></div>
          {r.status==='published' && <button className="share-link" onClick={()=>{navigator.clipboard?.writeText(`${baseUrl()}#/wrapped/${r.slug}`);setNotice('Employee link copied.');}}><Link2 size={14}/> Copy employee link <Copy size={13}/></button>}
        </article>)}
        <button className="new-card" onClick={()=>openEditor(null)}><div className="new-icon"><Plus size={24}/></div><b>Create an employee Wrapped</b><span>Start with a blank profile and add their 2026 highlights.</span></button>
      </section>}
      <footer className="admin-footer">FIT ATHLETIC <span>·</span> BUILT TO CELEBRATE THE WORK.</footer>
    </main>
    <AnimatePresence>{showEditor && <EditorModal employee={editing} onClose={()=>setShowEditor(false)} onSave={async item=>{const saved=await save(item);setEditing(saved);}} busy={busy}/>}</AnimatePresence>
  </div>;
}

function EditorModal({employee,onClose,onSave,busy}) {
  const [form,setForm] = useState({...employee, bookingRate:employee.bookingRate || {total:0,details:[]}, slides:employee.slides || defaultSlides()});
  const [tab,setTab] = useState('profile');
  const set = (key,value) => setForm(f=>({...f,[key]:value}));
  const setCat = (key,field,value) => setForm(f=>({...f,[key]:{...(f[key]||{}),[field]:value}}));
  const moveSlide = (i,delta) => setForm(f=>{const a=[...f.slides],j=i+delta;if(j<0||j>=a.length)return f;[a[i],a[j]]=[a[j],a[i]];return {...f,slides:a};});
  const updateSlide = (i,patch) => setForm(f=>({...f,slides:f.slides.map((x,n)=>n===i?{...x,...patch}:x)}));
  const addSlide = () => setForm(f=>({...f,slides:[...f.slides,{id:`custom-${Date.now()}`,type:'custom',title:'New slide',eyebrow:'A YEAR IN REVIEW',value:'',label:'',body:'',visible:true}]}));
  const removeSlide = i => setForm(f=>({...f,slides:f.slides.filter((_,n)=>n!==i)}));
  async function submit(status) { await onSave({...form,status,year:2026,location:'Little Italy'}); if(status==='published')onClose(); }
  return <motion.div className="modal-backdrop" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} onMouseDown={e=>{if(e.target===e.currentTarget)onClose();}}>
    <motion.div className="editor-modal" initial={{y:20,opacity:0}} animate={{y:0,opacity:1}} exit={{y:15,opacity:0}}>
      <header className="modal-head"><div><span className="eyebrow">2026 EMPLOYEE PROFILE</span><h2>{form.id?'Edit Wrapped':'Create Wrapped'}</h2></div><button className="icon-btn" onClick={onClose}><X/></button></header>
      <nav className="editor-tabs">{[['profile','Profile'],['membership','Membership'],['pt','PT sales'],['referrals','Referrals'],['bookingRate','Booking rate'],['standout','Standout'],['slides','Slides']].map(([k,t])=><button className={tab===k?'selected':''} onClick={()=>setTab(k)} key={k}>{t}</button>)}</nav>
      <div className="editor-body">
        {tab==='profile' && <div className="form-grid"><label className="span-2">Employee name<input value={form.name} onChange={e=>set('name',e.target.value)} placeholder="Employee name" required/></label><label>Job title<input value={form.role} onChange={e=>set('role',e.target.value)} placeholder="Membership Advisor"/></label><label>Year<input value="2026" disabled/></label><div className="span-2 info-panel">Each published profile gets its own shareable employee link.</div></div>}
        {['membership','pt','referrals'].includes(tab) && <div className="form-grid"><div className="span-2 category-intro"><div><h3>{tab==='membership'?'Membership sales':tab==='pt'?'Personal training sales':'Referrals'}</h3><p>Enter the headline result and any supporting details.</p></div></div><label>{tab==='membership'?'Total membership sales':tab==='pt'?'Total PT sales':'Total referrals'}<input type="number" min="0" value={form[tab].total} onChange={e=>setCat(tab,'total',e.target.value)}/></label><label>Company-wide ranking<input value={form[tab].percentile} onChange={e=>setCat(tab,'percentile',e.target.value)} placeholder="e.g. Top 8%"/></label><label className="span-2">Supporting details <span className="hint">One per line</span><textarea rows="5" value={(form[tab].details||[]).join('\n')} onChange={e=>setCat(tab,'details',e.target.value.split('\n').filter(Boolean))} placeholder="Add a supporting stat or highlight"/></label></div>}
        {tab==='bookingRate' && <div className="form-grid"><div className="span-2 category-intro"><div><h3>Total booking rate</h3><p>This is a count, not a percentage: how many members they signed up were booked with a trainer.</p></div></div><label className="span-2">Members booked with a trainer<input type="number" min="0" value={form.bookingRate?.total ?? 0} onChange={e=>setCat('bookingRate','total',e.target.value)}/></label><label className="span-2">Supporting details<textarea rows="4" value={(form.bookingRate?.details||[]).join('\n')} onChange={e=>setCat('bookingRate','details',e.target.value.split('\n').filter(Boolean))} placeholder="Optional context"/></label></div>}
        {tab==='standout' && <div className="form-grid"><label className="span-2">Headline<input value={form.standout.headline} onChange={e=>setForm(f=>({...f,standout:{...f.standout,headline:e.target.value}}))} placeholder="A moment worth remembering"/></label><label className="span-2">Recognition story<textarea rows="6" value={form.standout.story} onChange={e=>setForm(f=>({...f,standout:{...f.standout,story:e.target.value}}))} placeholder="What did they do this year that deserves recognition?"/></label></div>}
        {tab==='slides' && <div className="slides-editor"><div className="slides-intro"><div><h3>Customize the story</h3><p>Turn slides on or off, change their titles, and control the order employees see them.</p></div><button className="btn primary" onClick={addSlide}><Plus size={15}/> Add slide</button></div>{form.slides.map((slide,i)=><section className="slide-edit-card" key={slide.id}><div className="slide-edit-top"><label className="check-label"><input type="checkbox" checked={slide.visible!==false} onChange={e=>updateSlide(i,{visible:e.target.checked})}/> Show slide</label><div className="slide-order"><button className="icon-btn" onClick={()=>moveSlide(i,-1)} disabled={i===0}>↑</button><button className="icon-btn" onClick={()=>moveSlide(i,1)} disabled={i===form.slides.length-1}>↓</button><button className="icon-btn danger" onClick={()=>removeSlide(i)} title="Remove slide"><X size={15}/></button></div></div><label>Slide title<input value={slide.title||''} onChange={e=>updateSlide(i,{title:e.target.value})}/></label>{slide.type==='custom' && <><label>Small heading<input value={slide.eyebrow||''} onChange={e=>updateSlide(i,{eyebrow:e.target.value})} placeholder="Optional overline"/></label><label>Main number or highlight<input value={slide.value||''} onChange={e=>updateSlide(i,{value:e.target.value})} placeholder="e.g. 125 or Team MVP"/></label><label>Supporting label<input value={slide.label||''} onChange={e=>updateSlide(i,{label:e.target.value})} placeholder="What the number represents"/></label><label>Body text<textarea rows="3" value={slide.body||''} onChange={e=>updateSlide(i,{body:e.target.value})} placeholder="Optional supporting copy"/></label></>}{slide.type==='metric' && <p className="slide-source-note">Displays the {slide.source==='bookingRate'?'trainer booking count':slide.source==='pt'?'PT sales':slide.source==='membership'?'membership sales':'referral'} data from this employee profile.</p>}</section>)}</div>}
      </div>
      <footer className="modal-foot"><span className="save-hint">{busy?'Saving…':'Changes save to your employee library.'}</span><div><button className="btn subtle" onClick={()=>submit('draft')} disabled={busy}>Save draft</button><button className="btn primary" onClick={()=>submit('published')} disabled={busy || !form.name.trim()}>Publish Wrapped <ArrowRight size={15}/></button></div></footer>
    </motion.div>
  </motion.div>;
}

function WrappedPlayer({employee}) {
  const [index,setIndex] = useState(0);
  const audioRef = useRef(null);
  const [musicOn,setMusicOn] = useState(false);
  async function toggleMusic(e) {
    e.stopPropagation();
    if (!audioRef.current) return;
    if (musicOn) { audioRef.current.pause(); setMusicOn(false); }
    else { try { await audioRef.current.play(); setMusicOn(true); } catch (error) { console.error('Audio playback failed:', error); } }
  }
  const configured = (employee.slides || defaultSlides()).filter(x=>x.visible!==false);
  const slides = configured.map(slide=>{
    if(slide.type==='intro') return {...slide,type:'intro',eyebrow:'FIT WRAPPED · 2026',sub:'A year of showing up and making an impact.'};
    if(slide.type==='final') return {...slide,type:'final',eyebrow:'FIT ATHLETIC · LITTLE ITALY',sub:'Thank you for everything you brought to the team.'};
    if(slide.type==='standout') return {...slide,type:'standout',eyebrow:'A MOMENT WORTH REMEMBERING',title:employee.standout?.headline||slide.title,body:employee.standout?.story||'Your work made a difference this year.'};
    if(slide.type==='metric') { const data=employee[slide.source]||{}; const isMoney=slide.source==='pt'; return {...slide,type:'metric',value:isMoney?money(data.total):num(data.total),label:slide.source==='bookingRate'?'members booked with a trainer':slide.source==='pt'?'in personal training sales':slide.source==='membership'?'membership sales':'referrals',rank:data.percentile,details:data.details||[]}; }
    return slide;
  });
  const safeSlides=slides.length?slides:[{type:'final',title:'Thank you',sub:'Your year made a difference.'}];
  const next=()=>setIndex(i=>Math.min(safeSlides.length-1,i+1)),prev=()=>setIndex(i=>Math.max(0,i-1));
  useEffect(()=>{const key=e=>{if(e.key==='ArrowRight'||e.key===' ')next();if(e.key==='ArrowLeft')prev();};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key);},[safeSlides.length]);
  const slide=safeSlides[Math.min(index,safeSlides.length-1)];
  return <div className="player" onClick={e=>{const x=e.clientX/window.innerWidth;if(x<.35)prev();else if(x>.65)next();}}>
    <audio ref={audioRef} src="/music.mp3" loop preload="auto" />
    <div className="player-progress">{safeSlides.map((_,i)=><span key={i} className={i<=index?'filled':''}/>)}</div>
    <div className="player-top"><div className="player-brand">FIT WRAPPED</div><div className="player-meta">{employee.year} · {employee.location.toUpperCase()}</div><button className="music-toggle" onClick={toggleMusic} aria-label={musicOn?'Turn music off':'Turn music on'}>{musicOn?<Volume2 size={16}/>:<VolumeX size={16}/>} {musicOn?'Music on':'Music off'}</button><button className="close-player" onClick={e=>{e.stopPropagation();if(audioRef.current)audioRef.current.pause();window.location.hash='#/admin';}}><X size={18}/></button></div>
    <AnimatePresence mode="wait"><motion.div key={index} className={`slide-content ${slide.type}`} initial={{opacity:0,y:18}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-12}} transition={{duration:.35}}>
      <span className="slide-eyebrow">{slide.eyebrow||'FIT WRAPPED · 2026'}</span>
      {slide.type==='intro' && <><h1>{employee.name.split(' ')[0]}<br/>{slide.title?.toUpperCase()||'THIS WAS YOUR YEAR.'}</h1><p className="slide-sub">{slide.sub}</p></>}
      {slide.type==='metric' && <><h1>{slide.title}</h1><div className="big-number">{slide.value}</div><p className="stat-unit">{slide.label}</p>{slide.rank&&<div className="percentile-card"><span>COMPANY-WIDE RANKING</span><strong>{slide.rank}</strong></div>}<div className="detail-list">{slide.details.map((d,i)=><p key={i}>{d}</p>)}</div></>}
      {slide.type==='standout' && <><h1>{slide.title}</h1><p className="standout-story">{slide.body}</p></>}
      {slide.type==='custom' && <><h1>{slide.title}</h1>{slide.value&&<div className="big-number">{slide.value}</div>}{slide.label&&<p className="stat-unit">{slide.label}</p>}{slide.body&&<p className="standout-story">{slide.body}</p>}</>}
      {slide.type==='final' && <><h1>{slide.title?.toUpperCase()||'THANK YOU.'}</h1><p className="slide-sub">{slide.sub}</p><div className="final-signoff">FIT ATHLETIC · LITTLE ITALY</div></>}
    </motion.div></AnimatePresence>
    <div className="player-bottom"><span>PREVIOUS</span><span>{String(index+1).padStart(2,'0')} / {String(safeSlides.length).padStart(2,'0')}</span><span>NEXT</span></div>
    <button className="hit-area left" aria-label="Previous slide" onClick={e=>{e.stopPropagation();prev();}}/><button className="hit-area right" aria-label="Next slide" onClick={e=>{e.stopPropagation();next();}}/>
  </div>;
}

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Activity, ArrowLeft, ArrowRight, BarChart3, Check, ChevronRight, Copy, Dumbbell, ExternalLink, Eye, Link2, LogOut, Plus, Save, Settings2, Sparkles, Star, Trophy, Users, X, Volume2, VolumeX, Music } from 'lucide-react';
import { defaultSlides, emptyEmployee } from './data';
import { deleteEmployee, getPublishedEmployee, listEmployees, saveEmployee } from './store';
import { hasSupabase, supabase } from './supabase';

const amount = value => Number(String(value ?? '').replace(/[^0-9.-]/g, '')) || 0;
const money = n => new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0}).format(amount(n));
const accountManagerSlides = defaultSlides;
const trainerPlaceholderSlides = () => [
  {id:'intro',type:'intro',title:'Your year, in review',visible:true},
  {id:'trainer-placeholder-1',type:'custom',title:'Training impact',eyebrow:'PERSONAL TRAINER',value:'Coming soon',label:'A look at your coaching impact',body:'Trainer-specific highlights will be added here.',visible:true},
  {id:'trainer-placeholder-2',type:'custom',title:'Your client wins',eyebrow:'MOMENTS THAT MATTER',value:'Coming soon',label:'Client progress and milestones',body:'This slide will be customized for Personal Trainers.',visible:true},
  {id:'final',type:'final',title:'Thank you',visible:true}
];
const num = n => new Intl.NumberFormat('en-US').format(Number(n)||0);
const baseUrl = () => window.location.origin + window.location.pathname;
const initialAuthMode = () => {
  const queryMode = new URLSearchParams(window.location.search).get('auth');
  const hash = window.location.hash || '';
  const hashType = new URLSearchParams(hash.includes('?') ? hash.split('?').pop() : hash.slice(1)).get('type');
  if (queryMode === 'recovery' || hashType === 'recovery') return 'recovery';
  if (queryMode === 'invite' || hashType === 'invite' || hashType === 'signup') return 'invite';
  return 'login';
};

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
  const [authNotice,setAuthNotice] = useState('');
  const [authMode,setAuthMode] = useState(initialAuthMode);
  const [newPassword,setNewPassword] = useState('');
  const [confirmPassword,setConfirmPassword] = useState('');
  const [isAdmin,setIsAdmin] = useState(false);
  const [adminCheck,setAdminCheck] = useState(false);
  const [publicEmployee,setPublicEmployee] = useState(null);
  const [publicError,setPublicError] = useState('');
  const [showEditor,setShowEditor] = useState(false);
  const [activeTab,setActiveTab] = useState('overview');
  const [activeLocation,setActiveLocation] = useState(()=>{const match=(window.location.hash||'').match(/[?&]location=([^&]+)/);return match?decodeURIComponent(match[1]):'Fit Little Italy';});
  const [employeeFilter,setEmployeeFilter] = useState('all');
  const locations = ['Fit Little Italy','Fit East Village','Fit Mission Beach'];

  useEffect(() => {
    const change = () => { const hash=window.location.hash || '#/admin'; setRoute(hash); const match=hash.match(/[?&]location=([^&]+)/); if(match) setActiveLocation(decodeURIComponent(match[1])); };
    window.addEventListener('hashchange',change);
    return () => window.removeEventListener('hashchange',change);
  },[]);
  useEffect(() => {
    if (!hasSupabase) return;
    supabase.auth.getSession().then(({data}) => setSession(data.session));
    const {data:{subscription}} = supabase.auth.onAuthStateChange((event,s) => {
      setSession(s);
      if (event === 'PASSWORD_RECOVERY') setAuthMode('recovery');
      if (event === 'SIGNED_IN' && initialAuthMode() === 'invite') setAuthMode('invite');
    });
    return () => subscription.unsubscribe();
  },[]);
  useEffect(() => {
    let active = true;
    async function verifyAdmin() {
      if (!hasSupabase || !session?.user?.id) { setIsAdmin(false); setAdminCheck(true); return; }
      setAdminCheck(false);
      // const {data,error} = await supabase.from('admin_users').select('user_id').eq('user_id',session.user.id).maybeSingle();
      if (!active) return;
      setIsAdmin(!error && Boolean(data));
      setAdminCheck(true);
    }
    verifyAdmin();
    return () => { active = false; };
  },[session]);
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
    e.preventDefault(); setAuthError(''); setAuthNotice('');
    const {error} = await supabase.auth.signInWithPassword({email:authEmail,password:authPassword});
    if (error) setAuthError(error.message);
  }
  async function sendPasswordReset(e) {
    e.preventDefault(); setAuthError(''); setAuthNotice('');
    const redirectTo = `${baseUrl()}?auth=recovery`;
    const {error} = await supabase.auth.resetPasswordForEmail(authEmail,{redirectTo});
    if (error) setAuthError(error.message);
    else setAuthNotice('Password reset email sent. Check your inbox for the secure link.');
  }
  async function saveNewPassword(e) {
    e.preventDefault(); setAuthError(''); setAuthNotice('');
    if (newPassword.length < 8) { setAuthError('Use a password with at least 8 characters.'); return; }
    if (newPassword !== confirmPassword) { setAuthError('The passwords do not match.'); return; }
    const {error} = await supabase.auth.updateUser({password:newPassword});
    if (error) setAuthError(error.message);
    else {
      setNewPassword(''); setConfirmPassword('');
      setAuthMode('login');
      setAuthNotice('Password updated. You can now sign in with your new password.');
      await supabase.auth.signOut();
    }
  }
  async function signOut() { await supabase.auth.signOut(); setAuthMode('login'); setAuthPassword(''); }
  function authCard() {
    const isPasswordSetup = authMode === 'invite' || authMode === 'recovery' || authMode === 'change-password';
    const title = authMode === 'invite' ? 'Create your password' : authMode === 'recovery' ? 'Reset your password' : authMode === 'forgot' ? 'Forgot password?' : authMode === 'change-password' ? 'Change password' : 'Fit Wrapped';
    return <div className="auth-shell"><div className="auth-card">
      <div className="brand-mark">F</div><p className="eyebrow">FIT LITTLE ITALY</p><h1>{title}<span>{isPasswordSetup ? '' : ' 2026'}</span></h1>
      <p className="muted">{authMode === 'invite' ? 'Set a password to finish activating your manager account.' : authMode === 'recovery' ? 'Choose a new password for your account.' : authMode === 'forgot' ? 'Enter your manager email and we’ll send a secure reset link.' : authMode === 'change-password' ? 'Choose a new password for your account.' : 'Sign in to manage employee stories.'}</p>
      {authMode === 'forgot' ? <form onSubmit={sendPasswordReset} className="stack">
        <label>Email<input type="email" value={authEmail} onChange={e=>setAuthEmail(e.target.value)} required/></label>
        {authError && <p className="error">{authError}</p>}{authNotice && <p className="auth-success">{authNotice}</p>}
        <button className="btn primary full">Send reset link <ArrowRight size={16}/></button>
        <button type="button" className="auth-text-button" onClick={()=>{setAuthMode('login');setAuthError('');setAuthNotice('');}}>Back to sign in</button>
      </form> : isPasswordSetup ? <form onSubmit={saveNewPassword} className="stack">
        <label>New password<input type="password" autoComplete="new-password" value={newPassword} onChange={e=>setNewPassword(e.target.value)} minLength={8} required/></label>
        <label>Confirm password<input type="password" autoComplete="new-password" value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)} minLength={8} required/></label>
        {authError && <p className="error">{authError}</p>}
        <button className="btn primary full">Save password <ArrowRight size={16}/></button>
      </form> : <form onSubmit={signIn} className="stack">
        <label>Email<input type="email" autoComplete="username" value={authEmail} onChange={e=>setAuthEmail(e.target.value)} required/></label>
        <label>Password<input type="password" autoComplete="current-password" value={authPassword} onChange={e=>setAuthPassword(e.target.value)} required/></label>
        {authError && <p className="error">{authError}</p>}{authNotice && <p className="auth-success">{authNotice}</p>}
        <button className="btn primary full">Sign in <ArrowRight size={16}/></button>
        <button type="button" className="auth-text-button" onClick={()=>{setAuthMode('forgot');setAuthError('');setAuthNotice('');}}>Forgot password?</button>
      </form>}
    </div></div>;
  }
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
  function openEditor(item, location=activeLocation) { setEditing(item ? structuredClone(item) : {...emptyEmployee(),location}); setShowEditor(true); }
  const locationRows = rows.filter(x => ((x.location === 'Little Italy' || !x.location) ? 'Fit Little Italy' : x.location) === activeLocation);
  const employeeRows = locationRows.filter(x => employeeFilter==='all' || (employeeFilter==='trainer' ? x.role==='Personal Trainer' || x.wrappedType==='personal_training' : x.role!=='Personal Trainer' && x.wrappedType!=='personal_training'));

  function goAdmin() { window.location.hash = '#/admin'; }

  if (isPublic) return publicEmployee ? <WrappedPlayer employee={publicEmployee}/> : <div className="public-loading"><div className="brand-mark">F</div><h2>{publicError || 'Loading your year...'}</h2><p>FIT LITTLE ITALY · FIT WRAPPED 2026</p></div>;

  if (hasSupabase && (authMode === 'invite' || authMode === 'recovery' || authMode === 'forgot' || authMode === 'change-password')) return authCard();
  if (hasSupabase && !session) return authCard();
  // if (hasSupabase && session && !adminCheck) return <div className="auth-shell"><div className="auth-card"><div className="brand-mark">F</div><p className="eyebrow">FIT LITTLE ITALY</p><h1>Checking access</h1><p className="muted">Verifying your manager account…</p></div></div>;
  // if (hasSupabase && session && !isAdmin) return <div className="auth-shell"><div className="auth-card"><div className="brand-mark">F</div><p className="eyebrow">FIT LITTLE ITALY</p><h1>Access not enabled</h1><p className="muted">Your account is signed in, but it has not been added to the Fit Wrapped manager list. Ask an existing administrator to add your user ID to public.admin_users.</p><p className="auth-user-id">User ID: {session.user.id}</p><button className="btn primary full" onClick={signOut}>Sign out</button></div></div>;
// Authentication page. Didn't need. redundant. Invited people would sign in then get access denied
  return <div className="admin-shell">
    <aside className="sidebar">
      <div className="brand-lockup"><div className="brand-mark">F</div><div><b>FIT WRAPPED</b><small>2026</small></div></div>
      <div className="side-label">WORKSPACE</div>
      <button className={`side-link ${activeTab==='overview'?'active':''}`} onClick={()=>setActiveTab('overview')}><BarChart3 size={17}/> Overview</button>
      <button className={`side-link ${activeTab==='employees'?'active':''}`} onClick={()=>setActiveTab('employees')}><Users size={17}/> Employees</button>
      <div className="sidebar-bottom"><select className="location-switcher" aria-label="Choose location" value={activeLocation} onChange={e=>setActiveLocation(e.target.value)}>{locations.map(x=><option key={x}>{x}</option>)}</select>{hasSupabase && <><button className="side-link logout" onClick={()=>{setAuthMode('change-password');setAuthError('');}}><Settings2 size={16}/> Change password</button><button className="side-link logout" onClick={signOut}><LogOut size={16}/> Sign out</button></>}</div>
    </aside>
    <main className="main">
      <header className="topbar"><div><span className="eyebrow">EMPLOYEE RECOGNITION</span><h1>{activeTab==='overview'?'Your team,':'Employee'} <em>{activeTab==='overview'?'recapped.':'library.'}</em></h1></div><button className="btn primary" onClick={()=>openEditor(null,activeLocation)}><Plus size={17}/>Create Wrapped</button></header>
      {!hasSupabase && <div className="demo-banner"><Sparkles size={16}/><span><b>Preview mode:</b> Changes save in this browser only. Connect Supabase to enable secure accounts and links that work across devices.</span></div>}
      {notice && <div className="notice"><Check size={16}/>{notice}<button onClick={()=>setNotice('')}><X size={15}/></button></div>}
      {activeTab==='overview' && <><section className="stats-row">
        <div className="metric-card"><span>EMPLOYEE PROFILES</span><strong>{locationRows.length}</strong><small>In your {activeLocation} workspace</small></div>
        <div className="metric-card"><span>PUBLISHED WRAPPED</span><strong>{locationRows.filter(x=>x.status==='published').length}</strong><small>Ready to share with employees</small></div>
        <div className="metric-card"><span>IN PROGRESS</span><strong>{locationRows.filter(x=>x.status!=='published').length}</strong><small>Drafts to finish</small></div>
      </section>
      <section className="section-head"><div><h2>{activeTab==='overview'?'Workspace overview':'Employee library'}</h2><p>{activeTab==='overview'?'A snapshot of your team’s 2026 Wrapped progress.':'Build, preview, and share each person’s year.'}</p></div><span className="year-chip">2026 EDITION</span></section>
      {activeTab==='overview' && <div className="overview-panel"><div><strong>{locationRows.length}</strong><span>employee profiles created</span></div><div><strong>{locationRows.filter(x=>x.status==='published').length}</strong><span>stories ready to share</span></div><button className="btn subtle" onClick={()=>setActiveTab('employees')}>Manage employees <ArrowRight size={15}/></button></div>}</>}
      {activeTab==='employees' && <><div className="employee-filters"><span>Show</span><button className={employeeFilter==='all'?'selected':''} onClick={()=>setEmployeeFilter('all')}>All employees</button><button className={employeeFilter==='account'?'selected':''} onClick={()=>setEmployeeFilter('account')}>Account Managers</button><button className={employeeFilter==='trainer'?'selected':''} onClick={()=>setEmployeeFilter('trainer')}>Personal Trainers</button></div><section className="employee-grid">
        {employeeRows.map((r,i)=><article className="employee-card" key={r.id}>
          <div className="employee-card-top"><div className="avatar">{r.name.split(' ').map(s=>s[0]).slice(0,2).join('').toUpperCase()}</div><span className={r.status==='published'?'status published':'status draft'}>{r.status==='published'?'PUBLISHED':'DRAFT'}</span></div>
          <h3>{r.name}</h3><p className="role">{r.role==='Personal Trainer' || r.wrappedType==='personal_training'?'Personal Trainer':'Account Manager'}</p>
          <div className="mini-metrics"><div><b>{money(r.membership?.total)}</b><small>MEMBERSHIP SALES</small></div><div><b>{money(r.pt?.total)}</b><small>PT SALES</small></div><div><b>{num(r.referrals?.total)}</b><small>REFERRALS</small></div></div>
          <div className="card-actions"><button className="btn subtle" onClick={()=>openEditor(r)}>Edit <Settings2 size={15}/></button>{r.status==='published' && <button className="btn subtle" onClick={()=>window.open(`#/wrapped/${r.slug}`,'_blank')}><Eye size={15}/> Preview</button>}<button className="icon-btn danger" title="Delete" onClick={()=>remove(r.id)}><X size={16}/></button></div>
          {r.status==='published' && <button className="share-link" onClick={()=>{navigator.clipboard?.writeText(`${baseUrl()}#/wrapped/${r.slug}`);setNotice('Employee link copied.');}}><Link2 size={14}/> Copy employee link <Copy size={13}/></button>}
        </article>)}
        <button className="new-card" onClick={()=>openEditor(null,activeLocation)}><div className="new-icon"><Plus size={24}/></div><b>Create an employee Wrapped</b><span>Start with a blank profile and add their 2026 highlights.</span></button>
      </section></>}
    </main>
    <AnimatePresence>{showEditor && <EditorModal employee={editing} onClose={()=>setShowEditor(false)} onSave={async item=>{const saved=await save(item);setEditing(saved);return saved;}} busy={busy}/>}</AnimatePresence>
  </div>;
}

function EditorModal({employee,onClose,onSave,busy}) {
  const [form,setForm] = useState({...employee, role:employee.role==='Personal Trainer'?'Personal Trainer':'Account Manager', wrappedType:employee.role==='Personal Trainer' || employee.wrappedType==='personal_training'?'personal_training':'account_manager', bookingRate:employee.bookingRate || {total:0,details:[]}, slides:employee.slides || (employee.role==='Personal Trainer' || employee.wrappedType==='personal_training'?trainerPlaceholderSlides():defaultSlides())});
  const [tab,setTab] = useState('profile');
  const [activeSlide,setActiveSlide] = useState(0);
  const [uploadingMusic,setUploadingMusic] = useState(false);
  const slideTabsRef = useRef(null);
  const scrollSlideTabs = direction => slideTabsRef.current?.scrollBy({left: direction * 220, behavior: 'smooth'});
  const set = (key,value) => setForm(f=>({...f,[key]:value}));
  const setCat = (key,field,value) => setForm(f=>({...f,[key]:{...(f[key]||{}),[field]:value}}));
  const moveSlide = (i,delta) => {setForm(f=>{const a=[...f.slides],j=i+delta;if(j<0||j>=a.length)return f;[a[i],a[j]]=[a[j],a[i]];return {...f,slides:a};});setActiveSlide(i+delta);};
  const updateSlide = (i,patch) => setForm(f=>({...f,slides:f.slides.map((x,n)=>n===i?{...x,...patch}:x)}));
  const addSlide = () => { const id=`custom-${Date.now()}`; setForm(f=>({...f,slides:[...f.slides,{id,type:'custom',title:'New slide',eyebrow:'A YEAR IN REVIEW',value:'',label:'',body:'',visible:true}]})); setActiveSlide(form.slides.length); };
  const uploadedMusicName = form.musicUrl ? (() => { try { const raw = decodeURIComponent(new URL(form.musicUrl).pathname.split('/').pop() || ''); return raw.replace(/^[0-9a-f-]{20,}-/i, '') || raw || 'Uploaded audio'; } catch { return 'Uploaded audio'; } })() : '';
  async function removeMusic() {
    const currentUrl = form.musicUrl;
    setForm(f=>({...f,musicUrl:''}));
    if (hasSupabase && currentUrl) {
      try {
        const url = new URL(currentUrl);
        const marker = '/wrapped-music/';
        const index = url.pathname.indexOf(marker);
        if (index >= 0) { const path = decodeURIComponent(url.pathname.slice(index + marker.length)); const {error} = await supabase.storage.from('wrapped-music').remove([path]); if (error) console.warn('Could not remove stored audio:', error.message); }
      } catch (e) { console.warn('Could not remove stored audio:', e); }
    }
  }
  async function uploadMusic(file) {
    if(!file) return;
    if(!hasSupabase){setForm(f=>({...f,musicDataUrl:''})); alert('Music upload requires Supabase Storage. Connect Supabase first.');return;}
    setUploadingMusic(true);
    try {
      const path=`wrapped-music/${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g,'-')}`;
      const {error}=await supabase.storage.from('wrapped-music').upload(path,file,{upsert:false,contentType:file.type||'audio/mpeg'});
      if(error) throw error;
      const {data}=supabase.storage.from('wrapped-music').getPublicUrl(path);
      setForm(f=>({...f,musicUrl:data.publicUrl}));
    } catch(e){alert(`Music upload failed: ${e.message}`);}
    finally{setUploadingMusic(false);}
  }
  const removeSlide = i => setForm(f=>({...f,slides:f.slides.filter((_,n)=>n!==i)}));
  async function submit(status) { const saved = await onSave({...form,status,year:2026}); setForm(current=>({...current,...saved,status,year:2026})); if(status==='published')onClose(); }
  return <motion.div className="modal-backdrop" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} onMouseDown={e=>{if(e.target===e.currentTarget)onClose();}}>
    <motion.div className="editor-modal" initial={{y:20,opacity:0}} animate={{y:0,opacity:1}} exit={{y:15,opacity:0}}>
      <header className="modal-head"><div><span className="eyebrow">2026 EMPLOYEE PROFILE</span><h2>{form.id?'Edit Wrapped':'Create Wrapped'}</h2></div><button className="icon-btn" onClick={onClose}><X/></button></header>
      <nav className="editor-tabs">{(form.role==='Personal Trainer'?[['profile','Profile'],['slides','Slides']]:[['profile','Profile'],['membership','Membership'],['pt','PT sales'],['referrals','Referrals'],['bookingRate','Booking rate'],['standout','Standout'],['slides','Slides']]).map(([k,t])=><button className={tab===k?'selected':''} onClick={()=>setTab(k)} key={k}>{t}</button>)}</nav>
      <div className="editor-body">
        {tab==='profile' && <div className="form-grid"><label className="span-2">Employee name<input value={form.name} onChange={e=>set('name',e.target.value)} placeholder="Employee name" required/></label><label>Position<select value={form.role} onChange={e=>{const trainer=e.target.value==='Personal Trainer';setForm(f=>({...f,role:e.target.value,wrappedType:trainer?'personal_training':'account_manager',slides:trainer?trainerPlaceholderSlides():accountManagerSlides()}));setActiveSlide(0);setTab('profile');}}><option>Account Manager</option><option>Personal Trainer</option></select></label><label>Year<input value="2026" disabled/></label><label>Location<select value={form.location||'Fit Little Italy'} onChange={e=>set('location',e.target.value)}><option>Fit Little Italy</option><option>Fit East Village</option><option>Fit Mission Beach</option></select></label><div className="span-2 info-panel">Each published profile gets its own shareable employee link.</div></div>}
        {form.role!=='Personal Trainer' && ['membership','pt','referrals'].includes(tab) && <div className="form-grid"><div className="span-2 category-intro"><div><h3>{tab==='membership'?'Membership sales':tab==='pt'?'Personal training sales':'Referrals'}</h3><p>Enter the headline result and any supporting details.</p></div></div><label>{tab==='membership'?'Membership sales ($)':tab==='pt'?'Total PT sales ($)':'Total referrals'}<input type="text" inputMode="decimal" value={form[tab].total} onChange={e=>setCat(tab,'total',e.target.value)} placeholder="e.g. $12,500"/></label><label>Company-wide ranking<input value={form[tab].percentile} onChange={e=>setCat(tab,'percentile',e.target.value)} placeholder="e.g. Top 8%"/></label><label className="span-2">Supporting details <span className="hint">One per line</span><textarea rows="5" value={(form[tab].details||[]).join('\n')} onChange={e=>setCat(tab,'details',e.target.value.split('\n'))} placeholder="Add a supporting stat or highlight"/></label></div>}
        {form.role!=='Personal Trainer' && tab==='bookingRate' && <div className="form-grid"><div className="span-2 category-intro"><div><h3>Total booking rate</h3><p>This is a count, not a percentage: how many members they signed up were booked with a trainer.</p></div></div><label className="span-2">Annual booking average<input type="text" inputMode="numeric" value={form.bookingRate?.total ?? 0} onChange={e=>setCat('bookingRate','total',e.target.value)}/></label><label className="span-2">Supporting details<textarea rows="4" value={(form.bookingRate?.details||[]).join('\n')} onChange={e=>setCat('bookingRate','details',e.target.value.split('\n'))} placeholder="Optional context"/></label></div>}
        {form.role!=='Personal Trainer' && tab==='standout' && <div className="form-grid"><label className="span-2">Headline<input value={form.standout.headline} onChange={e=>setForm(f=>({...f,standout:{...f.standout,headline:e.target.value}}))} placeholder="A moment worth remembering"/></label><label className="span-2">Recognition story<textarea rows="6" value={form.standout.story} onChange={e=>setForm(f=>({...f,standout:{...f.standout,story:e.target.value}}))} placeholder="What did they do this year that deserves recognition?"/></label></div>}
        {tab==='slides' && <div className="slides-editor">
          <div className="slides-intro"><div><h3>Customize the story</h3><p>Use the slide tabs like browser tabs. Select a slide, then move it left or right.</p></div></div>
          <div className="slide-tab-controls">
            <button type="button" className="slide-scroll-btn" onClick={()=>scrollSlideTabs(-1)} aria-label="Scroll slide tabs left"><ArrowLeft size={16}/></button>
            <div className="slide-tab-row" ref={slideTabsRef}>
              {form.slides.map((slide,i)=><button type="button" onClick={()=>{setActiveSlide(i);}} className={`slide-tab ${activeSlide===i?'active':''}`} key={slide.id}>{slide.title||`Slide ${i+1}`}{slide.visible===false?' · hidden':''}</button>)}
              <button type="button" className="slide-add-tab" onClick={addSlide} title="Add slide"><Plus size={18}/></button>
            </div>
            <button type="button" className="slide-scroll-btn" onClick={()=>scrollSlideTabs(1)} aria-label="Scroll slide tabs right"><ArrowRight size={16}/></button>
          </div>
          {form.slides[activeSlide] && <section className="slide-edit-card">
            {(()=>{const slide=form.slides[activeSlide];const i=activeSlide;return <>
              <div className="slide-edit-top"><div className="slide-reorder"><button type="button" className="icon-btn" onClick={()=>moveSlide(i,-1)} disabled={i===0} aria-label="Move slide left"><ArrowLeft size={15}/></button><button type="button" className="icon-btn" onClick={()=>moveSlide(i,1)} disabled={i===form.slides.length-1} aria-label="Move slide right"><ArrowRight size={15}/></button></div><label className="check-label"><input type="checkbox" checked={slide.visible!==false} onChange={e=>updateSlide(i,{visible:e.target.checked})}/> Show slide</label><button className="icon-btn danger" onClick={()=>{removeSlide(i);setActiveSlide(Math.max(0,i-1));}} title="Remove slide"><X size={15}/></button></div>
              <div className="form-grid"><label className="span-2">Slide title<input value={slide.title||''} onChange={e=>updateSlide(i,{title:e.target.value})}/></label>
              {slide.type==='custom' && <><label className="span-2">Small heading<input value={slide.eyebrow||''} onChange={e=>updateSlide(i,{eyebrow:e.target.value})} placeholder="Optional overline"/></label><label>Main number or highlight<input value={slide.value||''} onChange={e=>updateSlide(i,{value:e.target.value})} placeholder="e.g. $12,500 or Team MVP"/></label><label>Supporting label<input value={slide.label||''} onChange={e=>updateSlide(i,{label:e.target.value})} placeholder="What the number represents"/></label><label className="span-2">Body text<textarea rows="4" value={slide.body||''} onChange={e=>updateSlide(i,{body:e.target.value})} placeholder="Optional supporting copy"/></label></>}
              {slide.type==='metric' && <div className="span-2 slide-source-note">Displays {slide.source==='bookingRate'?'trainer booking count':slide.source==='pt'?'PT sales':slide.source==='membership'?'membership sales':'referral'} data from this profile. Edit the corresponding tab to change the value.</div>}
              </div>
            </>;})()}
          </section>}
          <section className="slide-edit-card music-upload-card"><div className="music-file-info"><h3>Wrapped music</h3><p>Upload an audio file that plays when this Wrapped is opened.</p>{form.musicUrl && <p className="music-file-name"><Music size={14}/> {uploadedMusicName}</p>}</div><div className="music-file-actions"><label className="btn subtle music-upload-label"><Music size={15}/>{uploadingMusic?'Uploading…':form.musicUrl?'Replace music':'Upload music'}<input type="file" accept="audio/*" hidden onChange={e=>uploadMusic(e.target.files?.[0])}/></label>{form.musicUrl && <button type="button" className="btn subtle danger-text" onClick={removeMusic}><X size={15}/> Remove music</button>}</div></section>
        </div>}
      </div>
      <footer className="modal-foot"><span className="save-hint">{busy?'Saving…':'Changes save to your employee library.'}</span><div><button className="btn subtle" onClick={()=>submit('draft')} disabled={busy}>Save draft</button><button className="btn primary" onClick={()=>submit('published')} disabled={busy || !form.name.trim()}>Publish Wrapped <ArrowRight size={15}/></button></div></footer>
    </motion.div>
  </motion.div>;
}

function AnimatedCurrency({value}) {
  const target = amount(value);
  const [current,setCurrent] = useState(0);
  useEffect(() => {
    let frame;
    const start = performance.now();
    const duration = 1500;
    const tick = now => {
      const progress = Math.min(1,(now-start)/duration);
      const eased = 1 - Math.pow(1-progress,3);
      setCurrent(Math.round(target*eased));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    setCurrent(0);
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  },[target]);
  return <>{money(current)}</>;
}

function AnimatedNumber({value}) {
  const target = Number(String(value ?? '').replace(/[^0-9.-]/g, '')) || 0;
  const [current,setCurrent] = useState(0);

  useEffect(() => {
    let frame;
    const start = performance.now();
    const duration = 1500;

    const tick = now => {
      const progress = Math.min(1,(now-start)/duration);
      const eased = 1 - Math.pow(1-progress,3);

      setCurrent(Math.round(target*eased));

      if (progress < 1) frame = requestAnimationFrame(tick);
    };

    setCurrent(0);
    frame = requestAnimationFrame(tick);

    return () => cancelAnimationFrame(frame);
  },[target]);

  return <>{num(current)}</>;
}

function WrappedPlayer({employee}) {
  const [index,setIndex] = useState(0);
  const audioRef = useRef(null);
  const [musicOn,setMusicOn] = useState(false);
  const [showTapGuide,setShowTapGuide] = useState(true);
  useEffect(()=>{const timer=setTimeout(()=>setShowTapGuide(false),3000);return()=>clearTimeout(timer);},[]);
  async function toggleMusic(e) {
    e.stopPropagation();
    if (!audioRef.current) return;
    if (musicOn) { audioRef.current.pause(); setMusicOn(false); }
    else { try { await audioRef.current.play(); setMusicOn(true); } catch (error) { console.error('Audio playback failed:', error); } }
  }
  const configured = (employee.slides || defaultSlides()).filter(x=>x.visible!==false);
  const slides = configured.map(slide=>{
    if(slide.type==='intro') return {...slide,type:'intro',eyebrow:'FIT WRAPPED · 2026',sub:'A year of showing up and making an impact.'};
    if(slide.type==='final') return {...slide,type:'final',eyebrow:'FIT LITTLE ITALY',sub:'Thank you for everything you brought to the team.'};
    if(slide.type==='standout') return {...slide,type:'standout',eyebrow:'A MOMENT WORTH REMEMBERING',title:employee.standout?.headline||slide.title,body:employee.standout?.story||'Your work made a difference this year.'};
    if (slide.type === 'metric') {
  const data = employee[slide.source] || {};
  const isMoney = slide.source === 'pt' || slide.source === 'membership';
  const isBooking = slide.source === 'bookingRate';

  const rawValue = Number(
    String(isBooking ? employee.bookingRate?.total : data.total ?? '')
      .replace(/[^0-9.-]/g, '')
  ) || 0;

  return {
    ...slide,
    type: 'metric',
    value: isMoney ? money(rawValue) : isBooking ? `${rawValue}%` : num(rawValue),
    rawValue,
    label: isBooking
      ? 'of members booked with a trainer'
      : slide.source === 'pt'
        ? 'in personal training sales'
        : slide.source === 'membership'
          ? 'membership sales'
          : 'referrals',
    rank: data.percentile,
    details: data.details || []
  };

}
    return slide;
  });
  const safeSlides=slides.length?slides:[{type:'final',title:'Thank you',sub:'Your year made a difference.'}];
  const next=()=>setIndex(i=>Math.min(safeSlides.length-1,i+1)),prev=()=>setIndex(i=>Math.max(0,i-1));
  useEffect(()=>{const key=e=>{if(e.key==='ArrowRight'||e.key===' ')next();if(e.key==='ArrowLeft')prev();};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key);},[safeSlides.length]);
  const slide=safeSlides[Math.min(index,safeSlides.length-1)];
  return <div className="player" onClick={e=>{const x=e.clientX/window.innerWidth;if(x<.35)prev();else if(x>.65)next();}}>
    <audio ref={audioRef} src={employee.musicUrl || "/music.mp3"} loop preload="auto" />
    <div className="player-progress">{safeSlides.map((_,i)=><span key={i} className={i<=index?'filled':''}/>)}</div>
    <div className="player-top"><div className="player-brand">FIT WRAPPED</div><div className="player-meta">{employee.year} · {employee.location.toUpperCase()}</div><button className="music-toggle" onClick={toggleMusic} aria-label={musicOn?'Turn music off':'Turn music on'}>{musicOn?<Volume2 size={16}/>:<VolumeX size={16}/>} {musicOn?'Music on':'Music off'}</button><button className="close-player" onClick={e=>{e.stopPropagation();if(audioRef.current)audioRef.current.pause();window.location.hash=`#/admin?location=${encodeURIComponent(employee.location || 'Fit Little Italy')}`;}}><X size={18}/></button></div>
    <AnimatePresence mode="wait"><motion.div key={index} className={`slide-content ${slide.type}`} initial={{opacity:0,y:18}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-12}} transition={{duration:.35}}>
      <span className="slide-eyebrow">{slide.eyebrow||'FIT WRAPPED · 2026'}</span>
      {slide.type==='intro' && <><h1>{employee.name.split(' ')[0]}<br/>{slide.title?.toUpperCase()||'THIS WAS YOUR YEAR.'}</h1><p className="slide-sub">{slide.sub}</p></>}
      {slide.type==='metric' && <><h1>{slide.title}</h1><div className="big-number">
  {slide.source === 'membership' || slide.source === 'pt' ? (
    <AnimatedCurrency value={slide.rawValue} />
  ) : slide.source === 'bookingRate' ? (
    employee.bookingRate?.total
  ) : (
    <AnimatedNumber value={slide.rawValue} />
  )}
</div>
  <p className="stat-unit">{slide.label}</p>{slide.rank&&<div className="percentile-card"><span>COMPANY-WIDE RANKING</span><strong>{slide.rank}</strong></div>}<div className="detail-list">{slide.details.map((d,i)=><p key={i}>{d}</p>)}</div></>}
      {slide.type==='standout' && <><h1>{slide.title}</h1><p className="standout-story">{slide.body}</p></>}
      {slide.type==='custom' && <><h1>{slide.title}</h1>{slide.value&&<div className="big-number">{slide.value}</div>}{slide.label&&<p className="stat-unit">{slide.label}</p>}{slide.body&&<p className="standout-story">{slide.body}</p>}</>}
      {slide.type==='final' && <><h1>{slide.title?.toUpperCase()||'THANK YOU.'}</h1><p className="slide-sub">{slide.sub}</p><div className="final-signoff">FIT LITTLE ITALY</div></>}
    </motion.div></AnimatePresence>
    <div className="player-bottom"><span>PREVIOUS</span><span>{String(index+1).padStart(2,'0')} / {String(safeSlides.length).padStart(2,'0')}</span><span>NEXT</span></div>
    <button className="hit-area left" aria-label="Previous slide" onClick={e=>{e.stopPropagation();prev();}}/><button className="hit-area right" aria-label="Next slide" onClick={e=>{e.stopPropagation();next();}}/>
    {showTapGuide && <div className="tap-direction-overlay" aria-hidden="true"><div className="direction-hint left"><ArrowLeft size={34}/><span>BACK</span></div><div className="direction-hint right"><span>NEXT</span><ArrowRight size={34}/></div></div>}
  </div>;
}

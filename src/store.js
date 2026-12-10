import { demoEmployees, emptyEmployee } from './data';
import { hasSupabase, supabase } from './supabase';

const LOCAL_KEY = 'fit-wrapped-employees-v1';
const clone = value => JSON.parse(JSON.stringify(value));

function localRead() {
  const saved = localStorage.getItem(LOCAL_KEY);
  if (saved) return JSON.parse(saved);
  localStorage.setItem(LOCAL_KEY, JSON.stringify(demoEmployees));
  return clone(demoEmployees);
}
function localWrite(rows) { localStorage.setItem(LOCAL_KEY, JSON.stringify(rows)); }

export async function listEmployees() {
  if (!hasSupabase) return localRead().map(x=>({...x, location:x.location==='Little Italy'||!x.location?'Fit Little Italy':x.location})).sort((a,b) => a.name.localeCompare(b.name));
  const { data, error } = await supabase.from('employees').select('*').order('created_at', {ascending:false});
  if (error) throw error;
  return data.map(fromRow);
}
export async function getPublishedEmployee(slug) {
  if (!hasSupabase) { const found=localRead().find(x => x.slug === slug && x.status === 'published'); return found ? {...found,location:found.location==='Little Italy'||!found.location?'Fit Little Italy':found.location} : null; }
  const { data, error } = await supabase.from('employees').select('*').eq('slug', slug).eq('status','published').maybeSingle();
  if (error) throw error;
  return data ? fromRow(data) : null;
}
export async function saveEmployee(employee) {
  const item = {...clone(employee), slug: employee.slug || makeSlug(employee.name)};
  if (!hasSupabase) {
    const rows = localRead();
    const index = rows.findIndex(x => x.id === item.id);
    if (index >= 0) rows[index] = item;
    else { item.id = crypto.randomUUID(); rows.unshift(item); }
    localWrite(rows);
    return item;
  }
  const row = toRow(item);
  const query = item.id ? supabase.from('employees').update(row).eq('id',item.id).select().single()
                        : supabase.from('employees').insert(row).select().single();
  const { data, error } = await query;
  if (error) throw error;
  return fromRow(data);
}
export async function deleteEmployee(id) {
  if (!hasSupabase) { localWrite(localRead().filter(x => x.id !== id)); return; }
  const { error } = await supabase.from('employees').delete().eq('id',id);
  if (error) throw error;
}
function makeSlug(name) {
  const base = (name || 'employee').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/(^-|-$)/g,'');
  return `${base || 'employee'}-${Math.random().toString(36).slice(2,8)}`;
}
function toRow(x) {
  return {name:x.name, role:x.role, year:x.year, location:x.location, status:x.status, slug:x.slug,
    membership:x.membership, pt:x.pt, referrals:x.referrals, booking_rate:x.bookingRate, standout:x.standout, slides:x.slides, wrapped_type:x.wrappedType || 'employee', music_url:x.musicUrl || null};
}
function fromRow(x) {
  return {id:x.id, name:x.name, role:x.role, year:x.year, location:x.location==='Little Italy'||!x.location?'Fit Little Italy':x.location, status:x.status, slug:x.slug,
    membership:x.membership || {total:0,percentile:'',details:[]}, pt:x.pt || {total:0,percentile:'',details:[]},
    referrals:x.referrals || {total:0,percentile:'',details:[]}, bookingRate:x.booking_rate || x.bookingRate || {total:0,details:[]}, standout:x.standout || {headline:'',story:''}, slides:x.slides || null, wrappedType:x.wrapped_type || 'employee', musicUrl:x.music_url || null};
}
export { emptyEmployee };

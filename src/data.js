export const defaultSlides = () => [
  { id:'intro', type:'intro', title:'Your year, in review', visible:true },
  { id:'membership', type:'metric', source:'membership', title:'Membership sales', visible:true },
  { id:'pt', type:'metric', source:'pt', title:'Personal training sales', visible:true },
  { id:'referrals', type:'metric', source:'referrals', title:'Referrals', visible:true },
  { id:'booking-rate', type:'metric', source:'bookingRate', title:'Total booking rate', visible:true },
  { id:'standout', type:'standout', title:'Your standout moment', visible:true },
  { id:'final', type:'final', title:'Thank you', visible:true }
];
export const emptyEmployee = () => ({
  id:null, name:'', role:'', year:2026, location:'Fit Little Italy', status:'draft', slug:'',
  membership:{total:0,percentile:'',details:[]},
  pt:{total:0,percentile:'',details:[]},
  referrals:{total:0,percentile:'',details:[]},
  bookingRate:{total:0,details:[]},
  standout:{headline:'',story:''}, slides:defaultSlides()
});
export const demoEmployees = [{
  id:'demo-1',name:'Jordan Rivera',role:'Membership Advisor',year:2026,location:'Fit Little Italy',status:'published',slug:'jordan-rivera-2026',
  membership:{total:142,percentile:'Top 8%',details:['Best month: August — 19 sales','Consistent follow-up all year']},
  pt:{total:48250,percentile:'Top 12%',details:['PT packages sold: 31','Best month: October — $7,800']},
  referrals:{total:36,percentile:'Top 5%',details:['Converted referrals: 14','Generated 4 referrals in March']},
  bookingRate:{total:58,details:['58 new members booked with a trainer']},
  standout:{headline:'The teammate people count on',story:'Jordan brought energy to every shift and made new members feel like they belonged from day one. Their consistency helped raise the standard for the whole team.'},slides:defaultSlides()
}];

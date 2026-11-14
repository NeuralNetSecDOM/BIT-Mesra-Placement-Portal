import {useEffect,useMemo,useState} from 'react';

import { onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, updateProfile } from 'firebase/auth';
import type { User } from 'firebase/auth';

import {collection,addDoc,doc,getDoc,getDocs,setDoc,updateDoc,deleteDoc,onSnapshot,query,orderBy,serverTimestamp,where} from 'firebase/firestore';
import {auth,db,configured} from './firebase';
import type { Student, Offer, Company, Role } from './types';
import {LayoutDashboard,Users,Building2,BriefcaseBusiness,History,LogOut,Plus,Search,Download,Shield,Menu,X,GraduationCap,TrendingUp,MapPin,Mail,Trash2,RefreshCw} from 'lucide-react';
import ExcelJS from 'exceljs';

type Profile={email:string;displayName:string;role:Role;active:boolean};
const money=(v:any)=>v===undefined||v===null||v===''?'—':`₹${Number(v).toLocaleString('en-IN')}`;
const initials=(s='')=>s.split(' ').map(x=>x[0]).join('').slice(0,2).toUpperCase();
const blankStudent={
  studentId:'',
  name:'',
  program:'',
  branch:'',
  batch:'2027',
  email:'',
  phone:'',
  status:'Eligible'
};
const blankOffer={studentId:'',studentName:'',company:'',role:'',mode:'On-campus',type:'FTE',location:'',workMode:'On-site',ctc:'',base:'',variable:'',stipend:'',duration:'',status:'Applied',offerDate:'',joiningDate:'',ppo:'No'};
const blankCompany={name:'',industry:'',website:'',contact:'',roles:'',locations:'',notes:''};
const nav=[['Overview',LayoutDashboard],['Students',Users],['Offers',BriefcaseBusiness],['Companies',Building2],['Activity',History]] as const;

export default function App(){
 const [user,setUser]=useState<User|null>(null),[profile,setProfile]=useState<Profile|null>(null),[loading,setLoading]=useState(true);
 const [page,setPage]=useState('Overview'),[mobile,setMobile]=useState(false),[students,setStudents]=useState<Student[]>([]),[offers,setOffers]=useState<Offer[]>([]),[companies,setCompanies]=useState<Company[]>([]),[activity,setActivity]=useState<any[]>([]);
 const [search,setSearch]=useState(''),[modal,setModal]=useState(''),[editing,setEditing]=useState<any>(null),[saving,setSaving]=useState(false),[toast,setToast]=useState('');
 const [form,setForm]=useState<any>({}),[inviteEmail,setInviteEmail]=useState(''),[inviteRole,setInviteRole]=useState<Role>('coordinator');
 const [authMode,setAuthMode]=useState<'login'|'signup'>('login'),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[displayName,setDisplayName]=useState('');
 const notify=(s:string)=>{setToast(s);setTimeout(()=>setToast(''),3500)};
 useEffect(()=>{if(!auth){setLoading(false);return;}return onAuthStateChanged(auth,async u=>{setUser(u);if(u&&db){const p=await getDoc(doc(db,'users',u.uid));setProfile(p.exists()?p.data() as Profile:null)}else setProfile(null);setLoading(false)})},[]);
 useEffect(()=>{if(!db||!profile?.active)return;
  const unsub=[onSnapshot(collection(db,'students'),s=>setStudents(s.docs.map(d=>({id:d.id,...d.data()} as Student)))),
   onSnapshot(collection(db,'offers'),s=>setOffers(s.docs.map(d=>({id:d.id,...d.data()} as Offer)))),
   onSnapshot(collection(db,'companies'),s=>setCompanies(s.docs.map(d=>({id:d.id,...d.data()} as Company)))),
   onSnapshot(query(collection(db,'activity'),orderBy('createdAt','desc')),s=>setActivity(s.docs.map(d=>({id:d.id,...d.data()}))))];
  return ()=>unsub.forEach(f=>f());
 },[profile?.active]);
 const canEdit=profile?.role==='admin'||profile?.role==='coordinator',isAdmin=profile?.role==='admin';
 const log=async(action:string,entity:string,detail:string)=>{if(!db||!user)return;await addDoc(collection(db,'activity'),{action,entity,detail,by:profile?.displayName||user.email,byEmail:user.email,createdAt:serverTimestamp()})};
 const doAuth=async(e:React.FormEvent)=>{e.preventDefault();if(!auth||!db)return;setSaving(true);try{
  if(authMode==='login'){await signInWithEmailAndPassword(auth,email,password)}
  else {const cred=await createUserWithEmailAndPassword(auth,email,password);const inv=await getDoc(doc(db,'invites',email.toLowerCase()));if(!inv.exists()||inv.data().used){await signOut(auth);throw new Error('No valid invitation found for this email. Ask the portal admin to invite you.')}
   const role=inv.data().role as Role;await updateProfile(cred.user,{displayName});await setDoc(doc(db,'users',cred.user.uid),{email:email.toLowerCase(),displayName,role,active:true});await updateDoc(doc(db,'invites',email.toLowerCase()),{used:true,usedAt:serverTimestamp()});
  }
 }catch(err:any){notify(err.message||'Authentication failed')}finally{setSaving(false)}};
 const openModal=(m:string,item?:any)=>{setEditing(item||null);setForm(item?{...item}:m==='student'?{...blankStudent}:m==='offer'?{...blankOffer}: {...blankCompany});setModal(m)};
 const saveRecord=async(e:React.FormEvent)=>{e.preventDefault();if(!db||!user)return;setSaving(true);try{
if(modal==='student'){
  const payload={
    ...form,
    program:form.program?.trim()||'',
    branch:form.branch?.trim()||'',
    updatedAt:serverTimestamp()
  };

  if(editing){
    await updateDoc(doc(db,'students',editing.id),payload);
    await log('Updated','Student',form.name);
  }else{
    await addDoc(collection(db,'students'),{
      ...payload,
      createdAt:serverTimestamp()
    });
    await log('Added','Student',form.name);
  }
}
  if(modal==='offer'){const st=students.find(s=>s.studentId===form.studentId);const payload={...form,studentName:st?.name||form.studentName,ctc:num(form.ctc),base:num(form.base),variable:num(form.variable),stipend:num(form.stipend),duration:num(form.duration)};if(editing){await updateDoc(doc(db,'offers',editing.id),payload);await log('Updated','Offer',`${form.company} — ${payload.studentName}`)}else{await addDoc(collection(db,'offers'),{...payload,createdAt:serverTimestamp()});await log('Added','Offer',`${form.company} — ${payload.studentName}`)}}
  if(modal==='company'){if(editing){await updateDoc(doc(db,'companies',editing.id),form);await log('Updated','Company',form.name)}else{await addDoc(collection(db,'companies'),form);await log('Added','Company',form.name)}}
  setModal('');notify('Saved successfully');
 }catch(err:any){notify(err.message||'Could not save record')}finally{setSaving(false)}};
 const num=(v:any)=>v===''||v===undefined?null:Number(v);
 const remove=async(type:string,id:string,label:string)=>{if(!db||!confirm(`Delete ${label}? This cannot be undone.`))return;await deleteDoc(doc(db,type,id));await log('Deleted',type,label);notify('Record deleted')};
 const invite=async(e:React.FormEvent)=>{e.preventDefault();if(!db||!user)return;const em=inviteEmail.trim().toLowerCase();await setDoc(doc(db,'invites',em),{email:em,role:inviteRole,used:false,createdAt:serverTimestamp(),invitedBy:user.email});await log('Invited','User',`${em} (${inviteRole})`);setInviteEmail('');notify('Invitation created. Share the sign-up link with the invited person.')};
 

const exportExcel = async () => {
  try {
    const wb = new ExcelJS.Workbook();
    wb.creator = 'BIT Mesra Placement Portal';
    wb.created = new Date();

    const excelDate = (value: any) => {
      if (!value) return '';
      const date = value?.toDate
        ? value.toDate()
        : new Date(value);
      return Number.isNaN(date.getTime()) ? '' : date;
    };

    const addSheet = (name: string, rows: any[]) => {
      const ws = wb.addWorksheet(name);

      if (rows.length > 0) {
        const headers = Object.keys(rows[0]);

        ws.columns = headers.map((header) => ({
          header,
          key: header,
          width: Math.min(
            Math.max(
              header.length + 4,
              ...rows.map((row) => String(row[header] ?? '').length + 3)
            ),
            40
          )
        }));

        ws.addRows(rows);

        // Professional header styling
        const headerRow = ws.getRow(1);
        headerRow.height = 25;
        headerRow.eachCell((cell) => {
          cell.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: '17365D' }
          };
          cell.font = {
            bold: true,
            color: { argb: 'FFFFFF' },
            size: 11
          };
          cell.alignment = {
            vertical: 'middle',
            horizontal: 'center'
          };
        });

        // Freeze the header row
        ws.views = [{ state: 'frozen', ySplit: 1 }];

        // Enable filters
        ws.autoFilter = {
          from: 'A1',
          to: {
            row: Math.max(ws.rowCount, 1),
            column: headers.length
          }
        };

        // Format date and salary columns
        headers.forEach((header, index) => {
          const column = ws.getColumn(index + 1);

          if (header.toLowerCase().includes('date')) {
            column.numFmt = 'dd-mm-yyyy';
          }

          if (
            ['CTC (LPA)', 'Base Salary (LPA)', 'Variable Pay (LPA)', 'Stipend']
              .includes(header)
          ) {
            column.numFmt = '0.00';
          }
        });
      } else {
        ws.views = [{ state: 'frozen', ySplit: 1 }];
      }

      return ws;
    };

    // Students sheet
    addSheet('Students', students.map((s) => ({
      'Student ID': s.studentId,
      'Full Name': s.name,
      'Program / Degree': s.program || '',
      'Branch / Specialization': s.branch || '',
      'Batch': s.batch,
      'Email': s.email || '',
      'Phone': s.phone || '',
      'Student Status': s.status
    })));

    // Offers sheet
    addSheet('Offers', offers.map((o) => ({
      'Student ID': o.studentId,
      'Student Name': o.studentName,
      'Company': o.company,
      'Job Role': o.role,
      'Opportunity Type': o.type,
      'Hiring Mode': o.mode,
      'Location': o.location,
      'Work Mode': o.workMode,
      'CTC (LPA)': o.ctc ?? '',
      'Base Salary (LPA)': o.base ?? '',
      'Variable Pay (LPA)': o.variable ?? '',
      'Stipend': o.stipend ?? '',
      'Duration (Months)': o.duration ?? '',
      'Offer Status': o.status,
      'Offer Date': excelDate(o.offerDate),
      'Joining Date': excelDate(o.joiningDate),
      'PPO': o.ppo || ''
    })));

    // Companies sheet
    addSheet('Companies', companies.map((c) => ({
      'Company Name': c.name,
      'Industry': c.industry || '',
      'Website': String(c.website || '').trim(),
      'Contact Email': c.contact || '',
      'Roles': c.roles || '',
      'Locations': c.locations || '',
      'Notes': c.notes || ''
    })));

    // Activity sheet
    addSheet('Activity', activity.map((a) => ({
      'Entity Type': a.entity,
      'Action': a.action,
      'Performed By': a.by,
      'Details': a.detail,
      'Date & Time': excelDate(a.createdAt),
      'User Email': a.byEmail || ''
    })));

    // Keep date and time in the Activity sheet
    const activitySheet = wb.getWorksheet('Activity');
    if (activitySheet) {
      activitySheet.getColumn(5).numFmt = 'dd-mm-yyyy hh:mm';
    }

    // Generate and download the Excel file
    const buffer = await wb.xlsx.writeBuffer();
    const blob = new Blob(
      [buffer],
      { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'BIT_Mesra_Placement_Data.xlsx';
    link.click();
    URL.revokeObjectURL(url);

    notify('Excel export downloaded');
  } catch (error) {
    console.error('Excel export failed:', error);
    notify('Excel export failed. Please check the console.');
  }
};

 const placedIds=new Set(offers.filter(o=>['Offer Received','Accepted','Joined'].includes(o.status)).map(o=>o.studentId));
 const placedStudents=students.filter(s=>placedIds.has(s.studentId));
 const avgCtc=offers.filter(o=>o.ctc&&['Offer Received','Accepted','Joined'].includes(o.status));
 const branches=useMemo(()=>Array.from(new Set(students.map(s=>(s.branch||'').trim().toLowerCase()).filter(Boolean))).sort(),[students]);
 const filteredStudents=students.filter(s=>[s.name,s.studentId,s.branch,s.batch,s.email].join(' ').toLowerCase().includes(search.toLowerCase()));
 const filteredOffers=offers.filter(o=>[o.studentName,o.company,o.role,o.location,o.status,o.studentId].join(' ').toLowerCase().includes(search.toLowerCase()));
 const fmtDate=(v:any)=>v?.toDate?v.toDate().toLocaleString():v?new Date(v).toLocaleString():'—';
 if(!configured)return <Setup/>;
 if(loading)return <div className="loading">Loading portal…</div>;
 if(!user||!profile)return <div className="auth-wrap"><div className="auth-card"><div className="brand-mark"><GraduationCap/></div><div className="eyebrow">BIRLA INSTITUTE OF TECHNOLOGY</div><h1>Placement Portal</h1><p className="muted">Secure campus placement & internship management</p><div className="tabs"><button className={authMode==='login'?'active':''} onClick={()=>setAuthMode('login')}>Sign in</button><button className={authMode==='signup'?'active':''} onClick={()=>setAuthMode('signup')}>Accept invitation</button></div><form onSubmit={doAuth} className="form-stack">{authMode==='signup'&&<Field label="Full name"><input required value={displayName} onChange={e=>setDisplayName(e.target.value)}/></Field>}<Field label="Institutional email"><input required type="email" value={email} onChange={e=>setEmail(e.target.value)}/></Field><Field label="Password"><input required minLength={6} type="password" value={password} onChange={e=>setPassword(e.target.value)}/></Field><button className="primary full" disabled={saving}>{saving?'Please wait…':authMode==='login'?'Sign in':'Create invited account'}</button></form><p className="tiny muted">Access is invitation-only. Contact your portal administrator if you need access.</p></div>{toast&&<div className="toast">{toast}</div>}</div>;
 if(!profile.active)return <div className="auth-wrap"><div className="auth-card"><Shield/><h2>Access disabled</h2><p>Your portal account is not active. Contact an administrator.</p><button className="primary" onClick={()=>signOut(auth!)}>Sign out</button></div></div>;
 return <div className="app-shell">
  <aside className={`sidebar ${mobile?'show':''}`}><div className="brand"><div className="brand-mark"><GraduationCap/></div><div><b>BIT Mesra</b><small>Placement Portal</small></div><button className="icon-btn mobile-close" onClick={()=>setMobile(false)}><X/></button></div><div className="side-label">WORKSPACE</div>{nav.map(([label,Icon])=><button key={label} className={`nav-item ${page===label?'selected':''}`} onClick={()=>{setPage(label);setMobile(false)}}><Icon size={18}/>{label}{label==='Offers'&&<span className="nav-count">{offers.length}</span>}</button>)}<div className="side-bottom"><div className="profile-mini"><div className="avatar">{initials(profile.displayName||profile.email)}</div><div className="profile-text"><b>{profile.displayName||profile.email}</b><small>{profile.role}</small></div></div><button className="nav-item" onClick={()=>signOut(auth!)}><LogOut size={18}/>Sign out</button></div></aside>
  <main className="main"><header className="topbar"><button className="icon-btn menu-btn" onClick={()=>setMobile(true)}><Menu/></button><div><div className="eyebrow">BIT MESRA / PLACEMENTS</div><h2>{page}</h2></div><div className="top-actions"><span className="live-dot">Live data</span><button className="secondary" onClick={exportExcel}><Download size={16}/> Export Excel</button></div></header>
  <div className="content">
   {page==='Overview'&&<><div className="welcome"><div><div className="eyebrow light">PLACEMENT INTELLIGENCE</div><h1>Placement overview</h1><p>Monitor student outcomes, company engagement and hiring progress.</p></div><div className="welcome-icon"><GraduationCap size={58}/></div></div>
    <div className="stat-grid"><Stat title="Total students" value={students.length} icon={<Users/>} sub="In student database"/><Stat title="Students placed" value={placedStudents.length} icon={<GraduationCap/>} sub="Unique student IDs"/><Stat title="Total offers" value={offers.filter(o=>['Offer Received','Accepted','Joined'].includes(o.status)).length} icon={<BriefcaseBusiness/>} sub="Received, accepted or joined"/><Stat title="Companies" value={companies.length||new Set(offers.map(o=>o.company).filter(Boolean)).size} icon={<Building2/>} sub="In company directory"/><Stat title="Average CTC" value={avgCtc.length?(avgCtc.reduce((a,o)=>a+(o.ctc||0),0)/avgCtc.length).toFixed(2)+' LPA':'—'} icon={<TrendingUp/>} sub="Across offer records"/></div>
    <div className="two-col"><section className="panel"><div className="panel-head"><div><h3>Placement by branch</h3><p>Unique students with at least one offer</p></div></div>{branches.length?branches.map(b=>{const total=students.filter(s=>(s.branch||'').trim().toLowerCase()===b).length;const count=students.filter(s=>(s.branch||'').trim().toLowerCase()===b&&placedIds.has(s.studentId)).length;return <div className="bar-row" key={b}><div className="bar-label"><b style={{textTransform:'capitalize'}}>{b}</b><span>{count} / {total}</span></div><div className="bar-track"><div className="bar-fill" style={{width:`${total?count/total*100:0}%`}}/></div></div>}):<Empty text="Add students to see branch-wise statistics."/>}</section>
    <section className="panel"><div className="panel-head"><div><h3>Recent offers</h3><p>Latest activity in the offer pipeline</p></div><button className="text-btn" onClick={()=>setPage('Offers')}>View all</button></div>{offers.slice(0,5).map(o=><div className="recent-row" key={o.id}><div className="company-avatar">{initials(o.company)}</div><div className="grow"><b>{o.company}</b><small>{o.studentName} · {o.role}</small></div><Status value={o.status}/></div>)}{!offers.length&&<Empty text="No offers recorded yet."/>}</section></div>
    <section className="panel"><div className="panel-head"><div><h3>Placement snapshot</h3><p>Breakdown by opportunity type</p></div></div><div className="type-grid">{['FTE','Internship','6-Month Internship','Internship + FTE','PPO','Other'].map(t=><div className="type-card" key={t}><span>{t}</span><b>{offers.filter(o=>o.type===t).length}</b><small>records</small></div>)}</div></section>
   </>}
   {page==='Students'&&<><div className="page-intro"><div><h1>Student directory</h1><p>Maintain student profiles and placement eligibility.</p></div>{canEdit&&<button className="primary" onClick={()=>openModal('student')}><Plus size={17}/> Add student</button>}</div><Toolbar search={search} setSearch={setSearch} placeholder="Search name, ID, branch…"/><div className="panel table-panel"><div className="table-scroll"><table><thead><tr><th>Student</th><th>Student ID</th><th>Program</th><th>Branch</th><th>Batch</th><th>Status</th><th>Offers</th><th></th></tr></thead><tbody>{filteredStudents.map(s=><tr key={s.id}><td><div className="person"><div className="avatar">{initials(s.name)}</div><div><b>{s.name}</b><small>{s.email||s.phone||'—'}</small></div></div></td><td>{s.studentId}</td><td>{s.program||'—'}</td><td>{s.branch}</td><td>{s.batch}</td><td><Status value={s.status}/></td><td><b>{offers.filter(o=>o.studentId===s.studentId).length}</b></td><td className="actions">{canEdit&&<><button className="icon-btn" title="Add offer" onClick={()=>{openModal('offer');setForm({...blankOffer,studentId:s.studentId,studentName:s.name})}}><Plus size={16}/></button><button className="icon-btn" onClick={()=>openModal('student',s)}><RefreshCw size={15}/></button>{isAdmin&&<button className="icon-btn danger" onClick={()=>remove('students',s.id,s.name)}><Trash2 size={15}/></button>}</>}</td></tr>)}</tbody></table>{!filteredStudents.length&&<Empty text="No students found. Add your first student to get started."/>}</div></div></>}
   {page==='Offers'&&<><div className="page-intro"><div><h1>Offers & opportunities</h1><p>Track on-campus, off-campus, internships, FTE and PPO outcomes.</p></div>{canEdit&&<button className="primary" onClick={()=>openModal('offer')}><Plus size={17}/> Add offer</button>}</div><Toolbar search={search} setSearch={setSearch} placeholder="Search student, company, role…"/><div className="panel table-panel"><div className="table-scroll"><table><thead><tr><th>Student</th><th>Company / Role</th><th>Type</th><th>Mode</th><th>Location</th><th>CTC / Stipend</th><th>Status</th><th></th></tr></thead><tbody>{filteredOffers.map(o=><tr key={o.id}><td><b>{o.studentName}</b><small>{o.studentId}</small></td><td><b>{o.company}</b><small>{o.role}</small></td><td>{o.type}</td><td>{o.mode}</td><td><MapPin size={13} className="inline-icon"/>{o.location||'—'}</td><td>{o.ctc?`${o.ctc} LPA`:o.stipend?money(o.stipend)+'/mo':'—'}<small>Base: {o.base??'—'} LPA</small></td><td><Status value={o.status}/></td><td className="actions">{canEdit&&<><button className="icon-btn" onClick={()=>openModal('offer',o)}><RefreshCw size={15}/></button>{isAdmin&&<button className="icon-btn danger" onClick={()=>remove('offers',o.id,`${o.company} offer`)}><Trash2 size={15}/></button>}</>}</td></tr>)}</tbody></table>{!filteredOffers.length&&<Empty text="No offers found."/>}</div></div></>}
   {page==='Companies'&&<><div className="page-intro"><div><h1>Company directory</h1><p>Manage recruiters, company information and hiring activity.</p></div>{canEdit&&<button className="primary" onClick={()=>openModal('company')}><Plus size={17}/> Add company</button>}</div><Toolbar search={search} setSearch={setSearch} placeholder="Search companies…"/><div className="company-grid">{companies.filter(c=>[c.name,c.industry,c.roles,c.locations].join(' ').toLowerCase().includes(search.toLowerCase())).map(c=><div className="panel company-card" key={c.id}><div className="company-card-top"><div className="company-avatar large">{initials(c.name)}</div><div className="grow"><h3>{c.name}</h3><small>{c.industry||'Industry not specified'}</small></div>{canEdit&&<button className="icon-btn" onClick={()=>openModal('company',c)}><RefreshCw size={15}/></button>}</div><p>{c.roles||'Roles not specified'}</p><div className="company-meta"><span><MapPin size={14}/>{c.locations||'Location not specified'}</span><span><BriefcaseBusiness size={14}/>{offers.filter(o=>o.company.toLowerCase()===c.name.toLowerCase()).length} offer records</span></div>{c.contact&&<small className="muted">{c.contact}</small>}</div>)}{!companies.length&&<div className="panel"><Empty text="Add companies to build your recruiter directory."/></div>}</div></>}
   {page==='Activity'&&<><div className="page-intro"><div><h1>Activity history</h1><p>Audit trail of portal changes and user actions.</p></div></div><div className="panel timeline">{activity.map(a=><div className="timeline-row" key={a.id}><div className="timeline-dot"/><div className="grow"><b>{a.action} {a.entity}</b><p>{a.detail}</p><small>{a.by} · {a.byEmail}</small></div><time>{fmtDate(a.createdAt)}</time></div>)}{!activity.length&&<Empty text="No activity recorded yet."/>}</div></>}
   {isAdmin&&<section className="panel invite-panel"><div className="panel-head"><div><h3><Shield size={17}/> Invite team members</h3><p>Only invited email addresses can create accounts.</p></div></div><form className="invite-form" onSubmit={invite}><input required type="email" placeholder="name@bitmesra.ac.in" value={inviteEmail} onChange={e=>setInviteEmail(e.target.value)}/><select value={inviteRole} onChange={e=>setInviteRole(e.target.value as Role)}><option value="coordinator">Coordinator</option><option value="viewer">Viewer</option><option value="admin">Admin</option></select><button className="primary"><Mail size={16}/> Create invitation</button></form><small className="muted">Invitation is a one-time email allowlist entry. Send the recipient the portal URL and ask them to choose “Accept invitation”.</small></section>}
  </div></main>
  {modal&&<div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setModal('')}}><div className="modal"><div className="modal-head"><div><div className="eyebrow">PORTAL RECORD</div><h2>{editing?'Edit':'Add'} {modal==='student'?'student':modal==='offer'?'offer':'company'}</h2></div><button className="icon-btn" onClick={()=>setModal('')}><X/></button></div><form onSubmit={saveRecord} className="modal-form">
   {modal==='student'&&<><Field label="Student ID"><input required value={form.studentId||''} onChange={e=>setForm({...form,studentId:e.target.value})}/></Field><Field label="Full name"><input required value={form.name||''} onChange={e=>setForm({...form,name:e.target.value})}/></Field>
<Field label="Program / Degree">
  <select
    required
    value={form.program||''}
    onChange={e=>setForm({...form,program:e.target.value})}
  >
    <option value="">Select program</option>
    {['IMSc','BTech','MTech','MCA','MBA','Other'].map(x=><option key={x} value={x}>{x}</option>)}
  </select>
</Field>

<Field label="Branch / Specialization">
  <select
    required
    value={form.branch||''}
    onChange={e=>setForm({...form,branch:e.target.value})}
  >
    <option value="">Select branch</option>
    {[
      'Mathematics & Computing',
      'Computer Science & Engineering',
      'Electronics & Communication Engineering',
      'Electrical & Electronics Engineering',
      'Mechanical Engineering',
      'Civil Engineering',
      'Information Technology',
      'Other'
    ].map(x=><option key={x} value={x}>{x}</option>)}
  </select>
</Field>

<Field label="Batch">
  <input required value={form.batch||''} onChange={e=>setForm({...form,batch:e.target.value})}/>
</Field>

<Field label="Email">
  <input type="email" value={form.email||''} onChange={e=>setForm({...form,email:e.target.value})}/>
</Field>

<Field label="Phone">
  <input value={form.phone||''} onChange={e=>setForm({...form,phone:e.target.value})}/>
</Field>

<Field label="Student status">
  <select value={form.status||'Eligible'} onChange={e=>setForm({...form,status:e.target.value})}>
    {['Eligible','Placed','Not Placed','Higher Studies','Not Participating'].map(x=><option key={x} value={x}>{x}</option>)}
  </select>
</Field>
</>}

   {modal==='offer'&&<><Field label="Student"><select required value={form.studentId||''} onChange={e=>{const s=students.find(x=>x.studentId===e.target.value);setForm({...form,studentId:e.target.value,studentName:s?.name||''})}}><option value="">Select student</option>{students.map(s=><option value={s.studentId}>{s.studentId} — {s.name}</option>)}</select></Field><Field label="Company name"><input required list="companies" value={form.company||''} onChange={e=>setForm({...form,company:e.target.value})}/><datalist id="companies">{companies.map(c=><option value={c.name}/>)}</datalist></Field><Field label="Role / designation"><input required value={form.role||''} onChange={e=>setForm({...form,role:e.target.value})}/></Field><Field label="Placement mode"><select value={form.mode||'On-campus'} onChange={e=>setForm({...form,mode:e.target.value})}><option>On-campus</option><option>Off-campus</option></select></Field><Field label="Opportunity type"><select value={form.type||'FTE'} onChange={e=>setForm({...form,type:e.target.value})}>{['Internship','6-Month Internship','FTE','Internship + FTE','PPO','Other'].map(x=><option>{x}</option>)}</select></Field><Field label="Job location"><input value={form.location||''} onChange={e=>setForm({...form,location:e.target.value})}/></Field><Field label="Work mode"><select value={form.workMode||'On-site'} onChange={e=>setForm({...form,workMode:e.target.value})}><option>On-site</option><option>Hybrid</option><option>Remote</option></select></Field><Field label="CTC (LPA)"><input type="number" min="0" step=".01" value={form.ctc??''} onChange={e=>setForm({...form,ctc:e.target.value})}/></Field><Field label="Base pay (LPA)"><input type="number" min="0" step=".01" value={form.base??''} onChange={e=>setForm({...form,base:e.target.value})}/></Field><Field label="Variable pay (LPA)"><input type="number" min="0" step=".01" value={form.variable??''} onChange={e=>setForm({...form,variable:e.target.value})}/></Field><Field label="Monthly stipend (₹)"><input type="number" min="0" value={form.stipend??''} onChange={e=>setForm({...form,stipend:e.target.value})}/></Field><Field label="Internship duration (months)"><input type="number" min="0" value={form.duration??''} onChange={e=>setForm({...form,duration:e.target.value})}/></Field><Field label="Offer status"><select value={form.status||'Applied'} onChange={e=>setForm({...form,status:e.target.value})}>{['Applied','Online Assessment','Interview','Offer Received','Accepted','Joined','Rejected','Withdrawn','Not Selected'].map(x=><option>{x}</option>)}</select></Field><Field label="Offer date"><input type="date" value={form.offerDate||''} onChange={e=>setForm({...form,offerDate:e.target.value})}/></Field><Field label="Joining date"><input type="date" value={form.joiningDate||''} onChange={e=>setForm({...form,joiningDate:e.target.value})}/></Field><Field label="PPO"><select value={form.ppo||'No'} onChange={e=>setForm({...form,ppo:e.target.value})}><option>No</option><option>Yes</option><option>To be confirmed</option></select></Field></>}
   {modal==='company'&&<><Field label="Company name"><input required value={form.name||''} onChange={e=>setForm({...form,name:e.target.value})}/></Field><Field label="Industry"><input value={form.industry||''} onChange={e=>setForm({...form,industry:e.target.value})}/></Field><Field label="Website"><input value={form.website||''} onChange={e=>setForm({...form,website:e.target.value})}/></Field><Field label="Recruitment contact / email"><input value={form.contact||''} onChange={e=>setForm({...form,contact:e.target.value})}/></Field><Field label="Primary roles"><input value={form.roles||''} onChange={e=>setForm({...form,roles:e.target.value})}/></Field><Field label="Locations"><input value={form.locations||''} onChange={e=>setForm({...form,locations:e.target.value})}/></Field><Field label="Notes"><textarea value={form.notes||''} onChange={e=>setForm({...form,notes:e.target.value})}/></Field></>}
   <div className="modal-actions"><button type="button" className="secondary" onClick={()=>setModal('')}>Cancel</button><button className="primary" disabled={saving}>{saving?'Saving…':'Save record'}</button></div>
  </form></div></div>}
  {toast&&<div className="toast">{toast}</div>}
 </div>
}
function Field({label,children}:{label:string;children:React.ReactNode}){return <label className="field"><span>{label}</span>{children}</label>}
function Stat({title,value,icon,sub}:{title:string;value:any;icon:any;sub:string}){return <div className="stat-card"><div className="stat-top"><span>{title}</span><div className="stat-icon">{icon}</div></div><strong>{value}</strong><small>{sub}</small></div>}
function Status({value}:{value:string}){const c=['Accepted','Joined','Offer Received','Placed'].includes(value)?'good':['Rejected','Withdrawn','Not Selected','Not Placed'].includes(value)?'bad':['Interview','Online Assessment'].includes(value)?'blue':'neutral';return <span className={`status ${c}`}>{value}</span>}
function Empty({text}:{text:string}){return <div className="empty"><div className="empty-icon"><Search/></div><p>{text}</p></div>}
function Toolbar({search,setSearch,placeholder}:{search:string;setSearch:(v:string)=>void;placeholder:string}){return <div className="toolbar"><Search size={17}/><input placeholder={placeholder} value={search} onChange={e=>setSearch(e.target.value)}/></div>}
function Setup(){return <div className="auth-wrap"><div className="auth-card setup"><div className="brand-mark"><GraduationCap/></div><h1>Connect Firebase</h1><p className="muted">Add your Firebase web app credentials to start the portal.</p><ol><li>Create a Firebase project and register a Web App.</li><li>Copy <code>.env.example</code> to <code>.env</code> and fill in the Firebase config values.</li><li>Enable Email/Password Authentication and create a Firestore database.</li><li>Publish the included <code>firestore.rules</code>.</li><li>Bootstrap the first admin account using the instructions in README.md.</li></ol><p className="tiny muted">No Firebase credentials were supplied, so this project is ready to configure but is not yet connected to a live database.</p></div></div>}
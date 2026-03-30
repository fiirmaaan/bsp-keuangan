import { useState, useEffect } from "react";

// ─── CONSTANTS ────────────────────────────────────────────────────────────────
const N = "#1B3461", R = "#C0392B", G = "#F4F6FB";
const fmt  = n => "Rp " + (Number(n)||0).toLocaleString("id-ID");
const fmtD = d => d ? new Date(d).toLocaleDateString("id-ID",{day:"2-digit",month:"short",year:"numeric"}) : "-";
const uid  = () => Math.random().toString(36).slice(2,9);
const lget = k => { try { const v=localStorage.getItem("bspkeu_"+k); return v?JSON.parse(v):null; } catch { return null; } };
const lset = (k,v) => { try { localStorage.setItem("bspkeu_"+k,JSON.stringify(v)); } catch {} };

// ─── ROLE SYSTEM ─────────────────────────────────────────────────────────────
// direktur  → level 1: full access, user management, recovery keys
// admin     → level 2: input & edit all financial data, no user management
// viewer    → level 3: read-only, no edits

const ROLES = {
  direktur: { label:"Direktur",    color:"#7B2D8B", bg:"#F3E8FA", icon:"👑", level:1 },
  admin:    { label:"Admin Keuangan", color:N,       bg:"#EBF3FE", icon:"✏️", level:2 },
  viewer:   { label:"Viewer",      color:"#5A6882", bg:"#F4F6FB", icon:"👁",  level:3 },
};

// canEdit = direktur OR admin (level ≤ 2)
const canEdit    = role => ["direktur","admin"].includes(role);
// canManage = direktur only (level 1)
const canManage  = role => role === "direktur";

// ─── DEFAULT DATA ─────────────────────────────────────────────────────────────
const DEF_USERS = [
  { id:"u1", username:"direktur",  password:"direktur123",  role:"direktur", recoveryKey:"bspdir2026" },
  { id:"u2", username:"adminkeu",  password:"adminkeu123",  role:"admin",    recoveryKey:"bspadm2026" },
  { id:"u3", username:"viewer",    password:"viewer123",    role:"viewer",   recoveryKey:"bspview2026" },
];

const DEF = {
  settings:{ companyName:"PT Bangun Sejajar Prima", tagline:"Total Engineering Consultant", address:"Jl. Kelikepiting 55/4 Surabaya 60132", studio:"Jl. Wisma Permai II/39 Surabaya", phone:"031-5932927 / 031-59172145 / 031-3817116", email:"bspconsultant@yahoo.co.id", npwp:"", ppn:11 },
  clients:[
    {id:"c1",name:"Dinas PU Kota Surabaya",cp:"Bpk. Ahmad",phone:"031-1234567",email:"pu@surabaya.go.id"},
    {id:"c2",name:"PT Graha Nusantara",cp:"Bpk. Budi",phone:"08123456789",email:"budi@graha.co.id"},
  ],
  employees:[
    {id:"e1",name:"Ir. Firman",position:"Direktur",gajiPokok:12000000,tunjJabatan:2000000,tunjTransport:500000,tunjMakan:300000,tunjLain:200000,tunjLainLabel:"Tunjangan Perumahan"},
    {id:"e2",name:"Siti Rahayu",position:"Administrasi",gajiPokok:4000000,tunjJabatan:500000,tunjTransport:300000,tunjMakan:200000,tunjLain:0,tunjLainLabel:""},
    {id:"e3",name:"Budi Santoso",position:"Drafter",gajiPokok:4500000,tunjJabatan:750000,tunjTransport:400000,tunjMakan:200000,tunjLain:150000,tunjLainLabel:"Tunjangan Lembur Tetap"},
  ],
  projects:[
    { id:"p1",clientId:"c1",name:"Perencanaan Jalan Raya Kenjeran",value:350000000,startDate:"2026-01-15",endDate:"2026-06-30",status:"active",description:"",
      terms:[
        {id:"t1",label:"DP 30%",pct:30,amount:105000000,status:"paid",due:"2026-01-20",paid:"2026-01-22"},
        {id:"t2",label:"Termin 1 – 40%",pct:40,amount:140000000,status:"invoiced",due:"2026-03-15",paid:null},
        {id:"t3",label:"Final 30%",pct:30,amount:105000000,status:"pending",due:"2026-06-30",paid:null},
      ]},
    { id:"p2",clientId:"c2",name:"DED Gedung Kantor 4 Lantai",value:180000000,startDate:"2026-02-01",endDate:"2026-05-31",status:"active",description:"",
      terms:[
        {id:"t4",label:"DP 30%",pct:30,amount:54000000,status:"paid",due:"2026-02-05",paid:"2026-02-07"},
        {id:"t5",label:"Final 70%",pct:70,amount:126000000,status:"pending",due:"2026-05-31",paid:null},
      ]},
  ],
  invoices:[
    {id:"i1",no:"INV/BSP/2026/001",projectId:"p1",termId:"t2",date:"2026-03-01",due:"2026-03-15",dpp:140000000,ppn:15400000,total:155400000,status:"sent",note:""},
  ],
  expenses:[
    {id:"x1",date:"2026-03-01",cat:"Operasional",desc:"ATK Kantor",amount:500000,pid:null,vendor:"Toko Maju"},
    {id:"x2",date:"2026-03-05",cat:"Transport",desc:"BBM Survey Kenjeran",amount:350000,pid:"p1",vendor:"-"},
    {id:"x3",date:"2026-03-10",cat:"Subkon",desc:"Asisten Surveyor",amount:3000000,pid:"p1",vendor:"Hendra"},
  ],
  cashTx:[
    {id:"k1",date:"2026-01-22",type:"in",desc:"DP Proyek Kenjeran",amount:105000000,account:"BCA 1234567",projectId:"p1",source:"project"},
    {id:"k2",date:"2026-02-07",type:"in",desc:"DP DED Gedung",amount:54000000,account:"BCA 1234567",projectId:"p2",source:"project"},
    {id:"k3",date:"2026-03-01",type:"out",desc:"Gaji Feb 2026",amount:24633333,account:"BCA 1234567",projectId:null,source:"other"},
    {id:"k4",date:"2026-03-05",type:"out",desc:"Biaya Operasional",amount:850000,account:"Kas Kecil",projectId:null,source:"other"},
  ],
  banks:[
    {id:"b1",name:"BCA",number:"1234567",balance:133516667},
    {id:"b2",name:"Kas Kecil",number:"-",balance:2000000},
  ],
  payroll:[
    { id:"pr1",month:"2026-02",done:true,total:24633333,
      items:[
        {eid:"e1",gross:15000000,bpjsKes:300000,bpjsTk:200000,pph21:500000,net:14000000},
        {eid:"e2",gross:5000000,bpjsKes:100000,bpjsTk:66667,pph21:0,net:4833333},
        {eid:"e3",gross:6000000,bpjsKes:120000,bpjsTk:80000,pph21:0,net:5800000},
      ]},
  ],
};

function ld(k){ return lget(k) ?? DEF[k]; }

// ─── UI PRIMITIVES ────────────────────────────────────────────────────────────
const Card = ({children,style={}}) => (
  <div style={{background:"white",borderRadius:12,padding:20,boxShadow:"0 1px 6px rgba(0,0,0,.07)",marginBottom:16,...style}}>{children}</div>
);

function Btn({children,onClick,variant="primary",small,style={},disabled}){
  const S={primary:[N,"white","none"],danger:[R,"white","none"],success:["#27AE60","white","none"],outline:["white",N,`1.5px solid ${N}`],purple:["#7B2D8B","white","none"]}[variant]||[N,"white","none"];
  return <button onClick={onClick} disabled={disabled} style={{background:S[0],color:S[1],border:S[2],borderRadius:8,padding:small?"5px 11px":"9px 18px",fontSize:small?12:13,fontWeight:600,cursor:disabled?"not-allowed":"pointer",fontFamily:"inherit",whiteSpace:"nowrap",opacity:disabled?.5:1,...style}}>{children}</button>;
}

function RoleBadge({role}){
  const r=ROLES[role]||ROLES.viewer;
  return <span style={{background:r.bg,color:r.color,padding:"3px 10px",borderRadius:20,fontSize:11,fontWeight:700,whiteSpace:"nowrap"}}>{r.icon} {r.label}</span>;
}

function Badge({label,color}){
  const map={paid:["#E8F5E9","#27AE60"],invoiced:["#EBF3FE","#2980B9"],pending:["#FFF8E1","#E67E22"],active:["#E8F5E9","#27AE60"],done:["#EBF3FE","#2980B9"],cancelled:["#FFEBEE",R],sent:["#EBF3FE","#2980B9"],draft:["#F4F6FB","#8895A7"],overdue:["#FFEBEE",R]};
  const [bg,col]=map[color]||["#F4F6FB","#666"];
  return <span style={{background:bg,color:col,padding:"3px 10px",borderRadius:20,fontSize:11,fontWeight:700}}>{label}</span>;
}

function Modal({title,onClose,children,wide}){
  return (
    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,.45)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:1000}}>
      <div style={{background:"white",borderRadius:16,padding:28,width:wide?700:480,maxWidth:"95vw",maxHeight:"90vh",overflowY:"auto",boxShadow:"0 24px 64px rgba(0,0,0,.22)"}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:20}}>
          <h3 style={{margin:0,color:N,fontFamily:"'DM Serif Display'",fontSize:20}}>{title}</h3>
          <button onClick={onClose} style={{background:"none",border:"none",fontSize:22,cursor:"pointer",color:"#aaa"}}>×</button>
        </div>
        {children}
      </div>
    </div>
  );
}

const Field = ({label,children}) => (
  <div style={{marginBottom:14}}>
    <label style={{display:"block",fontSize:11,fontWeight:700,color:"#5A6882",marginBottom:5,textTransform:"uppercase",letterSpacing:.6}}>{label}</label>
    {children}
  </div>
);

const ist = {width:"100%",border:"1.5px solid #DDE3ED",borderRadius:8,padding:"9px 12px",fontSize:13,fontFamily:"inherit",boxSizing:"border-box"};
const Input  = ({value,onChange,type="text",placeholder="",disabled}) => <input value={value} onChange={onChange} type={type} placeholder={placeholder} disabled={disabled} style={{...ist,background:disabled?"#F4F6FB":"white",color:disabled?"#8895A7":"#1a1a2e"}}/>;
const Select = ({value,onChange,children,disabled}) => (
  <select value={value} onChange={onChange} disabled={disabled}
    style={{...ist,background:"white",color:"#1a1a2e",cursor:disabled?"default":"pointer"}}>
    {children}
  </select>
);

function StatCard({label,value,icon,color=N,sub}){
  return (
    <div style={{background:"white",borderRadius:12,padding:"18px 20px",boxShadow:"0 1px 6px rgba(0,0,0,.07)",flex:1,minWidth:170}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
        <div>
          <div style={{fontSize:11,color:"#8895A7",fontWeight:700,textTransform:"uppercase",letterSpacing:.5,marginBottom:6}}>{label}</div>
          <div style={{fontSize:18,fontWeight:700,color}}>{value}</div>
          {sub&&<div style={{fontSize:11,color:"#8895A7",marginTop:4}}>{sub}</div>}
        </div>
        <div style={{fontSize:26}}>{icon}</div>
      </div>
    </div>
  );
}

function Table({cols,rows,emptyMsg="Belum ada data"}){
  return (
    <div style={{overflowX:"auto"}}>
      <table style={{width:"100%",borderCollapse:"collapse",fontSize:13}}>
        <thead><tr style={{background:"#F4F6FB"}}>
          {cols.map((c,i)=><th key={i} style={{padding:"9px 14px",textAlign:c.right?"right":"left",fontWeight:700,color:"#5A6882",fontSize:11,textTransform:"uppercase",letterSpacing:.5,whiteSpace:"nowrap"}}>{c.label}</th>)}
        </tr></thead>
        <tbody>
          {rows.length===0
            ?<tr><td colSpan={cols.length} style={{padding:36,textAlign:"center",color:"#8895A7"}}>{emptyMsg}</td></tr>
            :rows.map((r,i)=>(
              <tr key={i} style={{borderBottom:"1px solid #F0F2F6"}}>
                {cols.map((c,j)=><td key={j} style={{padding:"10px 14px",textAlign:c.right?"right":"left",verticalAlign:"middle"}}>{c.render?c.render(r):r[c.key]}</td>)}
              </tr>
            ))}
        </tbody>
      </table>
    </div>
  );
}

// ─── ACCESS BANNER ────────────────────────────────────────────────────────────
function AccessBanner({role}){
  if(role==="direktur") return null;
  if(role==="admin") return (
    <div style={{display:"inline-flex",alignItems:"center",gap:6,background:"#EBF3FE",border:"1px solid #BDD5F5",borderRadius:8,padding:"6px 12px",fontSize:12,color:N,fontWeight:600,marginBottom:16}}>
      ✏️ Mode Admin Keuangan — Anda dapat menginput dan mengedit data keuangan.
    </div>
  );
  return (
    <div style={{display:"inline-flex",alignItems:"center",gap:6,background:"#FFF8E1",border:"1px solid #F0C040",borderRadius:8,padding:"6px 12px",fontSize:12,color:"#B7900A",fontWeight:600,marginBottom:16}}>
      👁 Mode View Only — Hubungi Admin atau Direktur untuk melakukan perubahan data.
    </div>
  );
}

// ─── LOGIN ────────────────────────────────────────────────────────────────────
function LoginScreen({onLogin}){
  const[mode,setMode]=useState("login");
  const[un,setUn]=useState(""),  [pw,setPw]=useState(""),   [showPw,setShowPw]=useState(false);
  const[rk,setRk]=useState(""),  [newPw,setNewPw]=useState(""), [newPw2,setNewPw2]=useState("");
  const[step,setStep]=useState(1),[err,setErr]=useState(""), [ok,setOk]=useState("");

  const users = lget("users")||DEF_USERS;

  const doLogin=()=>{
    setErr("");
    const u=users.find(x=>x.username===un&&x.password===pw);
    if(!u) return setErr("Username atau password salah.");
    lset("session",{id:u.id,username:u.username,role:u.role});
    onLogin({id:u.id,username:u.username,role:u.role});
  };
  const doStep1=()=>{
    setErr("");
    const u=users.find(x=>x.username===un);
    if(!u) return setErr("Username tidak ditemukan.");
    if(u.recoveryKey!==rk) return setErr("Recovery key salah.");
    setStep(2);
  };
  const doReset=()=>{
    setErr("");
    if(newPw.length<6) return setErr("Password minimal 6 karakter.");
    if(newPw!==newPw2) return setErr("Konfirmasi password tidak cocok.");
    lset("users",users.map(x=>x.username===un?{...x,password:newPw}:x));
    setOk("Password berhasil direset!"); setMode("login"); setStep(1);
    setUn(""); setPw(""); setRk(""); setNewPw(""); setNewPw2("");
  };

  return (
    <div style={{minHeight:"100vh",background:`linear-gradient(135deg,${N} 0%,#2a4a8c 100%)`,display:"flex",alignItems:"center",justifyContent:"center",fontFamily:"'DM Sans',sans-serif"}}>
      <link href="https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,300;9..40,400;9..40,500;9..40,600;9..40,700&family=DM+Serif+Display&display=swap" rel="stylesheet"/>
      <div style={{background:"white",borderRadius:20,padding:"40px 44px",width:420,maxWidth:"95vw",boxShadow:"0 32px 80px rgba(0,0,0,.25)"}}>
        <div style={{display:"flex",flexDirection:"column",alignItems:"center",marginBottom:28}}>
          <svg width="52" height="52" viewBox="0 0 34 34" style={{marginBottom:12}}>
            <rect x="1" y="1" width="32" height="32" rx="3" fill="white" stroke="#DDE3ED" strokeWidth="1"/>
            <rect x="1" y="1" width="32" height="32" rx="3" fill="none" stroke={N} strokeWidth="2"/>
            <path d="M4 30 L30 4" stroke={R} strokeWidth="5.5" strokeLinecap="round"/>
            <rect x="1" y="1" width="14" height="14" rx="2" fill={N}/>
            <rect x="19" y="19" width="14" height="14" rx="2" fill={N}/>
          </svg>
          <div style={{fontFamily:"'DM Serif Display'",fontSize:21,color:N,marginBottom:2}}>Laporan Keuangan BSP</div>
          <div style={{fontSize:11,color:R,fontWeight:700,letterSpacing:1}}>PT BANGUN SEJAJAR PRIMA</div>
        </div>

        {mode==="login"&&<>
          <div style={{marginBottom:20}}>
            <div style={{fontSize:18,fontWeight:700,color:"#1a1a2e",marginBottom:3}}>Selamat Datang</div>
            <div style={{fontSize:13,color:"#8895A7"}}>Masuk ke sistem keuangan BSP</div>
          </div>
          {err&&<Msg type="error">{err}</Msg>}
          {ok&&<Msg type="ok">{ok}</Msg>}
          <Field label="Username"><Input value={un} onChange={e=>setUn(e.target.value)} placeholder="Username"/></Field>
          <Field label="Password">
            <div style={{position:"relative"}}>
              <input value={pw} onChange={e=>setPw(e.target.value)} type={showPw?"text":"password"} placeholder="Password" onKeyDown={e=>e.key==="Enter"&&doLogin()} style={{...ist,paddingRight:44}}/>
              <button onClick={()=>setShowPw(p=>!p)} style={{position:"absolute",right:12,top:"50%",transform:"translateY(-50%)",background:"none",border:"none",cursor:"pointer",color:"#8895A7",fontSize:16}}>{showPw?"🙈":"👁"}</button>
            </div>
          </Field>
          <Btn onClick={doLogin} style={{width:"100%"}}>Masuk →</Btn>
          <div style={{textAlign:"center",marginTop:14}}>
            <button onClick={()=>{setMode("forgot");setErr("");setOk("");}} style={{background:"none",border:"none",color:N,fontSize:12,cursor:"pointer",fontWeight:600,textDecoration:"underline",fontFamily:"inherit"}}>Lupa Password?</button>
          </div>

        </>}

        {mode==="forgot"&&<>
          <button onClick={()=>{setMode("login");setErr("");setStep(1);}} style={{background:"none",border:"none",color:"#8895A7",cursor:"pointer",fontSize:13,fontFamily:"inherit",marginBottom:14,padding:0}}>← Kembali</button>
          <div style={{fontSize:18,fontWeight:700,color:"#1a1a2e",marginBottom:4}}>Reset Password</div>
          <div style={{fontSize:13,color:"#8895A7",marginBottom:20}}>{step===1?"Masukkan username dan recovery key Anda.":"Buat password baru."}</div>
          {err&&<Msg type="error">{err}</Msg>}
          {step===1?<>
            <Field label="Username"><Input value={un} onChange={e=>setUn(e.target.value)} placeholder="Username Anda"/></Field>
            <Field label="Recovery Key"><Input value={rk} onChange={e=>setRk(e.target.value)} placeholder="Recovery key"/></Field>
            <Btn onClick={doStep1} style={{width:"100%"}}>Verifikasi →</Btn>
          </>:<>
            <Field label="Password Baru"><input value={newPw} onChange={e=>setNewPw(e.target.value)} type="password" placeholder="Min. 6 karakter" style={ist}/></Field>
            <Field label="Konfirmasi Password"><input value={newPw2} onChange={e=>setNewPw2(e.target.value)} type="password" placeholder="Ulangi" style={ist}/></Field>
            <Btn onClick={doReset} style={{width:"100%"}}>Reset Password</Btn>
          </>}
        </>}
      </div>
    </div>
  );
}

function Msg({type,children}){
  const s=type==="error"?{bg:"#FFEBEE",col:R}:{bg:"#E8F5E9",col:"#27AE60"};
  return <div style={{background:s.bg,color:s.col,padding:"10px 14px",borderRadius:8,fontSize:13,marginBottom:14,fontWeight:600}}>{type==="error"?"⚠️":"✓"} {children}</div>;
}

// ─── SIDEBAR ──────────────────────────────────────────────────────────────────
function Sidebar({page,setPage,open,logo}){
  const nav=[
    {id:"dashboard",label:"Dashboard",icon:"◉"},
    {id:"proyek",label:"Proyek",icon:"📁"},
    {id:"invoice",label:"Invoice & AR",icon:"🧾"},
    {id:"kas",label:"Kas & Bank",icon:"🏦"},
    {id:"pengeluaran",label:"Pengeluaran",icon:"💸"},
    {id:"pajak",label:"Pajak",icon:"📋"},
    {id:"laporan",label:"Laporan Keuangan",icon:"📈"},
    null,
    {id:"klien",label:"Data Klien",icon:"🏢"},
    {id:"karyawan",label:"Karyawan",icon:"👤"},
    {id:"pengaturan",label:"Pengaturan",icon:"⚙️"},
  ];
  return (
    <div style={{width:open?236:58,background:N,color:"white",display:"flex",flexDirection:"column",transition:"width .28s ease",overflow:"hidden",flexShrink:0,boxShadow:"2px 0 12px rgba(0,0,0,.15)"}}>
      <div style={{padding:"18px 14px",borderBottom:"1px solid rgba(255,255,255,.1)",minHeight:70,display:"flex",alignItems:"center",gap:10}}>
        {logo
          ?<img src={logo} alt="Logo" style={{width:34,height:34,objectFit:"contain",borderRadius:4,background:"white",flexShrink:0,padding:2}}/>
          :<svg width="34" height="34" viewBox="0 0 34 34" style={{flexShrink:0}}>
            <rect x="1" y="1" width="32" height="32" rx="3" fill="white"/>
            <rect x="1" y="1" width="32" height="32" rx="3" fill="none" stroke={N} strokeWidth="2"/>
            <path d="M4 30 L30 4" stroke={R} strokeWidth="5.5" strokeLinecap="round"/>
            <rect x="1" y="1" width="14" height="14" rx="2" fill={N}/>
            <rect x="19" y="19" width="14" height="14" rx="2" fill={N}/>
          </svg>}
        {open&&<div>
          <div style={{fontFamily:"'DM Serif Display'",fontSize:13,color:"white",lineHeight:1.2}}>Laporan Keuangan</div>
          <div style={{fontSize:10,color:R,fontWeight:700,letterSpacing:.8,marginTop:2}}>PT BSP</div>
        </div>}
      </div>
      <div style={{flex:1,paddingTop:8,overflowY:"auto"}}>
        {nav.map((item,i)=>{
          if(!item) return <div key={i} style={{height:1,background:"rgba(255,255,255,.1)",margin:"8px 14px"}}/>;
          const active=page===item.id;
          return (
            <div key={item.id} onClick={()=>setPage(item.id)}
              style={{display:"flex",alignItems:"center",gap:11,padding:open?"10px 16px":"10px 0",justifyContent:open?"flex-start":"center",cursor:"pointer",background:active?"rgba(255,255,255,.13)":"transparent",borderLeft:active?`3px solid ${R}`:"3px solid transparent",color:active?"white":"rgba(255,255,255,.65)",fontWeight:active?600:400,fontSize:13,transition:"all .18s",userSelect:"none"}}>
              <span style={{fontSize:15,flexShrink:0}}>{item.icon}</span>
              {open&&<span style={{whiteSpace:"nowrap"}}>{item.label}</span>}
            </div>
          );
        })}
      </div>
      {open&&<div style={{padding:"10px 16px",borderTop:"1px solid rgba(255,255,255,.1)",fontSize:10,color:"rgba(255,255,255,.3)"}}>v1.0 · 2026</div>}
    </div>
  );
}

// ─── TOP BAR ──────────────────────────────────────────────────────────────────
function TopBar({page,setSidebarOpen,session,onLogout}){
  const names={dashboard:"Dashboard",proyek:"Manajemen Proyek",invoice:"Invoice & Piutang",kas:"Kas & Bank",pengeluaran:"Pengeluaran",pajak:"Manajemen Pajak",laporan:"Laporan Keuangan",klien:"Data Klien",karyawan:"Data Karyawan",pengaturan:"Pengaturan"};
  const today=new Date().toLocaleDateString("id-ID",{weekday:"long",day:"numeric",month:"long",year:"numeric"});
  return (
    <div style={{background:"white",borderBottom:"1px solid #E8EDF3",padding:"0 24px",height:58,display:"flex",alignItems:"center",justifyContent:"space-between",flexShrink:0}}>
      <div style={{display:"flex",alignItems:"center",gap:14}}>
        <button onClick={()=>setSidebarOpen(p=>!p)} style={{background:"none",border:"none",cursor:"pointer",fontSize:18,color:N}}>☰</button>
        <div style={{width:1,height:20,background:"#E8EDF3"}}/>
        <span style={{fontWeight:700,color:N,fontSize:15}}>{names[page]||page}</span>
      </div>
      <div style={{display:"flex",alignItems:"center",gap:12}}>
        <RoleBadge role={session.role}/>
        <span style={{fontWeight:600,color:"#5A6882",fontSize:13}}>{session.username}</span>
        <div style={{width:1,height:20,background:"#E8EDF3"}}/>
        <span style={{fontSize:11,color:"#8895A7",display:"none"}}>{today}</span>
        <button onClick={onLogout} style={{background:"none",border:"1.5px solid #E8EDF3",borderRadius:8,padding:"5px 12px",fontSize:12,cursor:"pointer",color:"#8895A7",fontFamily:"inherit",fontWeight:600}}>Keluar</button>
      </div>
    </div>
  );
}

// ─── DASHBOARD ────────────────────────────────────────────────────────────────
function Dashboard({data,setPage}){
  const{projects,invoices,cashTx,banks,expenses}=data;
  const totalKas=banks.reduce((s,b)=>s+b.balance,0);
  const totalPiutang=invoices.filter(i=>i.status!=="paid").reduce((s,i)=>s+i.total,0);
  const totalExp=expenses.reduce((s,e)=>s+e.amount,0);
  const activeProj=projects.filter(p=>p.status==="active");
  return (
    <div>
      <div style={{marginBottom:18}}>
        <div style={{fontSize:22,fontFamily:"'DM Serif Display'",color:N}}>Selamat datang 👋</div>
        <div style={{fontSize:13,color:"#8895A7",marginTop:2}}>Ringkasan keuangan PT Bangun Sejajar Prima</div>
      </div>
      <div style={{display:"flex",gap:14,flexWrap:"wrap",marginBottom:16}}>
        <StatCard label="Total Kas & Bank" value={fmt(totalKas)} icon="🏦" color={N} sub={`${banks.length} rekening`}/>
        <StatCard label="Piutang Beredar" value={fmt(totalPiutang)} icon="⏳" color={R} sub={`${invoices.filter(i=>i.status!=="paid").length} invoice`}/>
        <StatCard label="Proyek Aktif" value={activeProj.length+" proyek"} icon="📁" color="#27AE60" sub={fmt(activeProj.reduce((s,p)=>s+p.value,0))}/>
        <StatCard label="Total Pengeluaran" value={fmt(totalExp)} icon="💸" color="#8895A7"/>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16,marginBottom:16}}>
        <Card style={{marginBottom:0}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}>
            <h4 style={{margin:0,color:N,fontFamily:"'DM Serif Display'"}}>Proyek Aktif</h4>
            <Btn small onClick={()=>setPage("proyek")}>Lihat →</Btn>
          </div>
          {activeProj.map(p=>{
            const client=data.clients.find(c=>c.id===p.clientId);
            const paid=p.terms.filter(t=>t.status==="paid").reduce((s,t)=>s+t.amount,0);
            const pct=p.value>0?Math.round(paid/p.value*100):0;
            return (
              <div key={p.id} style={{marginBottom:12,padding:12,background:G,borderRadius:8}}>
                <div style={{fontWeight:600,fontSize:13,marginBottom:2}}>{p.name}</div>
                <div style={{fontSize:11,color:"#8895A7",marginBottom:8}}>{client?.name} · {fmt(p.value)}</div>
                <div style={{background:"#DDE3ED",borderRadius:4,height:5}}><div style={{background:N,height:5,borderRadius:4,width:pct+"%"}}/></div>
                <div style={{fontSize:11,color:"#8895A7",marginTop:4}}>{pct}% terbayar · Sisa {fmt(p.value-paid)}</div>
              </div>
            );
          })}
        </Card>
        <Card style={{marginBottom:0}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}>
            <h4 style={{margin:0,color:N,fontFamily:"'DM Serif Display'"}}>Invoice Belum Lunas</h4>
            <Btn small onClick={()=>setPage("invoice")}>Lihat →</Btn>
          </div>
          {invoices.filter(i=>i.status!=="paid").length===0
            ?<div style={{color:"#27AE60",textAlign:"center",padding:20,fontWeight:600}}>✓ Semua invoice lunas</div>
            :invoices.filter(i=>i.status!=="paid").map(inv=>{
              const proj=projects.find(p=>p.id===inv.projectId);
              const overdue=new Date(inv.due)<new Date();
              return (
                <div key={inv.id} style={{marginBottom:10,padding:12,background:G,borderRadius:8,borderLeft:`3px solid ${overdue?R:N}`}}>
                  <div style={{display:"flex",justifyContent:"space-between"}}>
                    <span style={{fontWeight:700,fontSize:12,color:N}}>{inv.no}</span>
                    <Badge label={overdue?"Jatuh Tempo":"Terkirim"} color={overdue?"overdue":"sent"}/>
                  </div>
                  <div style={{fontSize:11,color:"#8895A7",margin:"3px 0"}}>{proj?.name}</div>
                  <div style={{display:"flex",justifyContent:"space-between"}}>
                    <strong style={{color:overdue?R:N}}>{fmt(inv.total)}</strong>
                    <span style={{fontSize:11,color:"#8895A7"}}>Jatuh: {fmtD(inv.due)}</span>
                  </div>
                </div>
              );
            })}
        </Card>
      </div>
      <Card>
        <h4 style={{margin:"0 0 14px",color:N,fontFamily:"'DM Serif Display'"}}>Transaksi Kas Terakhir</h4>
        <Table cols={[
          {label:"Tanggal",render:r=>fmtD(r.date)},
          {label:"Keterangan",key:"desc"},
          {label:"Proyek",render:r=>r.projectId?<span style={{fontSize:11}}>{data.projects.find(x=>x.id===r.projectId)?.name||"-"}</span>:<span style={{color:"#aaa",fontSize:11}}>Non-Proyek</span>},
          {label:"Rekening",key:"account"},
          {label:"Masuk",render:r=>r.type==="in"?<span style={{color:"#27AE60",fontWeight:700}}>{fmt(r.amount)}</span>:"—",right:true},
          {label:"Keluar",render:r=>r.type==="out"?<span style={{color:R,fontWeight:700}}>{fmt(r.amount)}</span>:"—",right:true},
        ]} rows={[...cashTx].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,6)}/>
      </Card>
    </div>
  );
}

// ─── PROYEK ───────────────────────────────────────────────────────────────────
function ProyekPage({data,setters,role}){
  const{projects,clients}=data; const{setProjects}=setters;
  const canE=canEdit(role);
  const[modal,setModal]=useState(null),[termModal,setTermModal]=useState(null);
  const[form,setForm]=useState({}),[termForm,setTermForm]=useState({});
  const[fs,setFs]=useState("all");

  const saveProj=()=>{
    if(!form.name||!form.clientId||!form.value) return alert("Lengkapi data!");
    const p={...form,value:Number(form.value),id:form.id||uid(),terms:form.terms||[]};
    if(form.id) setProjects(prev=>prev.map(x=>x.id===form.id?p:x)); else setProjects(prev=>[...prev,p]);
    setModal(null);
  };
  const addTerm=pid=>{
    if(!termForm.label||!termForm.pct||!termForm.due) return alert("Lengkapi termin!");
    const proj=projects.find(p=>p.id===pid);
    setProjects(prev=>prev.map(p=>p.id===pid?{...p,terms:[...p.terms,{id:uid(),label:termForm.label,pct:Number(termForm.pct),amount:Math.round(proj.value*Number(termForm.pct)/100),status:"pending",due:termForm.due,paid:null}]}:p));
    setTermForm({}); setTermModal(null);
  };
  const updateTerm=(pid,tid,status)=>setProjects(prev=>prev.map(p=>p.id===pid?{...p,terms:p.terms.map(t=>t.id===tid?{...t,status,paid:status==="paid"?new Date().toISOString().slice(0,10):t.paid}:t)}:p));

  const filtered=fs==="all"?projects:projects.filter(p=>p.status===fs);
  const tCol={paid:"#27AE60",invoiced:"#2980B9",pending:"#E67E22"};
  return (
    <div>
      <AccessBanner role={role}/>
      <div style={{display:"flex",gap:8,alignItems:"center",marginBottom:20,flexWrap:"wrap"}}>
        {[["all","Semua"],["active","Aktif"],["done","Selesai"],["cancelled","Batal"]].map(([v,l])=>(
          <button key={v} onClick={()=>setFs(v)} style={{padding:"6px 16px",borderRadius:20,border:"none",cursor:"pointer",fontSize:12,fontWeight:600,background:fs===v?N:"#F4F6FB",color:fs===v?"white":"#5A6882",fontFamily:"inherit"}}>{l}</button>
        ))}
        <div style={{flex:1}}/>
        {canE&&<Btn onClick={()=>{setForm({name:"",clientId:"",value:"",startDate:"",endDate:"",status:"active",description:"",terms:[]});setModal("add");}}>+ Proyek Baru</Btn>}
      </div>
      {filtered.map(p=>{
        const client=clients.find(c=>c.id===p.clientId);
        const paid=p.terms.filter(t=>t.status==="paid").reduce((s,t)=>s+t.amount,0);
        const pct=p.value>0?Math.round(paid/p.value*100):0;
        return (
          <Card key={p.id}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:12}}>
              <div>
                <div style={{fontFamily:"'DM Serif Display'",fontSize:18,color:N,marginBottom:3}}>{p.name}</div>
                <div style={{fontSize:12,color:"#8895A7"}}>{client?.name} · {fmtD(p.startDate)} – {fmtD(p.endDate)}</div>
              </div>
              <div style={{display:"flex",gap:8,alignItems:"center"}}>
                <Badge label={p.status==="active"?"Aktif":p.status==="done"?"Selesai":"Batal"} color={p.status}/>
                {canE&&<><Btn small variant="outline" onClick={()=>{setForm({...p,terms:[...p.terms]});setModal(p.id);}}>Edit</Btn><Btn small variant="danger" onClick={()=>{if(confirm("Hapus?"))setProjects(prev=>prev.filter(x=>x.id!==p.id));}}>Hapus</Btn></>}
              </div>
            </div>
            <div style={{display:"flex",gap:24,marginBottom:12}}>
              {[["Nilai Kontrak",fmt(p.value),N],["Terbayar",fmt(paid),"#27AE60"],["Sisa",fmt(p.value-paid),R]].map(([lbl,val,col])=>(
                <div key={lbl}><div style={{fontSize:10,color:"#8895A7",fontWeight:700,textTransform:"uppercase",letterSpacing:.5}}>{lbl}</div><div style={{fontWeight:700,color:col,fontSize:15}}>{val}</div></div>
              ))}
            </div>
            <div style={{background:"#DDE3ED",borderRadius:4,height:6,marginBottom:16}}><div style={{background:N,height:6,borderRadius:4,width:pct+"%"}}/></div>
            <div style={{fontSize:11,fontWeight:700,color:"#5A6882",textTransform:"uppercase",letterSpacing:.5,marginBottom:8}}>Termin Pembayaran</div>
            <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
              {p.terms.map(t=>(
                <div key={t.id} style={{flex:1,minWidth:150,padding:12,background:G,borderRadius:8,borderTop:`3px solid ${tCol[t.status]||"#ccc"}`}}>
                  <div style={{fontWeight:700,fontSize:12,marginBottom:2}}>{t.label}</div>
                  <div style={{fontWeight:700,color:N,fontSize:14,marginBottom:4}}>{fmt(t.amount)}</div>
                  <div style={{fontSize:11,color:"#8895A7",marginBottom:6}}>Jatuh: {fmtD(t.due)}</div>
                  <Badge label={t.status==="paid"?"Lunas":t.status==="invoiced"?"Ditagih":"Pending"} color={t.status}/>
                  {canE&&t.status!=="paid"&&(
                    <select value={t.status} onChange={e=>updateTerm(p.id,t.id,e.target.value)} style={{marginTop:8,fontSize:11,border:"1px solid #DDE3ED",borderRadius:6,padding:"3px 6px",fontFamily:"inherit",background:"white",color:"#1a1a2e",cursor:"pointer",display:"block"}}>
                      <option value="pending">Pending</option><option value="invoiced">Ditagih</option><option value="paid">Lunas</option>
                    </select>
                  )}
                </div>
              ))}
              {canE&&<div onClick={()=>{setTermForm({});setTermModal(p);}} style={{padding:12,background:"#F8FAFB",borderRadius:8,border:"2px dashed #DDE3ED",display:"flex",alignItems:"center",justifyContent:"center",minWidth:110,cursor:"pointer"}}><span style={{color:"#8895A7",fontSize:12,fontWeight:600}}>+ Termin</span></div>}
            </div>
          </Card>
        );
      })}
      {canE&&modal&&(<Modal title={form.id?"Edit Proyek":"Proyek Baru"} onClose={()=>setModal(null)}>
        <Field label="Nama Proyek"><Input value={form.name||""} onChange={e=>setForm(f=>({...f,name:e.target.value}))}/></Field>
        <Field label="Klien"><Select value={form.clientId||""} onChange={e=>setForm(f=>({...f,clientId:e.target.value}))}><option value="">-- Pilih Klien --</option>{clients.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</Select></Field>
        <Field label="Nilai Kontrak (Rp)"><Input type="number" value={form.value||""} onChange={e=>setForm(f=>({...f,value:e.target.value}))}/></Field>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
          <Field label="Mulai"><Input type="date" value={form.startDate||""} onChange={e=>setForm(f=>({...f,startDate:e.target.value}))}/></Field>
          <Field label="Selesai"><Input type="date" value={form.endDate||""} onChange={e=>setForm(f=>({...f,endDate:e.target.value}))}/></Field>
        </div>
        <Field label="Status"><Select value={form.status||"active"} onChange={e=>setForm(f=>({...f,status:e.target.value}))}><option value="active">Aktif</option><option value="done">Selesai</option><option value="cancelled">Batal</option></Select></Field>
        <Field label="Keterangan"><Input value={form.description||""} onChange={e=>setForm(f=>({...f,description:e.target.value}))}/></Field>
        <div style={{display:"flex",gap:10,justifyContent:"flex-end",marginTop:8}}><Btn variant="outline" onClick={()=>setModal(null)}>Batal</Btn><Btn onClick={saveProj}>Simpan</Btn></div>
      </Modal>)}
      {canE&&termModal&&(<Modal title={`Tambah Termin — ${termModal.name}`} onClose={()=>setTermModal(null)}>
        <div style={{padding:12,background:G,borderRadius:8,marginBottom:16,fontSize:13}}>Nilai Kontrak: <strong style={{color:N}}>{fmt(termModal.value)}</strong></div>
        <Field label="Label"><Input value={termForm.label||""} onChange={e=>setTermForm(f=>({...f,label:e.target.value}))} placeholder="mis. DP 30%"/></Field>
        <Field label="Persentase (%)"><Input type="number" value={termForm.pct||""} onChange={e=>setTermForm(f=>({...f,pct:e.target.value}))}/></Field>
        {termForm.pct&&<div style={{fontSize:12,color:N,fontWeight:600,marginTop:-10,marginBottom:12}}>= {fmt(Math.round(termModal.value*(Number(termForm.pct)||0)/100))}</div>}
        <Field label="Jatuh Tempo"><Input type="date" value={termForm.due||""} onChange={e=>setTermForm(f=>({...f,due:e.target.value}))}/></Field>
        <div style={{display:"flex",gap:10,justifyContent:"flex-end",marginTop:8}}><Btn variant="outline" onClick={()=>setTermModal(null)}>Batal</Btn><Btn onClick={()=>addTerm(termModal.id)}>Tambah</Btn></div>
      </Modal>)}
    </div>
  );
}

// ─── INVOICE ──────────────────────────────────────────────────────────────────
function InvoicePage({data,setters,role}){
  const{invoices,projects,settings}=data; const{setInvoices}=setters;
  const canE=canEdit(role);
  const[modal,setModal]=useState(null),[form,setForm]=useState({}),[filter,setFilter]=useState("all");
  const save=()=>{
    if(!form.no||!form.projectId||!form.dpp) return alert("Lengkapi data!");
    const dpp=Number(form.dpp),ppn=Math.round(dpp*(settings.ppn||11)/100),total=dpp+ppn;
    const inv={...form,dpp,ppn,total,id:form.id||uid()};
    if(form.id) setInvoices(prev=>prev.map(i=>i.id===form.id?inv:i)); else setInvoices(prev=>[...prev,inv]);
    setModal(null);
  };
  const selProj=projects.find(p=>p.id===form.projectId);
  const ppnPrev=Math.round((Number(form.dpp)||0)*(settings.ppn||11)/100);
  const filtered=filter==="all"?invoices:invoices.filter(i=>i.status===filter);
  return (
    <div>
      <AccessBanner role={role}/>
      <div style={{display:"flex",gap:14,marginBottom:20,flexWrap:"wrap"}}>
        <StatCard label="Piutang Beredar" value={fmt(invoices.filter(i=>i.status!=="paid").reduce((s,i)=>s+i.total,0))} icon="⏳" color={R}/>
        <StatCard label="Sudah Terbayar" value={fmt(invoices.filter(i=>i.status==="paid").reduce((s,i)=>s+i.total,0))} icon="✅" color="#27AE60"/>
        <StatCard label="Total Invoice" value={invoices.length+" invoice"} icon="🧾" color={N}/>
      </div>
      <Card>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}>
          <div style={{display:"flex",gap:8}}>
            {[["all","Semua"],["draft","Draft"],["sent","Terkirim"],["paid","Lunas"]].map(([v,l])=>(
              <button key={v} onClick={()=>setFilter(v)} style={{padding:"6px 14px",borderRadius:20,border:"none",cursor:"pointer",fontSize:12,fontWeight:600,background:filter===v?N:"#F4F6FB",color:filter===v?"white":"#5A6882",fontFamily:"inherit"}}>{l}</button>
            ))}
          </div>
          {canE&&<Btn onClick={()=>{setForm({no:`INV/BSP/${new Date().getFullYear()}/${String(invoices.length+1).padStart(3,"0")}`,projectId:"",termId:"",date:new Date().toISOString().slice(0,10),due:"",dpp:"",status:"draft",note:""});setModal("add");}}>+ Invoice Baru</Btn>}
        </div>
        <Table cols={[
          {label:"No. Invoice",render:r=><span style={{fontWeight:700,color:N}}>{r.no}</span>},
          {label:"Proyek",render:r=><span style={{fontSize:12}}>{projects.find(p=>p.id===r.projectId)?.name||"-"}</span>},
          {label:"Tanggal",render:r=>fmtD(r.date)},
          {label:"Jatuh Tempo",render:r=>{const ov=r.status!=="paid"&&new Date(r.due)<new Date();return<span style={{color:ov?R:"inherit"}}>{fmtD(r.due)}{ov?" ⚠️":""}</span>;}},
          {label:"DPP",render:r=>fmt(r.dpp),right:true},
          {label:`PPN ${settings.ppn}%`,render:r=>fmt(r.ppn),right:true},
          {label:"Total",render:r=><strong style={{color:N}}>{fmt(r.total)}</strong>,right:true},
          {label:"Status",render:r=><Badge label={r.status==="paid"?"Lunas":r.status==="sent"?"Terkirim":"Draft"} color={r.status}/>},
          {label:"Aksi",render:r=>canE?(<div style={{display:"flex",gap:5}}>
            {r.status!=="paid"&&<Btn small variant="success" onClick={()=>setInvoices(prev=>prev.map(i=>i.id===r.id?{...i,status:"paid"}:i))}>Lunas</Btn>}
            <Btn small variant="outline" onClick={()=>{setForm({...r});setModal(r.id);}}>Edit</Btn>
            <Btn small variant="danger" onClick={()=>{if(confirm("Hapus?"))setInvoices(prev=>prev.filter(i=>i.id!==r.id));}}>✕</Btn>
          </div>):<span style={{color:"#ccc",fontSize:11}}>—</span>},
        ]} rows={filtered}/>
      </Card>
      {canE&&modal&&(<Modal title={form.id?"Edit Invoice":"Invoice Baru"} onClose={()=>setModal(null)} wide>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
          <Field label="No. Invoice"><Input value={form.no||""} onChange={e=>setForm(f=>({...f,no:e.target.value}))}/></Field>
          <Field label="Tanggal"><Input type="date" value={form.date||""} onChange={e=>setForm(f=>({...f,date:e.target.value}))}/></Field>
          <Field label="Proyek"><Select value={form.projectId||""} onChange={e=>setForm(f=>({...f,projectId:e.target.value,termId:"",dpp:""}))}>
            <option value="">-- Pilih Proyek --</option>{projects.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</Select></Field>
          <Field label="Termin"><Select value={form.termId||""} disabled={!form.projectId} onChange={e=>{const t=selProj?.terms.find(x=>x.id===e.target.value);setForm(f=>({...f,termId:e.target.value,dpp:t?t.amount:""}));}}>
            <option value="">-- Pilih Termin --</option>{selProj?.terms.map(t=><option key={t.id} value={t.id}>{t.label} · {fmt(t.amount)}</option>)}</Select></Field>
          <Field label="DPP (Rp)"><Input type="number" value={form.dpp||""} onChange={e=>setForm(f=>({...f,dpp:e.target.value}))}/></Field>
          <Field label={`PPN ${settings.ppn}%`}><Input value={fmt(ppnPrev)} disabled/></Field>
          <Field label="Total"><Input value={fmt((Number(form.dpp)||0)+ppnPrev)} disabled/></Field>
          <Field label="Jatuh Tempo"><Input type="date" value={form.due||""} onChange={e=>setForm(f=>({...f,due:e.target.value}))}/></Field>
          <Field label="Status"><Select value={form.status||"draft"} onChange={e=>setForm(f=>({...f,status:e.target.value}))}><option value="draft">Draft</option><option value="sent">Terkirim</option><option value="paid">Lunas</option></Select></Field>
        </div>
        <Field label="Catatan"><Input value={form.note||""} onChange={e=>setForm(f=>({...f,note:e.target.value}))} placeholder="Opsional"/></Field>
        <div style={{display:"flex",gap:10,justifyContent:"flex-end",marginTop:8}}><Btn variant="outline" onClick={()=>setModal(null)}>Batal</Btn><Btn onClick={save}>Simpan</Btn></div>
      </Modal>)}
    </div>
  );
}

// ─── KAS & BANK ───────────────────────────────────────────────────────────────
function KasBankPage({data,setters,role}){
  const{cashTx,banks,projects}=data; const{setCashTx,setBanks}=setters;
  const canE=canEdit(role);
  const[modal,setModal]=useState(null),[bModal,setBModal]=useState(null);
  const[form,setForm]=useState({}),[bForm,setBForm]=useState({});
  const[tab,setTab]=useState("transaksi"),[ft,setFt]=useState("all");

  const saveTx=()=>{
    if(!form.date||!form.amount||!form.desc||!form.account) return alert("Lengkapi data!");
    const tx={...form,amount:Number(form.amount),id:form.id||uid(),projectId:form.projectId||null,source:form.projectId?"project":"other"};
    if(form.id) setCashTx(prev=>prev.map(t=>t.id===form.id?tx:t)); else setCashTx(prev=>[...prev,tx]);
    setModal(null);
  };
  const saveBank=()=>{
    if(!bForm.name) return alert("Nama rekening wajib!");
    const b={...bForm,balance:Number(bForm.balance)||0,id:bForm.id||uid()};
    if(bForm.id) setBanks(prev=>prev.map(x=>x.id===bForm.id?b:x)); else setBanks(prev=>[...prev,b]);
    setBModal(null);
  };

  const totalKas=banks.reduce((s,b)=>s+b.balance,0);
  const totalIn=cashTx.filter(t=>t.type==="in").reduce((s,t)=>s+t.amount,0);
  const totalOut=cashTx.filter(t=>t.type==="out").reduce((s,t)=>s+t.amount,0);
  const sorted=[...cashTx].sort((a,b)=>b.date.localeCompare(a.date));
  const filteredTx=ft==="all"?sorted:sorted.filter(t=>t.type===ft);

  return (
    <div>
      <AccessBanner role={role}/>
      <div style={{display:"flex",gap:14,marginBottom:20,flexWrap:"wrap"}}>
        <StatCard label="Total Saldo" value={fmt(totalKas)} icon="🏦" color={N}/>
        <StatCard label="Total Masuk" value={fmt(totalIn)} icon="⬆️" color="#27AE60"/>
        <StatCard label="Total Keluar" value={fmt(totalOut)} icon="⬇️" color={R}/>
        <StatCard label="Net Cash Flow" value={fmt(totalIn-totalOut)} icon="📊" color={totalIn-totalOut>=0?"#27AE60":R}/>
      </div>
      <div style={{display:"flex",gap:12,marginBottom:20,flexWrap:"wrap"}}>
        {banks.map(b=>(
          <div key={b.id} onClick={()=>canE&&(setBForm({...b}),setBModal(true))} style={{padding:"16px 20px",background:N,borderRadius:12,color:"white",minWidth:200,flex:1,cursor:canE?"pointer":"default"}}>
            <div style={{fontSize:10,opacity:.6,marginBottom:3,textTransform:"uppercase",letterSpacing:.8}}>Bank {b.name}</div>
            <div style={{fontSize:11,opacity:.45,marginBottom:10}}>No. {b.number}</div>
            <div style={{fontWeight:700,fontSize:20}}>{fmt(b.balance)}</div>
            {canE&&<div style={{fontSize:10,opacity:.5,marginTop:6}}>Klik untuk edit</div>}
          </div>
        ))}
        {canE&&<div onClick={()=>{setBForm({name:"",number:"",balance:""});setBModal(true);}} style={{padding:"16px 20px",background:"#F4F6FB",borderRadius:12,minWidth:160,flex:1,display:"flex",alignItems:"center",justifyContent:"center",border:"2px dashed #DDE3ED",cursor:"pointer"}}>
          <span style={{color:"#8895A7",fontWeight:600,fontSize:13}}>+ Rekening</span>
        </div>}
      </div>
      <div style={{display:"flex",gap:8,marginBottom:16,alignItems:"center",flexWrap:"wrap"}}>
        {[["transaksi","Transaksi"],["rekon","Rekonsiliasi"],["proyek","Per Proyek"]].map(([id,lbl])=>(
          <button key={id} onClick={()=>setTab(id)} style={{padding:"8px 20px",borderRadius:8,border:"none",cursor:"pointer",background:tab===id?N:"#F4F6FB",color:tab===id?"white":"#5A6882",fontWeight:600,fontSize:13,fontFamily:"inherit"}}>{lbl}</button>
        ))}
        {tab==="transaksi"&&<>
          <div style={{flex:1}}/>
          <div style={{display:"flex",gap:6}}>
            {[["all","Semua"],["in","Masuk"],["out","Keluar"]].map(([v,l])=>(
              <button key={v} onClick={()=>setFt(v)} style={{padding:"5px 12px",borderRadius:20,border:"none",cursor:"pointer",fontSize:11,fontWeight:600,background:ft===v?N:"#F4F6FB",color:ft===v?"white":"#5A6882",fontFamily:"inherit"}}>{l}</button>
            ))}
          </div>
          {canE&&<Btn onClick={()=>{setForm({date:new Date().toISOString().slice(0,10),type:"in",desc:"",amount:"",account:banks[0]?`${banks[0].name} ${banks[0].number}`:"",projectId:"",source:"other"});setModal(true);}}>+ Transaksi</Btn>}
        </>}
      </div>

      {tab==="transaksi"&&(
        <Card>
          <Table cols={[
            {label:"Tanggal",render:r=>fmtD(r.date)},
            {label:"Keterangan",key:"desc"},
            {label:"Proyek / Sumber",render:r=>r.projectId
              ?<span style={{background:"#EBF3FE",color:"#2980B9",padding:"2px 8px",borderRadius:12,fontSize:11,fontWeight:600}}>{projects.find(x=>x.id===r.projectId)?.name||"-"}</span>
              :<span style={{background:"#F4F6FB",color:"#8895A7",padding:"2px 8px",borderRadius:12,fontSize:11,fontWeight:600}}>Non-Proyek</span>},
            {label:"Rekening",key:"account"},
            {label:"Masuk",render:r=>r.type==="in"?<span style={{color:"#27AE60",fontWeight:700}}>{fmt(r.amount)}</span>:"—",right:true},
            {label:"Keluar",render:r=>r.type==="out"?<span style={{color:R,fontWeight:700}}>{fmt(r.amount)}</span>:"—",right:true},
            {label:"",render:r=>canE?(<div style={{display:"flex",gap:5}}>
              <Btn small variant="outline" onClick={()=>{setForm({...r,projectId:r.projectId||""});setModal(true);}}>Edit</Btn>
              <Btn small variant="danger" onClick={()=>{if(confirm("Hapus?"))setCashTx(prev=>prev.filter(t=>t.id!==r.id));}}>✕</Btn>
            </div>):<span/>},
          ]} rows={filteredTx}/>
        </Card>
      )}

      {tab==="rekon"&&(
        <Card>
          <h4 style={{margin:"0 0 16px",color:N,fontFamily:"'DM Serif Display'"}}>Rekonsiliasi per Rekening</h4>
          {banks.map(b=>{
            const ins=cashTx.filter(t=>t.type==="in"&&t.account.includes(b.name)).reduce((s,t)=>s+t.amount,0);
            const outs=cashTx.filter(t=>t.type==="out"&&t.account.includes(b.name)).reduce((s,t)=>s+t.amount,0);
            return (
              <div key={b.id} style={{marginBottom:12,padding:14,background:G,borderRadius:8}}>
                <div style={{fontWeight:700,marginBottom:10}}>{b.name} — {b.number}</div>
                <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:8,fontSize:13}}>
                  <div><div style={{fontSize:10,color:"#8895A7",fontWeight:700,textTransform:"uppercase"}}>Total Masuk</div><div style={{color:"#27AE60",fontWeight:700}}>{fmt(ins)}</div></div>
                  <div><div style={{fontSize:10,color:"#8895A7",fontWeight:700,textTransform:"uppercase"}}>Total Keluar</div><div style={{color:R,fontWeight:700}}>{fmt(outs)}</div></div>
                  <div><div style={{fontSize:10,color:"#8895A7",fontWeight:700,textTransform:"uppercase"}}>Saldo Tercatat</div><div style={{color:N,fontWeight:700}}>{fmt(b.balance)}</div></div>
                </div>
              </div>
            );
          })}
          <div style={{padding:"12px 14px",background:N,borderRadius:8,display:"flex",justifyContent:"space-between",color:"white",fontWeight:700}}>
            <span>Total</span><span style={{fontSize:16}}>{fmt(totalKas)}</span>
          </div>
        </Card>
      )}

      {tab==="proyek"&&(
        <Card>
          <h4 style={{margin:"0 0 16px",color:N,fontFamily:"'DM Serif Display'"}}>Arus Kas per Proyek</h4>
          {projects.map(p=>{
            const ins=cashTx.filter(t=>t.type==="in"&&t.projectId===p.id).reduce((s,t)=>s+t.amount,0);
            const outs=cashTx.filter(t=>t.type==="out"&&t.projectId===p.id).reduce((s,t)=>s+t.amount,0);
            const client=data.clients.find(c=>c.id===p.clientId);
            return (
              <div key={p.id} style={{marginBottom:12,padding:14,background:G,borderRadius:8}}>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10}}>
                  <div><div style={{fontWeight:700,color:N}}>{p.name}</div><div style={{fontSize:11,color:"#8895A7"}}>{client?.name}</div></div>
                  <Badge label={p.status==="active"?"Aktif":"Selesai"} color={p.status}/>
                </div>
                <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:8,fontSize:13}}>
                  <div><div style={{fontSize:10,color:"#8895A7",fontWeight:700,textTransform:"uppercase"}}>Kas Masuk</div><div style={{color:"#27AE60",fontWeight:700}}>{fmt(ins)}</div></div>
                  <div><div style={{fontSize:10,color:"#8895A7",fontWeight:700,textTransform:"uppercase"}}>Kas Keluar</div><div style={{color:R,fontWeight:700}}>{fmt(outs)}</div></div>
                  <div><div style={{fontSize:10,color:"#8895A7",fontWeight:700,textTransform:"uppercase"}}>Net</div><div style={{color:ins-outs>=0?"#27AE60":R,fontWeight:700}}>{fmt(ins-outs)}</div></div>
                </div>
              </div>
            );
          })}
          <div style={{padding:14,background:"#FFF8E1",borderRadius:8,border:"1px solid #F0C040"}}>
            <div style={{fontWeight:700,color:"#B7900A",marginBottom:10}}>💼 Non-Proyek (Operasional Kantor)</div>
            <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:8,fontSize:13}}>
              <div><div style={{fontSize:10,color:"#8895A7",fontWeight:700,textTransform:"uppercase"}}>Masuk</div><div style={{color:"#27AE60",fontWeight:700}}>{fmt(cashTx.filter(t=>t.type==="in"&&!t.projectId).reduce((s,t)=>s+t.amount,0))}</div></div>
              <div><div style={{fontSize:10,color:"#8895A7",fontWeight:700,textTransform:"uppercase"}}>Keluar</div><div style={{color:R,fontWeight:700}}>{fmt(cashTx.filter(t=>t.type==="out"&&!t.projectId).reduce((s,t)=>s+t.amount,0))}</div></div>
              <div><div style={{fontSize:10,color:"#8895A7",fontWeight:700,textTransform:"uppercase"}}>Transaksi</div><div style={{color:"#B7900A",fontWeight:700}}>{cashTx.filter(t=>!t.projectId).length} item</div></div>
            </div>
          </div>
        </Card>
      )}

      {canE&&modal&&(<Modal title={form.id?"Edit Transaksi":"Transaksi Baru"} onClose={()=>setModal(null)} wide>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
          <Field label="Tanggal"><Input type="date" value={form.date||""} onChange={e=>setForm(f=>({...f,date:e.target.value}))}/></Field>
          <Field label="Jenis"><Select value={form.type||"in"} onChange={e=>setForm(f=>({...f,type:e.target.value}))}><option value="in">💚 Kas Masuk</option><option value="out">🔴 Kas Keluar</option></Select></Field>
        </div>
        <Field label="Keterangan"><Input value={form.desc||""} onChange={e=>setForm(f=>({...f,desc:e.target.value}))} placeholder="Deskripsi transaksi"/></Field>
        <Field label="Jumlah (Rp)"><Input type="number" value={form.amount||""} onChange={e=>setForm(f=>({...f,amount:e.target.value}))}/></Field>
        <Field label="Rekening"><Select value={form.account||""} onChange={e=>setForm(f=>({...f,account:e.target.value}))}><option value="">-- Pilih Rekening --</option>{banks.map(b=><option key={b.id} value={`${b.name} ${b.number}`}>{b.name} — {b.number}</option>)}</Select></Field>
        <div style={{padding:14,background:G,borderRadius:10,marginBottom:14}}>
          <div style={{fontSize:12,fontWeight:700,color:"#5A6882",textTransform:"uppercase",letterSpacing:.5,marginBottom:10}}>Keterkaitan Proyek</div>
          <div style={{display:"flex",gap:16,marginBottom:10}}>
            {[["project","🏗️ Terkait Proyek"],["other","🏢 Non-Proyek (Kantor/Umum)"]].map(([v,l])=>(
              <label key={v} style={{display:"flex",alignItems:"center",gap:8,cursor:"pointer",fontSize:13,fontWeight:(form.source||"other")===v?700:400,color:(form.source||"other")===v?N:"#5A6882"}}>
                <input type="radio" name="txsource" value={v} checked={(form.source||"other")===v} onChange={()=>setForm(f=>({...f,source:v,projectId:v==="other"?"":f.projectId}))}/>
                {l}
              </label>
            ))}
          </div>
          {form.source==="project"&&<Field label="Proyek"><Select value={form.projectId||""} onChange={e=>setForm(f=>({...f,projectId:e.target.value}))}><option value="">-- Pilih Proyek --</option>{projects.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</Select></Field>}
          {(form.source!=="project")&&<div style={{fontSize:12,color:"#8895A7",padding:"4px 0"}}>Dicatat sebagai keperluan non-proyek (operasional, gaji, utilitas, dll.)</div>}
        </div>
        <div style={{display:"flex",gap:10,justifyContent:"flex-end",marginTop:8}}><Btn variant="outline" onClick={()=>setModal(null)}>Batal</Btn><Btn onClick={saveTx}>Simpan</Btn></div>
      </Modal>)}

      {canE&&bModal&&(<Modal title={bForm.id?"Edit Rekening":"Rekening Baru"} onClose={()=>setBModal(null)}>
        <Field label="Nama Bank"><Input value={bForm.name||""} onChange={e=>setBForm(f=>({...f,name:e.target.value}))} placeholder="BCA, Mandiri, Kas Kecil..."/></Field>
        <Field label="No. Rekening"><Input value={bForm.number||""} onChange={e=>setBForm(f=>({...f,number:e.target.value}))}/></Field>
        <Field label="Saldo (Rp)"><Input type="number" value={bForm.balance||""} onChange={e=>setBForm(f=>({...f,balance:e.target.value}))}/></Field>
        <div style={{display:"flex",gap:10,justifyContent:"flex-end",marginTop:8}}>
          {bForm.id&&<Btn variant="danger" onClick={()=>{if(confirm("Hapus?"))setBanks(prev=>prev.filter(b=>b.id!==bForm.id));setBModal(null);}}>Hapus</Btn>}
          <Btn variant="outline" onClick={()=>setBModal(null)}>Batal</Btn><Btn onClick={saveBank}>Simpan</Btn>
        </div>
      </Modal>)}
    </div>
  );
}

// ─── PENGELUARAN ──────────────────────────────────────────────────────────────
function PengeluaranPage({data,setters,role}){
  const{expenses,projects}=data; const{setExpenses}=setters;
  const canE=canEdit(role);
  const[modal,setModal]=useState(null),[form,setForm]=useState({});
  const CATS=["Operasional","Transport","ATK","Subkon","Utilitas","Marketing","Representasi","Lainnya"];
  const save=()=>{
    if(!form.date||!form.amount||!form.desc) return alert("Lengkapi data!");
    const exp={...form,amount:Number(form.amount),id:form.id||uid()};
    if(form.id) setExpenses(prev=>prev.map(e=>e.id===form.id?exp:e)); else setExpenses(prev=>[...prev,exp]);
    setModal(null);
  };
  const total=expenses.reduce((s,e)=>s+e.amount,0);
  const bycat=["Operasional","Transport","ATK","Subkon","Utilitas","Marketing","Representasi","Lainnya"].map(c=>({cat:c,total:expenses.filter(e=>e.cat===c).reduce((s,e)=>s+e.amount,0)})).filter(x=>x.total>0).sort((a,b)=>b.total-a.total);
  return (
    <div>
      <AccessBanner role={role}/>
      <div style={{display:"flex",gap:14,marginBottom:20}}>
        <StatCard label="Total Pengeluaran" value={fmt(total)} icon="💸" color={R}/>
        <StatCard label="Jumlah Transaksi" value={expenses.length+" item"} icon="📝" color={N}/>
        <StatCard label="Rata-rata" value={fmt(expenses.length?Math.round(total/expenses.length):0)} icon="📊" color="#8895A7"/>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"2fr 1fr",gap:16}}>
        <Card>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}>
            <h4 style={{margin:0,color:N,fontFamily:"'DM Serif Display'"}}>Daftar Pengeluaran</h4>
            {canE&&<Btn onClick={()=>{setForm({date:new Date().toISOString().slice(0,10),cat:"Operasional",desc:"",amount:"",pid:"",vendor:""});setModal(true);}}>+ Tambah</Btn>}
          </div>
          <Table cols={[
            {label:"Tanggal",render:r=>fmtD(r.date)},
            {label:"Kategori",render:r=><Badge label={r.cat} color="pending"/>},
            {label:"Keterangan",key:"desc"},
            {label:"Vendor",key:"vendor"},
            {label:"Proyek",render:r=>{const p=projects.find(x=>x.id===r.pid);return p?<span style={{fontSize:11,background:"#EBF3FE",color:"#2980B9",padding:"2px 8px",borderRadius:12,fontWeight:600}}>{p.name}</span>:<span style={{color:"#aaa",fontSize:11}}>—</span>;}},
            {label:"Jumlah",render:r=><span style={{fontWeight:700,color:R}}>{fmt(r.amount)}</span>,right:true},
            {label:"",render:r=>canE?(<div style={{display:"flex",gap:5}}>
              <Btn small variant="outline" onClick={()=>{setForm({...r});setModal(true);}}>Edit</Btn>
              <Btn small variant="danger" onClick={()=>{if(confirm("Hapus?"))setExpenses(prev=>prev.filter(e=>e.id!==r.id));}}>✕</Btn>
            </div>):<span/>},
          ]} rows={[...expenses].sort((a,b)=>b.date.localeCompare(a.date))}/>
        </Card>
        <Card>
          <h4 style={{margin:"0 0 16px",color:N,fontFamily:"'DM Serif Display'"}}>Per Kategori</h4>
          {bycat.map(x=>(
            <div key={x.cat} style={{marginBottom:12}}>
              <div style={{display:"flex",justifyContent:"space-between",fontSize:12,marginBottom:5}}><span style={{fontWeight:600}}>{x.cat}</span><span style={{color:R,fontWeight:700}}>{fmt(x.total)}</span></div>
              <div style={{background:"#DDE3ED",borderRadius:4,height:5}}><div style={{background:R,height:5,borderRadius:4,width:Math.round(x.total/total*100)+"%"}}/></div>
              <div style={{fontSize:10,color:"#8895A7",marginTop:2}}>{Math.round(x.total/total*100)}%</div>
            </div>
          ))}
          {bycat.length>0&&<div style={{marginTop:16,paddingTop:12,borderTop:"1px solid #E8EDF3",display:"flex",justifyContent:"space-between",fontWeight:700,fontSize:13}}><span>Total</span><span style={{color:R}}>{fmt(total)}</span></div>}
        </Card>
      </div>
      {canE&&modal&&(<Modal title={form.id?"Edit Pengeluaran":"Pengeluaran Baru"} onClose={()=>setModal(null)}>
        <Field label="Tanggal"><Input type="date" value={form.date||""} onChange={e=>setForm(f=>({...f,date:e.target.value}))}/></Field>
        <Field label="Kategori"><Select value={form.cat||"Operasional"} onChange={e=>setForm(f=>({...f,cat:e.target.value}))}>{CATS.map(c=><option key={c}>{c}</option>)}</Select></Field>
        <Field label="Keterangan"><Input value={form.desc||""} onChange={e=>setForm(f=>({...f,desc:e.target.value}))} placeholder="Detail pengeluaran"/></Field>
        <Field label="Vendor / Penerima"><Input value={form.vendor||""} onChange={e=>setForm(f=>({...f,vendor:e.target.value}))}/></Field>
        <Field label="Jumlah (Rp)"><Input type="number" value={form.amount||""} onChange={e=>setForm(f=>({...f,amount:e.target.value}))}/></Field>
        <Field label="Terkait Proyek (opsional)"><Select value={form.pid||""} onChange={e=>setForm(f=>({...f,pid:e.target.value}))}><option value="">— Tidak terkait proyek —</option>{projects.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</Select></Field>
        <div style={{display:"flex",gap:10,justifyContent:"flex-end",marginTop:8}}><Btn variant="outline" onClick={()=>setModal(null)}>Batal</Btn><Btn onClick={save}>Simpan</Btn></div>
      </Modal>)}
    </div>
  );
}

// ─── PAYROLL ──────────────────────────────────────────────────────────────────
function PayrollPage({data,setters,role}){
  const{payroll,employees}=data; const{setPayroll}=setters;
  const canE=canEdit(role);
  const[selMonth,setSelMonth]=useState(new Date().toISOString().slice(0,7)),[runModal,setRunModal]=useState(false);
  const calcBK=s=>Math.round(s*0.02),calcBT=s=>Math.round(s*0.02);
  const calcPph=s=>{const a=s*12,p=54000000;if(a<=p)return 0;const k=a-p;const t=k<=60000000?k*.05:k<=250000000?3000000+(k-60000000)*.15:31500000+(k-250000000)*.25;return Math.round(t/12);};
  const curRun=payroll.find(p=>p.month===selMonth);
  const preview=employees.map(e=>{const bK=e.bpjsKes?calcBK(e.salary):0,bT=e.bpjsTk?calcBT(e.salary):0,ph=calcPph(e.salary);return{...e,bpjsKes:bK,bpjsTk:bT,pph21:ph,net:e.salary-bK-bT-ph};});
  const run=()=>{
    const items=preview.map(e=>({eid:e.id,gross:e.salary,bpjsKes:e.bpjsKes,bpjsTk:e.bpjsTk,pph21:e.pph21,net:e.net}));
    setPayroll(prev=>[...prev.filter(p=>p.month!==selMonth),{id:uid(),month:selMonth,done:true,total:items.reduce((s,i)=>s+i.net,0),items}]);
    setRunModal(false);
  };
  return (
    <div>
      <AccessBanner role={role}/>
      <div style={{display:"flex",gap:14,alignItems:"flex-end",marginBottom:20}}>
        <div>
          <div style={{fontSize:11,fontWeight:700,color:"#5A6882",textTransform:"uppercase",letterSpacing:.5,marginBottom:5}}>Pilih Bulan</div>
          <input type="month" value={selMonth} onChange={e=>setSelMonth(e.target.value)} style={{border:"1.5px solid #DDE3ED",borderRadius:8,padding:"8px 12px",fontSize:13,fontFamily:"inherit"}}/>
        </div>
        <div style={{flex:1}}/>
        {canE&&(!curRun?<Btn onClick={()=>setRunModal(true)}>▶ Proses Payroll {selMonth}</Btn>:<Badge label="✓ Payroll Diproses" color="paid"/>)}
      </div>
      {curRun?(
        <Card>
          <div style={{display:"flex",justifyContent:"space-between",marginBottom:16}}>
            <h4 style={{margin:0,color:N,fontFamily:"'DM Serif Display'",fontSize:18}}>Slip Gaji — {selMonth}</h4>
            <strong style={{color:N,fontSize:16}}>{fmt(curRun.total)}</strong>
          </div>
          <Table cols={[
            {label:"Nama",render:r=><strong>{employees.find(x=>x.id===r.eid)?.name||r.eid}</strong>},
            {label:"Jabatan",render:r=>employees.find(x=>x.id===r.eid)?.position||"-"},
            {label:"Gaji Pokok",render:r=>fmt(r.gross),right:true},
            {label:"BPJS Kes",render:r=><span style={{color:"#8895A7"}}>{fmt(r.bpjsKes)}</span>,right:true},
            {label:"BPJS TK",render:r=><span style={{color:"#8895A7"}}>{fmt(r.bpjsTk)}</span>,right:true},
            {label:"PPh 21",render:r=><span style={{color:"#8895A7"}}>{fmt(r.pph21)}</span>,right:true},
            {label:"Take Home",render:r=><strong style={{color:"#27AE60"}}>{fmt(r.net)}</strong>,right:true},
          ]} rows={curRun.items}/>
          <div style={{marginTop:12,padding:"12px 14px",background:G,borderRadius:8,display:"flex",justifyContent:"space-between",fontWeight:700}}>
            <span>Total</span><span style={{color:N,fontSize:15}}>{fmt(curRun.total)}</span>
          </div>
          {canE&&<div style={{marginTop:10,textAlign:"right"}}><Btn small variant="danger" onClick={()=>{if(confirm("Reset?"))setPayroll(prev=>prev.filter(p=>p.month!==selMonth));}}>Reset Payroll</Btn></div>}
        </Card>
      ):(
        <div style={{textAlign:"center",padding:60,color:"#8895A7",background:"white",borderRadius:12}}>
          <div style={{fontSize:40,marginBottom:12}}>👥</div>
          <div style={{fontWeight:600,marginBottom:6}}>Belum ada payroll untuk {selMonth}</div>
          {canE&&<Btn onClick={()=>setRunModal(true)}>▶ Proses Payroll</Btn>}
        </div>
      )}
      <Card><h4 style={{margin:"0 0 14px",color:N,fontFamily:"'DM Serif Display'"}}>Riwayat Payroll</h4>
        <Table cols={[{label:"Bulan",key:"month"},{label:"Karyawan",render:r=>r.items.length+" orang"},{label:"Total",render:r=>fmt(r.total),right:true},{label:"Status",render:r=><Badge label={r.done?"Diproses":"Draft"} color={r.done?"paid":"pending"}/>}]} rows={[...payroll].sort((a,b)=>b.month.localeCompare(a.month))}/>
      </Card>
      {canE&&runModal&&(<Modal title={`Proses Payroll — ${selMonth}`} onClose={()=>setRunModal(false)}>
        {preview.map(e=>(
          <div key={e.id} style={{padding:12,background:G,borderRadius:8,marginBottom:8}}>
            <div style={{display:"flex",justifyContent:"space-between",marginBottom:6}}><div><strong>{e.name}</strong> <span style={{fontSize:11,color:"#8895A7"}}>— {e.position}</span></div><strong style={{color:"#27AE60"}}>{fmt(e.net)}</strong></div>
            <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:4,fontSize:11,color:"#8895A7"}}><div>Pokok: {fmt(e.salary)}</div><div>BPJS K: {fmt(e.bpjsKes)}</div><div>BPJS T: {fmt(e.bpjsTk)}</div><div>PPh: {fmt(e.pph21)}</div></div>
          </div>
        ))}
        <div style={{padding:12,background:N,borderRadius:8,color:"white",display:"flex",justifyContent:"space-between",fontWeight:700,margin:"8px 0"}}><span>Total</span><span>{fmt(preview.reduce((s,e)=>s+e.net,0))}</span></div>
        <div style={{display:"flex",gap:10,justifyContent:"flex-end",marginTop:12}}><Btn variant="outline" onClick={()=>setRunModal(false)}>Batal</Btn><Btn onClick={run}>Konfirmasi & Proses</Btn></div>
      </Modal>)}
    </div>
  );
}

// ─── PAJAK ────────────────────────────────────────────────────────────────────
function PajakPage({data}){
  const{invoices,payroll,settings}=data;
  const[year,setYear]=useState(new Date().getFullYear());
  const paidInv=invoices.filter(i=>i.status==="paid");
  const months=Array.from({length:12},(_,i)=>{
    const m=String(i+1).padStart(2,"0"),key=`${year}-${m}`;
    const mInv=invoices.filter(i=>i.status==="paid"&&i.date?.startsWith(key));
    const mPay=payroll.find(p=>p.month===key);
    return{month:new Date(year,i,1).toLocaleDateString("id-ID",{month:"long"}),ppn:mInv.reduce((s,i)=>s+i.ppn,0),pph23:mInv.reduce((s,i)=>s+Math.round(i.dpp*0.02),0),pph21:(mPay?.items||[]).reduce((s,i)=>s+i.pph21,0)};
  });
  return (
    <div>
      <div style={{display:"flex",gap:14,marginBottom:20,flexWrap:"wrap"}}>
        <StatCard label={`PPN (${settings.ppn}%)`} value={fmt(paidInv.reduce((s,i)=>s+i.ppn,0))} icon="🧾" color={N} sub="Invoice lunas"/>
        <StatCard label="PPh 23 (2%)" value={fmt(paidInv.reduce((s,i)=>s+Math.round(i.dpp*0.02),0))} icon="📋" color="#E67E22"/>
        <StatCard label="PPh 21 Karyawan" value={fmt(payroll.reduce((s,p)=>s+p.items.reduce((a,i)=>a+i.pph21,0),0))} icon="👥" color="#8895A7"/>
      </div>
      <Card>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}>
          <h4 style={{margin:0,color:N,fontFamily:"'DM Serif Display'",fontSize:18}}>Rekap Pajak — {year}</h4>
          <select value={year} onChange={e=>setYear(Number(e.target.value))} style={{border:"1.5px solid #DDE3ED",borderRadius:8,padding:"6px 12px",fontSize:13,fontFamily:"inherit"}}>{[2024,2025,2026,2027].map(y=><option key={y}>{y}</option>)}</select>
        </div>
        <Table cols={[{label:"Bulan",key:"month"},{label:`PPN ${settings.ppn}%`,render:r=>fmt(r.ppn),right:true},{label:"PPh 23 (2%)",render:r=>fmt(r.pph23),right:true},{label:"PPh 21",render:r=>fmt(r.pph21),right:true},{label:"Total",render:r=><strong style={{color:N}}>{fmt(r.ppn+r.pph23+r.pph21)}</strong>,right:true}]} rows={months}/>
        <div style={{marginTop:12,padding:"12px 14px",background:N,borderRadius:8,color:"white",display:"flex",justifyContent:"space-between",fontWeight:700}}>
          <span>Total Kewajiban Pajak {year}</span><span style={{fontSize:16}}>{fmt(months.reduce((s,m)=>s+m.ppn+m.pph23+m.pph21,0))}</span>
        </div>
      </Card>
    </div>
  );
}

// ─── LAPORAN ──────────────────────────────────────────────────────────────────
function LaporanPage({data}){
  const{invoices,expenses,cashTx,payroll,projects,clients}=data;
  const[tab,setTab]=useState("laba");
  const totalPend=invoices.filter(i=>i.status==="paid").reduce((s,i)=>s+i.dpp,0);
  const totalGaji=payroll.reduce((s,p)=>s+p.total,0);
  const totalOpex=expenses.reduce((s,e)=>s+e.amount,0);
  const totalIn=cashTx.filter(t=>t.type==="in").reduce((s,t)=>s+t.amount,0);
  const totalOut=cashTx.filter(t=>t.type==="out").reduce((s,t)=>s+t.amount,0);
  const laba=totalPend-totalGaji-totalOpex;
  const Row=({label,val,bold,sub,color})=>(
    <div style={{display:"flex",justifyContent:"space-between",padding:sub?"5px 0 5px 16px":"8px 0",borderBottom:"1px solid #F0F2F6",fontWeight:bold?700:400,fontSize:sub?13:14}}>
      <span style={{color:bold?"#1a1a2e":"#555"}}>{label}</span>
      <span style={{color:color||(bold?N:"#444")}}>{fmt(val)}</span>
    </div>
  );
  return (
    <div>
      <div style={{display:"flex",gap:8,marginBottom:20}}>
        {[["laba","Laba Rugi"],["arus","Arus Kas"],["proyek","Per Proyek"]].map(([id,lbl])=>(
          <button key={id} onClick={()=>setTab(id)} style={{padding:"8px 22px",borderRadius:8,border:"none",cursor:"pointer",fontWeight:600,fontSize:13,fontFamily:"inherit",background:tab===id?N:"#F4F6FB",color:tab===id?"white":"#5A6882"}}>{lbl}</button>
        ))}
      </div>
      {tab==="laba"&&(<Card style={{maxWidth:640}}>
        <h4 style={{margin:"0 0 4px",color:N,fontFamily:"'DM Serif Display'",fontSize:20}}>Laporan Laba Rugi</h4>
        <div style={{fontSize:12,color:"#8895A7",marginBottom:20}}>PT Bangun Sejajar Prima — Semua periode</div>
        <div style={{fontWeight:700,fontSize:11,color:"#5A6882",textTransform:"uppercase",letterSpacing:.6,padding:"6px 0",borderBottom:`2px solid #27AE60`,marginBottom:4}}>PENDAPATAN</div>
        <Row label="Pendapatan Jasa Konsultasi" val={totalPend} sub color="#27AE60"/>
        <Row label="Total Pendapatan" val={totalPend} bold color="#27AE60"/>
        <div style={{margin:"12px 0 4px",fontWeight:700,fontSize:11,color:"#5A6882",textTransform:"uppercase",letterSpacing:.6,padding:"6px 0",borderBottom:`2px solid ${R}`}}>BEBAN</div>
        <Row label="Gaji & Tunjangan" val={totalGaji} sub color={R}/>
        <Row label="Biaya Operasional" val={totalOpex} sub color={R}/>
        <Row label="Total Beban" val={totalGaji+totalOpex} bold color={R}/>
        <div style={{margin:"16px 0 0",padding:16,background:laba>=0?"#E8F5E9":"#FFEBEE",borderRadius:10,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <span style={{fontWeight:700,fontSize:16}}>LABA BERSIH</span>
          <span style={{fontWeight:700,fontSize:22,color:laba>=0?"#27AE60":R}}>{fmt(laba)}</span>
        </div>
      </Card>)}
      {tab==="arus"&&(<Card style={{maxWidth:640}}>
        <h4 style={{margin:"0 0 4px",color:N,fontFamily:"'DM Serif Display'",fontSize:20}}>Laporan Arus Kas</h4>
        <div style={{fontSize:12,color:"#8895A7",marginBottom:20}}>PT Bangun Sejajar Prima — Semua periode</div>
        <div style={{fontWeight:700,fontSize:11,color:"#5A6882",textTransform:"uppercase",letterSpacing:.6,padding:"6px 0",borderBottom:`2px solid #27AE60`,marginBottom:4}}>PENERIMAAN KAS</div>
        {cashTx.filter(t=>t.type==="in").map(t=><Row key={t.id} label={`${fmtD(t.date)} — ${t.desc} [${t.projectId?projects.find(p=>p.id===t.projectId)?.name||"":"Non-Proyek"}]`} val={t.amount} sub color="#27AE60"/>)}
        <Row label="Total Penerimaan" val={totalIn} bold color="#27AE60"/>
        <div style={{margin:"12px 0 4px",fontWeight:700,fontSize:11,color:"#5A6882",textTransform:"uppercase",letterSpacing:.6,padding:"6px 0",borderBottom:`2px solid ${R}`}}>PENGELUARAN KAS</div>
        {cashTx.filter(t=>t.type==="out").map(t=><Row key={t.id} label={`${fmtD(t.date)} — ${t.desc} [${t.projectId?projects.find(p=>p.id===t.projectId)?.name||"":"Non-Proyek"}]`} val={t.amount} sub color={R}/>)}
        <Row label="Total Pengeluaran" val={totalOut} bold color={R}/>
        <div style={{margin:"16px 0 0",padding:16,background:(totalIn-totalOut)>=0?"#E8F5E9":"#FFEBEE",borderRadius:10,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <span style={{fontWeight:700,fontSize:16}}>NET CASH FLOW</span>
          <span style={{fontWeight:700,fontSize:22,color:(totalIn-totalOut)>=0?"#27AE60":R}}>{fmt(totalIn-totalOut)}</span>
        </div>
      </Card>)}
      {tab==="proyek"&&(<Card>
        <h4 style={{margin:"0 0 16px",color:N,fontFamily:"'DM Serif Display'",fontSize:18}}>Profitabilitas per Proyek</h4>
        <Table cols={[
          {label:"Proyek",render:r=><span style={{fontWeight:700}}>{r.name}</span>},
          {label:"Klien",render:r=>clients.find(c=>c.id===r.clientId)?.name||"-"},
          {label:"Nilai Kontrak",render:r=>fmt(r.value),right:true},
          {label:"Terbayar",render:r=><span style={{color:"#27AE60",fontWeight:600}}>{fmt(r.terms.filter(t=>t.status==="paid").reduce((s,t)=>s+t.amount,0))}</span>,right:true},
          {label:"Biaya",render:r=><span style={{color:R}}>{fmt(data.expenses.filter(e=>e.pid===r.id).reduce((s,e)=>s+e.amount,0))}</span>,right:true},
          {label:"Progress",render:r=>{const paid=r.terms.filter(t=>t.status==="paid").reduce((s,t)=>s+t.amount,0),pct=r.value>0?Math.round(paid/r.value*100):0;return<div style={{display:"flex",alignItems:"center",gap:8}}><div style={{width:60,background:"#DDE3ED",borderRadius:4,height:6}}><div style={{width:pct+"%",background:N,height:6,borderRadius:4}}/></div><span style={{fontSize:11}}>{pct}%</span></div>;}},
          {label:"Status",render:r=><Badge label={r.status==="active"?"Aktif":r.status==="done"?"Selesai":"Batal"} color={r.status}/>},
        ]} rows={projects}/>
      </Card>)}
    </div>
  );
}

// ─── KLIEN ────────────────────────────────────────────────────────────────────
function KlienPage({data,setters,role}){
  const{clients,projects}=data; const{setClients}=setters; const canE=canEdit(role);
  const[modal,setModal]=useState(null),[form,setForm]=useState({});
  const save=()=>{if(!form.name)return alert("Nama wajib!");const cl={...form,id:form.id||uid()};if(form.id)setClients(p=>p.map(c=>c.id===form.id?cl:c));else setClients(p=>[...p,cl]);setModal(null);};
  return (
    <div>
      <AccessBanner role={role}/>
      <div style={{display:"flex",justifyContent:"flex-end",marginBottom:16}}>{canE&&<Btn onClick={()=>{setForm({name:"",cp:"",phone:"",email:""});setModal(true);}}>+ Klien Baru</Btn>}</div>
      <Card><Table cols={[
        {label:"Nama",render:r=><strong style={{color:N}}>{r.name}</strong>},
        {label:"Contact Person",key:"cp"},{label:"Telepon",key:"phone"},{label:"Email",key:"email"},
        {label:"Proyek",render:r=><Badge label={`${projects.filter(p=>p.clientId===r.id).length} proyek`} color="active"/>},
        {label:"",render:r=>canE?(<div style={{display:"flex",gap:5}}><Btn small variant="outline" onClick={()=>{setForm({...r});setModal(true);}}>Edit</Btn><Btn small variant="danger" onClick={()=>{if(confirm("Hapus?"))setClients(p=>p.filter(c=>c.id!==r.id));}}>✕</Btn></div>):<span/>},
      ]} rows={clients}/></Card>
      {canE&&modal&&(<Modal title={form.id?"Edit Klien":"Klien Baru"} onClose={()=>setModal(null)}>
        <Field label="Nama"><Input value={form.name||""} onChange={e=>setForm(f=>({...f,name:e.target.value}))}/></Field>
        <Field label="Contact Person"><Input value={form.cp||""} onChange={e=>setForm(f=>({...f,cp:e.target.value}))}/></Field>
        <Field label="Telepon"><Input value={form.phone||""} onChange={e=>setForm(f=>({...f,phone:e.target.value}))}/></Field>
        <Field label="Email"><Input value={form.email||""} onChange={e=>setForm(f=>({...f,email:e.target.value}))}/></Field>
        <div style={{display:"flex",gap:10,justifyContent:"flex-end",marginTop:8}}><Btn variant="outline" onClick={()=>setModal(null)}>Batal</Btn><Btn onClick={save}>Simpan</Btn></div>
      </Modal>)}
    </div>
  );
}

// ─── KARYAWAN ─────────────────────────────────────────────────────────────────
const totalGaji = e => {
  const p = Number(e.gajiPokok)||0;
  const j = Number(e.tunjJabatan)||0;
  const t = Number(e.tunjTransport)||0;
  const m = Number(e.tunjMakan)||0;
  const l = Number(e.tunjLain)||0;
  return p + j + t + m + l;
};

function KaryawanPage({data,setters,role}){
  const{employees}=data; const{setEmployees}=setters; const canE=canEdit(role);
  const[modal,setModal]=useState(null),[form,setForm]=useState({});
  const[detail,setDetail]=useState(null);

  const emptyForm = {name:"",position:"",gajiPokok:"",tunjJabatan:"",tunjTransport:"",tunjMakan:"",tunjLain:"",tunjLainLabel:""};

  const save=()=>{
    if(!form.name||!form.gajiPokok) return alert("Nama dan gaji pokok wajib diisi!");
    const emp={...form,
      gajiPokok:Number(form.gajiPokok)||0,
      tunjJabatan:Number(form.tunjJabatan)||0,
      tunjTransport:Number(form.tunjTransport)||0,
      tunjMakan:Number(form.tunjMakan)||0,
      tunjLain:Number(form.tunjLain)||0,
      id:form.id||uid()
    };
    // keep salary for backward compat
    emp.salary = totalGaji(emp);
    if(form.id) setEmployees(p=>p.map(e=>e.id===form.id?emp:e));
    else setEmployees(p=>[...p,emp]);
    setModal(null);
  };

  const totalGajiAll = employees.reduce((s,e)=>s+totalGaji(e),0);
  const totalGajiPokok = employees.reduce((s,e)=>s+(Number(e.gajiPokok)||0),0);
  const totalTunj = employees.reduce((s,e)=>s+totalGaji(e)-(Number(e.gajiPokok)||0),0);

  const TUNJ_ITEMS = [
    ["tunjJabatan","Tunjangan Jabatan","💼"],
    ["tunjTransport","Tunjangan Transport","🚗"],
    ["tunjMakan","Tunjangan Makan","🍱"],
  ];

  return (
    <div>
      <AccessBanner role={role}/>
      <div style={{display:"flex",gap:14,marginBottom:20,flexWrap:"wrap"}}>
        <StatCard label="Total Karyawan" value={employees.length+" orang"} icon="👥" color={N}/>
        <StatCard label="Total Gaji Pokok" value={fmt(totalGajiPokok)} icon="💰" color="#27AE60" sub="Per bulan"/>
        <StatCard label="Total Tunjangan" value={fmt(totalTunj)} icon="🎁" color="#E67E22" sub="Per bulan"/>
        <StatCard label="Total Pengeluaran SDM" value={fmt(totalGajiAll)} icon="📊" color={N} sub="Per bulan"/>
      </div>

      <Card>
        <div style={{display:"flex",justifyContent:"flex-end",marginBottom:16}}>
          {canE&&<Btn onClick={()=>{setForm({...emptyForm});setModal(true);}}>+ Karyawan Baru</Btn>}
        </div>
        <Table cols={[
          {label:"Nama",render:r=>(
            <div>
              <div style={{fontWeight:700,color:N}}>{r.name}</div>
              <div style={{fontSize:11,color:"#8895A7"}}>{r.position}</div>
            </div>
          )},
          {label:"Gaji Pokok",render:r=>fmt(Number(r.gajiPokok)||r.salary||0),right:true},
          {label:"Tunjangan Jabatan",render:r=>fmt(Number(r.tunjJabatan)||0),right:true},
          {label:"Tunjangan Transport",render:r=>fmt(Number(r.tunjTransport)||0),right:true},
          {label:"Tunjangan Makan",render:r=>fmt(Number(r.tunjMakan)||0),right:true},
          {label:"Tunjangan Lain",render:r=>(
            <div style={{textAlign:"right"}}>
              <div>{fmt(Number(r.tunjLain)||0)}</div>
              {r.tunjLainLabel&&<div style={{fontSize:10,color:"#8895A7"}}>{r.tunjLainLabel}</div>}
            </div>
          ),right:true},
          {label:"Total Gaji",render:r=><strong style={{color:N,fontSize:14}}>{fmt(totalGaji(r))}</strong>,right:true},
          {label:"BPJS Kes",render:r=><span style={{color:"#27AE60",fontSize:12}}>{fmt(Math.round(totalGaji(r)*0.02))}</span>,right:true},
          {label:"BPJS TK",render:r=><span style={{color:"#27AE60",fontSize:12}}>{fmt(Math.round(totalGaji(r)*0.02))}</span>,right:true},
          {label:"",render:r=>canE?(
            <div style={{display:"flex",gap:5}}>
              <Btn small variant="outline" onClick={()=>{setForm({...emptyForm,...r});setModal(true);}}>Edit</Btn>
              <Btn small variant="danger" onClick={()=>{if(confirm("Hapus karyawan?"))setEmployees(p=>p.filter(e=>e.id!==r.id));}}>✕</Btn>
            </div>
          ):<span/>},
        ]} rows={employees}/>

        {/* Summary footer */}
        {employees.length>0&&(
          <div style={{marginTop:12,padding:"12px 14px",background:N,borderRadius:8,color:"white",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
            <div style={{fontSize:12,opacity:.7}}>Total Pengeluaran SDM / Bulan</div>
            <div style={{fontWeight:700,fontSize:16}}>{fmt(totalGajiAll)}</div>
          </div>
        )}
      </Card>

      {/* BPJS Info */}
      <Card>
        <h4 style={{margin:"0 0 14px",color:N,fontFamily:"'DM Serif Display'",fontSize:16}}>Rekap Potongan BPJS</h4>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
          <div style={{padding:14,background:"#E8F5E9",borderRadius:8}}>
            <div style={{fontSize:11,color:"#5A6882",fontWeight:700,textTransform:"uppercase",marginBottom:6}}>BPJS Kesehatan (2%)</div>
            <div style={{fontWeight:700,color:"#27AE60",fontSize:18}}>{fmt(Math.round(totalGajiAll*0.02))}</div>
            <div style={{fontSize:11,color:"#8895A7",marginTop:4}}>per bulan · semua karyawan</div>
          </div>
          <div style={{padding:14,background:"#E8F5E9",borderRadius:8}}>
            <div style={{fontSize:11,color:"#5A6882",fontWeight:700,textTransform:"uppercase",marginBottom:6}}>BPJS Ketenagakerjaan (2%)</div>
            <div style={{fontWeight:700,color:"#27AE60",fontSize:18}}>{fmt(Math.round(totalGajiAll*0.02))}</div>
            <div style={{fontSize:11,color:"#8895A7",marginTop:4}}>per bulan · semua karyawan</div>
          </div>
        </div>
      </Card>

      {canE&&modal&&(
        <Modal title={form.id?"Edit Karyawan":"Karyawan Baru"} onClose={()=>setModal(null)} wide>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
            <Field label="Nama Lengkap"><Input value={form.name||""} onChange={e=>setForm(f=>({...f,name:e.target.value}))}/></Field>
            <Field label="Jabatan / Posisi"><Input value={form.position||""} onChange={e=>setForm(f=>({...f,position:e.target.value}))} placeholder="Direktur, Administrasi, Drafter..."/></Field>
          </div>

          <div style={{padding:14,background:G,borderRadius:10,marginBottom:14}}>
            <div style={{fontSize:12,fontWeight:700,color:"#5A6882",textTransform:"uppercase",letterSpacing:.5,marginBottom:12}}>Komponen Gaji</div>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
              <Field label="Gaji Pokok (Rp)">
                <Input type="number" value={form.gajiPokok||""} onChange={e=>setForm(f=>({...f,gajiPokok:e.target.value}))} placeholder="4.000.000"/>
              </Field>
              <Field label="Tunjangan Jabatan (Rp)">
                <Input type="number" value={form.tunjJabatan||""} onChange={e=>setForm(f=>({...f,tunjJabatan:e.target.value}))} placeholder="500.000"/>
              </Field>
              <Field label="Tunjangan Transport (Rp)">
                <Input type="number" value={form.tunjTransport||""} onChange={e=>setForm(f=>({...f,tunjTransport:e.target.value}))} placeholder="300.000"/>
              </Field>
              <Field label="Tunjangan Makan (Rp)">
                <Input type="number" value={form.tunjMakan||""} onChange={e=>setForm(f=>({...f,tunjMakan:e.target.value}))} placeholder="200.000"/>
              </Field>
              <Field label="Tunjangan Lain (Rp)">
                <Input type="number" value={form.tunjLain||""} onChange={e=>setForm(f=>({...f,tunjLain:e.target.value}))} placeholder="0"/>
              </Field>
              <Field label="Keterangan Tunjangan Lain">
                <Input value={form.tunjLainLabel||""} onChange={e=>setForm(f=>({...f,tunjLainLabel:e.target.value}))} placeholder="mis. Tunjangan Perumahan"/>
              </Field>
            </div>
          </div>

          {/* Live preview */}
          {form.gajiPokok&&(
            <div style={{padding:14,background:"white",border:`1.5px solid ${N}`,borderRadius:10,marginBottom:14}}>
              <div style={{fontSize:12,fontWeight:700,color:N,textTransform:"uppercase",letterSpacing:.5,marginBottom:10}}>Preview Slip Gaji</div>
              <div style={{fontSize:13}}>
                {[
                  ["Gaji Pokok", Number(form.gajiPokok)||0, true],
                  ["Tunjangan Jabatan", Number(form.tunjJabatan)||0, false],
                  ["Tunjangan Transport", Number(form.tunjTransport)||0, false],
                  ["Tunjangan Makan", Number(form.tunjMakan)||0, false],
                  [form.tunjLainLabel||"Tunjangan Lain", Number(form.tunjLain)||0, false],
                ].filter(([,v])=>v>0).map(([lbl,val,bold])=>(
                  <div key={lbl} style={{display:"flex",justifyContent:"space-between",padding:"4px 0",borderBottom:"1px solid #F0F2F6",fontWeight:bold?700:400}}>
                    <span style={{color:bold?"#1a1a2e":"#555"}}>{lbl}</span>
                    <span style={{color:"#27AE60"}}>{fmt(val)}</span>
                  </div>
                ))}
                <div style={{display:"flex",justifyContent:"space-between",padding:"6px 0",fontWeight:700,fontSize:15,marginTop:4}}>
                  <span style={{color:N}}>Total Gaji</span>
                  <span style={{color:N}}>{fmt(
                    (Number(form.gajiPokok)||0)+(Number(form.tunjJabatan)||0)+
                    (Number(form.tunjTransport)||0)+(Number(form.tunjMakan)||0)+
                    (Number(form.tunjLain)||0)
                  )}</span>
                </div>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginTop:8,padding:"8px 0",borderTop:"1px solid #F0F2F6"}}>
                  {[["BPJS Kesehatan (2%)",
                    Math.round(((Number(form.gajiPokok)||0)+(Number(form.tunjJabatan)||0)+(Number(form.tunjTransport)||0)+(Number(form.tunjMakan)||0)+(Number(form.tunjLain)||0))*0.02)
                  ],["BPJS TK (2%)",
                    Math.round(((Number(form.gajiPokok)||0)+(Number(form.tunjJabatan)||0)+(Number(form.tunjTransport)||0)+(Number(form.tunjMakan)||0)+(Number(form.tunjLain)||0))*0.02)
                  ]].map(([lbl,val])=>(
                    <div key={lbl} style={{fontSize:11,color:"#8895A7"}}>
                      {lbl}: <strong style={{color:R}}>{fmt(val)}</strong>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          <div style={{display:"flex",gap:10,justifyContent:"flex-end",marginTop:8}}>
            <Btn variant="outline" onClick={()=>setModal(null)}>Batal</Btn>
            <Btn onClick={save}>Simpan Karyawan</Btn>
          </div>
        </Modal>
      )}
    </div>
  );
}

// ─── PENGATURAN ───────────────────────────────────────────────────────────────
function PengaturanPage({data,setters,role,session}){
  const{settings,logo}=data; const{setSettings,setLogo}=setters;
  const canE=canEdit(role); const isDirektur=canManage(role);
  const[form,setForm]=useState({...settings});
  const[tab,setTab]=useState("perusahaan");
  const[saved,setSaved]=useState("");

  // User management
  const[users,setUsersState]=useState(()=>lget("users")||DEF_USERS);
  const[editUser,setEditUser]=useState(null),[uForm,setUForm]=useState({});
  const[uErr,setUErr]=useState(""),[uOk,setUOk]=useState("");
  // Add user
  const[addModal,setAddModal]=useState(false),[addForm,setAddForm]=useState({username:"",password:"",role:"viewer",recoveryKey:""});
  const[addErr,setAddErr]=useState("");

  const saveSettings=()=>{setSettings(form);setSaved("Tersimpan!");setTimeout(()=>setSaved(""),2500);};
  const handleLogo=e=>{const f=e.target.files[0];if(!f)return;if(f.size>2*1024*1024)return alert("Maks 2MB!");const r=new FileReader();r.onload=ev=>setLogo(ev.target.result);r.readAsDataURL(f);};

  const saveUser=()=>{
    setUErr("");
    if(!uForm.username?.trim()) return setUErr("Username tidak boleh kosong.");
    if(uForm.newPassword&&uForm.newPassword.length<6) return setUErr("Password minimal 6 karakter.");
    if(uForm.newPassword&&uForm.newPassword!==uForm.confirmPassword) return setUErr("Konfirmasi password tidak cocok.");
    if(users.find(x=>x.username===uForm.username.trim()&&x.id!==editUser.id)) return setUErr("Username sudah digunakan.");
    const updated=users.map(u=>u.id===editUser.id?{...u,username:uForm.username.trim(),password:uForm.newPassword||u.password,...(isDirektur?{recoveryKey:uForm.recoveryKey||u.recoveryKey}:{})}:u);
    lset("users",updated); setUsersState(updated); setUOk("Berhasil diperbarui!"); setEditUser(null);
    setTimeout(()=>setUOk(""),3000);
  };

  const addUser=()=>{
    setAddErr("");
    if(!addForm.username?.trim()) return setAddErr("Username tidak boleh kosong.");
    if(!addForm.password||addForm.password.length<6) return setAddErr("Password minimal 6 karakter.");
    if(!addForm.recoveryKey?.trim()) return setAddErr("Recovery key tidak boleh kosong.");
    if(users.find(x=>x.username===addForm.username.trim())) return setAddErr("Username sudah digunakan.");
    const newUser={id:uid(),username:addForm.username.trim(),password:addForm.password,role:addForm.role,recoveryKey:addForm.recoveryKey.trim()};
    const updated=[...users,newUser];
    lset("users",updated); setUsersState(updated); setAddModal(false);
    setAddForm({username:"",password:"",role:"viewer",recoveryKey:""});
    setUOk("User baru berhasil ditambahkan!"); setTimeout(()=>setUOk(""),3000);
  };

  const deleteUser=id=>{
    if(id===session.id) return alert("Tidak bisa menghapus akun yang sedang login.");
    if(!confirm("Hapus user ini?")) return;
    const updated=users.filter(u=>u.id!==id);
    lset("users",updated); setUsersState(updated);
  };

  // Available tabs based on role
  const tabs=[
    ["perusahaan","🏢 Perusahaan"],
    ["logo","🖼️ Logo"],
    ["keuangan","📊 Tarif & Regulasi"],
    ...(isDirektur?[["users","👑 Pengguna"]]:[]),
    ["akun","🔑 Akun Saya"],
  ];

  // My account
  const[myForm,setMyForm]=useState({username:session.username,newPw:"",confirmPw:""});
  const[myErr,setMyErr]=useState(""),[myOk,setMyOk]=useState("");
  const saveMyAccount=()=>{
    setMyErr("");
    if(!myForm.username?.trim()) return setMyErr("Username tidak boleh kosong.");
    if(myForm.newPw&&myForm.newPw.length<6) return setMyErr("Password minimal 6 karakter.");
    if(myForm.newPw&&myForm.newPw!==myForm.confirmPw) return setMyErr("Konfirmasi password tidak cocok.");
    if(users.find(x=>x.username===myForm.username.trim()&&x.id!==session.id)) return setMyErr("Username sudah digunakan.");
    const updated=users.map(u=>u.id===session.id?{...u,username:myForm.username.trim(),password:myForm.newPw||u.password}:u);
    lset("users",updated); setUsersState(updated);
    lset("session",{...session,username:myForm.username.trim()});
    setMyOk("Akun berhasil diperbarui! Silakan login ulang jika mengganti username."); setMyForm(f=>({...f,newPw:"",confirmPw:""}));
    setTimeout(()=>setMyOk(""),4000);
  };

  return (
    <div style={{maxWidth:640}}>
      <div style={{display:"flex",gap:8,marginBottom:20,flexWrap:"wrap"}}>
        {tabs.map(([id,lbl])=>(
          <button key={id} onClick={()=>setTab(id)} style={{padding:"8px 18px",borderRadius:8,border:"none",cursor:"pointer",fontWeight:600,fontSize:13,fontFamily:"inherit",background:tab===id?N:"#F4F6FB",color:tab===id?"white":"#5A6882"}}>{lbl}</button>
        ))}
      </div>

      {tab==="perusahaan"&&(<Card>
        <h4 style={{margin:"0 0 20px",color:N,fontFamily:"'DM Serif Display'",fontSize:18}}>Informasi Perusahaan</h4>
        {!canE&&<div style={{background:"#FFF8E1",border:"1px solid #F0C040",borderRadius:8,padding:"8px 12px",fontSize:12,color:"#B7900A",marginBottom:14}}>👁 Hanya Direktur dan Admin Keuangan yang dapat mengubah informasi perusahaan.</div>}
        {[["companyName","Nama Perusahaan"],["tagline","Tagline"],["address","Alamat Kantor"],["studio","Alamat Studio"],["phone","Telepon"],["email","Email"],["npwp","NPWP"]].map(([k,l])=>(
          <Field key={k} label={l}><Input value={form[k]||""} disabled={!canE} onChange={e=>setForm(f=>({...f,[k]:e.target.value}))}/></Field>
        ))}
        {canE&&<div style={{display:"flex",alignItems:"center",gap:12}}><Btn onClick={saveSettings}>💾 Simpan</Btn>{saved&&<span style={{color:"#27AE60",fontWeight:700,fontSize:13}}>✓ {saved}</span>}</div>}
      </Card>)}

      {tab==="logo"&&(<Card>
        <h4 style={{margin:"0 0 20px",color:N,fontFamily:"'DM Serif Display'",fontSize:18}}>Logo Perusahaan</h4>
        <div style={{display:"flex",alignItems:"center",gap:20,marginBottom:16}}>
          <div style={{width:90,height:90,borderRadius:12,border:"2px dashed #DDE3ED",background:"#F8FAFB",display:"flex",alignItems:"center",justifyContent:"center",overflow:"hidden",flexShrink:0}}>
            {logo?<img src={logo} alt="Logo" style={{width:"100%",height:"100%",objectFit:"contain"}}/>:<span style={{fontSize:36}}>🏢</span>}
          </div>
          <div>
            <div style={{fontSize:13,color:"#5A6882",marginBottom:10,lineHeight:1.6}}>Logo tampil di sidebar dan header PDF invoice.<br/>Format: PNG / JPG / SVG · Maks. 2MB</div>
            {canE?<div style={{display:"flex",gap:8}}>
              <label style={{background:N,color:"white",borderRadius:8,padding:"8px 16px",fontSize:13,fontWeight:600,cursor:"pointer"}}>📁 Upload Logo<input type="file" accept="image/*" onChange={handleLogo} style={{display:"none"}}/></label>
              {logo&&<Btn variant="danger" small onClick={()=>{if(confirm("Hapus logo?"))setLogo(null);}}>Hapus</Btn>}
            </div>:<div style={{fontSize:12,color:"#8895A7"}}>Hubungi Admin atau Direktur untuk mengganti logo.</div>}
          </div>
        </div>
      </Card>)}

      {tab==="keuangan"&&(<Card>
        <h4 style={{margin:"0 0 20px",color:N,fontFamily:"'DM Serif Display'",fontSize:18}}>Pengaturan Keuangan</h4>
        <div style={{padding:14,background:G,borderRadius:10}}>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:14}}>
            {[
              ["Tarif PPN","11%","Sesuai PMK No.63/2022"],
              ["BPJS Kesehatan","2%","Iuran pekerja/bulan"],
              ["BPJS Ketenagakerjaan","2%","Iuran pekerja/bulan"],
            ].map(([lbl,val,sub])=>(
              <div key={lbl} style={{padding:14,background:"white",borderRadius:8,textAlign:"center",border:"1.5px solid #E8EDF3"}}>
                <div style={{fontSize:11,color:"#8895A7",fontWeight:700,textTransform:"uppercase",letterSpacing:.5,marginBottom:6}}>{lbl}</div>
                <div style={{fontSize:26,fontWeight:700,color:N,marginBottom:4}}>{val}</div>
                <div style={{fontSize:11,color:"#8895A7"}}>{sub}</div>
              </div>
            ))}
          </div>
          <div style={{marginTop:12,fontSize:12,color:"#8895A7",textAlign:"center"}}>
            Tarif pajak dan BPJS mengikuti regulasi pemerintah yang berlaku dan tidak dapat diubah.
          </div>
        </div>
      </Card>)}

      {tab==="users"&&isDirektur&&(<Card>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:4}}>
          <h4 style={{margin:0,color:N,fontFamily:"'DM Serif Display'",fontSize:18}}>Manajemen Pengguna</h4>
          <Btn variant="purple" onClick={()=>{setAddForm({username:"",password:"",role:"viewer",recoveryKey:""});setAddErr("");setAddModal(true);}}>+ Tambah User</Btn>
        </div>
        <div style={{fontSize:12,color:"#8895A7",marginBottom:20}}>Hanya Direktur yang dapat melihat dan mengubah halaman ini.</div>
        {uOk&&<Msg type="ok">{uOk}</Msg>}

        {/* Role hierarchy info */}
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:10,marginBottom:20}}>
          {Object.entries(ROLES).map(([key,r])=>(
            <div key={key} style={{padding:12,background:r.bg,borderRadius:8,borderTop:`3px solid ${r.color}`}}>
              <div style={{fontWeight:700,color:r.color,marginBottom:4,fontSize:13}}>{r.icon} {r.label}</div>
              <div style={{fontSize:11,color:"#5A6882"}}>{key==="direktur"?"Full access + kelola user":key==="admin"?"Input & edit data keuangan":"Lihat data saja"}</div>
            </div>
          ))}
        </div>

        {users.map(u=>(
          <div key={u.id} style={{padding:14,background:G,borderRadius:10,marginBottom:10,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
            <div style={{display:"flex",alignItems:"center",gap:12}}>
              <div style={{width:40,height:40,borderRadius:"50%",background:ROLES[u.role]?.color||N,display:"flex",alignItems:"center",justifyContent:"center",fontSize:16,flexShrink:0}}>{ROLES[u.role]?.icon}</div>
              <div>
                <div style={{fontWeight:700,color:"#1a1a2e"}}>{u.username} {u.id===session.id&&<span style={{fontSize:10,background:"#E8F5E9",color:"#27AE60",padding:"2px 6px",borderRadius:10,marginLeft:4}}>Anda</span>}</div>
                <div style={{display:"flex",alignItems:"center",gap:8,marginTop:3}}>
                  <RoleBadge role={u.role}/>
                  <span style={{fontSize:11,color:"#8895A7"}}>Recovery: <code style={{background:"white",padding:"1px 6px",borderRadius:4,fontSize:11}}>{u.recoveryKey}</code></span>
                </div>
              </div>
            </div>
            <div style={{display:"flex",gap:6}}>
              <Btn small variant="outline" onClick={()=>{setEditUser(u);setUForm({username:u.username,newPassword:"",confirmPassword:"",recoveryKey:u.recoveryKey});setUErr("");}}>Edit</Btn>
              {u.id!==session.id&&<Btn small variant="danger" onClick={()=>deleteUser(u.id)}>Hapus</Btn>}
            </div>
          </div>
        ))}

        <div style={{marginTop:14,padding:12,background:"#F3E8FA",borderRadius:8,fontSize:12,color:"#7B2D8B",border:"1px solid #E0C0F0"}}>
          🔒 <strong>Keamanan:</strong> Halaman ini hanya dapat diakses oleh Direktur. Recovery key hanya terlihat di sini. Ganti password default segera.
        </div>
      </Card>)}

      {tab==="akun"&&(<Card>
        <h4 style={{margin:"0 0 4px",color:N,fontFamily:"'DM Serif Display'",fontSize:18}}>Akun Saya</h4>
        <div style={{marginBottom:20,display:"flex",alignItems:"center",gap:10}}>
          <RoleBadge role={role}/>
          <span style={{fontSize:12,color:"#8895A7"}}>Login sebagai: <strong>{session.username}</strong></span>
        </div>
        {myErr&&<Msg type="error">{myErr}</Msg>}
        {myOk&&<Msg type="ok">{myOk}</Msg>}
        <Field label="Username Baru"><Input value={myForm.username||""} onChange={e=>setMyForm(f=>({...f,username:e.target.value}))}/></Field>
        <Field label="Password Baru (kosongkan jika tidak ingin ganti)">
          <input value={myForm.newPw||""} onChange={e=>setMyForm(f=>({...f,newPw:e.target.value}))} type="password" placeholder="Min. 6 karakter" style={ist}/>
        </Field>
        {myForm.newPw&&<Field label="Konfirmasi Password">
          <input value={myForm.confirmPw||""} onChange={e=>setMyForm(f=>({...f,confirmPw:e.target.value}))} type="password" placeholder="Ulangi password baru" style={ist}/>
        </Field>}
        <div style={{marginTop:8}}><Btn onClick={saveMyAccount}>💾 Simpan Akun</Btn></div>
        <div style={{marginTop:14,padding:12,background:G,borderRadius:8,fontSize:12,color:"#5A6882"}}>
          ℹ️ Untuk mengubah recovery key, hubungi Direktur.
        </div>
      </Card>)}

      {/* Edit User Modal (direktur only) */}
      {editUser&&isDirektur&&(<Modal title={`Edit User — ${editUser.username}`} onClose={()=>setEditUser(null)}>
        <div style={{display:"flex",alignItems:"center",gap:10,padding:12,background:G,borderRadius:8,marginBottom:16}}>
          <RoleBadge role={editUser.role}/>
          <span style={{fontSize:12,color:"#5A6882"}}>Role diubah dari halaman ini oleh Direktur.</span>
        </div>
        {uErr&&<Msg type="error">{uErr}</Msg>}
        <Field label="Username"><Input value={uForm.username||""} onChange={e=>setUForm(f=>({...f,username:e.target.value}))}/></Field>
        <Field label="Role">
          <Select value={uForm.role||editUser.role} onChange={e=>setUForm(f=>({...f,role:e.target.value}))}>
            <option value="direktur">👑 Direktur</option>
            <option value="admin">✏️ Admin Keuangan</option>
            <option value="viewer">👁 Viewer</option>
          </Select>
        </Field>
        <Field label="Password Baru (kosongkan jika tidak berubah)">
          <input value={uForm.newPassword||""} onChange={e=>setUForm(f=>({...f,newPassword:e.target.value}))} type="password" placeholder="Min. 6 karakter" style={ist}/>
        </Field>
        {uForm.newPassword&&<Field label="Konfirmasi Password">
          <input value={uForm.confirmPassword||""} onChange={e=>setUForm(f=>({...f,confirmPassword:e.target.value}))} type="password" placeholder="Ulangi password baru" style={ist}/>
        </Field>}
        <Field label="Recovery Key">
          <Input value={uForm.recoveryKey||""} onChange={e=>setUForm(f=>({...f,recoveryKey:e.target.value}))} placeholder="Kata kunci untuk reset password"/>
        </Field>
        <div style={{fontSize:11,color:"#8895A7",marginTop:-10,marginBottom:14}}>🔒 Recovery key hanya terlihat oleh Direktur.</div>
        <div style={{display:"flex",gap:10,justifyContent:"flex-end",marginTop:8}}><Btn variant="outline" onClick={()=>setEditUser(null)}>Batal</Btn><Btn onClick={saveUser}>Simpan Perubahan</Btn></div>
      </Modal>)}

      {/* Add User Modal (direktur only) */}
      {addModal&&isDirektur&&(<Modal title="Tambah User Baru" onClose={()=>setAddModal(false)}>
        {addErr&&<Msg type="error">{addErr}</Msg>}
        <Field label="Username"><Input value={addForm.username} onChange={e=>setAddForm(f=>({...f,username:e.target.value}))} placeholder="Username unik"/></Field>
        <Field label="Password"><input value={addForm.password} onChange={e=>setAddForm(f=>({...f,password:e.target.value}))} type="password" placeholder="Min. 6 karakter" style={ist}/></Field>
        <Field label="Role">
          <Select value={addForm.role} onChange={e=>setAddForm(f=>({...f,role:e.target.value}))}>
            <option value="direktur">👑 Direktur</option>
            <option value="admin">✏️ Admin Keuangan</option>
            <option value="viewer">👁 Viewer</option>
          </Select>
        </Field>
        <Field label="Recovery Key"><Input value={addForm.recoveryKey} onChange={e=>setAddForm(f=>({...f,recoveryKey:e.target.value}))} placeholder="Kata kunci untuk reset password"/></Field>
        <div style={{display:"flex",gap:10,justifyContent:"flex-end",marginTop:8}}><Btn variant="outline" onClick={()=>setAddModal(false)}>Batal</Btn><Btn variant="purple" onClick={addUser}>Tambah User</Btn></div>
      </Modal>)}
    </div>
  );
}

// ─── MAIN APP ─────────────────────────────────────────────────────────────────
export default function App(){
  const[session,setSession]=useState(()=>lget("session"));
  const[page,setPage]=useState("dashboard");
  const[sidebarOpen,setSidebarOpen]=useState(true);

  const[clients,setClients]=useState(()=>ld("clients"));
  const[employees,setEmployees]=useState(()=>ld("employees"));
  const[projects,setProjects]=useState(()=>ld("projects"));
  const[invoices,setInvoices]=useState(()=>ld("invoices"));
  const[expenses,setExpenses]=useState(()=>ld("expenses"));
  const[cashTx,setCashTx]=useState(()=>ld("cashTx"));
  const[banks,setBanks]=useState(()=>ld("banks"));
  const[payroll,setPayroll]=useState(()=>ld("payroll"));
  const[settings,setSettings]=useState(()=>ld("settings"));
  const[logo,setLogo]=useState(()=>{try{return localStorage.getItem("bspkeu_logo")||null;}catch{return null;}});

  useEffect(()=>{lset("clients",clients);},[clients]);
  useEffect(()=>{lset("employees",employees);},[employees]);
  useEffect(()=>{lset("projects",projects);},[projects]);
  useEffect(()=>{lset("invoices",invoices);},[invoices]);
  useEffect(()=>{lset("expenses",expenses);},[expenses]);
  useEffect(()=>{lset("cashTx",cashTx);},[cashTx]);
  useEffect(()=>{lset("banks",banks);},[banks]);
  useEffect(()=>{lset("payroll",payroll);},[payroll]);
  useEffect(()=>{lset("settings",settings);},[settings]);
  useEffect(()=>{if(logo)localStorage.setItem("bspkeu_logo",logo);else localStorage.removeItem("bspkeu_logo");},[logo]);

  const handleLogin=sess=>{setSession(sess);setPage("dashboard");};
  const handleLogout=()=>{localStorage.removeItem("bspkeu_session");setSession(null);};

  if(!session) return <LoginScreen onLogin={handleLogin}/>;

  const role=session.role||"viewer";
  const data={clients,employees,projects,invoices,expenses,cashTx,banks,payroll,settings,logo};
  const setters={setClients,setEmployees,setProjects,setInvoices,setExpenses,setCashTx,setBanks,setPayroll,setSettings,setLogo};
  const shared={data,setters,role,session};

  return (
    <div style={{display:"flex",height:"100vh",fontFamily:"'DM Sans',sans-serif",background:G,overflow:"hidden"}}>
      <link href="https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,300;9..40,400;9..40,500;9..40,600;9..40,700&family=DM+Serif+Display&display=swap" rel="stylesheet"/>
      <Sidebar page={page} setPage={setPage} open={sidebarOpen} logo={logo}/>
      <div style={{flex:1,overflow:"hidden",display:"flex",flexDirection:"column"}}>
        <TopBar page={page} setSidebarOpen={setSidebarOpen} session={session} onLogout={handleLogout}/>
        <div style={{flex:1,overflowY:"auto",padding:24}}>
          {page==="dashboard"   &&<Dashboard {...shared} setPage={setPage}/>}
          {page==="proyek"      &&<ProyekPage {...shared}/>}
          {page==="invoice"     &&<InvoicePage {...shared}/>}
          {page==="kas"         &&<KasBankPage {...shared}/>}
          {page==="pengeluaran" &&<PengeluaranPage {...shared}/>}
          {page==="pajak"       &&<PajakPage {...shared}/>}
          {page==="laporan"     &&<LaporanPage {...shared}/>}
          {page==="klien"       &&<KlienPage {...shared}/>}
          {page==="karyawan"    &&<KaryawanPage {...shared}/>}
          {page==="pengaturan"  &&<PengaturanPage {...shared}/>}
        </div>
      </div>
    </div>
  );
}

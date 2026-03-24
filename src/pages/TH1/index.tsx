import { useState, useEffect } from "react";
import { Provider, useDispatch, useSelector, createSelectorHook } from "react-redux";
import { createSlice, configureStore } from "@reduxjs/toolkit";

// ──────────────────────────────────────────────────────────────────────────────
// TYPES
// ──────────────────────────────────────────────────────────────────────────────
const genId = () => `${Date.now()}-${Math.random().toString(36).slice(2,7)}`;
const today = () => new Date().toISOString().split('T')[0];
const fmt = (d) => d ? new Date(d + 'T00:00:00').toLocaleDateString('vi-VN') : '—';

// ──────────────────────────────────────────────────────────────────────────────
// REDUX STORE
// ──────────────────────────────────────────────────────────────────────────────
const STORAGE_KEY = 'diploma_app_v2';

const defaultState = {
  diplomaBooks: [],
  decisions: [],
  diplomaRecords: [],
  customFields: [
    { id:'cf1', name:'Dân tộc', type:'String', required:false },
    { id:'cf2', name:'Nơi sinh', type:'String', required:false },
    { id:'cf3', name:'Điểm trung bình', type:'Number', required:false },
    { id:'cf4', name:'Xếp hạng', type:'String', required:false },
    { id:'cf5', name:'Hệ đào tạo', type:'String', required:false },
  ],
  activeTab: 'lookup',
  notification: null,
};

function loadState() {
  try {
    const s = localStorage.getItem(STORAGE_KEY);
    if (s) return { ...defaultState, ...JSON.parse(s), activeTab:'lookup', notification:null };
  } catch {}
  return defaultState;
}

const appSlice = createSlice({
  name: 'app',
  initialState: loadState(),
  reducers: {
    setActiveTab: (s,a) => { s.activeTab = a.payload; },
    notify: (s,a) => { s.notification = a.payload; },
    clearNotify: (s) => { s.notification = null; },
    addBook: (s,a) => { s.diplomaBooks.push({...a.payload, currentIndex:0}); },
    updBook: (s,a) => { const i=s.diplomaBooks.findIndex(b=>b.id===a.payload.id); if(i!==-1) s.diplomaBooks[i]=a.payload; },
    delBook: (s,a) => { s.diplomaBooks=s.diplomaBooks.filter(b=>b.id!==a.payload); },
    addDecision: (s,a) => { s.decisions.push(a.payload); },
    updDecision: (s,a) => { const i=s.decisions.findIndex(d=>d.id===a.payload.id); if(i!==-1) s.decisions[i]=a.payload; },
    delDecision: (s,a) => { s.decisions=s.decisions.filter(d=>d.id!==a.payload); },
    incLookup: (s,a) => { const d=s.decisions.find(d=>d.id===a.payload); if(d) d.lookupCount=(d.lookupCount||0)+1; },
    addRecord: (s,a) => {
      const dec=s.decisions.find(d=>d.id===a.payload.decisionId);
      if(!dec) return;
      const book=s.diplomaBooks.find(b=>b.id===dec.diplomaBookId);
      if(!book) return;
      book.currentIndex+=1;
      s.diplomaRecords.push({...a.payload, bookIndex:book.currentIndex});
    },
    updRecord: (s,a) => { const i=s.diplomaRecords.findIndex(r=>r.id===a.payload.id); if(i!==-1) s.diplomaRecords[i]=a.payload; },
    delRecord: (s,a) => { s.diplomaRecords=s.diplomaRecords.filter(r=>r.id!==a.payload); },
    addField: (s,a) => { s.customFields.push(a.payload); },
    updField: (s,a) => { const i=s.customFields.findIndex(f=>f.id===a.payload.id); if(i!==-1) s.customFields[i]=a.payload; },
    delField: (s,a) => { s.customFields=s.customFields.filter(f=>f.id!==a.payload); },
  }
});

const { actions:A } = appSlice;
const store = configureStore({ reducer: { app: appSlice.reducer } });
store.subscribe(() => {
  const { notification, activeTab, ...rest } = store.getState().app;
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(rest)); } catch {}
});

const useApp = () => useSelector(s => s.app);
const useD = () => useDispatch();

// ──────────────────────────────────────────────────────────────────────────────
// STYLES
// ──────────────────────────────────────────────────────────────────────────────
const S = {
  input: { width:'100%', padding:'9px 12px', background:'#0b0f1c', border:'1px solid #2a3150', borderRadius:6, color:'#dde3f0', fontSize:14, boxSizing:'border-box', outline:'none', fontFamily:'inherit' },
  label: { display:'block', marginBottom:5, color:'#8892b0', fontSize:12, fontWeight:600, letterSpacing:'0.06em', textTransform:'uppercase' },
};

// ──────────────────────────────────────────────────────────────────────────────
// ATOMS
// ──────────────────────────────────────────────────────────────────────────────
const Notify = () => {
  const d=useD(); const { notification:n } = useApp();
  useEffect(() => { if(n){ const t=setTimeout(()=>d(A.clearNotify()),3200); return ()=>clearTimeout(t); } }, [n]);
  if(!n) return null;
  const col = {success:'#10b981',error:'#ef4444',info:'#6366f1'}[n.type]||'#6366f1';
  return <div style={{position:'fixed',top:20,right:20,background:col,color:'#fff',padding:'13px 22px',borderRadius:10,zIndex:9999,fontWeight:600,boxShadow:'0 8px 32px rgba(0,0,0,0.45)',maxWidth:380,fontSize:14,lineHeight:1.5}}>{n.message}</div>;
};

const Modal = ({ title, onClose, children, wide }) => (
  <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.75)',zIndex:1000,display:'flex',alignItems:'center',justifyContent:'center',padding:16,backdropFilter:'blur(4px)'}} onClick={e=>e.target===e.currentTarget&&onClose()}>
    <div style={{background:'#111827',border:'1px solid #1f2d50',borderRadius:14,width:wide?880:540,maxWidth:'100%',maxHeight:'92vh',overflowY:'auto',boxShadow:'0 25px 80px rgba(0,0,0,0.7)'}}>
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'18px 26px',borderBottom:'1px solid #1f2d50',background:'#0d1526',borderRadius:'14px 14px 0 0'}}>
        <h3 style={{margin:0,color:'#daa520',fontSize:17,fontFamily:"'Cormorant Garamond',serif",letterSpacing:'0.02em'}}>{title}</h3>
        <button onClick={onClose} style={{background:'none',border:'none',color:'#4b5a80',cursor:'pointer',fontSize:26,lineHeight:1,padding:'0 4px'}}>×</button>
      </div>
      <div style={{padding:26}}>{children}</div>
    </div>
  </div>
);

const Btn = ({ onClick, children, variant='primary', small, disabled }) => {
  const styles = {
    primary: { bg:'linear-gradient(135deg,#c9a84c,#8b6914)', col:'#0a0e1a' },
    danger:  { bg:'rgba(127,29,29,0.7)', col:'#fca5a5' },
    ghost:   { bg:'rgba(30,40,70,0.8)', col:'#8892b0' },
    info:    { bg:'rgba(99,102,241,0.2)', col:'#a5b4fc' },
  }[variant]||{bg:'#c9a84c',col:'#000'};
  return (
    <button onClick={onClick} disabled={disabled} style={{background:styles.bg,color:styles.col,border:'none',borderRadius:7,padding:small?'5px 13px':'9px 20px',cursor:disabled?'not-allowed':'pointer',fontWeight:700,fontSize:small?12:13,opacity:disabled?0.5:1,transition:'opacity 0.15s',whiteSpace:'nowrap',fontFamily:'inherit'}}>
      {children}
    </button>
  );
};

const FG = ({ label, children, w }) => (
  <div style={{marginBottom:16,width:w||'100%'}}>
    <label style={S.label}>{label}</label>
    {children}
  </div>
);

const Table = ({ headers, children }) => (
  <div style={{overflowX:'auto',borderRadius:12,border:'1px solid #1f2d50',background:'#0d1526'}}>
    <table style={{width:'100%',borderCollapse:'collapse',fontSize:14}}>
      <thead>
        <tr>
          {headers.map(h=><th key={h} style={{padding:'12px 16px',textAlign:'left',color:'#daa520',fontWeight:700,fontSize:11,textTransform:'uppercase',letterSpacing:'0.08em',borderBottom:'1px solid #1f2d50',background:'#0a0e1a',whiteSpace:'nowrap'}}>{h}</th>)}
        </tr>
      </thead>
      <tbody>{children}</tbody>
    </table>
  </div>
);

const Td = ({ children, bold, center }) => (
  <td style={{padding:'11px 16px',color:bold?'#dde3f0':'#8892b0',fontWeight:bold?600:400,verticalAlign:'middle',textAlign:center?'center':'left'}}>{children}</td>
);

const Tag = ({ children, gold, purple, blue }) => {
  const c = gold?'#daa520':purple?'#a78bfa':blue?'#60a5fa':'#64748b';
  return <span style={{display:'inline-block',padding:'2px 10px',borderRadius:20,background:c+'22',color:c,fontSize:12,fontWeight:700,whiteSpace:'nowrap'}}>{children}</span>;
};

const Empty = ({ cols, msg }) => (
  <tr><td colSpan={cols} style={{padding:40,textAlign:'center',color:'#3a4460',fontSize:14,fontStyle:'italic'}}>{msg}</td></tr>
);

const Header = ({ title, sub, action }) => (
  <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:26,paddingBottom:18,borderBottom:'1px solid #1a2440'}}>
    <div>
      <h2 style={{margin:0,color:'#dde3f0',fontFamily:"'Cormorant Garamond',serif",fontSize:26,letterSpacing:'-0.01em'}}>{title}</h2>
      <p style={{margin:'5px 0 0',color:'#4b5a80',fontSize:13}}>{sub}</p>
    </div>
    {action&&<div style={{marginTop:4}}>{action}</div>}
  </div>
);

const typeColor = t => ({String:'#60a5fa',Number:'#f59e0b',Date:'#a78bfa'}[t]||'#64748b');

// ──────────────────────────────────────────────────────────────────────────────
// DIPLOMA BOOKS
// ──────────────────────────────────────────────────────────────────────────────
const BooksPage = () => {
  const d=useD(); const { diplomaBooks:books, decisions } = useApp();
  const [show,setShow]=useState(false); const [ed,setEd]=useState(null);
  const [form,setForm]=useState({name:'',year:new Date().getFullYear()});
  const f=v=>setForm(p=>({...p,...v}));

  const open=(b=null)=>{ setEd(b); setForm(b?{name:b.name,year:b.year}:{name:'',year:new Date().getFullYear()}); setShow(true); };

  const save=()=>{
    if(!form.name.trim()){ d(A.notify({message:'Vui lòng nhập tên sổ',type:'error'})); return; }
    if(books.some(b=>b.year===+form.year&&(!ed||b.id!==ed.id))){ d(A.notify({message:`Đã có sổ năm ${form.year}`,type:'error'})); return; }
    if(ed){ d(A.updBook({...ed,...form,year:+form.year})); d(A.notify({message:'Đã cập nhật sổ',type:'success'})); }
    else { d(A.addBook({id:genId(),createdAt:today(),...form,year:+form.year})); d(A.notify({message:'Thêm sổ thành công',type:'success'})); }
    setShow(false);
  };

  const del=(b)=>{
    if(decisions.some(x=>x.diplomaBookId===b.id)){ d(A.notify({message:'Không thể xóa sổ đã có quyết định',type:'error'})); return; }
    d(A.delBook(b.id)); d(A.notify({message:'Đã xóa sổ',type:'info'}));
  };

  return (
    <div>
      <Header title="Quản Lý Sổ Văn Bằng" sub="Mỗi năm học tương ứng một sổ văn bằng riêng biệt" action={<Btn onClick={()=>open()}>+ Thêm sổ mới</Btn>} />
      <Table headers={['Năm','Tên sổ văn bằng','Số vào sổ hiện tại','Số quyết định','Ngày tạo','Thao tác']}>
        {books.length===0?<Empty cols={6} msg="Chưa có sổ văn bằng nào — hãy tạo mới"/>:
        [...books].sort((a,b)=>b.year-a.year).map(b=>(
          <tr key={b.id} style={{borderBottom:'1px solid #131c33'}}>
            <Td><Tag gold>{b.year}</Tag></Td>
            <Td bold>{b.name}</Td>
            <Td><span style={{color:'#daa520',fontWeight:700}}>{b.currentIndex}</span></Td>
            <Td>{decisions.filter(x=>x.diplomaBookId===b.id).length}</Td>
            <Td>{fmt(b.createdAt)}</Td>
            <Td><div style={{display:'flex',gap:6}}><Btn onClick={()=>open(b)} variant="ghost" small>Sửa</Btn><Btn onClick={()=>del(b)} variant="danger" small>Xóa</Btn></div></Td>
          </tr>
        ))}
      </Table>
      {show&&<Modal title={ed?'Chỉnh sửa sổ văn bằng':'Thêm sổ văn bằng mới'} onClose={()=>setShow(false)}>
        <FG label="Năm học"><input type="number" value={form.year} onChange={e=>f({year:e.target.value})} style={S.input}/></FG>
        <FG label="Tên sổ văn bằng *"><input value={form.name} onChange={e=>f({name:e.target.value})} placeholder="VD: Sổ văn bằng tốt nghiệp 2024" style={S.input}/></FG>
        <div style={{display:'flex',gap:10,justifyContent:'flex-end',marginTop:8}}>
          <Btn onClick={()=>setShow(false)} variant="ghost">Hủy</Btn><Btn onClick={save}>Lưu</Btn>
        </div>
      </Modal>}
    </div>
  );
};

// ──────────────────────────────────────────────────────────────────────────────
// DECISIONS
// ──────────────────────────────────────────────────────────────────────────────
const DecisionsPage = () => {
  const d=useD(); const { decisions, diplomaBooks:books, diplomaRecords:records } = useApp();
  const [show,setShow]=useState(false); const [ed,setEd]=useState(null);
  const [form,setForm]=useState({decisionNumber:'',issueDate:today(),summary:'',diplomaBookId:''});
  const f=v=>setForm(p=>({...p,...v}));

  const open=(x=null)=>{ setEd(x); setForm(x?{decisionNumber:x.decisionNumber,issueDate:x.issueDate,summary:x.summary,diplomaBookId:x.diplomaBookId}:{decisionNumber:'',issueDate:today(),summary:'',diplomaBookId:books[0]?.id||''}); setShow(true); };

  const save=()=>{
    if(!form.decisionNumber.trim()||!form.summary.trim()||!form.diplomaBookId){ d(A.notify({message:'Điền đầy đủ thông tin',type:'error'})); return; }
    if(ed){ d(A.updDecision({...ed,...form})); d(A.notify({message:'Đã cập nhật quyết định',type:'success'})); }
    else { d(A.addDecision({id:genId(),createdAt:today(),lookupCount:0,...form})); d(A.notify({message:'Thêm quyết định thành công',type:'success'})); }
    setShow(false);
  };

  const del=(x)=>{
    if(records.some(r=>r.decisionId===x.id)){ d(A.notify({message:'Không thể xóa QĐ đã có văn bằng',type:'error'})); return; }
    d(A.delDecision(x.id)); d(A.notify({message:'Đã xóa quyết định',type:'info'}));
  };

  return (
    <div>
      <Header title="Quyết Định Tốt Nghiệp" sub="Quản lý các đợt xét và công nhận tốt nghiệp" action={books.length>0?<Btn onClick={()=>open()}>+ Thêm quyết định</Btn>:<span style={{color:'#f59e0b',fontSize:13}}>⚠ Tạo sổ văn bằng trước</span>}/>
      <Table headers={['Số QĐ','Ngày ban hành','Trích yếu','Sổ văn bằng','Số VB','Lượt tra cứu','Thao tác']}>
        {decisions.length===0?<Empty cols={7} msg="Chưa có quyết định nào"/>:
        [...decisions].sort((a,b)=>b.createdAt.localeCompare(a.createdAt)).map(x=>{
          const book=books.find(b=>b.id===x.diplomaBookId);
          const cnt=records.filter(r=>r.decisionId===x.id).length;
          return (
            <tr key={x.id} style={{borderBottom:'1px solid #131c33'}}>
              <Td><Tag gold>{x.decisionNumber}</Tag></Td>
              <Td>{fmt(x.issueDate)}</Td>
              <Td bold>{x.summary}</Td>
              <Td>{book?`${book.name} (${book.year})`:'—'}</Td>
              <Td>{cnt}</Td>
              <Td><span style={{color:'#6366f1',fontWeight:700,fontSize:15}}>{x.lookupCount||0}</span></Td>
              <Td><div style={{display:'flex',gap:6}}><Btn onClick={()=>open(x)} variant="ghost" small>Sửa</Btn><Btn onClick={()=>del(x)} variant="danger" small>Xóa</Btn></div></Td>
            </tr>
          );
        })}
      </Table>
      {show&&<Modal title={ed?'Chỉnh sửa quyết định':'Thêm quyết định tốt nghiệp'} onClose={()=>setShow(false)}>
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'0 16px'}}>
          <FG label="Số quyết định *"><input value={form.decisionNumber} onChange={e=>f({decisionNumber:e.target.value})} placeholder="VD: 123/QĐ-ĐHXYZ" style={S.input}/></FG>
          <FG label="Ngày ban hành *"><input type="date" value={form.issueDate} onChange={e=>f({issueDate:e.target.value})} style={S.input}/></FG>
        </div>
        <FG label="Trích yếu *"><input value={form.summary} onChange={e=>f({summary:e.target.value})} placeholder="Nội dung trích yếu..." style={S.input}/></FG>
        <FG label="Thuộc sổ văn bằng *"><select value={form.diplomaBookId} onChange={e=>f({diplomaBookId:e.target.value})} style={S.input}><option value="">-- Chọn sổ --</option>{books.map(b=><option key={b.id} value={b.id}>{b.name} ({b.year})</option>)}</select></FG>
        <div style={{display:'flex',gap:10,justifyContent:'flex-end'}}>
          <Btn onClick={()=>setShow(false)} variant="ghost">Hủy</Btn><Btn onClick={save}>Lưu</Btn>
        </div>
      </Modal>}
    </div>
  );
};

// ──────────────────────────────────────────────────────────────────────────────
// CUSTOM FIELDS
// ──────────────────────────────────────────────────────────────────────────────
const FieldsPage = () => {
  const d=useD(); const { customFields:fields } = useApp();
  const [show,setShow]=useState(false); const [ed,setEd]=useState(null);
  const [form,setForm]=useState({name:'',type:'String',required:false});
  const f=v=>setForm(p=>({...p,...v}));

  const open=(x=null)=>{ setEd(x); setForm(x?{name:x.name,type:x.type,required:x.required}:{name:'',type:'String',required:false}); setShow(true); };

  const save=()=>{
    if(!form.name.trim()){ d(A.notify({message:'Nhập tên trường',type:'error'})); return; }
    if(!ed&&fields.some(f=>f.name===form.name.trim())){ d(A.notify({message:'Tên trường đã tồn tại',type:'error'})); return; }
    if(ed){ d(A.updField({...ed,...form})); d(A.notify({message:'Đã cập nhật trường',type:'success'})); }
    else { d(A.addField({id:genId(),...form})); d(A.notify({message:'Thêm trường thành công',type:'success'})); }
    setShow(false);
  };

  return (
    <div>
      <Header title="Cấu Hình Biểu Mẫu Phụ Lục" sub="Quản lý các trường thông tin tùy chỉnh sẽ được ghi nhận trong văn bằng" action={<Btn onClick={()=>open()}>+ Thêm trường</Btn>}/>
      <div style={{marginBottom:16,padding:'12px 16px',background:'rgba(218,165,32,0.08)',borderRadius:8,border:'1px solid rgba(218,165,32,0.2)',color:'#8892b0',fontSize:13}}>
        <strong style={{color:'#daa520'}}>5 trường mặc định (bắt buộc, không thể xóa): </strong>
        Số vào sổ · Số hiệu văn bằng · Mã sinh viên · Họ và tên · Ngày sinh
      </div>
      <Table headers={['Tên trường','Kiểu dữ liệu','Bắt buộc','Thao tác']}>
        {fields.length===0?<Empty cols={4} msg="Chưa có trường tùy chỉnh"/>:
        fields.map(x=>(
          <tr key={x.id} style={{borderBottom:'1px solid #131c33'}}>
            <Td bold>{x.name}</Td>
            <Td><span style={{background:typeColor(x.type)+'22',color:typeColor(x.type),padding:'3px 12px',borderRadius:12,fontSize:12,fontWeight:700}}>{x.type}</span></Td>
            <Td>{x.required?<span style={{color:'#f87171'}}>✓ Có</span>:<span style={{color:'#374151'}}>Không</span>}</Td>
            <Td><div style={{display:'flex',gap:6}}><Btn onClick={()=>open(x)} variant="ghost" small>Sửa</Btn><Btn onClick={()=>{d(A.delField(x.id));d(A.notify({message:'Đã xóa trường',type:'info'}));}} variant="danger" small>Xóa</Btn></div></Td>
          </tr>
        ))}
      </Table>
      {show&&<Modal title={ed?'Chỉnh sửa trường':'Thêm trường thông tin mới'} onClose={()=>setShow(false)}>
        <FG label="Tên trường *"><input value={form.name} onChange={e=>f({name:e.target.value})} placeholder="VD: Dân tộc, Điểm TB, Ngày nhập học..." style={S.input}/></FG>
        <FG label="Kiểu dữ liệu">
          <select value={form.type} onChange={e=>f({type:e.target.value})} style={S.input}>
            <option value="String">String — Văn bản (tên, mô tả...)</option>
            <option value="Number">Number — Số (điểm, năm...)</option>
            <option value="Date">Date — Ngày tháng</option>
          </select>
        </FG>
        <FG label="Tùy chọn">
          <label style={{display:'flex',alignItems:'center',gap:10,cursor:'pointer',color:'#dde3f0',fontSize:14}}>
            <input type="checkbox" checked={form.required} onChange={e=>f({required:e.target.checked})} style={{width:16,height:16,accentColor:'#daa520'}}/>
            Trường bắt buộc phải nhập
          </label>
        </FG>
        <div style={{display:'flex',gap:10,justifyContent:'flex-end'}}>
          <Btn onClick={()=>setShow(false)} variant="ghost">Hủy</Btn><Btn onClick={save}>Lưu</Btn>
        </div>
      </Modal>}
    </div>
  );
};

// ──────────────────────────────────────────────────────────────────────────────
// DIPLOMA DETAIL MODAL
// ──────────────────────────────────────────────────────────────────────────────
const DetailModal = ({ record, onClose }) => {
  const { decisions, diplomaBooks:books, customFields } = useApp();
  const dec=decisions.find(d=>d.id===record.decisionId);
  const book=dec?books.find(b=>b.id===dec.diplomaBookId):null;
  const Row=({label,value})=>(
    <div style={{display:'flex',borderBottom:'1px solid #131c33',padding:'10px 0'}}>
      <span style={{width:190,color:'#4b5a80',fontSize:13,flexShrink:0}}>{label}</span>
      <span style={{color:'#dde3f0',fontWeight:500}}>{value||'—'}</span>
    </div>
  );
  return (
    <Modal title="Chi tiết văn bằng tốt nghiệp" onClose={onClose} wide>
      <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:16}}>
        <div style={{background:'#0a0e1a',borderRadius:10,padding:18,border:'1px solid #1f2d50'}}>
          <p style={{color:'#daa520',fontWeight:700,margin:'0 0 12px',fontSize:12,textTransform:'uppercase',letterSpacing:'0.1em'}}>📋 Thông tin cơ bản</p>
          <Row label="Số vào sổ" value={String(record.bookIndex)}/>
          <Row label="Số hiệu văn bằng" value={record.diplomaNumber}/>
          <Row label="Mã sinh viên" value={record.studentId}/>
          <Row label="Họ và tên" value={record.fullName}/>
          <Row label="Ngày sinh" value={fmt(record.birthDate)}/>
        </div>
        <div style={{background:'#0a0e1a',borderRadius:10,padding:18,border:'1px solid #1f2d50'}}>
          <p style={{color:'#a78bfa',fontWeight:700,margin:'0 0 12px',fontSize:12,textTransform:'uppercase',letterSpacing:'0.1em'}}>📌 Quyết định tốt nghiệp</p>
          {dec?<>
            <Row label="Số quyết định" value={dec.decisionNumber}/>
            <Row label="Ngày ban hành" value={fmt(dec.issueDate)}/>
            <Row label="Trích yếu" value={dec.summary}/>
            <Row label="Sổ văn bằng" value={book?`${book.name} (${book.year})`:'—'}/>
          </>:<p style={{color:'#4b5a80'}}>Không tìm thấy quyết định</p>}
        </div>
      </div>
      {customFields.length>0&&(
        <div style={{background:'#0a0e1a',borderRadius:10,padding:18,border:'1px solid #1f2d50',marginTop:16}}>
          <p style={{color:'#60a5fa',fontWeight:700,margin:'0 0 12px',fontSize:12,textTransform:'uppercase',letterSpacing:'0.1em'}}>📎 Thông tin phụ lục</p>
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'0 32px'}}>
            {customFields.map(cf=>{
              const val=record.customFields?.[cf.id];
              return <Row key={cf.id} label={cf.name} value={cf.type==='Date'?fmt(String(val||'')):String(val||'')}/>;
            })}
          </div>
        </div>
      )}
    </Modal>
  );
};

// ──────────────────────────────────────────────────────────────────────────────
// DIPLOMA RECORDS
// ──────────────────────────────────────────────────────────────────────────────
const RecordsPage = () => {
  const d=useD();
  const { diplomaRecords:records, decisions, customFields } = useApp();
  const [show,setShow]=useState(false); const [ed,setEd]=useState(null); const [view,setView]=useState(null);
  const [filter,setFilter]=useState('');
  const initCF=()=>{ const o={}; customFields.forEach(f=>o[f.id]=''); return o; };
  const [form,setForm]=useState({diplomaNumber:'',studentId:'',fullName:'',birthDate:'',decisionId:'',cf:{}});
  const f=v=>setForm(p=>({...p,...v}));

  const open=(r=null)=>{
    setEd(r);
    if(r) setForm({diplomaNumber:r.diplomaNumber,studentId:r.studentId,fullName:r.fullName,birthDate:r.birthDate,decisionId:r.decisionId,cf:{...r.customFields}});
    else setForm({diplomaNumber:'',studentId:'',fullName:'',birthDate:'',decisionId:decisions[0]?.id||'',cf:initCF()});
    setShow(true);
  };

  const save=()=>{
    if(!form.diplomaNumber.trim()||!form.studentId.trim()||!form.fullName.trim()||!form.birthDate||!form.decisionId){ d(A.notify({message:'Điền đầy đủ 5 trường mặc định',type:'error'})); return; }
    for(const cf of customFields.filter(x=>x.required)){ if(!form.cf[cf.id]){ d(A.notify({message:`Trường "${cf.name}" là bắt buộc`,type:'error'})); return; } }
    if(ed){ d(A.updRecord({...ed,diplomaNumber:form.diplomaNumber,studentId:form.studentId,fullName:form.fullName,birthDate:form.birthDate,decisionId:form.decisionId,customFields:form.cf})); d(A.notify({message:'Cập nhật văn bằng thành công',type:'success'})); }
    else { d(A.addRecord({id:genId(),createdAt:today(),diplomaNumber:form.diplomaNumber,studentId:form.studentId,fullName:form.fullName,birthDate:form.birthDate,decisionId:form.decisionId,customFields:form.cf,bookIndex:0})); d(A.notify({message:'Thêm văn bằng thành công',type:'success'})); }
    setShow(false);
  };

  const filtered=records.filter(r=>!filter||r.decisionId===filter);
  const getDec=id=>decisions.find(x=>x.id===id);

  return (
    <div>
      <Header title="Thông Tin Văn Bằng" sub="Danh sách tất cả văn bằng tốt nghiệp trong hệ thống" action={decisions.length>0?<Btn onClick={()=>open()}>+ Thêm văn bằng</Btn>:<span style={{color:'#f59e0b',fontSize:13}}>⚠ Tạo quyết định tốt nghiệp trước</span>}/>
      <div style={{marginBottom:16}}>
        <select value={filter} onChange={e=>setFilter(e.target.value)} style={{...S.input,width:340,display:'inline-block'}}>
          <option value="">— Lọc theo quyết định tốt nghiệp —</option>
          {decisions.map(x=><option key={x.id} value={x.id}>{x.decisionNumber} · {x.summary}</option>)}
        </select>
      </div>
      <Table headers={['Số vào sổ','Số hiệu VB','MSV','Họ và tên','Ngày sinh','Quyết định','Thao tác']}>
        {filtered.length===0?<Empty cols={7} msg="Không có văn bằng nào"/>:
        filtered.map(r=>{
          const dec=getDec(r.decisionId);
          return (
            <tr key={r.id} style={{borderBottom:'1px solid #131c33'}}>
              <Td><Tag gold>{r.bookIndex}</Tag></Td>
              <Td bold>{r.diplomaNumber}</Td>
              <Td>{r.studentId}</Td>
              <Td bold>{r.fullName}</Td>
              <Td>{fmt(r.birthDate)}</Td>
              <Td>{dec?<Tag purple>{dec.decisionNumber}</Tag>:'—'}</Td>
              <Td><div style={{display:'flex',gap:6}}><Btn onClick={()=>setView(r)} variant="info" small>Xem</Btn><Btn onClick={()=>open(r)} variant="ghost" small>Sửa</Btn><Btn onClick={()=>{d(A.delRecord(r.id));d(A.notify({message:'Đã xóa văn bằng',type:'info'}));}} variant="danger" small>Xóa</Btn></div></Td>
            </tr>
          );
        })}
      </Table>

      {show&&<Modal title={ed?'Chỉnh sửa thông tin văn bằng':'Thêm thông tin văn bằng mới'} onClose={()=>setShow(false)} wide>
        <div style={{background:'rgba(218,165,32,0.07)',border:'1px solid rgba(218,165,32,0.2)',borderRadius:8,padding:'10px 14px',marginBottom:18,fontSize:13,color:'#8892b0'}}>
          {ed?<>Số vào sổ: <strong style={{color:'#daa520'}}>{ed.bookIndex}</strong> — Tự động, không thể chỉnh sửa</>:<>Số vào sổ sẽ được <strong style={{color:'#daa520'}}>tự động tăng</strong> khi thêm văn bằng mới</>}
        </div>
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'0 18px'}}>
          <FG label="Số hiệu văn bằng *"><input value={form.diplomaNumber} onChange={e=>f({diplomaNumber:e.target.value})} style={S.input}/></FG>
          <FG label="Mã sinh viên *"><input value={form.studentId} onChange={e=>f({studentId:e.target.value})} style={S.input}/></FG>
          <FG label="Họ và tên *"><input value={form.fullName} onChange={e=>f({fullName:e.target.value})} style={S.input}/></FG>
          <FG label="Ngày sinh *"><input type="date" value={form.birthDate} onChange={e=>f({birthDate:e.target.value})} style={S.input}/></FG>
          <div style={{gridColumn:'1/-1'}}><FG label="Quyết định tốt nghiệp *"><select value={form.decisionId} onChange={e=>f({decisionId:e.target.value})} style={S.input} disabled={!!ed}><option value="">-- Chọn quyết định --</option>{decisions.map(x=><option key={x.id} value={x.id}>{x.decisionNumber} · {x.summary}</option>)}</select></FG></div>
        </div>
        {customFields.length>0&&<>
          <div style={{borderTop:'1px solid #1f2d50',paddingTop:18,marginTop:4}}>
            <p style={{color:'#60a5fa',fontWeight:700,margin:'0 0 14px',fontSize:12,textTransform:'uppercase',letterSpacing:'0.08em'}}>📎 Thông tin phụ lục biểu mẫu</p>
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'0 18px'}}>
              {customFields.map(cf=>(
                <FG key={cf.id} label={`${cf.name}${cf.required?' *':''} · ${cf.type}`}>
                  {cf.type==='String'&&<input value={form.cf[cf.id]||''} onChange={e=>f({cf:{...form.cf,[cf.id]:e.target.value}})} style={S.input}/>}
                  {cf.type==='Number'&&<input type="number" value={form.cf[cf.id]||''} onChange={e=>f({cf:{...form.cf,[cf.id]:e.target.value}})} style={S.input}/>}
                  {cf.type==='Date'&&<input type="date" value={form.cf[cf.id]||''} onChange={e=>f({cf:{...form.cf,[cf.id]:e.target.value}})} style={S.input}/>}
                </FG>
              ))}
            </div>
          </div>
        </>}
        <div style={{display:'flex',gap:10,justifyContent:'flex-end',marginTop:12}}>
          <Btn onClick={()=>setShow(false)} variant="ghost">Hủy</Btn><Btn onClick={save}>💾 Lưu văn bằng</Btn>
        </div>
      </Modal>}
      {view&&<DetailModal record={view} onClose={()=>setView(null)}/>}
    </div>
  );
};

// ──────────────────────────────────────────────────────────────────────────────
// LOOKUP PAGE
// ──────────────────────────────────────────────────────────────────────────────
const LookupPage = () => {
  const d=useD();
  const { diplomaRecords:records, decisions } = useApp();
  const [params,setParams]=useState({diplomaNumber:'',bookIndex:'',studentId:'',fullName:'',birthDate:''});
  const [results,setResults]=useState(null); const [view,setView]=useState(null);
  const p=v=>setParams(x=>({...x,...v}));
  const filled=Object.values(params).filter(v=>v.trim()).length;

  const search=()=>{
    if(filled<2){ d(A.notify({message:'Nhập ít nhất 2 tham số để tra cứu',type:'error'})); return; }
    const found=records.filter(r=>{
      const checks=[];
      if(params.diplomaNumber.trim()) checks.push(r.diplomaNumber.toLowerCase().includes(params.diplomaNumber.toLowerCase()));
      if(params.bookIndex.trim()) checks.push(String(r.bookIndex)===params.bookIndex.trim());
      if(params.studentId.trim()) checks.push(r.studentId.toLowerCase().includes(params.studentId.toLowerCase()));
      if(params.fullName.trim()) checks.push(r.fullName.toLowerCase().includes(params.fullName.toLowerCase()));
      if(params.birthDate.trim()) checks.push(r.birthDate===params.birthDate.trim());
      return checks.length>0&&checks.every(Boolean);
    });
    setResults(found);
    const ids=[...new Set(found.map(r=>r.decisionId))];
    ids.forEach(id=>d(A.incLookup(id)));
    d(A.notify({message:`Tìm thấy ${found.length} kết quả`,type:found.length>0?'success':'info'}));
  };

  return (
    <div>
      <Header title="Tra Cứu Văn Bằng" sub="Tìm kiếm và xác minh thông tin văn bằng tốt nghiệp"/>
      <div style={{background:'#111827',border:'1px solid #1f2d50',borderRadius:14,padding:26,marginBottom:26}}>
        <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:20}}>
          <p style={{margin:0,color:'#8892b0',fontSize:14}}>
            <span style={{color:'#fbbf24'}}>⚠</span> Yêu cầu nhập ít nhất <strong style={{color:'#daa520'}}>2 tham số</strong> để thực hiện tra cứu
          </p>
          <div style={{display:'flex',gap:8,alignItems:'center'}}>
            {[0,1,2,3,4].map(i=><div key={i} style={{width:10,height:10,borderRadius:'50%',background:i<filled?'#daa520':'#1f2d50',transition:'background 0.2s'}}/>)}
            <span style={{color:filled>=2?'#daa520':'#4b5a80',fontSize:13,fontWeight:700,marginLeft:4}}>{filled}/5</span>
          </div>
        </div>
        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(200px,1fr))',gap:14,marginBottom:20}}>
          {[['diplomaNumber','Số hiệu văn bằng'],['bookIndex','Số vào sổ'],['studentId','Mã sinh viên'],['fullName','Họ và tên']].map(([k,l])=>(
            <div key={k}>
              <label style={S.label}>{l}</label>
              <input value={params[k]} onChange={e=>p({[k]:e.target.value})} placeholder={`Nhập ${l.toLowerCase()}`} style={S.input} onKeyDown={e=>e.key==='Enter'&&search()}/>
            </div>
          ))}
          <div>
            <label style={S.label}>Ngày sinh</label>
            <input type="date" value={params.birthDate} onChange={e=>p({birthDate:e.target.value})} style={S.input}/>
          </div>
        </div>
        <div style={{display:'flex',gap:10}}>
          <Btn onClick={search} disabled={filled<2}>🔍 Tra cứu ngay</Btn>
          <Btn onClick={()=>{setParams({diplomaNumber:'',bookIndex:'',studentId:'',fullName:'',birthDate:''});setResults(null);}} variant="ghost">✕ Xóa bộ lọc</Btn>
        </div>
      </div>

      {results!==null&&(
        <div>
          <div style={{display:'flex',alignItems:'center',gap:12,marginBottom:14}}>
            <h3 style={{margin:0,color:'#dde3f0',fontSize:15}}>Kết quả tra cứu</h3>
            <Tag gold>{results.length} văn bằng</Tag>
          </div>
          <Table headers={['Số vào sổ','Số hiệu VB','MSV','Họ và tên','Ngày sinh','Quyết định','Chi tiết']}>
            {results.length===0?<Empty cols={7} msg="Không tìm thấy văn bằng phù hợp với tham số đã nhập"/>:
            results.map(r=>{
              const dec=decisions.find(x=>x.id===r.decisionId);
              return (
                <tr key={r.id} style={{borderBottom:'1px solid #131c33'}}>
                  <Td><Tag gold>{r.bookIndex}</Tag></Td>
                  <Td bold>{r.diplomaNumber}</Td>
                  <Td>{r.studentId}</Td>
                  <Td bold>{r.fullName}</Td>
                  <Td>{fmt(r.birthDate)}</Td>
                  <Td>{dec?<Tag purple>{dec.decisionNumber}</Tag>:'—'}</Td>
                  <Td><Btn onClick={()=>setView(r)} variant="info" small>Xem chi tiết</Btn></Td>
                </tr>
              );
            })}
          </Table>
        </div>
      )}
      {view&&<DetailModal record={view} onClose={()=>setView(null)}/>}
    </div>
  );
};

// ──────────────────────────────────────────────────────────────────────────────
// STATS BAR
// ──────────────────────────────────────────────────────────────────────────────
const Stats = () => {
  const { diplomaBooks:books, decisions, diplomaRecords:records } = useApp();
  const totalLookups=decisions.reduce((s,d)=>s+(d.lookupCount||0),0);
  const items=[
    {label:'Sổ văn bằng',value:books.length,icon:'📚',color:'#daa520'},
    {label:'Quyết định TN',value:decisions.length,icon:'📋',color:'#a78bfa'},
    {label:'Văn bằng',value:records.length,icon:'🎓',color:'#60a5fa'},
    {label:'Tổng tra cứu',value:totalLookups,icon:'🔍',color:'#34d399'},
  ];
  return (
    <div style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:14,marginBottom:30}}>
      {items.map(x=>(
        <div key={x.label} style={{background:'#111827',border:`1px solid ${x.color}22`,borderRadius:12,padding:'16px 20px',display:'flex',alignItems:'center',gap:14,transition:'border-color 0.2s'}}>
          <span style={{fontSize:28}}>{x.icon}</span>
          <div>
            <p style={{margin:0,fontSize:26,fontWeight:700,color:x.color,fontFamily:"'Cormorant Garamond',serif",lineHeight:1}}>{x.value}</p>
            <p style={{margin:'4px 0 0',fontSize:11,color:'#4b5a80',textTransform:'uppercase',letterSpacing:'0.08em'}}>{x.label}</p>
          </div>
        </div>
      ))}
    </div>
  );
};

// ──────────────────────────────────────────────────────────────────────────────
// LOOKUP STATS (shown on decisions page)
// ──────────────────────────────────────────────────────────────────────────────

// ──────────────────────────────────────────────────────────────────────────────
// MAIN APP
// ──────────────────────────────────────────────────────────────────────────────
const TABS = [
  {id:'lookup',label:'Tra Cứu',icon:'🔍'},
  {id:'records',label:'Văn Bằng',icon:'🎓'},
  {id:'decisions',label:'Quyết Định',icon:'📋'},
  {id:'books',label:'Sổ VB',icon:'📚'},
  {id:'fields',label:'Biểu Mẫu',icon:'⚙️'},
];

const AppInner = () => {
  const d=useD(); const { activeTab } = useApp();
  return (
    <div style={{minHeight:'100vh',background:'#080c18',fontFamily:"'IBM Plex Sans','Segoe UI',sans-serif"}}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600;700&family=IBM+Plex+Sans:wght@400;500;600;700&display=swap');
        * { box-sizing: border-box; }
        input, select { font-family: 'IBM Plex Sans', sans-serif !important; }
        input:focus, select:focus { border-color: #daa520 !important; box-shadow: 0 0 0 2px rgba(218,165,32,0.15) !important; }
        tr:hover td { background: rgba(218,165,32,0.03); transition: background 0.15s; }
        ::-webkit-scrollbar { width: 6px; height: 6px; }
        ::-webkit-scrollbar-track { background: #0d1526; }
        ::-webkit-scrollbar-thumb { background: #2a3150; border-radius: 3px; }
      `}</style>
      {/* Header */}
      <header style={{background:'#0d1526',borderBottom:'1px solid #1a2848',padding:'0 28px',position:'sticky',top:0,zIndex:200}}>
        <div style={{maxWidth:1280,margin:'0 auto',display:'flex',alignItems:'center',justifyContent:'space-between',height:64}}>
          <div style={{display:'flex',alignItems:'center',gap:14}}>
            <div style={{width:40,height:40,background:'linear-gradient(135deg,#c9a84c,#6b4f10)',borderRadius:10,display:'flex',alignItems:'center',justifyContent:'center',fontSize:20,boxShadow:'0 2px 10px rgba(201,168,76,0.3)'}}>🎓</div>
            <div>
              <h1 style={{margin:0,fontSize:18,fontWeight:600,color:'#e8d5a3',fontFamily:"'Cormorant Garamond',serif",letterSpacing:'0.02em'}}>Sổ Văn Bằng Điện Tử</h1>
              <p style={{margin:0,fontSize:10,color:'#2a3a5c',letterSpacing:'0.12em',textTransform:'uppercase'}}>Diploma Management System</p>
            </div>
          </div>
          <nav style={{display:'flex',gap:3}}>
            {TABS.map(t=>(
              <button key={t.id} onClick={()=>d(A.setActiveTab(t.id))} style={{background:activeTab===t.id?'rgba(218,165,32,0.12)':'none',border:activeTab===t.id?'1px solid rgba(218,165,32,0.3)':'1px solid transparent',borderRadius:8,padding:'7px 16px',color:activeTab===t.id?'#daa520':'#4b5a80',cursor:'pointer',fontSize:13,fontWeight:600,display:'flex',alignItems:'center',gap:6,transition:'all 0.15s',fontFamily:'inherit'}}>
                <span>{t.icon}</span>{t.label}
              </button>
            ))}
          </nav>
        </div>
      </header>
      {/* Main */}
      <main style={{maxWidth:1280,margin:'0 auto',padding:'30px 28px'}}>
        <Stats/>
        {activeTab==='lookup'&&<LookupPage/>}
        {activeTab==='records'&&<RecordsPage/>}
        {activeTab==='decisions'&&<DecisionsPage/>}
        {activeTab==='books'&&<BooksPage/>}
        {activeTab==='fields'&&<FieldsPage/>}
      </main>
      <Notify/>
    </div>
  );
};

export default function App() {
  return <Provider store={store}><AppInner/></Provider>;
}
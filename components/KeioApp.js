'use client'
import { useState, useEffect, useRef } from "react";

/* ═══════════════════════════════════════════════════════════
   慶應 合格家庭教師システム v5（安定版・クラッシュ修正）
   志望: 慶應(文/法/商) + 青学/立教/法政
   ═══════════════════════════════════════════════════════════ */

// localStorage 永続化（スマホ1台で完結）
function usePersist(key, init) {
  const [val, setVal] = useState(typeof init === "function" ? init() : init);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    try {
      const s = typeof window !== "undefined" ? window.localStorage.getItem(key) : null;
      if (s != null) setVal(JSON.parse(s));
    } catch {}
    setLoaded(true);
  }, [key]);
  useEffect(() => {
    if (!loaded) return;
    try { window.localStorage.setItem(key, JSON.stringify(val)); } catch {}
  }, [val, loaded, key]);
  return [val, setVal];
}

const today = () => new Date().toISOString().split("T")[0];
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x.toISOString().split("T")[0]; };
const diffDays = (a, b) => Math.round((new Date(b) - new Date(a)) / 86400000);
const pct = (a, b) => b === 0 ? 0 : Math.round((a / b) * 100);
const curMonth = () => new Date().getMonth() + 1;

const getPhase = (m) => {
  if (m >= 6 && m <= 8) return { id:0, name:"定着フェーズ", color:"#3b82f6", desc:"持ってる参考書を2周目で完璧に。穴を埋める。" };
  if (m >= 9 && m <= 10) return { id:1, name:"演習フェーズ", color:"#8b5cf6", desc:"知識を使える状態に。論述・長文2周目・一橋英語。" };
  if (m >= 11 && m <= 12) return { id:2, name:"過去問フェーズ", color:"#ef4444", desc:"合格最低点を超えた回数を数えろ。" };
  return { id:3, name:"仕上げフェーズ", color:"#dc2626", desc:"新しいことはやるな。やってきたことを信じろ。" };
};

const BOOKS = {
  english: { name:"英語", icon:"📖", color:"#2563eb", items:[
    { id:"e_sys", name:"システム英単語", phase:[0,1,2,3], rounds:5, cat:"単語", own:true, how:"★P3を9割、P4を9割まで(現状3=7割,4=5割)。毎日100語＋翌日復習。日本語⇄英語を即答できるまで。", status:"P1-2完璧/P3=7割/P4=5割" },
    { id:"e_jukko", name:"英文熟考(上)", phase:[0], rounds:3, cat:"解釈", own:true, how:"★最重要。前回15時間ぶっ続け=短期記憶。今度は1日5題、SVOC振り→和訳→翌日に前日分を音読復習。長期記憶化。", status:"1周(短期記憶の疑い)" },
    { id:"e_jukko2", name:"英文熟考(下)", phase:[1], rounds:2, cat:"解釈", own:false, how:"上が定着したら。慶應の難構文に対応。", status:"未着手" },
    { id:"e_vintage", name:"Vintage(文法)", phase:[0], rounds:2, cat:"文法", own:true, how:"★文法忘れの回収。間違える所だけ高速で1周→思い出す。優先度中。", status:"熟語部分のみ" },
    { id:"e_jukugo", name:"解体英熟語 or 速読英熟語", phase:[0,1], rounds:3, cat:"熟語", own:true, how:"★後悔の回収。1冊に決めて完璧に。夏で1周、秋に2周目。", status:"放置(要回収)" },
    { id:"e_kan1", name:"関 英語長文1(標準)", phase:[0], rounds:2, cat:"長文", own:true, how:"楽勝だったやつ。2周目は音読＋速読で。", status:"1周(楽勝)" },
    { id:"e_kan2", name:"関 英語長文2(中堅)", phase:[0], rounds:2, cat:"長文", own:true, how:"これも余裕。音読で仕上げ。", status:"1周(楽勝)" },
    { id:"e_kan3", name:"関 英語長文3(難関)", phase:[0,1], rounds:2, cat:"長文", own:true, how:"★つまずいたやつ。今は解釈力上がってるはず。2周目で。1題20分→精読→音読3回。", status:"1周(つまずき)" },
    { id:"e_nankan", name:"難関大英語長文(登木)", phase:[1], rounds:2, cat:"長文", own:true, how:"立命館演習につながったやつ。2周目で。", status:"一部" },
    { id:"e_pore", name:"ポレポレ", phase:[1], rounds:2, cat:"解釈", own:true, how:"直前1.5周したやつ。秋にしっかり1周して定着。", status:"1.5周(駆け込み)" },
    { id:"e_ritsu", name:"立命館 英語過去問", phase:[1], rounds:1, cat:"演習", own:false, how:"★お前が爆伸びしたやつ。秋の演習で継続。", status:"伸びた実績" },
    { id:"e_hitotsu", name:"一橋大 英語過去問", phase:[1,2], rounds:1, cat:"🔥上位", own:false, how:"★レベル上げ。社会科学系で慶應が楽に。週1。", status:"未着手" },
    { id:"e_keiobun", name:"慶應文 英語過去問", phase:[2,3], rounds:3, cat:"過去問", own:true, how:"★辞書可・超長文。1周:無制限→2周:時間内→3周:合格点確認。", status:"未着手" },
    { id:"e_keioho", name:"慶應法 英語過去問", phase:[2,3], rounds:2, cat:"過去問", own:false, how:"語彙・会話・長文が重い。", status:"未着手" },
    { id:"e_keiosho", name:"慶應商 英語過去問", phase:[2,3], rounds:2, cat:"過去問", own:true, how:"前回3割→1回だけ合格点。処理速度勝負。", status:"前回3割→1回合格点" },
  ]},
  history: { name:"日本史", icon:"🏯", color:"#dc2626", items:[
    { id:"h_kaneko", name:"金子の通史", phase:[0], rounds:3, cat:"通史", own:true, how:"★2周目は読むだけじゃなく章ごとに一問一答で答える。再認→再生に切り替え。前回パニックの根本対策。", status:"1周済み" },
    { id:"h_yougo", name:"日本史用語集", phase:[0,1,2,3], rounds:1, cat:"辞書", own:true, how:"★前回8割→本番で吹っ飛んだ。覚える主役をやめて『引く辞書』に。主役は一問一答へ。", status:"8割(再生できず)" },
    { id:"h_ichimon", name:"日本史一問一答(東進)", phase:[0,1,2,3], rounds:5, cat:"暗記→再生", own:false, how:"★最重要の追加。毎日通学で。★3→★2→★1。『何も見ず答える』訓練。", status:"要購入" },
    { id:"h_100dai", name:"実力をつける日本史100題", phase:[1], rounds:2, cat:"演習", own:false, how:"通史2周後。1日1〜2題→間違いを通史で確認。", status:"要購入" },
    { id:"h_ronjutsu", name:"考える日本史論述", phase:[1,2], rounds:3, cat:"論述", own:false, how:"★慶應文の100字論述直結。30分で書く→模範比較→因果・背景・影響。", status:"要購入" },
    { id:"h_shiryo", name:"日本史史料問題集", phase:[1,2], rounds:2, cat:"史料", own:false, how:"★慶應文必須。未見史料対策。", status:"要購入" },
    { id:"h_keiobun", name:"慶應文 日本史過去問", phase:[2,3], rounds:3, cat:"過去問", own:true, how:"論述＋史料。大問1〜3満点目標。", status:"未着手" },
  ]},
  essay: { name:"小論文", icon:"✍️", color:"#059669", items:[
    { id:"s_manabu", name:"小論文を学ぶ/トレーニング", phase:[1,2], rounds:2, cat:"小論文", own:false, how:"10月開始OK。課題文型。週1本→添削→書き直し。", status:"要購入" },
    { id:"s_keiobun", name:"慶應文 小論文過去問", phase:[2,3], rounds:2, cat:"過去問", own:true, how:"90分。読解→要約→論述。第三者添削。", status:"未着手" },
  ]}
};
// 予測変換用：有名参考書の候補DB（検索して即追加できる）
const BOOK_SUGGESTIONS = {
  english: [
    { name:"ターゲット1900", cat:"単語", rounds:5 },
    { name:"鉄壁", cat:"単語", rounds:4 },
    { name:"速読英単語 必修編", cat:"単語", rounds:4 },
    { name:"速読英単語 上級編", cat:"単語", rounds:3 },
    { name:"単語王", cat:"単語", rounds:3 },
    { name:"パス単 準1級", cat:"単語", rounds:5 },
    { name:"Next Stage", cat:"文法", rounds:3 },
    { name:"スクランブル", cat:"文法", rounds:3 },
    { name:"英文法ポラリス", cat:"文法", rounds:3 },
    { name:"全解説頻出英文法・語法問題1000", cat:"文法", rounds:2 },
    { name:"基礎英文解釈の技術100", cat:"解釈", rounds:3 },
    { name:"英文解釈の技術100", cat:"解釈", rounds:3 },
    { name:"基本はここだ", cat:"解釈", rounds:3 },
    { name:"透視図", cat:"解釈", rounds:2 },
    { name:"やっておきたい英語長文500", cat:"長文", rounds:2 },
    { name:"やっておきたい英語長文700", cat:"長文", rounds:2 },
    { name:"やっておきたい英語長文1000", cat:"長文", rounds:2 },
    { name:"The Rules 英語長文3", cat:"長文", rounds:2 },
    { name:"The Rules 英語長文4", cat:"長文", rounds:2 },
    { name:"ポラリス英語長文3", cat:"長文", rounds:2 },
    { name:"リンガメタリカ", cat:"背景知識", rounds:2 },
    { name:"解体英熟語", cat:"熟語", rounds:3 },
    { name:"速読英熟語", cat:"熟語", rounds:3 },
    { name:"構文把握のプラチカ", cat:"和訳", rounds:2 },
    { name:"英文和訳演習", cat:"和訳", rounds:2 },
    { name:"竹岡の英作文", cat:"英作文", rounds:2 },
    { name:"東大 英語過去問", cat:"🔥上位", rounds:1 },
    { name:"早稲田 英語過去問", cat:"過去問", rounds:2 },
    { name:"青学 英語過去問", cat:"過去問", rounds:2 },
    { name:"立教 英語過去問", cat:"過去問", rounds:2 },
    { name:"法政 英語過去問", cat:"過去問", rounds:2 },
  ],
  history: [
    { name:"金谷の日本史 なぜと流れ", cat:"通史", rounds:3 },
    { name:"石川日本史B講義の実況中継", cat:"通史", rounds:3 },
    { name:"日本史B一問一答(東進)", cat:"暗記→再生", rounds:5 },
    { name:"日本史用語集", cat:"辞書", rounds:1 },
    { name:"実力をつける日本史100題", cat:"演習", rounds:3 },
    { name:"考える日本史論述", cat:"論述", rounds:3 },
    { name:"日本史史料問題集", cat:"史料", rounds:2 },
    { name:"日本史標準問題精講", cat:"演習", rounds:2 },
    { name:"スピードマスター日本史", cat:"通史", rounds:3 },
    { name:"早稲田 日本史過去問", cat:"🔥上位", rounds:1 },
    { name:"共通テスト 日本史過去問", cat:"過去問", rounds:2 },
  ],
  essay: [
    { name:"小論文を学ぶ", cat:"小論文", rounds:2 },
    { name:"小論文の完全ネタ本", cat:"小論文", rounds:1 },
    { name:"channel agora 小論文", cat:"小論文", rounds:2 },
    { name:"慶應 小論文過去問", cat:"過去問", rounds:2 },
  ],
};

const findBook = (id, customBooks=[]) => [...Object.values(BOOKS).flatMap(s => s.items), ...customBooks].find(b => b.id === id);
const REVIEW_IV = [1, 3, 7, 14, 30];

const SCHOOLS = [
  { id:"keio_bun", name:"慶應 文", tier:"本命", eiken:false, color:"#dc2626", note:"英語(辞書可・超長文)＋日本史(論述・史料)＋小論文" },
  { id:"keio_ho", name:"慶應 法", tier:"本命", eiken:false, color:"#dc2626", note:"英語(語彙・会話重い)＋日本史＋論述力" },
  { id:"keio_sho", name:"慶應 商", tier:"本命", eiken:false, color:"#dc2626", note:"英語(処理速度)＋日本史＋数学or論文" },
  { id:"rikkyo", name:"立教", tier:"併願", eiken:true, color:"#8b5cf6", note:"★英検が最重要。独自英語試験なし。外部スコア＋共テ/独自" },
  { id:"aoyama", name:"青学", tier:"併願", eiken:true, color:"#3b82f6", note:"学部により英検利用。換算で有利に" },
  { id:"hosei", name:"法政", tier:"併願", eiken:true, color:"#30a46c", note:"英検利用方式あり。英語免除/加点" },
];

const MISTAKE_CATS = {
  english:["単語","文法","構文","長文読解","和訳","熟語","時間配分","ケアレス"],
  history:["古代","中世","近世","近代","現代","文化史","史料","論述","用語ど忘れ"],
  essay:["要約","論理構成","具体例不足","字数","読解ミス"],
};

const moodColor = { angry:"#e5484d", stern:"#f76b15", warn:"#f5d90a", push:"#8e4ec6", calm:"#5b8af5", proud:"#30a46c" };
const SENSEI = {
  greet:(streak,overdue,phase,daysLeft)=>{
    if(overdue>5)return{m:`復習${overdue}件が溜まってる。前回の敗因は『1周止まり』だったよな。同じ道を歩くな。`,mood:"angry"};
    if(overdue>0)return{m:`復習${overdue}件残ってる。1周は『触れた』だけ、2周3周で『定着』だ。`,mood:"stern"};
    if(streak>=30)return{m:`${streak}日連続。受かる習慣だ。日本史も毎日触れてるか?英語偏重が前回の敗因だぞ。`,mood:"proud"};
    if(streak>=14)return{m:`${streak}日連続。いいぞ。${phase.name}、ここで定着させ切れ。`,mood:"calm"};
    if(streak>=3)return{m:`${streak}日連続。悪くない。だが用語集8割で本番吹っ飛んだのを忘れるな。`,mood:"push"};
    if(streak===0)return{m:"記録が途切れてる。仮面浪人に余裕はない。今日から立て直せ。",mood:"warn"};
    return{m:`残り${daysLeft}日。${phase.name}。${phase.desc}`,mood:"calm"};
  },
  motiv:(c)=>{
    if(c>=80)return"合格圏内。当日は『俺はやった』で平常心。";
    if(c>=60)return"いい線。合格最低点を安定超えするまで気を抜くな。";
    if(c>=40)return"まだ足りない。でも復習率を上げれば自信は積み上がる。";
    return"今は厳しい。でも8ヶ月ある。特に日本史を毎日やれば届く。";
  },
  commute:(phase)=>{
    const t={0:["シス単 P3を50語＋翌日復習","日本史 一問一答 ★3","英文熟考の前日分を音読"],1:["シス単 P4を50語","一問一答 ★2","解体英熟語 1ユニット","長文の音読"],2:["一問一答 ★1で総ざらい","間違いノート確認","論述キーワード暗記","過去問の復習"],3:["間違いノート最終チェック","一問一答の苦手だけ","深呼吸ルーティン練習"]};
    return t[phase.id]||t[0];
  }
};

const C={bg:"#07080c",card:"#0f1118",bdr:"#181c28",txt:"#dfe4ed",sub:"#6b7394",acc:"#5b8af5",red:"#e5484d",grn:"#30a46c",yel:"#f5d90a",pur:"#8e4ec6",org:"#f76b15"};
const inp={background:"#14171f",border:`1px solid ${C.bdr}`,borderRadius:6,padding:"7px 9px",color:C.txt,fontSize:12,width:"100%",boxSizing:"border-box",fontFamily:"inherit"};
const btn=(c=C.acc)=>({background:c,color:"#fff",border:"none",borderRadius:8,padding:"9px 0",fontSize:12,fontWeight:700,cursor:"pointer",width:"100%",fontFamily:"inherit"});
const btnSm=(c=C.acc)=>({background:"transparent",color:c,border:`1.5px solid ${c}`,borderRadius:6,padding:"5px 12px",fontSize:11,fontWeight:600,cursor:"pointer",fontFamily:"inherit"});
const tag=(c)=>({display:"inline-block",padding:"2px 7px",borderRadius:10,fontSize:9,fontWeight:700,background:`${c}18`,color:c});
const card={background:C.card,borderRadius:10,padding:12,marginBottom:8,border:`1px solid ${C.bdr}`};

function Timer({onClose}){
  const[mins,setMins]=useState(120),[running,setRunning]=useState(false),[left,setLeft]=useState(120*60);
  const ref=useRef(null);
  useEffect(()=>{if(running&&left>0){ref.current=setInterval(()=>setLeft(p=>p-1),1000)}else clearInterval(ref.current);return()=>clearInterval(ref.current)},[running,left]);
  useEffect(()=>{if(left<=0)setRunning(false)},[left]);
  const mm=Math.floor(left/60),ss=left%60,pl=left/(mins*60)*100;
  return(<div style={{position:"fixed",inset:0,background:"rgba(0,0,0,.85)",zIndex:300,display:"flex",alignItems:"center",justifyContent:"center",padding:20}}>
    <div style={{background:C.card,borderRadius:16,padding:24,width:280,textAlign:"center",border:`1px solid ${C.bdr}`}}>
      <div style={{fontSize:13,fontWeight:700,marginBottom:12}}>⏱️ 過去問タイマー</div>
      {!running&&left===mins*60&&<input type="number" value={mins} onChange={e=>{setMins(+e.target.value);setLeft(+e.target.value*60)}} style={{...inp,textAlign:"center",fontSize:18,marginBottom:12}}/>}
      <div style={{fontSize:48,fontWeight:900,color:pl<20?C.red:left<=0?C.grn:C.txt}}>{String(mm).padStart(2,"0")}:{String(ss).padStart(2,"0")}</div>
      {left<=0&&<div style={{fontSize:14,fontWeight:700,color:C.grn,marginTop:8}}>⏰ 終了！</div>}
      <div style={{height:4,background:C.bdr,borderRadius:2,margin:"12px 0",overflow:"hidden"}}><div style={{height:"100%",width:`${pl}%`,background:pl<20?C.red:C.acc,transition:"width 1s linear"}}/></div>
      <div style={{display:"flex",gap:8}}>{left>0&&<button onClick={()=>setRunning(!running)} style={btn(running?C.org:C.grn)}>{running?"停止":"開始"}</button>}<button onClick={()=>{setRunning(false);setLeft(mins*60)}} style={btn(C.sub)}>リセット</button></div>
      <button onClick={onClose} style={{...btnSm(C.sub),marginTop:10,width:"100%"}}>閉じる</button>
    </div>
  </div>);
}

function Ring({score,sz=90}){
  const r=sz/2-5,ci=2*Math.PI*r,off=ci-(score/100)*ci;
  const c=score>=80?C.grn:score>=60?C.yel:score>=40?C.org:C.red;
  return <svg width={sz} height={sz}><circle cx={sz/2} cy={sz/2} r={r} fill="none" stroke={C.bdr} strokeWidth="4"/><circle cx={sz/2} cy={sz/2} r={r} fill="none" stroke={c} strokeWidth="4" strokeDasharray={ci} strokeDashoffset={off} strokeLinecap="round" transform={`rotate(-90 ${sz/2} ${sz/2})`} style={{transition:"all .8s"}}/><text x={sz/2} y={sz/2-3} textAnchor="middle" fill={C.txt} fontSize="18" fontWeight="900">{score}%</text><text x={sz/2} y={sz/2+11} textAnchor="middle" fill={C.sub} fontSize="8">合格力</text></svg>;
}

// ════════ 入力を持つタブは全てトップレベルコンポーネント（クラッシュ/フォーカス喪失防止）════════

function StudyTab({ rounds, setRounds, logs, logStudy, customBooks, setCustomBooks }) {
  const[subj,setSubj]=useState("english");
  const[sel,setSel]=useState("");
  const[amt,setAmt]=useState("");
  const[sc,setSc]=useState(3);
  const[showAdd,setShowAdd]=useState(false);
  const[query,setQuery]=useState("");
  const handle=()=>{if(!sel||!amt)return;logStudy(sel,+amt,sc);setSel("");setAmt("");setSc(3)};
  const incRound=(id)=>setRounds(p=>({...p,[id]:(p[id]||1)+1}));

  // この科目の参考書（内蔵＋自分で追加）
  const subjBooks=[...BOOKS[subj].items, ...customBooks.filter(b=>b.subj===subj)];

  // 予測変換候補：内蔵候補DB＋手入力 から、まだ追加してないものを絞り込み
  const existingNames=new Set([...BOOKS[subj].items.map(b=>b.name), ...customBooks.filter(b=>b.subj===subj).map(b=>b.name)]);
  const suggestions=query.trim()===""? [] :
    (BOOK_SUGGESTIONS[subj]||[]).filter(s=>s.name.includes(query)&&!existingNames.has(s.name)).slice(0,8);
  const exactExists=[...existingNames].some(n=>n===query.trim());

  const addBook=(name,cat,rds)=>{
    const id="c_"+Date.now();
    setCustomBooks(p=>[...p,{id,name,subj,cat:cat||"その他",rounds:rds||2,phase:[0,1,2,3],own:true,how:"自分で追加した参考書。",status:"追加済み"}]);
    setSel(id); setQuery(""); setShowAdd(false);
  };

  return <div style={{padding:"12px 14px"}}>
    <h2 style={{fontSize:15,fontWeight:900,marginBottom:10}}>📝 学習記録</h2>
    <div style={{display:"flex",gap:5,marginBottom:10}}>{Object.entries(BOOKS).map(([k,v])=><button key={k} onClick={()=>{setSubj(k);setSel("");setShowAdd(false)}} style={{...btnSm(v.color),flex:1,background:subj===k?`${v.color}12`:"transparent",fontSize:10}}>{v.icon}{v.name}</button>)}</div>
    <div style={card}>
      <div style={{display:"flex",gap:5,marginBottom:6}}>
        <select value={sel} onChange={e=>setSel(e.target.value)} style={{...inp,flex:1}}>
          <option value="">参考書を選択</option>
          {subjBooks.map(b=><option key={b.id} value={b.id}>{b.own?"📗":"🛒"} [{b.cat}] {b.name}</option>)}
        </select>
        <button onClick={()=>setShowAdd(!showAdd)} style={{...btnSm(C.grn),padding:"0 12px",whiteSpace:"nowrap"}}>{showAdd?"×":"＋追加"}</button>
      </div>

      {/* 検索＋予測変換で追加 */}
      {showAdd&&<div style={{background:"#0a0c14",borderRadius:6,padding:8,marginBottom:8,border:`1px solid ${C.grn}30`}}>
        <div style={{fontSize:10,fontWeight:700,color:C.grn,marginBottom:5}}>🔍 参考書を検索して追加</div>
        <input value={query} onChange={e=>setQuery(e.target.value)} placeholder="参考書名を入力（例: ターゲット）" style={{...inp,marginBottom:5}} autoFocus/>
        {suggestions.map((s,i)=>(
          <div key={i} onClick={()=>addBook(s.name,s.cat,s.rounds)} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"7px 8px",borderRadius:5,cursor:"pointer",background:"#12151e",marginBottom:4}}>
            <span style={{fontSize:11}}>{s.name} <span style={{...tag(C.sub),marginLeft:4}}>{s.cat}</span></span>
            <span style={{fontSize:10,color:C.grn,fontWeight:700}}>＋追加</span>
          </div>
        ))}
        {/* 候補に無ければ手入力で追加 */}
        {query.trim()!==""&&!exactExists&&(
          <div onClick={()=>addBook(query.trim(),"その他",2)} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"7px 8px",borderRadius:5,cursor:"pointer",background:`${C.acc}15`,border:`1px dashed ${C.acc}50`}}>
            <span style={{fontSize:11}}>「{query.trim()}」を新規追加</span>
            <span style={{fontSize:10,color:C.acc,fontWeight:700}}>＋作成</span>
          </div>
        )}
        {query.trim()!==""&&exactExists&&<div style={{fontSize:10,color:C.org,padding:"4px"}}>※その参考書は既に追加済み</div>}
      </div>}

      {sel&&(()=>{const b=findBook(sel,customBooks);if(!b)return null;const cr=rounds[sel]||1;const isCustom=customBooks.some(c=>c.id===sel);return <div style={{background:"#0a0c14",borderRadius:6,padding:8,marginBottom:8,fontSize:10,color:C.sub,lineHeight:1.6,border:`1px solid ${C.bdr}`}}>
        <div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}><span style={{fontWeight:700,color:b.own?C.grn:C.org}}>{b.own?"📗 所有":"🛒 要購入"}</span><span style={{fontSize:9}}>現状: {b.status}</span></div>
        <span style={{fontWeight:700,color:C.pur}}>📖 </span>{b.how}
        <div style={{marginTop:6,display:"flex",justifyContent:"space-between",alignItems:"center",borderTop:`1px solid ${C.bdr}`,paddingTop:6}}><span>周回: <span style={{color:cr>=b.rounds?C.grn:C.yel,fontWeight:800}}>{cr}周目</span>/目標{b.rounds}周</span><div style={{display:"flex",gap:4}}><button onClick={()=>incRound(sel)} style={{...btnSm(C.grn),padding:"2px 8px",fontSize:9}}>+1周完了</button>{isCustom&&<button onClick={()=>{if(confirm("この参考書を削除?")){setCustomBooks(p=>p.filter(c=>c.id!==sel));setSel("")}}} style={{...btnSm(C.red),padding:"2px 8px",fontSize:9}}>削除</button>}</div></div>
      </div>})()}
      <label style={{fontSize:9,color:C.sub}}>やった量（ページ/題数）</label>
      <input type="number" value={amt} onChange={e=>setAmt(e.target.value)} placeholder="例: 50" style={{...inp,marginBottom:6}}/>
      <label style={{fontSize:9,color:C.sub}}>理解度（再生できたか）</label>
      <div style={{display:"flex",gap:3,marginBottom:8}}>{[1,2,3,4,5].map(n=><button key={n} onClick={()=>setSc(n)} style={{flex:1,padding:"5px 0",borderRadius:5,border:sc===n?`2px solid ${C.acc}`:`1px solid ${C.bdr}`,background:sc===n?"#162040":C.card,fontSize:13,color:C.txt,cursor:"pointer"}}>{["😰","😕","🤔","😊","🔥"][n-1]}</button>)}</div>
      <button onClick={handle} style={btn()}>記録する</button>
    </div>
    {logs.slice(-8).reverse().map(l=>{const b=findBook(l.bookId,customBooks);return <div key={l.id} style={{...card,padding:"6px 10px",display:"flex",justifyContent:"space-between"}}><div><div style={{fontSize:11,fontWeight:600}}>{b?.name||"?"}</div><div style={{fontSize:9,color:C.sub}}>{l.amount} | {l.date}</div></div><span style={{fontSize:14}}>{["😰","😕","🤔","😊","🔥"][l.score-1]}</span></div>})}
  </div>;
}

function ReviewTab({ reviews, setReviews, customBooks }) {
  const pending=reviews.filter(r=>!r.completed&&r.reviewDate<=today()).sort((a,b)=>a.reviewDate.localeCompare(b.reviewDate));
  const upcoming=reviews.filter(r=>!r.completed&&r.reviewDate>today()).sort((a,b)=>a.reviewDate.localeCompare(b.reviewDate)).slice(0,10);
  const comp=(id)=>setReviews(p=>p.map(r=>r.id===id?{...r,completed:true,completedDate:today()}:r));
  return <div style={{padding:"12px 14px"}}>
    <h2 style={{fontSize:15,fontWeight:900,marginBottom:4}}>🔄 復習キュー</h2>
    <div style={{fontSize:10,color:C.sub,marginBottom:10}}>1日→3日→7日→14日→30日後。これが定着の鍵。</div>
    {pending.length===0?<div style={{...card,textAlign:"center",padding:18}}><div style={{fontSize:28}}>✅</div><div style={{fontSize:12,fontWeight:700,color:C.grn}}>全完了！1周で終わらせなかった、それが前回との違いだ。</div></div>:
    <>{pending.map(r=>{const b=findBook(r.bookId,customBooks);const ov=r.reviewDate<today();return <div key={r.id} style={{...card,border:ov?`1px solid ${C.red}40`:`1px solid ${C.bdr}`,display:"flex",justifyContent:"space-between",alignItems:"center"}}><div style={{flex:1}}><div style={{fontSize:11,fontWeight:600}}>{b?.name}</div><div style={{fontSize:9,color:C.sub}}>{r.amount} | {r.interval}日後</div>{ov&&<div style={{fontSize:9,color:C.red}}>⚠️{Math.abs(diffDays(r.reviewDate,today()))}日遅れ</div>}</div><button onClick={()=>comp(r.id)} style={btnSm(C.grn)}>完了✓</button></div>})}</>}
    {upcoming.length>0&&<><div style={{fontSize:11,fontWeight:700,color:C.acc,marginTop:14,marginBottom:5}}>今後</div>{upcoming.map(r=>{const b=findBook(r.bookId,customBooks);return <div key={r.id} style={{...card,padding:"5px 10px",opacity:.6}}><div style={{fontSize:10}}>{b?.name} {r.amount}</div><div style={{fontSize:8,color:C.sub}}>{r.reviewDate}</div></div>})}</>}
  </div>;
}

function SchoolsTab({ eiken, setEiken }) {
  const[score,setScore]=useState("");
  const addEiken=()=>{if(!score)return;const cse=+score;setEiken(p=>({...p,best:Math.max(p.best||0,cse),cse,history:[...(p.history||[]),{cse,date:today()}]}));setScore("")};
  return <div style={{padding:"12px 14px"}}>
    <h2 style={{fontSize:15,fontWeight:900,marginBottom:4}}>🎯 志望校 & 英検戦略</h2>
    <div style={{fontSize:10,color:C.sub,marginBottom:10}}>英検は併願(MARCH)を確実にする道具。慶應は英語ガチ勝負。</div>
    <div style={{...card,border:`1px solid ${C.pur}30`}}>
      <div style={{fontSize:12,fontWeight:800,color:C.pur,marginBottom:6}}>📈 英検プロジェクト（目標: {eiken.target||"準1級"}）</div>
      <div style={{display:"flex",gap:8,marginBottom:8}}>
        <div style={{flex:1,background:"#12151e",borderRadius:6,padding:"6px",textAlign:"center"}}><div style={{fontSize:8,color:C.sub}}>最高CSE</div><div style={{fontSize:18,fontWeight:900,color:(eiken.best||0)>=2304?C.grn:C.txt}}>{eiken.best||"—"}</div></div>
        <div style={{flex:2,fontSize:10,color:C.sub,lineHeight:1.5,alignSelf:"center"}}>準1級合格ライン目安: CSE 2304。立教は2級でも使えるが、準1で大きく有利に。</div>
      </div>
      <div style={{display:"flex",gap:5}}><input type="number" value={score} onChange={e=>setScore(e.target.value)} placeholder="CSEスコア入力" style={inp}/><button onClick={addEiken} style={{...btn(C.pur),width:"auto",padding:"0 16px"}}>記録</button></div>
      {eiken.history?.length>0&&<div style={{marginTop:8,fontSize:9,color:C.sub}}>履歴: {eiken.history.map(h=>`${h.cse}(${h.date.slice(5)})`).join(" → ")}</div>}
    </div>
    {["本命","併願"].map(tier=>(<div key={tier}>
      <div style={{fontSize:11,fontWeight:800,color:tier==="本命"?C.red:C.pur,marginTop:10,marginBottom:6}}>{tier}</div>
      {SCHOOLS.filter(s=>s.tier===tier).map(s=>(<div key={s.id} style={{...card,padding:"8px 10px",borderLeft:`3px solid ${s.color}`}}><div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}><span style={{fontSize:12,fontWeight:700}}>{s.name}</span>{s.eiken?<span style={tag(C.grn)}>英検利用可</span>:<span style={tag(C.red)}>英語ガチ</span>}</div><div style={{fontSize:10,color:C.sub,marginTop:3,lineHeight:1.5}}>{s.note}</div></div>))}
    </div>))}
    <div style={{...card,border:`1px solid ${C.yel}25`,marginTop:10}}><div style={{fontSize:11,fontWeight:700,color:C.yel,marginBottom:4}}>💡 英検利用の最新条件は要確認</div><div style={{fontSize:10,color:C.sub,lineHeight:1.6}}>各大学の英検利用方式・換算は年度で変わる。出願前に必ず最新の募集要項をチェック。</div></div>
  </div>;
}

function ExamTab({ examScores, setExamScores, mockExams, setMockExams, openTimer }) {
  const[mode,setMode]=useState("past");
  const[subj,setSubj]=useState("english");
  const[year,setYear]=useState("2024");
  const[school,setSchool]=useState("keio_bun");
  const[sc,setSc]=useState("");const[mx,setMx]=useState("150");const[tm,setTm]=useState("");const[note,setNote]=useState("");
  const[mn,setMn]=useState("");const[md,setMd]=useState("");const[mdt,setMdt]=useState(today());
  const addE=()=>{if(!sc)return;setExamScores(p=>[...p,{id:Date.now(),year,subject:subj,school,score:+sc,maxScore:+mx,pct:Math.round((+sc/+mx)*100),date:today(),note,timeUsed:+tm||0}]);setSc("");setNote("");setTm("")};
  const addM=()=>{if(!md)return;setMockExams(p=>[...p,{id:Date.now(),name:mn,deviation:+md,date:mdt,note}]);setMn("");setMd("");setNote("")};
  const byS=examScores.filter(e=>e.subject===subj);
  const pass={english:60,history:65,essay:50};
  const above=byS.filter(e=>e.pct>=pass[subj]).length;
  return <div style={{padding:"12px 14px"}}>
    <div style={{display:"flex",gap:5,marginBottom:10}}><button onClick={()=>setMode("past")} style={{...btnSm(C.acc),flex:1,background:mode==="past"?`${C.acc}15`:"transparent"}}>過去問</button><button onClick={()=>setMode("mock")} style={{...btnSm(C.pur),flex:1,background:mode==="mock"?`${C.pur}15`:"transparent"}}>模試</button></div>
    {mode==="past"?<>
      <h2 style={{fontSize:15,fontWeight:900,marginBottom:8}}>📊 過去問分析</h2>
      <div style={card}>
        <select value={school} onChange={e=>setSchool(e.target.value)} style={{...inp,marginBottom:6}}>{SCHOOLS.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select>
        <div style={{display:"flex",gap:5,marginBottom:6}}><select value={subj} onChange={e=>{setSubj(e.target.value);setMx(e.target.value==="english"?"150":"100")}} style={{...inp,flex:1}}><option value="english">英語</option><option value="history">日本史</option><option value="essay">小論文</option></select><select value={year} onChange={e=>setYear(e.target.value)} style={{...inp,width:80}}>{Array.from({length:15},(_,i)=>2010+i).map(y=><option key={y} value={String(y)}>{y}</option>)}</select></div>
        <div style={{display:"flex",gap:5,marginBottom:6}}><input type="number" value={sc} onChange={e=>setSc(e.target.value)} placeholder="得点" style={inp}/><input type="number" value={mx} onChange={e=>setMx(e.target.value)} style={{...inp,width:60}}/><input type="number" value={tm} onChange={e=>setTm(e.target.value)} placeholder="分" style={{...inp,width:50}}/></div>
        <input value={note} onChange={e=>setNote(e.target.value)} placeholder="反省メモ" style={{...inp,marginBottom:6}}/>
        <button onClick={addE} style={btn(C.pur)}>記録</button>
      </div>
      <button onClick={openTimer} style={{...btn(C.yel),marginBottom:10}}>⏱️ タイマーで解く</button>
      {byS.length>0&&<><div style={{display:"flex",justifyContent:"space-between",marginBottom:6}}><span style={{fontSize:12,fontWeight:700}}>{BOOKS[subj]?.name}</span><span style={{fontSize:11,color:above>0?C.grn:C.red}}>合格点超え {above}/{byS.length}回</span></div>
      {byS.sort((a,b)=>a.year.localeCompare(b.year)).map(d=>{const ok=d.pct>=pass[subj];const sch=SCHOOLS.find(s=>s.id===d.school);return <div key={d.id} style={{...card,padding:"7px 10px",borderLeft:`3px solid ${ok?C.grn:C.red}`}}><div style={{display:"flex",justifyContent:"space-between"}}><span style={{fontSize:11,fontWeight:700}}>{sch?.name} {d.year} {d.score}/{d.maxScore}({d.pct}%)</span><span style={{fontSize:10,color:ok?C.grn:C.red}}>{ok?"✅":"❌"}</span></div>{d.note&&<div style={{fontSize:9,color:C.sub,marginTop:2}}>{d.note}</div>}</div>})}</>}
    </>:<>
      <h2 style={{fontSize:15,fontWeight:900,marginBottom:8}}>📈 模試トラッカー</h2>
      <div style={card}><input value={mn} onChange={e=>setMn(e.target.value)} placeholder="模試名" style={{...inp,marginBottom:5}}/><div style={{display:"flex",gap:5,marginBottom:5}}><input type="number" value={md} onChange={e=>setMd(e.target.value)} placeholder="偏差値" style={inp}/><input type="date" value={mdt} onChange={e=>setMdt(e.target.value)} style={inp}/></div><input value={note} onChange={e=>setNote(e.target.value)} placeholder="メモ" style={{...inp,marginBottom:5}}/><button onClick={addM} style={btn(C.pur)}>記録</button></div>
      {mockExams.length>=2&&<div style={{...card,border:`1px solid ${C.pur}30`}}><div style={{fontSize:11,fontWeight:700,color:C.pur,marginBottom:6}}>偏差値推移</div><div style={{display:"flex",alignItems:"flex-end",gap:4,height:70}}>{mockExams.slice().sort((a,b)=>a.date.localeCompare(b.date)).map((m,i)=>{const h=Math.max(8,((m.deviation-40)/35)*70);return <div key={i} style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",gap:2}}><div style={{fontSize:8,fontWeight:700}}>{m.deviation}</div><div style={{width:"100%",height:h,background:m.deviation>=65?C.grn:C.acc,borderRadius:3}}/><div style={{fontSize:7,color:C.sub}}>{m.date.slice(5)}</div></div>})}</div><div style={{fontSize:9,color:C.sub,marginTop:6}}>慶應 合格目安偏差値: 65</div></div>}
      {mockExams.slice().sort((a,b)=>b.date.localeCompare(a.date)).map(m=>{const ok=m.deviation>=65;return <div key={m.id} style={{...card,padding:"7px 10px",borderLeft:`3px solid ${ok?C.grn:C.yel}`}}><div style={{display:"flex",justifyContent:"space-between"}}><span style={{fontSize:11}}>{m.name||"模試"}</span><span style={{fontSize:14,fontWeight:900,color:ok?C.grn:C.txt}}>{m.deviation}</span></div><div style={{fontSize:9,color:C.sub}}>{m.date}{m.note?` | ${m.note}`:""}</div></div>})}
    </>}
  </div>;
}

function MistakesTab({ mistakes, setMistakes }) {
  const[subj,setSubj]=useState("english");const[cat,setCat]=useState("");const[desc,setDesc]=useState("");const[src,setSrc]=useState("");
  const add=()=>{if(!cat||!desc)return;setMistakes(p=>[...p,{id:Date.now(),subject:subj,category:cat,description:desc,source:src,date:today(),resolved:false}]);setDesc("");setSrc("")};
  const toggle=(id)=>setMistakes(p=>p.map(m=>m.id===id?{...m,resolved:!m.resolved}:m));
  const f=mistakes.filter(m=>m.subject===subj);
  return <div style={{padding:"12px 14px"}}>
    <h2 style={{fontSize:15,fontWeight:900,marginBottom:10}}>📓 間違いノート</h2>
    <div style={{display:"flex",gap:5,marginBottom:10}}>{Object.entries(BOOKS).map(([k,v])=><button key={k} onClick={()=>setSubj(k)} style={{...btnSm(v.color),flex:1,background:subj===k?`${v.color}12`:"transparent",fontSize:10}}>{v.icon}{v.name}</button>)}</div>
    <div style={card}><select value={cat} onChange={e=>setCat(e.target.value)} style={{...inp,marginBottom:5}}><option value="">カテゴリ</option>{(MISTAKE_CATS[subj]||[]).map(c=><option key={c} value={c}>{c}</option>)}</select><input value={desc} onChange={e=>setDesc(e.target.value)} placeholder="間違いの内容" style={{...inp,marginBottom:5}}/><input value={src} onChange={e=>setSrc(e.target.value)} placeholder="出典" style={{...inp,marginBottom:5}}/><button onClick={add} style={btn(C.org)}>追加</button></div>
    {f.filter(m=>!m.resolved).map(m=><div key={m.id} style={{...card,padding:"8px 10px",borderLeft:`3px solid ${C.red}`}}><div style={{display:"flex",justifyContent:"space-between"}}><span style={tag(C.org)}>{m.category}</span><button onClick={()=>toggle(m.id)} style={{...btnSm(C.grn),padding:"2px 8px",fontSize:9}}>解決</button></div><div style={{fontSize:11,marginTop:4}}>{m.description}</div>{m.source&&<div style={{fontSize:9,color:C.sub,marginTop:2}}>{m.source}</div>}</div>)}
    {f.filter(m=>m.resolved).length>0&&<><div style={{fontSize:11,fontWeight:700,color:C.grn,marginTop:10,marginBottom:4}}>解決済み</div>{f.filter(m=>m.resolved).slice(-5).reverse().map(m=><div key={m.id} style={{...card,padding:"6px 10px",opacity:.5}}><span style={tag(C.grn)}>{m.category}</span><div style={{fontSize:10,marginTop:2}}>{m.description}</div></div>)}</>}
  </div>;
}

function MentalTab({ mentalLog, setMentalLog, confidence }) {
  const[feel,setFeel]=useState(3);const[note,setNote]=useState("");
  const logM=()=>{setMentalLog(p=>[...p,{date:today(),feeling:feel,note,confidence}]);setNote("");setFeel(3)};
  const tips=[
    {t:"なぜ本番で吹っ飛んだか",m:"用語集8割=『再認』レベル。本番は『再生』が要る。一問一答で『何も見ず答える』訓練を積めば緊張下でも引き出せる。知識が消えたんじゃない、取り出す訓練が足りなかっただけ。"},
    {t:"パニック対策ルーティン",m:"深呼吸3回→「俺はやってきた」→問題再読。過去問演習で毎回練習して本番で自動化。"},
    {t:"飛ばす練習",m:"3分考えて解けなければ飛ばす→最後に戻る。これは戦略。1問できなくても合格点は超えられる。"},
    {t:"仮面浪人の武器",m:"失敗の経験がある。英語偏重で日本史を落とした、その反省こそ現役生にない財産。"},
    {t:"英語は伸ばし方を知ってる",m:"英文熟考で読めるようになった、立命館で伸びた。あとは定着させるだけ。"},
    {t:"自信は数字で作る",m:"合格最低点を超えた回数を数えろ。前回は1回だけ。今回は5回10回と積み上げろ。"},
  ];
  const tip=tips[new Date().getDay()%tips.length];
  return <div style={{padding:"12px 14px"}}>
    <h2 style={{fontSize:15,fontWeight:900,marginBottom:10}}>🧠 メンタル管理</h2>
    <div style={{...card,background:"linear-gradient(135deg,#141030,#101828)"}}><div style={{fontSize:11,fontWeight:800,color:C.pur,marginBottom:4}}>💡 {tip.t}</div><div style={{fontSize:11,color:"#b8c0d4",lineHeight:1.6}}>{tip.m}</div></div>
    <div style={{...card,marginTop:6}}><div style={{display:"flex",gap:3,marginBottom:6}}>{[1,2,3,4,5].map(n=><button key={n} onClick={()=>setFeel(n)} style={{flex:1,padding:"6px 0",borderRadius:5,border:feel===n?`2px solid ${C.acc}`:`1px solid ${C.bdr}`,background:feel===n?"#162040":C.card,fontSize:14,color:C.txt,cursor:"pointer"}}>{["😰","😟","😐","😊","💪"][n-1]}</button>)}</div><input value={note} onChange={e=>setNote(e.target.value)} placeholder="不安、気づき..." style={{...inp,marginBottom:6}}/><button onClick={logM} style={btn(C.pur)}>記録</button></div>
    <div style={{...card,border:`1px solid ${C.grn}30`,marginTop:6}}><div style={{fontSize:12,fontWeight:700,color:C.grn,marginBottom:4}}>🛡️ パニック防止チェック</div>{["復習タスク全完了","日本史を今日触れた","合格点超え回数を確認","飛ばす→戻る練習","深呼吸ルーティン1回","「俺はやった」と声出し"].map((it,i)=><label key={i} style={{display:"flex",gap:6,alignItems:"center",padding:"3px 0",fontSize:11,color:"#b8c0d4",cursor:"pointer"}}><input type="checkbox" style={{accentColor:C.grn}}/>{it}</label>)}</div>
    {mentalLog.length>0&&mentalLog.slice(-5).reverse().map((p,i)=><div key={i} style={{...card,padding:"6px 10px"}}><div style={{display:"flex",justifyContent:"space-between"}}><span style={{fontSize:10}}>{p.date} {["😰","😟","😐","😊","💪"][p.feeling-1]}</span><span style={{fontSize:9,color:C.sub}}>合格力{p.confidence}%</span></div>{p.note&&<div style={{fontSize:9,color:C.sub}}>{p.note}</div>}</div>)}
  </div>;
}

function PlanTab({ rounds, logs, bookInfo, setBookInfo }) {
  const phases=[
    {r:"6〜8月",n:"定着フェーズ",c:C.acc,t:["シス単P3・P4を9割に","英文熟考(上)2周目=長期記憶化","解体英熟語/速読英熟語 1周","Vintage 間違いだけ高速1周","金子通史2周目＋一問一答で再生訓練","関3・難関大長文 2周目"],note:"新しい本は買うな。持ってるやつを2周目で完璧に。日本史は毎日。"},
    {r:"9〜10月",n:"演習フェーズ",c:C.pur,t:["実力100題で日本史演習","考える日本史論述 開始","史料問題集","立命館英語(伸びたやつ)継続","★一橋英語で天井上げ","英文和訳・ポレポレ定着"],note:"インプットを『使える』状態に。論述で再生力を鍛える。"},
    {r:"11〜12月",n:"過去問フェーズ",c:C.red,t:["慶應文・法・商 過去問","慶應文 日本史過去問(論述)","小論文 週1本開始","MARCH過去問で安全圏確認","合格最低点超え回数を記録","飛ばす練習を毎回"],note:"得点を毎回記録。合格点超え回数=自信。前回のパニックをここで潰す。"},
    {r:"1〜2月",n:"仕上げフェーズ",c:"#dc2626",t:["過去問2-3周目で時間配分","間違いノート総ざらい","一問一答の苦手だけ","小論文仕上げ","メンタルルーティン確立"],note:"新しいことはやるな。『俺はやってきた』の確信を作る。"},
  ];
  return <div style={{padding:"12px 14px"}}>
    <h2 style={{fontSize:15,fontWeight:900,marginBottom:4}}>📚 8ヶ月ロードマップ</h2>
    <div style={{fontSize:10,color:C.sub,marginBottom:10}}>方針: 2周目主義＋アウトプット。前回の『1周止まり・インプット偏重』を潰す。</div>
    {phases.map((p,i)=><div key={i} style={{...card,borderLeft:`3px solid ${p.c}`}}><div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}><span style={tag(p.c)}>{p.r}</span><span style={{fontSize:11,fontWeight:800}}>{p.n}</span></div>{p.t.map((t,j)=><div key={j} style={{fontSize:10,color:"#a0a8c0",padding:"1px 0"}}>{t.startsWith("★")?<span style={{color:C.yel}}>{t}</span>:`・${t}`}</div>)}<div style={{fontSize:9,color:C.sub,marginTop:4,fontStyle:"italic"}}>💡 {p.note}</div></div>)}
    <h3 style={{fontSize:12,fontWeight:800,color:C.sub,marginTop:14,marginBottom:6}}>所有参考書の周回状況</h3>
    {Object.entries(BOOKS).map(([k,s])=>(<div key={k}>
      <div style={{fontSize:12,fontWeight:800,color:s.color,marginBottom:4,marginTop:8}}>{s.icon} {s.name}</div>
      {s.items.map(b=>{const cr=rounds[b.id]||(logs.some(l=>l.bookId===b.id)?1:0);const pr=pct(cr,b.rounds);return <div key={b.id} style={{...card,padding:"6px 10px",cursor:"pointer"}} onClick={()=>setBookInfo(bookInfo===b.id?null:b.id)}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}><div><span style={{fontSize:11,fontWeight:600}}>{b.own?"📗":"🛒"} {b.name}</span> <span style={tag(s.color)}>{b.cat}</span></div><span style={{fontSize:10,fontWeight:700,color:cr>=b.rounds?C.grn:C.txt}}>{cr}/{b.rounds}周</span></div>
        <div style={{height:3,background:C.bdr,borderRadius:2,marginTop:3,overflow:"hidden"}}><div style={{height:"100%",width:`${Math.min(100,pr)}%`,background:s.color}}/></div>
        {bookInfo===b.id&&<div style={{marginTop:6,fontSize:10,color:C.sub,lineHeight:1.6,background:"#0a0c14",borderRadius:6,padding:8}}><span style={{color:C.org}}>現状: {b.status}</span><br/><span style={{fontWeight:700,color:C.pur}}>使い方:</span> {b.how}</div>}
      </div>})}
    </div>))}
  </div>;
}

// ════════ メインコンポーネント ════════
export default function KeioApp() {
  const [email, setEmail] = usePersist("kt5_email", "");
  const [emailInput, setEmailInput] = useState("");

  const [logs, setLogs] = usePersist("kt5_logs", []);
  const [reviews, setReviews] = usePersist("kt5_reviews", []);
  const [streak, setStreak] = usePersist("kt5_streak", 0);
  const [lastDate, setLastDate] = usePersist("kt5_lastDate", "");
  const [examScores, setExamScores] = usePersist("kt5_exams", []);
  const [mistakes, setMistakes] = usePersist("kt5_mistakes", []);
  const [mockExams, setMockExams] = usePersist("kt5_mocks", []);
  const [mentalLog, setMentalLog] = usePersist("kt5_mental", []);
  const [rounds, setRounds] = usePersist("kt5_rounds", {});
  const [customBooks, setCustomBooks] = usePersist("kt5_customBooks", []);
  const [eiken, setEiken] = usePersist("kt5_eiken", { target:"準1級", best:0, history:[] });

  const [tab, setTab] = useState("home");
  const [showTimer, setShowTimer] = useState(false);
  const [bookInfo, setBookInfo] = useState(null);

  const phase = getPhase(curMonth());
  const daysLeft = Math.max(0, diffDays(today(), "2027-02-15"));
  const overdueR = reviews.filter(r => !r.completed && r.reviewDate < today());
  const todaysR = reviews.filter(r => !r.completed && r.reviewDate <= today());
  const todayL = logs.filter(l => l.date === today());
  const engToday = todayL.some(l => BOOKS.english.items.some(b=>b.id===l.bookId) || customBooks.some(b=>b.id===l.bookId&&b.subj==="english"));
  const hisToday = todayL.some(l => BOOKS.history.items.some(b=>b.id===l.bookId) || customBooks.some(b=>b.id===l.bookId&&b.subj==="history"));

  const l30 = logs.filter(l => diffDays(l.date, today()) <= 30);
  const rDone = reviews.filter(r => r.completed).length;
  const rRate = pct(rDone, reviews.length || 1);
  const studyDays = new Set(l30.map(l => l.date)).size;
  const con = pct(studyDays, 30);
  const eAvg = examScores.length > 0 ? Math.round(examScores.reduce((a,b)=>a+b.pct,0)/examScores.length) : 30;
  const confidence = Math.min(100, Math.round(rRate*.3 + con*.3 + eAvg*.4));

  useEffect(()=>{ if(lastDate && lastDate!==today() && diffDays(lastDate,today())>1) setStreak(0); },[lastDate]);

  const sensei = SENSEI.greet(streak, overdueR.length, phase, daysLeft);

  const logStudy = (bookId, amount, score) => {
    setLogs(p=>[...p,{id:Date.now(),bookId,amount,date:today(),score}]);
    REVIEW_IV.forEach((iv,i)=>setReviews(p=>[...p,{id:Date.now()+iv+i,bookId,amount,reviewDate:addDays(today(),iv),originalDate:today(),completed:false,interval:iv}]));
    if(lastDate!==today()){ setStreak(lastDate&&diffDays(lastDate,today())<=1?streak+1:1); setLastDate(today()); }
  };

  // ── 認証画面 ──
  if(!email){
    return <div style={{minHeight:"100vh",background:C.bg,color:C.txt,display:"flex",alignItems:"center",justifyContent:"center",fontFamily:"'Noto Sans JP',system-ui,sans-serif"}}>
      <div style={{padding:24,textAlign:"center",maxWidth:320}}>
        <div style={{fontSize:40,marginBottom:12}}>🎓</div>
        <h1 style={{fontSize:19,fontWeight:900,marginBottom:4,color:C.acc}}>慶應 合格システム</h1>
        <p style={{fontSize:11,color:C.sub,marginBottom:20}}>仮面浪人 → 慶應(文/法/商)+MARCH</p>
        <div style={card}>
          <input type="email" value={emailInput} onChange={e=>setEmailInput(e.target.value)} placeholder="your@email.com" style={{...inp,marginBottom:10}}/>
          <div style={{fontSize:10,color:C.sub,marginBottom:10,lineHeight:1.5}}>メアドで識別。全記録は永続保存。</div>
          <button onClick={()=>{ if(emailInput.includes("@")) setEmail(emailInput); }} style={btn()}>始める</button>
        </div>
      </div>
    </div>;
  }

  // ── ホーム（入力なし→インラインでOK）──
  const renderHome = () => {
    const quota = [...Object.values(BOOKS).flatMap(s=>s.items), ...customBooks].filter(b=>(b.phase||[]).includes(phase.id)&&(b.own||["暗記→再生","論述","史料","演習"].includes(b.cat))).slice(0,7);
    const commuteT = SENSEI.commute(phase);
    return <div>
      <div style={{background:"linear-gradient(160deg,#090b12,#10131d)",padding:"14px 14px 12px",borderBottom:`1px solid ${C.bdr}`}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <div><div style={{fontSize:9,color:C.sub,letterSpacing:1}}>仮面浪人 合格家庭教師</div><h1 style={{margin:"2px 0",fontSize:16,fontWeight:900,color:C.acc}}>慶應 合格システム</h1></div>
          <div style={{display:"flex",gap:8,alignItems:"center"}}><button onClick={()=>setShowTimer(true)} style={{...btnSm(C.yel),padding:"4px 8px",fontSize:10}}>⏱️</button><div style={{textAlign:"center"}}><div style={{fontSize:16,fontWeight:900,color:streak>=7?C.yel:C.txt}}>{streak}</div><div style={{fontSize:8,color:C.sub}}>日連続</div></div></div>
        </div>
        <div style={{display:"flex",gap:6,marginTop:10}}>
          {[{l:"試験",v:daysLeft,u:"日",w:daysLeft<=90},{l:"復習",v:todaysR.length,u:"件",w:todaysR.length>0},{l:"英語",v:engToday?"✓":"未",u:"",w:!engToday},{l:"日本史",v:hisToday?"✓":"未",u:"",w:!hisToday}].map((s,i)=>(
            <div key={i} style={{flex:1,background:"#12151e",borderRadius:6,padding:"5px 0",textAlign:"center"}}><div style={{fontSize:8,color:C.sub}}>{s.l}</div><div style={{fontSize:14,fontWeight:800,color:s.w?C.red:C.txt}}>{s.v}<span style={{fontSize:8,color:C.sub}}>{s.u}</span></div></div>
          ))}
        </div>
      </div>
      <div style={{padding:"12px 14px"}}>
        {!hisToday&&<div style={{...card,border:`1px solid ${C.red}40`,background:`${C.red}08`}}><div style={{fontSize:11,fontWeight:800,color:C.red}}>⚠️ 今日まだ日本史をやってない</div><div style={{fontSize:10,color:"#f5a5a8",marginTop:2}}>前回の敗因は英語偏重。日本史は毎日必ず触れろ。</div></div>}
        <div style={{background:`${moodColor[sensei.mood]}0a`,border:`1px solid ${moodColor[sensei.mood]}25`,borderRadius:10,padding:"10px 12px",marginBottom:10}}><div style={{fontSize:10,fontWeight:800,color:C.pur,marginBottom:3}}>🎓 鬼塚先生</div><div style={{fontSize:11,color:"#b8c0d4",lineHeight:1.6}}>{sensei.m}</div></div>
        <div style={{display:"flex",gap:10,alignItems:"center",marginBottom:10}}><Ring score={confidence}/><div style={{flex:1,fontSize:10,color:C.sub,lineHeight:1.6}}><div style={{...tag(phase.color),marginBottom:4}}>{phase.name}</div><div>{SENSEI.motiv(confidence)}</div></div></div>
        <div style={{...card,border:`1px solid ${C.acc}20`}}>
          <div style={{fontSize:12,fontWeight:800,color:C.acc,marginBottom:6}}>📋 今日のノルマ（{phase.name}）</div>
          {quota.map((b,i)=>{const done=todayL.some(l=>l.bookId===b.id);const isEng=BOOKS.english.items.includes(b)||b.subj==="english";const isHis=BOOKS.history.items.includes(b)||b.subj==="history";return <div key={i} style={{display:"flex",justifyContent:"space-between",padding:"3px 0",borderBottom:i<quota.length-1?`1px solid ${C.bdr}`:"none",fontSize:11}}><span style={{color:done?C.grn:C.txt}}>{done?"✅":"○"} {b.name}</span><span style={tag(isEng?C.acc:isHis?C.red:C.grn)}>{b.cat}</span></div>})}
          <button style={{...btn(),marginTop:8}} onClick={()=>setTab("study")}>記録する →</button>
        </div>
        {overdueR.length>0&&<div style={{...card,border:`1px solid ${C.red}40`}}><div style={{fontSize:12,fontWeight:800,color:C.red}}>⚠️ 復習{overdueR.length}件が期限切れ</div><button style={{...btn(C.red),marginTop:6}} onClick={()=>setTab("review")}>復習開始</button></div>}
        <div style={card}><div style={{fontSize:12,fontWeight:800,color:C.yel,marginBottom:6}}>🚃 通学90分でやること</div>{commuteT.map((t,i)=><div key={i} style={{fontSize:11,color:"#b8c0d4",padding:"2px 0"}}>・{t}</div>)}</div>
      </div>
    </div>;
  };

  const tabList=[{id:"home",ic:"🏠",l:"ホーム"},{id:"study",ic:"📝",l:"学習"},{id:"review",ic:"🔄",l:"復習"},{id:"plan",ic:"📚",l:"計画"},{id:"schools",ic:"🎯",l:"志望校"},{id:"exam",ic:"📊",l:"分析"},{id:"mistakes",ic:"📓",l:"間違い"},{id:"mental",ic:"🧠",l:"心"}];

  return <div style={{minHeight:"100vh",background:C.bg,color:C.txt,fontFamily:"'Noto Sans JP',system-ui,sans-serif",maxWidth:480,margin:"0 auto",paddingBottom:72}}>
    {showTimer&&<Timer onClose={()=>setShowTimer(false)}/>}
    {tab==="home"&&renderHome()}
    {tab==="study"&&<StudyTab rounds={rounds} setRounds={setRounds} logs={logs} logStudy={logStudy} customBooks={customBooks} setCustomBooks={setCustomBooks}/>}
    {tab==="review"&&<ReviewTab reviews={reviews} setReviews={setReviews} customBooks={customBooks}/>}
    {tab==="plan"&&<PlanTab rounds={rounds} logs={logs} bookInfo={bookInfo} setBookInfo={setBookInfo}/>}
    {tab==="schools"&&<SchoolsTab eiken={eiken} setEiken={setEiken}/>}
    {tab==="exam"&&<ExamTab examScores={examScores} setExamScores={setExamScores} mockExams={mockExams} setMockExams={setMockExams} openTimer={()=>setShowTimer(true)}/>}
    {tab==="mistakes"&&<MistakesTab mistakes={mistakes} setMistakes={setMistakes}/>}
    {tab==="mental"&&<MentalTab mentalLog={mentalLog} setMentalLog={setMentalLog} confidence={confidence}/>}
    <nav style={{position:"fixed",bottom:0,left:"50%",transform:"translateX(-50%)",width:"100%",maxWidth:480,background:`${C.bg}ee`,backdropFilter:"blur(14px)",borderTop:`1px solid ${C.bdr}`,display:"flex",zIndex:100}}>
      {tabList.map(t=><button key={t.id} onClick={()=>setTab(t.id)} style={{flex:1,padding:"5px 0 7px",textAlign:"center",cursor:"pointer",background:"none",border:"none",color:tab===t.id?C.acc:C.sub,fontSize:7.5,fontWeight:tab===t.id?700:400,fontFamily:"inherit",display:"flex",flexDirection:"column",alignItems:"center",gap:1,position:"relative"}}><span style={{fontSize:13}}>{t.ic}</span><span>{t.l}</span>{t.id==="review"&&todaysR.length>0&&<span style={{position:"absolute",top:3,right:"calc(50% - 13px)",width:5,height:5,borderRadius:3,background:C.red}}/>}</button>)}
    </nav>
  </div>;
}

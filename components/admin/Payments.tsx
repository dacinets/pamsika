'use client';
import {useCallback,useEffect,useState} from 'react';
import {api,ApiError} from './api';

type Pay={id:number;contractTitle:string;client:string;creator:string;amount:number;fee:number;payout:number;status:string;txRef:string;payoutNote:string|null;payoutRef:string|null;at:string};
type Data={switchedOn:boolean;live:boolean;provider:string;providerReady:boolean;feePercent:number;directPaid:number;payments:Pay[]};
const mwk=(n:number)=>'MWK '+n.toLocaleString('en-GB');
const LABEL:Record<string,string>={started:'Checkout opened',held:'Held by Pamsika',release_due:'Pay the creator',released:'Paid out',refund_due:'Refund the client',refunded:'Refunded'};

/** The payments switch and the money waiting to move. Off until the provider and the lawyer are ready. */
export function Payments({onExpired}:{onExpired:()=>void}){
 const [data,setData]=useState<Data|null>(null),[error,setError]=useState(''),[fee,setFee]=useState(''),[refs,setRefs]=useState<Record<number,string>>({}),[busy,setBusy]=useState(false);
 const load=useCallback(async()=>{setError('');try{const d=await api<Data>('payments.php');setData(d);setFee(String(d.feePercent))}catch(e){if(e instanceof ApiError&&e.status===401)onExpired();else setError(e instanceof Error?e.message:'Could not load payments.')}},[onExpired]);
 useEffect(()=>{void load()},[load]);
 async function save(enabled:boolean){if(enabled&&!confirm('Turn on payments through Pamsika? New contracts will ask clients to pay Pamsika, and you become responsible for paying creators out.'))return;
  setBusy(true);setError('');try{await api('payments.php',{method:'POST',body:{action:'settings',enabled,feePercent:Number(fee)}});await load()}catch(e){setError(e instanceof Error?e.message:'That did not work.')}finally{setBusy(false)}}
 async function record(p:Pay){setBusy(true);setError('');try{await api('payments.php',{method:'POST',body:{action:p.status==='release_due'?'paid_out':'refunded',paymentId:p.id,reference:refs[p.id]??''}});await load()}catch(e){setError(e instanceof Error?e.message:'That did not work.')}finally{setBusy(false)}}
 if(!data)return <div className="admin-mod"><h1>Payments</h1>{error?<p className="admin-alert" role="alert">{error}</p>:<p className="admin-muted">Loading…</p>}</div>;
 return <div className="admin-mod">
  <div className="admin-toolbar"><div><h1>Payments</h1><p className="admin-muted">{data.live?'Clients pay Pamsika for new contracts. Record each payout here once you have sent it.':'Built and ready, switched off for now. While off, clients pay creators directly and mark the contract paid'} ({data.directPaid} paid directly so far).</p></div></div>
  {error&&<p className="admin-alert" role="alert">{error}</p>}
  <section className="admin-card glass admin-pay-switch">
   <div><h2>{data.live?'Payments are on':'Payments are off'}</h2>
    <p className="admin-muted">Provider: {data.provider==='paychangu'?'PayChangu (Airtel Money, TNM Mpamba, cards)':data.provider} · {data.providerReady?'keys added':'keys not added yet'}</p>
    {!data.providerReady&&<p className="admin-muted">Add the PayChangu secret key and webhook secret to the server config before switching on. Have the lawyer check the terms on holding client money first.</p>}</div>
   <div className="admin-pay-controls">
    <label>Pamsika fee, taken from the creator’s payout<span><input inputMode="decimal" value={fee} onChange={e=>setFee(e.target.value.replace(/[^\d.]/g,''))}/> %</span></label>
    {data.live?<button className="button button-secondary" disabled={busy} onClick={()=>void save(false)}>Switch off</button>
     :<button className="button button-primary" disabled={busy||!data.providerReady} onClick={()=>void save(true)}>Switch on</button>}
    {data.live&&<button className="button button-secondary" disabled={busy} onClick={()=>void save(true)}>Save fee</button>}
   </div>
  </section>
  {data.payments.length>0&&<ul className="admin-trust-list">{data.payments.map(p=><li key={p.id} className="admin-card glass">
   <header className="admin-trust-head"><div><h2>{p.contractTitle}</h2><p className="admin-muted">{p.client} paid {p.creator} · {p.txRef}</p></div><span className="admin-flag">{LABEL[p.status]??p.status}</span></header>
   <p>{mwk(p.amount)} paid · fee {mwk(p.fee)} · creator gets <b>{mwk(p.payout)}</b></p>
   {p.status==='release_due'&&p.payoutNote&&<p className="admin-muted">Payout details: {p.payoutNote}</p>}
   {p.payoutRef&&<p className="admin-muted">Reference: {p.payoutRef}</p>}
   {(p.status==='release_due'||p.status==='refund_due')&&<div className="admin-mod-actions"><input aria-label="Transfer reference" placeholder="Airtel Money or bank transfer reference" value={refs[p.id]??''} onChange={e=>setRefs({...refs,[p.id]:e.target.value})}/>
    <div className="admin-mod-buttons"><button className="button button-primary" disabled={busy} onClick={()=>void record(p)}>{p.status==='release_due'?'Record payout':'Record refund'}</button></div></div>}
  </li>)}</ul>}
 </div>;
}

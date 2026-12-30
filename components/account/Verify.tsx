'use client';
import {useEffect,useState} from 'react';
import {accountApi,AccountError} from '@/lib/account';
import {Notice} from './Shell';
/** Lands from the confirmation email. The token is posted, never left in a GET request log. */
export function Verify(){
 const [state,setState]=useState<'working'|'done'|'failed'>('working'),[error,setError]=useState('');
 useEffect(()=>{
  const token=new URLSearchParams(location.search).get('token')??'';
  history.replaceState(null,'',location.pathname);
  accountApi('verify-email.php',{token}).then(()=>setState('done')).catch(e=>{setState('failed');setError(e instanceof AccountError?e.message:'Could not confirm your email.')});
 },[]);
 if(state==='working')return <p className="acct-wait" role="status">Confirming your email…</p>;
 if(state==='failed')return <><Notice tone="error">{error}</Notice><a className="button button-secondary" href="/account/">Go to my account</a></>;
 return <><Notice tone="ok">Your email is confirmed. Thank you.</Notice><a className="button button-primary" href="/account/">Go to my account</a></>;
}

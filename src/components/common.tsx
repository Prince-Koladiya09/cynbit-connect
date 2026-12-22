'use client';
import {useState} from 'react';
export async function api<T=any>(path:string,data?:unknown,method?:string):Promise<T>{const r=await fetch('/api/'+path,{method:method??(data===undefined?'GET':'POST'),headers:{'Content-Type':'application/json'},...(data===undefined?{}:{body:JSON.stringify(data)}),cache:'no-store'});const j=await r.json();if(!r.ok)throw Object.assign(new Error(j.error??'Request failed'),{fields:j.fields,status:r.status});return j}
export function Copy({value,label='Copy'}:{value:string;label?:string}){const [done,setDone]=useState(false);return <button type="button" className="connect-btn secondary" onClick={async()=>{try{await navigator.clipboard.writeText(value);setDone(true)}catch{setDone(false)}}}>{done?'Copied':label}</button>}
export function ErrorBox({error}:{error:string}){return error?<div role="alert" className="error-box">{error}</div>:null}
export function when(s:string){return new Date(s).toLocaleString()}
export function download(filename:string,text:string,type='text/plain'){const url=URL.createObjectURL(new Blob([text],{type}));const a=document.createElement('a');a.href=url;a.download=filename;a.click();URL.revokeObjectURL(url)}

import React, {useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import './index.css';
function App(){
 const [health,setHealth]=useState(null);
 const refresh=async()=>{try{const r=await fetch('/api/health');setHealth(await r.json());}catch{setHealth({status:'unreachable',database:'unknown',redis:'unknown'});}};
 useEffect(()=>{refresh();},[]);
 return <main className="min-h-screen bg-slate-950 text-white p-10"><div className="max-w-4xl mx-auto"><p className="text-emerald-400 tracking-widest text-sm">RETAILPULSE / DEVELOPMENT</p><h1 className="text-5xl font-bold mt-5">RetailPulse AI</h1><p className="text-slate-400 mt-3">Agentic retail marketing · Infrastructure status</p><div className="grid sm:grid-cols-3 gap-4 mt-10">{[['Backend',health?.status],['PostgreSQL',health?.database],['Redis',health?.redis]].map(([name,value])=><div key={name} className="border border-slate-700 rounded-xl p-5"><p className="text-slate-400">{name}</p><p className="text-xl mt-2">{value??'Checking...'}</p></div>)}</div><button onClick={refresh} className="mt-6 bg-emerald-400 text-slate-950 rounded-lg px-5 py-2 font-semibold">Refresh status</button></div></main>;
}
createRoot(document.getElementById('root')).render(<App/>);

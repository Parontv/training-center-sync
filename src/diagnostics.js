export function diagnosticsHtml() {
return `<!doctype html><html lang="it"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Training Center · API Test</title>
<style>body{font:16px system-ui;max-width:680px;margin:24px auto;padding:16px;background:#10141c;color:#eee}input,button{box-sizing:border-box;padding:12px;border-radius:8px;margin:6px 0}input{width:100%;background:#222;color:white;border:1px solid #555}button{background:#2463eb;color:white;border:0}li{padding:7px;margin:4px 0;background:#222;border-radius:6px}.ok{color:#7ee787}.bad{color:#ff7b72}pre{white-space:pre-wrap;overflow-wrap:anywhere;background:#222;padding:12px;border-radius:8px}</style>
<h2>Training Center · Test API</h2><p>Il token è utilizzato soltanto in memoria durante questa sessione. Non viene salvato.</p>
<input id="token" type="password" autocomplete="off" placeholder="Inserisci CHATGPT_READ_TOKEN">
<button id="run">Esegui test read-only</button><button id="clear">Cancella token</button><ol id="results"></ol><pre id="details"></pre>
<script>
(() => {const token=document.getElementById('token'),results=document.getElementById('results'),details=document.getElementById('details'),run=document.getElementById('run');
function item(label,ok,extra=''){const li=document.createElement('li');li.className=ok?'ok':'bad';li.textContent=(ok?'PASS · ':'FAIL · ')+label+(extra?' · '+extra:'');results.appendChild(li);}
async function check(label,path,expected=200,validate=null){try{const r=await fetch(path,{headers:{Authorization:'Bearer '+token.value.trim()},cache:'no-store'});let body=null;try{body=await r.json()}catch{} let ok=r.status===expected;if(ok&&validate)ok=validate(body);item(label,ok,'HTTP '+r.status+(ok?'':' · risposta inattesa'));return {ok,status:r.status};}catch(e){item(label,false,String(e));return {ok:false,error:String(e)};}}
run.onclick=async()=>{if(!token.value.trim()){details.textContent='Inserisci il token.';return;}run.disabled=true;results.innerHTML='';details.textContent='Test in corso…';try{
const tests=[];
tests.push(await check('Health + D1 raggiungibile','/health',200,b=>b?.ok===true&&b?.storage===true));
tests.push(await check('Catalogo autenticato','/api/v1/catalog',200,b=>b?.ok===true&&Array.isArray(b?.datasets)));
tests.push(await check('Overview D1','/api/v1/overview',200,b=>b?.ok===true&&b?.counts!=null));
tests.push(await check('Stato sincronizzazione','/api/v1/sync-status',200,b=>b?.ok===true));
tests.push(await check('Lista attività','/api/v1/activities?limit=5',200,b=>b?.ok===true&&Array.isArray(b?.rows)));
const end=new Date(),start=new Date(end);start.setDate(start.getDate()-29);const fmt=d=>d.toISOString().slice(0,10);tests.push(await check('Query sleep limitata','/api/v1/datasets/sleep?from='+fmt(start)+'&to='+fmt(end)+'&limit=5',200,b=>b?.ok===true&&Array.isArray(b?.rows)));
try{const bad=await fetch('/api/v1/catalog',{headers:{Authorization:'Bearer invalid-test-token'},cache:'no-store'});item('Token invalido rifiutato',bad.status===401,'HTTP '+bad.status);}catch(e){item('Token invalido rifiutato',false,String(e));}
try{const r=await fetch('/api/v1/catalog',{method:'POST',headers:{Authorization:'Bearer '+token.value.trim()},cache:'no-store'});item('Metodo POST rifiutato',r.status===405,'HTTP '+r.status);}catch(e){item('Metodo POST rifiutato',false,String(e));}
details.textContent='Test completati. Nessuna scrittura D1 tentata. Token non memorizzato.\n'+tests.map(x=>JSON.stringify(x)).join('\n');
}catch(e){details.textContent='Errore: '+String(e)}finally{run.disabled=false;}};
document.getElementById('clear').onclick=()=>{token.value='';results.innerHTML='';details.textContent='Token cancellato dal campo.';};
})();
</script></html>`;
}

const PROTOCOL = "2025-11-25";
const TOOLS = [
 {name:"get_overview",description:"Counts of the Garmin archive tables.",inputSchema:{type:"object",properties:{},additionalProperties:false}},
 {name:"get_catalog",description:"List available Garmin datasets and query limits.",inputSchema:{type:"object",properties:{},additionalProperties:false}},
 {name:"get_sync_status",description:"Get the latest Garmin sync run.",inputSchema:{type:"object",properties:{},additionalProperties:false}},
 {name:"list_activities",description:"List activities. Optional from/to dates must be paired; pagination bounded.",inputSchema:{type:"object",properties:{from:{type:"string",format:"date"},to:{type:"string",format:"date"},limit:{type:"integer",minimum:1,maximum:100},offset:{type:"integer",minimum:0,maximum:10000}},additionalProperties:false}},
 {name:"get_activity",description:"Get a single activity summary and bounded detail.",inputSchema:{type:"object",properties:{id:{type:"string"}},required:["id"],additionalProperties:false}},
 {name:"query_dataset",description:"Query an allowlisted Garmin dataset for a bounded date range.",inputSchema:{type:"object",properties:{dataset:{type:"string"},from:{type:"string",format:"date"},to:{type:"string",format:"date"},limit:{type:"integer",minimum:1,maximum:100},offset:{type:"integer",minimum:0,maximum:10000}},required:["dataset","from","to"],additionalProperties:false}}
];
const error=(code,message)=>({jsonrpc:"2.0",error:{code,message}});
function response(data,status=200){return new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json","cache-control":"no-store"}});}
export async function handleMcp(request,env){
 if(new URL(request.url).pathname!=="/mcp")return null;
 if(request.method!=="POST")return response({error:"method_not_allowed"},405);\n const accept=request.headers.get("Accept")||"";\n if(!accept.includes("application/json")&&!accept.includes("text/event-stream"))return response({error:"unsupported_accept"},406);\n if(request.headers.get("Content-Type")?.split(";")[0].trim()!=="application/json")return response({error:"unsupported_content_type"},415);
 if(!env.CHATGPT_READ_TOKEN||request.headers.get("Authorization")!=="Bearer "+env.CHATGPT_READ_TOKEN)return response({error:"unauthorized"},401);
 let body;try{body=await request.json();}catch{return response(error(-32700,"Parse error"),400);}
 if(!body||body.jsonrpc!=="2.0"||typeof body.method!=="string")return response(error(-32600,"Invalid request"),400);
 if(body.method==="initialize"){if(!body.params?.protocolVersion)return response(error(-32602,"protocolVersion required"));return response({jsonrpc:"2.0",id:body.id,result:{protocolVersion:PROTOCOL,capabilities:{tools:{}},serverInfo:{name:"Training Center Garmin",version:"1.0.0"}}});}
 if(body.method==="notifications/initialized"||body.method==="notifications/cancelled")return new Response(null,{status:202,headers:{"cache-control":"no-store"}});
 if(body.method==="ping")return response({jsonrpc:"2.0",id:body.id,result:{}});
 if(body.method==="tools/list"){if(!body.id)return new Response(null,{status:202,headers:{"cache-control":"no-store"}});return response({jsonrpc:"2.0",id:body.id,result:{tools:TOOLS}});}
 if(body.method!=="tools/call")return response(error(-32601,"Method not found"));
 const name=body.params?.name,args=body.params?.arguments||{};
 const routes={
  get_overview:"/api/v1/overview",get_catalog:"/api/v1/catalog",get_sync_status:"/api/v1/sync-status"
 };
 let path=routes[name];
 if(name==="list_activities"){
  path="/api/v1/activities";const q=new URLSearchParams();
  if(args.from||args.to){if(!args.from||!args.to)return response({jsonrpc:"2.0",id:body.id,result:{isError:true,content:[{type:"text",text:"from and to must be provided together"}]}});q.set("from",args.from);q.set("to",args.to);}
  if(args.limit!==undefined)q.set("limit",String(args.limit));if(args.offset!==undefined)q.set("offset",String(args.offset));if(q.size)path+="?"+q.toString();
 }else if(name==="get_activity"){
  if(typeof args.id!=="string"||!args.id)return response(error(-32602,"id is required"));path="/api/v1/activities/"+encodeURIComponent(args.id);
 }else if(name==="query_dataset"){
  if(typeof args.dataset!=="string"||!args.from||!args.to)return response(error(-32602,"dataset, from and to are required"));
  const q=new URLSearchParams({from:args.from,to:args.to});if(args.limit!==undefined)q.set("limit",String(args.limit));if(args.offset!==undefined)q.set("offset",String(args.offset));path="/api/v1/datasets/"+encodeURIComponent(args.dataset)+"?"+q.toString();
 }
 if(!path)return response(error(-32602,"Unknown tool or invalid arguments"));
 const target=new URL(path,"https://internal.invalid");
 const internal=new Request(target,{method:"GET",headers:{Authorization:"Bearer "+env.CHATGPT_READ_TOKEN}});
 const api=await (await import("./analytics.js")).handleAnalyticsApi(internal,env);
 const data=await api.json();
 return response({jsonrpc:"2.0",id:body.id,result:{content:[{type:"text",text:JSON.stringify(data)}],isError:api.status>=400}});
}

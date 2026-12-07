const PROTOCOL = "2025-11-25";
const TOOLS = [
 {name:"get_overview",description:"Counts of the Garmin archive tables.",inputSchema:{type:"object",properties:{},additionalProperties:false}},
 {name:"get_catalog",description:"List available Garmin datasets and query limits.",inputSchema:{type:"object",properties:{},additionalProperties:false}},
 {name:"get_sync_status",description:"Get the latest Garmin sync run.",inputSchema:{type:"object",properties:{},additionalProperties:false}},
 {name:"list_activities",description:"List activities. Optional from/to dates must be paired; pagination bounded.",inputSchema:{type:"object",properties:{from:{type:"string",format:"date"},to:{type:"string",format:"date"},limit:{type:"integer",minimum:1,maximum:100},offset:{type:"integer",minimum:0,maximum:10000}},additionalProperties:false}},
 {name:"get_activity",description:"Get a single activity summary and bounded detail.",inputSchema:{type:"object",properties:{id:{type:"string"}},required:["id"],additionalProperties:false}},
 {name:"query_dataset",description:"Query an allowlisted Garmin dataset for a bounded date range.",inputSchema:{type:"object",properties:{dataset:{type:"string"},from:{type:"string",format:"date"},to:{type:"string",format:"date"},limit:{type:"integer",minimum:1,maximum:100},offset:{type:"integer",minimum:0,maximum:10000}},required:["dataset","from","to"],additionalProperties:false}},
 {name:"get_metrics_status",description:"Check whether all six normalized Garmin analytics views are installed and report their row counts.",inputSchema:{type:"object",properties:{},additionalProperties:false}},
 {name:"query_metrics",description:"Query normalized Garmin metrics (daily, sleep, hrv, hrv_summaries, weight, vo2) over a bounded date range.",inputSchema:{type:"object",properties:{metric:{type:"string",enum:["daily","sleep","hrv","hrv_summaries","weight","vo2"]},from:{type:"string",format:"date"},to:{type:"string",format:"date"},limit:{type:"integer",minimum:1,maximum:100},offset:{type:"integer",minimum:0,maximum:10000}},required:["metric","from","to"],additionalProperties:false}}
];
function validDate(s){if(typeof s!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;const d=new Date(s+"T00:00:00Z");return !Number.isNaN(d.getTime())&&d.toISOString().slice(0,10)===s;}
function validateToolArgs(name,args){
 if(!args||typeof args!=="object"||Array.isArray(args))return "arguments must be an object";
 const allowed={get_overview:[],get_catalog:[],get_sync_status:[],get_metrics_status:[],list_activities:["from","to","limit","offset"],get_activity:["id"],query_dataset:["dataset","from","to","limit","offset"],query_metrics:["metric","from","to","limit","offset"]}[name];
 if(!allowed)return "Unknown tool";
 if(Object.keys(args).some(k=>!allowed.includes(k)))return "Unexpected argument";
 if(["list_activities","query_dataset","query_metrics"].includes(name)){
  if((args.from!==undefined&&!validDate(args.from))||(args.to!==undefined&&!validDate(args.to)))return "Dates must use valid YYYY-MM-DD format";
  if(name==="query_dataset"&&(!args.from||!args.to))return "from and to are required";
  if(name==="query_metrics"&&(!args.from||!args.to))return "from and to are required";
  if(name==="query_metrics"&&!["daily","sleep","hrv","hrv_summaries","weight","vo2"].includes(args.metric))return "metric must be one of daily, sleep, hrv, hrv_summaries, weight, vo2";
  if((args.from&&!args.to)||(!args.from&&args.to))return "from and to must be provided together";
 }
 if(name==="get_activity"&&(typeof args.id!=="string"||!args.id.trim()))return "id is required";
 if(name==="query_dataset"&&(typeof args.dataset!=="string"||!args.dataset.trim()))return "dataset is required";
 if(args.limit!==undefined&&(!Number.isInteger(args.limit)||args.limit<1||args.limit>100))return "limit must be 1-100";
 if(args.offset!==undefined&&(!Number.isInteger(args.offset)||args.offset<0||args.offset>10000))return "offset must be 0-10000";
 return null;
}
const error=(code,message)=>({jsonrpc:"2.0",error:{code,message}});
function response(data,status=200){return new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json","cache-control":"no-store"}});}
export async function handleMcp(request,env,authVerified=false){
 if(new URL(request.url).pathname!=="/mcp")return null;
 if(request.method!=="POST")return response({error:"method_not_allowed"},405);
 const accept=request.headers.get("Accept")||"";
 if(!accept.includes("application/json")&&!accept.includes("text/event-stream"))return response({error:"unsupported_accept"},406);
 if(request.headers.get("Content-Type")?.split(";")[0].trim()!=="application/json")return response({error:"unsupported_content_type"},415);
 if(authVerified!==true)return response({error:"unauthorized"},401);
 const contentLength=Number(request.headers.get("Content-Length")||0);if(contentLength>32768)return response(error(-32600,"Request too large"),413);
 let raw;try{raw=await request.text();}catch{return response(error(-32700,"Parse error"),400);}if(new TextEncoder().encode(raw).length>32768)return response(error(-32600,"Request too large"),413);
 let body;try{body=JSON.parse(raw);}catch{return response(error(-32700,"Parse error"),400);}
 if(!body||body.jsonrpc!=="2.0"||typeof body.method!=="string"||(!("id" in body)&&!body.method.startsWith("notifications/")))return response(error(-32600,"Invalid request"),400);
 if(body.method==="initialize"){if(!body.params?.protocolVersion)return response(error(-32602,"protocolVersion required"));return response({jsonrpc:"2.0",id:body.id,result:{protocolVersion:PROTOCOL,capabilities:{tools:{}},serverInfo:{name:"Training Center Garmin",version:"1.0.0"}}});}
 if(body.method==="notifications/initialized"||body.method==="notifications/cancelled")return new Response(null,{status:202,headers:{"cache-control":"no-store"}});
 if(body.method==="ping")return response({jsonrpc:"2.0",id:body.id,result:{}});
 if(body.method==="tools/list"){if(!body.id)return new Response(null,{status:202,headers:{"cache-control":"no-store"}});return response({jsonrpc:"2.0",id:body.id,result:{tools:TOOLS}});}
 if(body.method!=="tools/call")return response(error(-32601,"Method not found"));
 const name=body.params?.name,args=body.params?.arguments||{};
 const validation=validateToolArgs(name,args);if(validation)return response({jsonrpc:"2.0",id:body.id,result:{isError:true,content:[{type:"text",text:validation}]} });
 const routes={
  get_overview:"/api/v1/overview",get_catalog:"/api/v1/catalog",get_sync_status:"/api/v1/sync-status",get_metrics_status:"/api/v1/metrics/status"
 };
 let path=routes[name];
 if(name==="list_activities"){
  path="/api/v1/activities";const q=new URLSearchParams();
  if(args.from||args.to){if(!args.from||!args.to)return response({jsonrpc:"2.0",id:body.id,result:{isError:true,content:[{type:"text",text:"from and to must be provided together"}]}});q.set("from",args.from);q.set("to",args.to);}
  if(args.limit!==undefined)q.set("limit",String(args.limit));if(args.offset!==undefined)q.set("offset",String(args.offset));if(q.size)path+="?"+q.toString();
 }else if(name==="get_activity"){
  if(typeof args.id!=="string"||!args.id)return response(error(-32602,"id is required"));path="/api/v1/activities/"+encodeURIComponent(args.id);
 }else if(name==="query_metrics"){
  const q=new URLSearchParams({metric:args.metric,from:args.from,to:args.to});if(args.limit!==undefined)q.set("limit",String(args.limit));if(args.offset!==undefined)q.set("offset",String(args.offset));path="/api/v1/metrics?"+q.toString();
 }else if(name==="query_dataset"){
  if(typeof args.dataset!=="string"||!args.from||!args.to)return response(error(-32602,"dataset, from and to are required"));
  const q=new URLSearchParams({from:args.from,to:args.to});if(args.limit!==undefined)q.set("limit",String(args.limit));if(args.offset!==undefined)q.set("offset",String(args.offset));path="/api/v1/datasets/"+encodeURIComponent(args.dataset)+"?"+q.toString();
 }
 if(!path)return response(error(-32602,"Unknown tool or invalid arguments"));
 const target=new URL(path,"https://internal.invalid");
 const internal=new Request(target,{method:"GET"});
 const api=await (await import("./analytics.js")).handleAnalyticsApi(internal,env,{authVerified:true});
 const data=await api.json();
 return response({jsonrpc:"2.0",id:body.id,result:{content:[{type:"text",text:JSON.stringify(data)}],isError:api.status>=400}});
}

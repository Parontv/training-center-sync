const DATASETS = new Set([
  "daily_summaries", "steps", "stress", "sleep", "hrv", "body_battery",
  "weight", "hydration", "vo2_max", "wellness_activity_summaries",
  "daily_heart_rate", "fitness_age", "spo2_acclimation", "activity_workouts",
  "food_logs"
]);
const MAX_PAGE = 100;
const MAX_RANGE_DAYS = 366;
const MAX_OFFSET = 10000;
const MAX_RAW_BYTES = 8000;
const MAX_RESPONSE_BYTES = 64 * 1024;
const json = (data, status=200) => {
 let payload=data;
 if(payload && Array.isArray(payload.rows)){
   let encoded=JSON.stringify(payload);
   while(new TextEncoder().encode(encoded).length>MAX_RESPONSE_BYTES && payload.rows.length){
     payload={...payload,rows:payload.rows.slice(0,-1),responseTruncated:true};
     if(Number.isInteger(payload.offset)) payload.nextOffset=payload.offset+payload.rows.length;
     encoded=JSON.stringify(payload);
   }
   if(new TextEncoder().encode(encoded).length>MAX_RESPONSE_BYTES){
     payload={ok:false,error:"response_too_large"};
     status=413;
   }
 }
 return new Response(JSON.stringify(payload), {status, headers:{"content-type":"application/json; charset=utf-8","cache":"no-store"}});
};
function validDate(v){if(typeof v!=="string"||!/\d{4}-\d{2}-\d{2}$/.test(v))return false;const d=new Date(v+"T00:00:00Z");return !Number.isNaN(d.getTime())&&d.toISOString().slice(0,10)===v;}
function boundedRange(from,to){if(!validDate(from)||!validDate(to)||from>to)return false;return (Date.parse(to+"T00:00:00Z")-Date.parse(from+"T00:00:00Z"))/86400000<MAX_RANGE_DAYS;}
function safeParseJson(value){try{return value==null?null:JSON.parse(value);}catch{return {parseError:true};}}
function boundedJson(value){if(value==null)return null;if(typeof value!=="string")return value;if(new TextEncoder().encode(value).length>MAX_RAW_BYTES)return {truncated:true,reason:"payload_exceeds_limit",maxBytes:MAX_RAW_BYTES};return safeParseJson(value);}
function nextDateExclusive(date){const d=new Date(date+"T00:00:00Z");d.setUTCDate(d.getUTCDate()+1);return d.toISOString().slice(0,10);}
function auth(_request,_env,authVerified=false){return authVerified===true;}
async function count(db,table){const row=await db.prepare("SELECT COUNT(*) AS n FROM "+table).first();return Number(row?.n||0);}
export async function handleAnalyticsApi(request,env,{authVerified=false}={}){
 const url=new URL(request.url); if(!url.pathname.startsWith("/api/v1/"))return null;
 if(request.method!=="GET")return json({error:"method_not_allowed"},405);
 if(!auth(request,env,authVerified))return json({error:"unauthorized"},401);
 if(!env.DB)return json({error:"database_unavailable"},503);
 try{
  if(url.pathname==="/api/v1/overview"){
   const [activities,details,daily,records,runs]=await Promise.all([count(env.DB,"activities"),count(env.DB,"activity_details"),count(env.DB,"daily_records"),count(env.DB,"garmin_records"),count(env.DB,"sync_runs")]);
   return json({ok:true,generatedAt:new Date().toISOString(),counts:{activities,activity_details:details,daily_records:daily,garmin_records:records,sync_runs:runs}});
  }
  if(url.pathname==="/api/v1/catalog")return json({ok:true,datasets:[...DATASETS].sort(),metrics:["daily","sleep","hrv","hrv_summaries","weight","vo2"],tables:["activities","activity_details","daily_records","garmin_records","sync_runs"],limits:{maxPageSize:MAX_PAGE,maxDateRangeDays:MAX_RANGE_DAYS,maxOffset:MAX_OFFSET,maxRawPayloadBytes:MAX_RAW_BYTES}});
  if(url.pathname==="/api/v1/sync-status"){
   const latest=await env.DB.prepare("SELECT started_at,finished_at,status,activities_seen,daily_records_seen,message,sync_type FROM sync_runs ORDER BY id DESC LIMIT 1").first();
   return json({ok:true,latestRun:latest||null});
  }
  if(url.pathname==="/api/v1/activities"){
   const from=url.searchParams.get("from"),to=url.searchParams.get("to");
   if((from||to)&&(!from||!to||!boundedRange(from,to)))return json({error:"invalid_date_range",maxDays:MAX_RANGE_DAYS},400);
   const requestedLimit=Number(url.searchParams.get("limit")||50),requestedOffset=Number(url.searchParams.get("offset")||0);if(!Number.isInteger(requestedLimit)||requestedLimit<1||!Number.isInteger(requestedOffset)||requestedOffset<0||requestedOffset>MAX_OFFSET)return json({error:"invalid_pagination",maxPageSize:MAX_PAGE,maxOffset:MAX_OFFSET},400);const limit=Math.min(MAX_PAGE,requestedLimit),offset=requestedOffset;
   const stmt=from?env.DB.prepare("SELECT activity_id,start_time_local,activity_type,activity_name,distance_m,duration_s,calories,average_hr,max_hr,first_seen_at,last_seen_at FROM activities WHERE start_time_local >= ? AND start_time_local < ? ORDER BY start_time_local DESC LIMIT ? OFFSET ?").bind(from,nextDateExclusive(to),limit,offset):env.DB.prepare("SELECT activity_id,start_time_local,activity_type,activity_name,distance_m,duration_s,calories,average_hr,max_hr,first_seen_at,last_seen_at FROM activities ORDER BY start_time_local DESC LIMIT ? OFFSET ?").bind(limit,offset);
   const result=await stmt.all();return json({ok:true,limit,offset,rows:result.results||[],nextOffset:(result.results||[]).length===limit?offset+limit:null});
  }
  const detail=url.pathname.match(/^\/api\/v1\/activities\/([^/]+)$/);
  if(detail){const id=decodeURIComponent(detail[1]);const [activity,raw]=await Promise.all([env.DB.prepare("SELECT activity_id,start_time_local,activity_type,activity_name,distance_m,duration_s,calories,average_hr,max_hr FROM activities WHERE activity_id=?").bind(id).first(),env.DB.prepare("SELECT source_endpoint,raw_json,retrieved_at FROM activity_details WHERE activity_id=?").bind(id).first()]);if(!activity)return json({error:"not_found"},404);return json({ok:true,activity,detail:raw?{source_endpoint:raw.source_endpoint,retrieved_at:raw.retrieved_at,data:boundedJson(raw.raw_json)}:null});}
  const datasetMatch=url.pathname.match(/^\/api\/v1\/datasets\/([^/]+)$/);
  if(datasetMatch){const dataset=decodeURIComponent(datasetMatch[1]);if(!DATASETS.has(dataset))return json({error:"dataset_not_allowed"},400);const from=url.searchParams.get("from"),to=url.searchParams.get("to");if(!from||!to||!boundedRange(from,to))return json({error:"invalid_date_range",maxDays:MAX_RANGE_DAYS},400);const requestedLimit=Number(url.searchParams.get("limit")||50),requestedOffset=Number(url.searchParams.get("offset")||0);if(!Number.isInteger(requestedLimit)||requestedLimit<1||!Number.isInteger(requestedOffset)||requestedOffset<0||requestedOffset>MAX_OFFSET)return json({error:"invalid_pagination",maxPageSize:MAX_PAGE,maxOffset:MAX_OFFSET},400);const limit=Math.min(MAX_PAGE,requestedLimit),offset=requestedOffset;const result=await env.DB.prepare("SELECT dataset,record_key,record_date,source_endpoint,raw_json,retrieved_at FROM garmin_records WHERE dataset=? AND record_date >= ? AND record_date <= ? ORDER BY record_date,record_key LIMIT ? OFFSET ?").bind(dataset,from,to,limit,offset).all();const rows=(result.results||[]).map(row=>({dataset:row.dataset,record_key:row.record_key,record_date:row.record_date,source_endpoint:row.source_endpoint,retrieved_at:row.retrieved_at,data:boundedJson(row.raw_json)}));return json({ok:true,dataset,from,to,limit,offset,rows,nextOffset:rows.length===limit?offset+limit:null});}

  if(url.pathname==="/api/v1/metrics/status"){
   const views=["vw_tc_daily_metrics","vw_tc_sleep_metrics","vw_tc_hrv_daily","vw_tc_hrv_summaries","vw_tc_weight_measurements","vw_tc_vo2_measurements"];
   const placeholders=views.map(()=>"?").join(",");
   const found=await env.DB.prepare("SELECT name FROM sqlite_master WHERE type='view' AND name IN ("+placeholders+")").bind(...views).all();
   const present=new Set((found.results||[]).map(row=>row.name));
   const missing=views.filter(name=>!present.has(name));
   const counts={};
   if(missing.length===0){
    const values=await Promise.all(views.map(async name=>({name,count:Number((await env.DB.prepare("SELECT COUNT(*) AS n FROM "+name).first())?.n||0)})));
    for(const item of values)counts[item.name]=item.count;
   }
   return json({ok:true,ready:missing.length===0,requiredViews:views.length,availableViews:views.length-missing.length,missing,counts});
  }
  if(url.pathname==="/api/v1/metrics"){
   const metric=url.searchParams.get("metric"),from=url.searchParams.get("from"),to=url.searchParams.get("to");
   const metricViews={
    daily:{view:"vw_tc_daily_metrics",date:"metric_date"},
    sleep:{view:"vw_tc_sleep_metrics",date:"COALESCE(garmin_calendar_date, archive_date)"},
    hrv:{view:"vw_tc_hrv_daily",date:"measurement_date"},
    hrv_summaries:{view:"vw_tc_hrv_summaries",date:"measurement_date"},
    weight:{view:"vw_tc_weight_measurements",date:"measurement_date"},
    vo2:{view:"vw_tc_vo2_measurements",date:"measurement_date"}
   };
   const spec=metricViews[metric];
   if(!spec)return json({error:"metric_not_allowed",allowed:Object.keys(metricViews)},400);
   if(!from||!to||!boundedRange(from,to))return json({error:"invalid_date_range",maxDays:MAX_RANGE_DAYS},400);
   const requestedLimit=Number(url.searchParams.get("limit")||50),requestedOffset=Number(url.searchParams.get("offset")||0);
   if(!Number.isInteger(requestedLimit)||requestedLimit<1||requestedLimit>MAX_PAGE||!Number.isInteger(requestedOffset)||requestedOffset<0||requestedOffset>MAX_OFFSET)return json({error:"invalid_pagination",maxPageSize:MAX_PAGE,maxOffset:MAX_OFFSET},400);
   const where=spec.date+" >= ? AND "+spec.date+" <= ?";
   const [total,result]=await Promise.all([
    env.DB.prepare("SELECT COUNT(*) AS total FROM "+spec.view+" WHERE "+where).bind(from,to).first(),
    env.DB.prepare("SELECT * FROM "+spec.view+" WHERE "+where+" ORDER BY "+spec.date+" DESC LIMIT ? OFFSET ?").bind(from,to,requestedLimit,requestedOffset).all()
   ]);
   const rows=result.results||[];
   return json({ok:true,metric,from,to,total:Number(total?.total||0),limit:requestedLimit,offset:requestedOffset,rows,nextOffset:requestedOffset+rows.length<Number(total?.total||0)?requestedOffset+rows.length:null});
  }
  return json({error:"not_found"},404);
 }catch(error){if(error instanceof URIError)return json({error:"invalid_path_encoding"},400);const message=String(error?.message||error);if(url.pathname==="/api/v1/metrics"&&/no such table|no such view/i.test(message))return json({ok:false,error:"analytics_views_not_deployed",message:"Apply the reviewed analytics views to D1 before querying normalized metrics."},503);console.error("Analytics API error",message.slice(0,200));return json({error:"internal_error"},500);}
}

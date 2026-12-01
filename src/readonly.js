import { handleAnalyticsApi } from "./analytics.js";
import { handleMcp } from "./mcp.js";

const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});

/** Dedicated read-only entrypoint for the isolated MCP Worker.
 * It intentionally excludes Garmin sync, export, dashboard, diagnostics,
 * and all mutation/admin routes from src/index.js.
 */
export default {
  async fetch(request,env){
    const url=new URL(request.url);
    if(url.pathname==="/health"&&request.method==="GET"){
      if(!env.DB)return json({ok:false,service:"training-center-mcp-readonly",storage:false},503);
      try{await env.DB.prepare("SELECT 1 AS connected").first();return json({ok:true,service:"training-center-mcp-readonly",storage:true});}
      catch{return json({ok:false,service:"training-center-mcp-readonly",storage:false},503);}
    }
    if(url.pathname==="/mcp")return handleMcp(request,env);
    if(url.pathname.startsWith("/api/v1/"))return handleAnalyticsApi(request,env);
    return json({error:"not_found"},404);
  }
};

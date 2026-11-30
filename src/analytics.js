// No transport by default. This module never imports a remote SDK.
// An adapter may be wired only after a separate privacy/measurement decision.
const events=new Set(['task_start','compression_success','compression_error','resize_offer','resize_accept','download_attempt']);
const booleans=new Set(['developer_test','target_relaxed','first_limit_met','current_limit_met','already_small','resized','primary_eligible','first_download_attempt']);
const enums={first_target_kind:['50','100','200','custom'],current_target_kind:['50','100','200','custom'],error_code:['target','unsupported','heic','corrupt','size','pixels','memory','batch','limit'],save_method:['share','preview_modal','download'],size_bucket:['under100KB','100KB-1MB','1MB-10MB'],duration_bucket:['under1s','1-5s','over5s']};
export function createAnalytics(adapter=null){
 return (name,payload={})=>{
  if(!events.has(name)||typeof adapter!=='function')return;
  const safe={name};
  for(const [key,value] of Object.entries(payload)){
   if(key==='task_id'&&typeof value==='string'&&/^[0-9a-f-]{36}$/.test(value))safe[key]=value;
   else if(booleans.has(key)&&typeof value==='boolean')safe[key]=value;
   else if(enums[key]?.includes(value))safe[key]=value;
  }
  try{adapter(Object.freeze(safe));}catch{/* Analytics must never block compression or a download. */}
 };
}

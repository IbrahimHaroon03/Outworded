// Stand-ins for Google's two casting scripts: one for the phone, one for the Chromecast.
export const SENDER = `(()=>{let s=null,st='NO_DEVICES_AVAILABLE',L=[],E=[];const set=x=>{st=x;L.forEach(f=>f({castState:x}))};window.setCast=set;window.castCalls=[];window.chrome=window.chrome||{};chrome.cast={AutoJoinPolicy:{ORIGIN_SCOPED:'o'}};
const c={setOptions(o){castCalls.push(['options',o])},getCastState:()=>st,addEventListener:(t,f)=>(t==='c'?L:E).push(f),getCurrentSession:()=>s,async requestSession(){castCalls.push(['ask']);if(window.castCancel)throw window.castCancel===true?'cancel':window.castCancel;s={sendMessage:(n,d)=>{castCalls.push(['send',n,d]);window.castSent=JSON.stringify([n,d])}};set('CONNECTED')},endCurrentSession(x){s=null;castCalls.push(['end',x]);set('NOT_CONNECTED')}};
window.castEnds=x=>{s=null;E.forEach(f=>f({sessionState:x,errorCode:'gone'}));set('NOT_CONNECTED')};
window.cast={framework:{CastState:{NO_DEVICES_AVAILABLE:'NO_DEVICES_AVAILABLE'},CastContextEventType:{CAST_STATE_CHANGED:'c',SESSION_STATE_CHANGED:'s'},CastContext:{getInstance:()=>c}}};window.__onGCastApiAvailable(true)})()`;
export const RECEIVER = `(()=>{const H={};window.castEvents={};window.castCalls=[];const c={addCustomMessageListener:(n,f)=>H[n]=f,addEventListener:(t,f)=>castEvents[t]=f,getPlayerManager:()=>({load:q=>{castCalls.push(['load',q.media.contentId,q.media.contentType,q.media.streamType]);return Promise.resolve()}}),start(o){castCalls.push(['start',o.disableIdleTimeout,o.maxInactivity,o.skipPlayersLoad,o.mediaElement&&o.mediaElement.id])},stop(){castCalls.push(['stop'])}};
window.fromPhone=(n,d)=>H[n]({data:d,senderId:'a'});window.cast={framework:{messages:{LoadRequestData:class{},MediaInformation:class{},GenericMediaMetadata:class{},StreamType:{NONE:'NONE',BUFFERED:'BUFFERED'}},system:{MessageType:{JSON:'JSON'},EventType:{SENDER_DISCONNECTED:'sd',SHUTDOWN:'shutdown'}},CastReceiverOptions:class{},CastReceiverContext:{getInstance:()=>c}}}})()`;
export const useCast = world => {
  world.outside = {
    'https://www.gstatic.com/cv/js/sender/v1/cast_sender.js?loadCastFramework=1': SENDER,
    'https://www.gstatic.com/cast/sdk/libs/caf_receiver/v3/cast_receiver_framework.js': RECEIVER,
  };
};

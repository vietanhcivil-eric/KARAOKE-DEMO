/* Nén MP3 ở luồng riêng để màn hình không đứng. lamejs giữ nguyên thành file rời theo giấy phép LGPL-3.0. */
importScripts('lamejs.iife.js');let enc,out=[];
onmessage=({data:d})=>{if(d.ch){enc=new lamejs.Mp3Encoder(d.ch,d.rate,d.kbps);out=[];return}
 if(d.l){const N=1152;for(let i=0;i<d.l.length;i+=N){const b=d.r?enc.encodeBuffer(d.l.subarray(i,i+N),d.r.subarray(i,i+N)):enc.encodeBuffer(d.l.subarray(i,i+N));if(b.length)out.push(new Uint8Array(b))}return postMessage({n:1})}
 const b=enc.flush();if(b.length)out.push(new Uint8Array(b));postMessage({done:new Blob(out,{type:'audio/mpeg'})});out=[]};

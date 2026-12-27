// The micro:bit on a USB cable (the remote, or the one on the car) tells the page when the blue button is pressed.
// Silent for 5 s: the cable is opened again by itself.
// Lines from the micro:bit:  F<number> = shot,  HR / HC = "I am alive" from the remote / the car, once a second.
const Link=(()=>{
const MB={usbVendorId:0x0d28},st={on:false,alive:0,who:''};let shot=()=>{},say=()=>{},lastN=-1,lastT=0,buf='',busy=false;
const can=()=>'serial'in navigator||'usb'in navigator;
function eat(s){buf+=s;let i;while((i=buf.search(/[\r\n]/))>=0){const l=buf.slice(0,i).trim();buf=buf.slice(i+1);let m;
  if(m=/^F(\d+)$/.exec(l)){const n=+m[1],t=performance.now();st.alive=t;if(n!==lastN||t-lastT>1500){lastN=n;lastT=t;shot()}}
  else if(m=/^H([RC])/.exec(l)){st.alive=performance.now();st.who=m[1]}}if(buf.length>400)buf=''}
async function serial(port){await port.open({baudRate:115200});up();const d=new TextDecoder();try{for(;;){const r=st.rd=port.readable.getReader();try{for(;;){const{value,done}=await r.read();if(done)return;eat(d.decode(value,{stream:true}))}}finally{r.releaseLock()}}}catch(e){}finally{down();try{await port.close()}catch(e){}}}
async function usb(dev){const t=new DAPjs.DAPLink(new DAPjs.WebUSB(dev));await t.connect();await t.setSerialBaudrate(115200);t.on(DAPjs.DAPLink.EVENT_SERIAL_DATA,eat);up();try{await t.startSerialRead(15)}catch(e){}finally{down();try{await t.disconnect()}catch(e){}}}
const up=()=>{st.on=true;st.alive=0;st.t0=performance.now();buf=''},down=()=>{st.on=false};
const S='serial'in navigator&&!/Android/i.test(navigator.userAgent); // computer: serial port. Android phone: WebUSB
const run=d=>{if(busy)return;busy=true;(S?serial(d):usb(d)).catch(e=>{say('error',e.message)}).finally(()=>{busy=false})};
async function known(){try{const l=S?(await navigator.serial.getPorts()).filter(p=>p.getInfo().usbVendorId===0x0d28):'usb'in navigator?(await navigator.usb.getDevices()).filter(d=>d.vendorId===0x0d28):[];if(l[0]&&!busy)run(l[0])}catch(e){}}
return{can,st,
 init(onShot,onState){shot=onShot;say=onState||say;if(can()){known();setInterval(()=>{if(!busy)known();else if(S&&st.on&&st.rd&&performance.now()-(st.alive||st.t0)>5000)st.rd.cancel().catch(()=>{})},2000)}setInterval(()=>say(this.state()),500)},
 async pick(){const d=S?await navigator.serial.requestPort({filters:[MB]}):await navigator.usb.requestDevice({filters:[{vendorId:0x0d28}]});run(d)},
 state(){if(!can())return'no';if(!st.on)return'off';const t=performance.now();return t-(st.alive||st.t0)<3500?(st.alive?'ok':'wait'):'silent'},test:eat}})();

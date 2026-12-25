import * as THREE from "three";
import {hex} from "./devices";

// Move on an arc around the target. Linear interpolation between eyes can
// pass through the board, especially after orbiting to its far side.
export function cameraPose(camera, target) {
  return {
    target:target.clone(),
    eye:new THREE.Spherical().setFromVector3(camera.position.clone().sub(target)),
    zoom:camera.zoom,
    orthographic:!!camera.isOrthographicCamera,
    span:camera.isOrthographicCamera
      ? (camera.top-camera.bottom)/camera.zoom
      : camera.position.distanceTo(target)*2*Math.tan(camera.fov*Math.PI/360)/camera.zoom,
  };
}

export function glide(camera, target, from, duration) {
  const to=cameraPose(camera,target);
  if(from.orthographic!==to.orthographic){
    // Match the framing at the target plane when changing projection.
    if(to.orthographic){
      from.zoom=(camera.top-camera.bottom)/from.span;
      from.eye.radius=to.eye.radius;
    }else{
      from.zoom=1;
      from.eye.radius=from.span/(2*Math.tan(camera.fov*Math.PI/360));
    }
  }
  const eye=new THREE.Spherical();
  const angle=to.eye.theta-from.eye.theta;
  const turn=Math.atan2(Math.sin(angle),Math.cos(angle));
  const start=performance.now();
  const update=(now)=>{
    const t=THREE.MathUtils.clamp((now-start)/duration,0,1);
    const k=t*t*(3-2*t);
    target.lerpVectors(from.target,to.target,k);
    eye.set(THREE.MathUtils.lerp(from.eye.radius,to.eye.radius,k),
      THREE.MathUtils.lerp(from.eye.phi,to.eye.phi,k),from.eye.theta+turn*k);
    camera.position.setFromSpherical(eye).add(target);
    if(camera.isOrthographicCamera){
      camera.zoom=THREE.MathUtils.lerp(from.zoom,to.zoom,k);
      camera.updateProjectionMatrix();
    }
    return t<1;
  };
  update(start);
  return {update,to};
}

// Each moving highlight uses the original jumper curve, including bends
// and shared bus connections. Coalesce bursts instead of queuing transfers.
function wirePulse(group, path) {
  const steps=72, sides=6;
  const geo=new THREE.TubeGeometry(path, steps, 1.03, sides, false);
  const mat=new THREE.MeshBasicMaterial({color:0xf1ffff,transparent:true,opacity:.98,toneMapped:false,depthWrite:false});
  const pulse=new THREE.Mesh(geo,mat);
  pulse.castShadow=false;
  group.add(pulse);
  pulse.visible=false;
  let start=-Infinity,back=false;
  return {
    trigger(now,reverse){
      if(now-start<460)return;
      start=now;
      back=reverse;
    },
    draw(now,enabled){
      const t=(now-start)/420;
      if(t>=1 || !enabled){
        start=-Infinity;
        pulse.visible=false;
        return false;
      }
      pulse.visible=true;
      const head=Math.round((back?1-t:t)*(steps+12));
      const first=Math.max(0,head-12);
      geo.setDrawRange(first*sides*6,Math.max(0,Math.min(steps,head)-first)*sides*6);
      mat.opacity=Math.min(1,Math.max(0,Math.min(t,1-t)*7));
      return true;
    }
  };
}

export function componentMotion(group,device,part) {
  const {kind,ce,address}=part;
  const bus=ce!=null?"CE"+ce:address!=null?hex(address):null;
  const pulse=device.wire && wirePulse(group,device.wire);
  const duration={button:65,led:90,servo:240}[kind];
  let value, displayed=0, origin=0, start=0, moving=false;
  return {
    receive(next,transactions,enabled,running) {
      if(duration)next=kind==="servo"?(Number(next)||.075):Number(next||0);
      const now=performance.now();
      const changed=value!==next;
      if(enabled && running && pulse){
        if(bus){
          const transfer=transactions.find(row=>row.device===bus);
          if(transfer) pulse.trigger(now,transfer.op==="READ" || kind==="adc");
        }else if(changed && (value!==undefined || next)){
          pulse.trigger(now,kind==="button"||kind==="pir");
        }
      }
      if(!changed)return;
      value=next;
      if(!duration) {
        device.set(next);
        return;
      }
      // Interpolate the visual position only. The simulator keeps the original
      // GPIO values and timestamps, including fast PWM changes.
      value=Number(next);
      if(kind==="servo" && !value)value=.075;
      if(kind==="servo" && !displayed)displayed=.075;
      origin=displayed;
      start=now;
      moving=true;
    },
    draw(now,reduce,signals){
      const flowing=pulse?.draw(now,signals&&!reduce);
      if(moving){
        const progress=reduce?1:THREE.MathUtils.clamp((now-start)/duration,0,1);
        const eased=kind==="servo"?progress*progress*(3-2*progress):1-(1-progress)**3;
        displayed=THREE.MathUtils.lerp(origin,value,eased);
        device.set(displayed);
        moving=progress<1;
      }
      return moving||flowing;
    }
  };
}

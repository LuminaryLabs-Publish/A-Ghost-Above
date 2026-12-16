import {XRDevice,metaQuest3} from 'iwer'
window.device=new XRDevice(metaQuest3)
device.installRuntime({forceInstall:true})
const original=XRFrame.prototype.getViewerPose
window.ticks=0
XRFrame.prototype.getViewerPose=function(...args){const v=original.apply(this,args);if(v){window.eyes=v.views.map(x=>x.eye);window.ticks++}return v}

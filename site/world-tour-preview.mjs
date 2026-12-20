// Dữ liệu trình diễn riêng. Không đọc hồ sơ, không gọi lõi trận hoặc ghi tiến trình.
import { mountTour } from './world-tour-ui.mjs';

const agenda = [
 ['cipu-open','Cipu Open','Hà Nội','ciputra',false,'Vừa',[40,70,100],100,''],
 ['park-series','Park Series','Đà Nẵng','park',false,'Vừa',[50,110,165,200],165,''],
 ['lantern-masters','Lantern Masters','Hội An','lantern',true,'Vừa',[80,180,280,350],180,''],
 ['arena-finals','Vietnam Finals','TP.HCM','hall',false,'Khó',[120,270,410,500],0,'Cần 500 điểm và 1 cúp Tour.'],
 ['singapore-open','Singapore Open','Singapore','',true,'Khó',[140,320,480,600],0,'Hoàn thành Vietnam Finals và đạt 900 điểm.'],
 ['tokyo-masters','Tokyo Masters','Tokyo','',false,'Khó',[170,400,600,750],0,'Hoàn thành Singapore Open và đạt 1.350 điểm.'],
 ['paris-invitational','Paris Invitational','Paris','',true,'Khó',[200,480,720,900],0,'Hoàn thành Tokyo Masters và đạt 1.950 điểm.'],
 ['world-finals','World Finals','New York','',false,'Pro',[250,640,960,1200],0,'Hoàn thành Paris, đạt 2.600 điểm và có 1 cúp quốc tế.']
];

function demo(after=false) {
 const events=agenda.map(([id,name,city,court,dbl,level,pointsTable,best,unlockReason],i)=>({
   id,name,city,court,dbl,level,pointsTable,tier:i+1,max:pointsTable.at(-1),
   best:i===2&&after?280:best,titles:i===0?1:0,unlocked:i<3||(after&&i===3),unlockReason,
   lockedChar:i===2?'moon':null,lockedMate:i===2?'ian':null,
   roundName:i===2?(after?'Chung kết':'Bán kết'):null
 }));
 return {events,points:after?545:445,titles:1,activeEventId:'lantern-masters'};
}
const host=location.hostname;
if(['localhost','127.0.0.1','[::1]'].includes(host)||/^[a-z0-9-]+\.pik-game\.pages\.dev$/.test(host)){
 const sample={eventId:'lantern-masters',roundName:'Bán kết',sa:11,sb:8,won:true,
   pointsGained:100,mastery:{xpGained:10},unlocked:['arena-finals']};
 mountTour(document.querySelector('#tourPreview'),demo(),{
   example:()=>({summary:demo(true),result:sample}),
   reset:()=>demo(),exit:()=>location.assign('/')
 });
}

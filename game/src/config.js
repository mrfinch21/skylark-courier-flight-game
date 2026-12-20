// Skylark Courier: shared constants, missions and palette.
export const WORLD = {
  runwayHalfWidth: 34, runwayHalfLength: 650, ringRadius: 46,
  ceiling: 2600, stallSpeed: 34, maxSpeed: 118,
};
export const MISSIONS = [
  { id: 1, name: "Ring Run", time: "day",
    brief: "Thread all 8 sky-rings over Ember Coast, then land on runway 36.",
    rings: [[0,260,1500],[420,340,2300],[950,430,3000],[900,520,3900],
            [250,470,4700],[-520,390,5200],[-900,300,4300],[-450,240,3000]] },
  { id: 2, name: "Coastal Courier", time: "golden",
    brief: "Low courier checkpoints along the coast. Mind fuel, then land.",
    rings: [[-700,180,1200],[-1250,150,2200],[-1500,210,3400],[-900,260,4500],
            [-100,300,5200],[700,260,4600],[650,200,3200],[150,180,1900]] },
  { id: 3, name: "Dusk Rescue", time: "dusk",
    brief: "Follow the rescue beacons at dusk and bring the Skylark home.",
    rings: [[500,300,1400],[1100,420,2400],[1500,560,3700],[800,640,4900],
            [-200,560,5600],[-1100,430,4800],[-1300,320,3400],[-500,250,2100]] },
];
export const PALETTES = {
  day:    { skyTop:"#2f7fd0", skyMid:"#8fd0f2", skyLow:"#e8f6ff", sun:"#fff3b0",
            fog:"rgba(190,225,250,", water:"#1b6fa8", waterHi:"#3fa7d6" },
  golden: { skyTop:"#3a5f9e", skyMid:"#e8a56b", skyLow:"#ffe3b3", sun:"#ffd27a",
            fog:"rgba(245,205,160,", water:"#27648f", waterHi:"#e8a56b" },
  dusk:   { skyTop:"#1c2a5e", skyMid:"#7a4a8e", skyLow:"#f2a65a", sun:"#ffb36b",
            fog:"rgba(180,140,190,", water:"#1d3f6e", waterHi:"#7a6bb0" },
};
export const clamp = (v,a,b)=>Math.max(a,Math.min(b,v));
export const lerp = (a,b,t)=>a+(b-a)*t;
export const wrapAngle = a=>{ while(a>Math.PI)a-=2*Math.PI; while(a<-Math.PI)a+=2*Math.PI; return a; };
export const deg = r=>((r*180/Math.PI)%360+360)%360;

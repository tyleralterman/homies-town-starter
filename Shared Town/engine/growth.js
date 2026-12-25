// How the land grows. The first 218 plots are the original survey. When they are
// full the valley gets longer downstream, one ward at a time. The plots and lanes
// of every ward are in wards.js, made once by land/rules.js. A plot number always
// means the same spot, so growing never moves anyone.
// edge: how far south the first picture reaches. step: how much each ward adds.
const growth={wards:4,first:218,edge:133.4,step:48.52,rise:.625}
// Past the old southern woods the river straightens and the hills roll gently.
function farRiver(z,old){const f=Math.max(0,Math.min(1,(z-116)/34));return old+(f*f*(3-2*f))*(.15*z+17+9*Math.sin((z-126)*.043)-old)}
function farLand(u,d,old){const f=Math.max(0,Math.min(1,(d-116)/24));return old+(f*f*(3-2*f))*(2.35+.75*Math.sin(u*.061+d*.043)+.5*Math.sin(d*.105-u*.033)-old)}

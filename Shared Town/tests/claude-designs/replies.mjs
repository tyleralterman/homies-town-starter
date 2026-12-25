// Replies written by Claude from the same instructions the server sends, in a shorthand.
// zone shape colour x y z w h d tilt [m = mirrored]
const P=(zone,text)=>text.trim().split('\n').map(l=>{const [shape,color,...r]=l.trim().split(/\s+/),m=r[7]==='m',[x,y,z,w,h,d,tilt]=r.map(Number);return {zone,shape,color,x,y,z,w,h,d,tilt:tilt||0,mirror:m}})
const E=o=>Object.entries(o).map(([key,value])=>({key,value:String(value)}))
export const replies={
teapot:{plan:'Round blue-banded porcelain pot, curved spout right, loop handle left, gold knob.',
 edits:E({shape:'custom',windows:'round',trimColor:'#f2b63c'}),parts:P('houseArt',`
 oval #f7f3ea 0 10 0 14.4 14 13 0
 box #f7f3ea .1 4.9 3.4 13.8 9.8 8 0
 box #2f62b5 .1 .5 3.4 14.1 1 7.9 0
 box #2f62b5 .1 9.9 3.3 14.2 .7 8 0
 tube #2f62b5 0 1 -1.5 12 2 10 0
 oval #2f62b5 0 16.4 0 8.6 1.5 8 0
 oval #f7f3ea 0 17 0 7.2 3 6.6 0
 oval #f2b63c 0 19 0 2.6 2.6 2.6 0
 tube #f7f3ea 7 9.6 0 3.4 5 3.4 -50
 tube #f7f3ea 8.7 13 0 2.5 5 2.5 -8
 tube #2f62b5 9 15.4 0 3.1 .9 3.1 -8
 ring #2f62b5 -7 11 0 6.6 9 6 0
 oval #2f62b5 0 13 5.6 2.6 2.6 1.6 0
 oval #f2b63c 0 13 6.3 1.1 1.1 .8 0
 oval #2f62b5 3 12.8 5.2 1.7 1.7 1.5 0 m
 oval #2f62b5 5 12.2 4.1 1.2 1.2 1.4 0 m`)},
treehouse:{plan:'Fat oak trunk and leafy crown carrying a crooked red-roofed cabin, rope bridge and lanterns.',
 edits:E({shape:'custom',windows:'arched',trimColor:'#ffe3a3'}),parts:P('houseArt',`
 box #8a5231 .5 4.4 1.7 13.4 9.2 8 0
 tube #7a4a2b 0 6 -3 11 12 9 0
 cone #7a4a2b 6 1.8 -1 5 4.4 5 0 m
 box #5e3820 -1 9.2 .9 15 .9 9 0
 box #e0a663 -2 12.2 .6 7.6 5.6 6.6 5
 box #cf3b32 -4.5 16 .6 6.6 .9 8 42
 box #b92f2a .1 16.1 .6 6.6 .9 8 -36
 box #ffe3a3 -2 12.3 3.9 2.9 2.9 .4 5
 box #275260 -2 12.3 4 2.2 2.2 .5 5
 oval #3f8f4a -5 16 -5.4 9 9 7 0
 oval #4fa556 5 16.6 -5 9 9 7 0
 oval #6cbb5a 0 19 -5 10 7 7 0
 tube #5e3820 9.6 6.5 2 1.1 13 1.1 0
 box #e0b06c 7.3 10 2 1 .5 4.4 -14
 box #e0b06c 8.4 9.7 2 1 .5 4.4 0
 box #e0b06c 9.6 10 2 1.2 .5 4.4 14
 tube #f3dba6 6.2 12 3.3 .35 6.6 .35 82
 tube #f3dba6 6.2 12 .7 .35 6.6 .35 82
 tube #5e3820 -7.6 8 4 .3 2 .3 0
 oval #ff9a2e -7.6 6.4 4 2 2.6 1.6 0
 oval #ff9a2e 9.4 14 2 2.2 2.6 2.2 0`)},
observatory:{plan:'Purple walls, silver dome with a dark slit, big brass telescope angled out, gold stars.',
 edits:E({shape:'custom',windows:'round',trimColor:'#f5c04a'}),parts:P('houseArt',`
 tube #6b3fa0 0 6 -1 15.6 12 13 0
 box #7d4db8 0 4.6 3 12.4 9.2 7 0
 box #f5c04a 0 9.4 2.9 13 .7 7 0
 tube #f5c04a 0 12.2 -1 16.4 1 14 0
 oval #cdd5df 0 12.6 -1 15 13 13 0
 oval #343a58 0 12.6 -1 3.2 13.5 13.5 -12
 tube #c98a2b 3.4 17.2 2 3.2 8 3.2 -48
 tube #a86f1f 1.4 15.4 2 3.8 1.2 3.8 -48
 tube #f5c04a 6.2 19.7 2 4.2 1.6 4.2 -48
 oval #9fe3f2 6.9 20 2 3 1.2 3 -48
 oval #ffd34d -4.6 10.8 4.6 .9 2.6 1.4 0 m
 oval #ffd34d -4.6 10.8 4.6 .9 2.6 1.4 60 m
 oval #ffd34d -4.6 10.8 4.6 .9 2.6 1.4 120 m
 oval #ffd34d 0 11 5.6 1 3 1.4 0
 oval #ffd34d 0 11 5.6 1 3 1.4 60
 oval #ffd34d 0 11 5.6 1 3 1.4 120`)},
mushroom:{plan:'The named mushroom with mint stem, red cap, round windows and roses.',edits:E({shape:'mushroom',paint:'#91d5b0',roof:'#d63a35',trimColor:'#fff1c8',windows:'round',grounds:'roses'}),parts:[]},
whale:{plan:'Side-on rounded blue whale, eye and smile at the left, white belly, raised flukes and a spout.',
 edits:E({shape:'custom',windows:'round',trimColor:'#ffd98a'}),parts:P('houseArt',`
 oval #3f86c6 -1.4 10.2 0 17 14.4 12.4 0
 oval #f4f7f2 -2 5.8 .5 15.4 9.6 12 0
 box #f4f7f2 .8 5.1 3.4 14.6 10.2 7.4 0
 box #3f86c6 .8 10.4 3.2 15 .8 7.6 0
 oval #14233b -5.4 13 4.5 2 2.3 1.6 0
 oval #ffffff -5.7 13.6 5.2 .8 .9 .7 0
 oval #ff9fb0 -7.2 11.4 4 1.8 1 1.2 0
 oval #3f86c6 6 11 -1 7 6 7 45
 oval #3f86c6 7.6 14.6 -1 3.4 7 3.6 -4
 oval #2f6eac 5.7 18.4 -1 5.6 2.4 3.4 -32
 oval #2f6eac 9.5 18.4 -1 5.6 2.4 3.4 32
 oval #2f6eac -8.3 5.4 3 4.6 1.8 4 40
 tube #7ed4ee -2 17.4 0 1.5 5 1.5 0
 oval #7ed4ee -3.8 19.6 0 4.8 1.8 1.8 30
 oval #7ed4ee -.2 19.6 0 4.8 1.8 1.8 -30
 oval #d8f6fc -5.6 18 0 1.7 2.1 1.7 0
 oval #d8f6fc 1.6 18 0 1.7 2.1 1.7 0`)},
icecastle:{plan:'Icy blue keep, four pointed corner spires and a pink flag.',
 edits:E({shape:'custom',windows:'arched',trimColor:'#ffffff'}),parts:P('houseArt',`
 box #9fd6f0 0 5 0 13 10 10 0
 box #b9e4f7 0 4.6 4 12.6 9.2 5 0
 box #f1fbff 0 10 1 13.4 .9 11 0
 tube #86c8ea -6.6 6.5 2.6 4 13 4 0 m
 cone #4d9fd6 -6.6 16.2 2.6 5.2 7.4 5.2 0 m
 tube #86c8ea -5 8 -3.6 4 16 4 0 m
 cone #4d9fd6 -5 19.4 -3.6 5.2 7.4 5.2 0 m
 tube #ffffff -6.6 12.8 2.6 4.7 .8 4.7 0 m
 tube #ffffff -5 15.8 -3.6 4.7 .8 4.7 0 m
 box #9fd6f0 0 12.4 -1 5.6 5 5 0
 box #f1fbff 0 15 -1 6.2 .8 5.6 0
 tube #ffffff 0 18 -1 .5 6 .5 0
 box #ff5fa6 2.1 19.6 -1 4 2.6 .5 0
 box #f1fbff -4.2 11.2 5.4 1.6 1.8 1.2 0 m
 box #f1fbff 0 11.2 5.4 1.6 1.8 1.2 0
 cone #dff5ff -4.4 8.4 6 1 2 .8 180 m
 cone #dff5ff -2.6 8.6 6 .8 1.4 .8 180 m`)},
axolotl:{plan:'Lavender wide head with three pink feathery gills a side, yellow raincoat, round watermelon slice.',
 edits:E({outfit:'coat',shirt:'#f6c62f',bottoms:'#3d6f8e',shoes:'#e9a61c',lining:'#fff1c8',pattern:'Plain',mask:'custom',pace:'soar'}),parts:[...P('headArt',`
 oval #b99ae6 0 0 0 14.6 13 13 0
 oval #d3bdf2 0 -2.6 2.2 12 6.4 10.8 0
 oval #1f1838 3.8 1 5 2.4 2.8 1.8 0 m
 oval #ffffff 3.4 1.8 5.9 1 1 .7 0 m
 oval #ff7fae 7.4 5.6 -1 7.4 2.6 2 40 m
 oval #ff7fae 8.2 .8 -1 6.6 2.6 2 8 m
 oval #ff7fae 7.4 -3.8 -1 6 2.4 2 -30 m
 oval #ff4f92 9.4 7.4 -.4 2.2 4.4 1.6 40 m
 oval #ff4f92 10.6 1.2 -.4 2.2 4.4 1.6 8 m
 oval #ff4f92 9 -5 -.4 2 3.8 1.6 -30 m
 oval #ff9fc1 5 -2 5.4 2 1.2 1.2 0 m`),...P('rideArt',`
 tube #247a38 0 -3 0 19 3 22 0
 tube #5fb552 0 -1.7 0 18.4 1 21.4 0
 tube #f3f7d6 0 -1.3 0 17.4 1 20.4 0
 tube #ef4455 0 -1 0 15.8 1 18.8 0
 oval #2a1a1f 6 -.5 2.6 1 .3 1.8 0 m
 oval #2a1a1f 6 -.5 -2.6 1 .3 1.8 0 m
 oval #2a1a1f 3.4 -.5 6.4 1 .3 1.8 0 m
 oval #2a1a1f 3.4 -.5 -6.4 1 .3 1.8 0 m
 oval #2a1a1f 0 -.5 7.6 1 .3 1.8 0
 oval #2a1a1f 0 -.5 -7.6 1 .3 1.8 0
 oval #2a1a1f 3.2 -.5 3.4 .9 .3 1.5 0 m`)]},
wizard:{plan:'Tall, long white beard, starry midnight hat, purple coat and cape.',
 edits:E({height:'taller',outfit:'coat',shirt:'#6c3fa8',bottoms:'#2b2350',shoes:'#c9962f',lining:'#3b2a6e',pattern:'Plain',facialHair:'full',locks:'#f4f1ea',style:'short',hat:'wizard',hatColor:'#1c2a63',metal:'#f3bd3f',back:'cape',backColor:'#4a2a86'}),parts:[...P('hatArt',`
 oval #ffd45c -2.4 11 6 .8 2.8 1.4 0
 oval #ffd45c -2.4 11 6 .8 2.8 1.4 60
 oval #ffd45c -2.4 11 6 .8 2.8 1.4 120
 oval #ffd45c 2.8 13 4.6 .7 2.4 1.4 0
 oval #ffd45c 2.8 13 4.6 .7 2.4 1.4 60
 oval #ffd45c 2.8 13 4.6 .7 2.4 1.4 120
 oval #ffd45c -1.4 16.4 3.4 .6 1.8 1.4 0
 oval #ffd45c -1.4 16.4 3.4 .6 1.8 1.4 60
 oval #ffd45c -1.4 16.4 3.4 .6 1.8 1.4 120`),...P('bodyArt',`
 oval #f4f1ea 0 8 5.4 7 8 3 0
 oval #ffffff 0 4 5.8 5 9 2.6 0
 oval #e6e2dc 1.6 5 5.8 2 9 2.4 -8 m
 cone #f4f1ea 0 -1.6 5.8 3.4 5 2 180`)]},
chef:{plan:'Red curls, tall puffed white toque, round glasses and a striped apron.',
 edits:E({style:'curls',locks:'#c8442a',glasses:'true',frames:'round',metal:'#3a2c2a',outfit:'tee',shirt:'#f6f1e6',bottoms:'#2c3350',shoes:'#22222c',pattern:'Plain'}),parts:[...P('hatArt',`
 tube #ffffff 0 9.6 -.5 14.6 6 14 0
 tube #dfe6ee 0 7.4 -.5 15 1.4 14.4 0
 oval #ffffff 0 14.6 -.5 12 7 12 0
 oval #fbfbf8 -5 14 .5 9 6.6 10 0
 oval #fbfbf8 5 14 .5 9 6.6 10 0
 oval #f2f4f6 0 14.4 4.4 8 6 7 0`),...P('bodyArt',`
 box #2f6fb3 0 -3 4.4 10 15 1 0
 box #ffffff -3 -3 4.5 1.4 15.1 1.1 0 m
 box #ffffff 0 -3 4.5 1.4 15.1 1.1 0
 box #2f6fb3 -3.4 5.6 3.7 1 4 1 -6 m
 box #f4c04a 0 -4.6 5 5.4 3 .7 0
 tube #2f6fb3 0 -3.6 0 12.2 1 9 0`)]},
beekeeper:{plan:'Yellow bee head with antennae, black-and-yellow striped top, small pale wings.',
 edits:E({mask:'custom',outfit:'tee',shirt:'#f7c22b',bottoms:'#2b2024',shoes:'#f7c22b',pattern:'Plain',back:'fairy',backColor:'#cdeffa',metal:'#ffffff'}),parts:[...P('headArt',`
 oval #f7c22b 0 0 0 14 13 13 0
 oval #2b2024 0 4.4 -.8 11 5.4 11 0
 oval #2b2024 4 0 4.9 3 3.8 2.4 0 m
 oval #ffffff 3.4 1 6 1 1.2 .8 0 m
 oval #ff9d7a 5 -3 4.6 2 1.2 1.2 0 m
 tube #2b2024 3.2 7.6 0 .8 4 .8 -22 m
 oval #2b2024 4 9.4 0 2.4 2.4 2.4 0 m`),...P('bodyArt',`
 tube #2b2024 0 4.6 0 12.8 2.4 8.9 0
 tube #2b2024 0 .2 0 12 2.4 8.4 0
 tube #2b2024 0 -4 0 11.4 2.2 8.4 0`)]},
cactus:{plan:'Ribbed green cactus head with side arms, pink flower and sunglasses, green suit.',
 edits:E({mask:'custom',outfit:'suit',shirt:'#2f7d4f',bottoms:'#24603d',shoes:'#e8c26a',lining:'#f3ead2',pattern:'Plain',glasses:'true',frames:'sunglasses',metal:'#1c1c26'}),parts:P('headArt',`
 oval #4fa85a 0 0 0 11 15 11 0
 oval #3b8b49 2.4 0 2.6 1 13 5.8 0 m
 oval #3b8b49 0 0 3 1 14 5.6 0
 oval #4fa85a 6.6 -1 0 4 2.6 3 0 m
 oval #4fa85a 8 1.4 0 2.8 5 2.8 0 m
 oval #ff78ad 0 8.2 0 3 4 2 0
 oval #ff78ad 1.8 7.8 0 3 4 2 -48 m
 oval #ff9cc6 0 7.8 1.4 3 3 2 0
 oval #ffd34d 0 8.2 1.8 1.6 1.6 1.4 0
 cone #fff3cf 4.6 3 3 .5 1.4 .5 -60 m
 cone #fff3cf 4.8 -3.4 3 .5 1.4 .5 -100 m`)},
snail:{plan:'Black bob, silver hoops, red dress, standing on an orange snail with a coiled shell.',
 edits:E({style:'bob',locks:'#17131c',earrings:'hoops',metal:'#d5dbe3',outfit:'dress',shirt:'#d42f3a',lining:'#d42f3a',bottoms:'#d42f3a',shoes:'#8e1c2b',pattern:'Plain',pace:'soar'}),parts:P('rideArt',`
 oval #ffd29a 0 -7 1.5 9.6 3 25 0
 oval #f2812a 0 -4.6 -2 15 5 16 0
 oval #a9470f 0 -3 -2 12.6 3.4 13.4 0
 oval #ff9c3f 0 -2 -2 11.8 3.4 12.4 0
 oval #a9470f 0 -.9 -2 9 2.6 9.4 0
 oval #ffb45e 0 -.4 -2 8.2 2.6 8.6 0
 oval #ffd29a 0 -4.6 11 6.4 5.4 6 0
 tube #ffd29a 2 -1.9 12.2 .9 3.4 .9 -16 m
 oval #2a1d25 2.5 -.7 12.2 1.8 1.8 1.8 0 m
 oval #ff8f7a 2.4 -4.6 13.2 1.4 .9 1 0 m`)}
}

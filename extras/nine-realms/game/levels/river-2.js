export default {
  id:'river-2', area:'river', name:'Under the Gate', w:94, h:22, swim:true, rule:'realm', mech:['sluice'], has:['strike', 'dash', 'glide'],
  line:'Down first, then up. Rivers are patient about order.',
  map:`
start 3 7
b # 0 8 8 14
lever 5 7 9 17
pool 8 5 40 15 17
b # 8 20 40 2
b # 20 12 4 8
b # 33 11 4 9
b # 14 0 26 3
b x 14 3 26 1
b # 27 14 2 1
burr b 21 11 1
b # 48 8 10 14
nest 51 7
lever 55 7 9 17
pool 58 6 26 14 17
b # 58 20 26 2
b # 70 0 3 17
lever 64 19 9 17
lever 78 19 9 17
b # 84 9 10 13
exit 90 8
do hit 5 7
go 50 7
go 71 19
go 86 8
go 90 8
`};

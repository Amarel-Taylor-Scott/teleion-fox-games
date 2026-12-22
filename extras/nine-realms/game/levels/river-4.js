export default {
  id:'river-4', area:'river', name:'The Old Lock', w:30, h:46, swim:true, rule:'realm', mech:['sluice'], has:['strike', 'dash', 'glide'],
  line:'Climb in, pull the lever, and let the river carry you.',
  map:`
start 4 41
b # 0 0 2 46
b # 28 0 2 46
b # 2 42 26 4
lever 8 41 6 44
pool 2 5 26 37 44
b # 2 33 17 2
b # 11 25 17 2
b x 11 27 17 1
b # 2 17 17 2
b x 2 19 17 1
bee b 22 30 3 220
bee b 7 22 3 220
b # 20 6 8 2
b # 2 8 8 2
nest 5 7
b o 13 6 5 1
tail 24 5 river
do hit 8 41
go 23 32 - 36
go 6 24 - 36
go 23 16 - 36
go 6 7
go 24 5
`};

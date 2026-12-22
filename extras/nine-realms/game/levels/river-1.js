export default {
  id:'river-1', area:'river', name:'The First Lever', w:74, h:20, swim:true, rule:'realm', mech:['sluice'], has:['strike', 'dash', 'glide'],
  line:'The water did what the lever said. It always had.',
  map:`
start 3 4
b # 0 5 10 15
glyph 5 1 strike
lever 7 4 6 15
pool 10 5 20 13 15
b # 10 18 20 2
lever 14 17 6 15
b # 30 5 12 15
nest 33 4
lever 38 4 6 15
pool 42 5 16 13 15
b # 42 18 16 2
b # 49 0 3 16
lever 55 17 6 15
b # 58 5 16 15
exit 69 4
do hit 7 4
go 32 4
go 50 17
go 60 4
go 69 4
`};

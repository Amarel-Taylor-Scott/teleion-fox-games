export default {
  id:'marsh-1', area:'marsh', name:'Whistle', w:78, h:18, swim:true, rule:'realm', mech:['flies'], has:['strike', 'dash', 'glide', 'call'],
  line:'They had not forgotten him. They only wanted to be asked.',
  map:`
start 3 12
b # 0 13 12 5
swarm 8 9
glyph 5 9 whistle
moss 14 12 4 1
moss 21 10 4 1
moss 28 9 4 1
b # 35 9 9 9
nest 37 8
b # 44 13 18 5
moss 52 0 2 13
b # 66 11 12 7
exit 74 10
do call 40
go 16 11
go 23 9
go 38 8
do call 8
go 64 11 - 40
go 68 10
go 74 10
`};

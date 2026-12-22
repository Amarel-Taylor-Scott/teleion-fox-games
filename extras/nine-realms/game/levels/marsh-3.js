export default {
  id:'marsh-3', area:'marsh', name:'Moss Ladder', w:52, h:32, swim:true, rule:'realm', mech:['flies'], has:['strike', 'dash', 'glide', 'call'],
  line:'Up, with a cloud of small friends.',
  map:`
start 4 27
b # 0 0 2 32
b # 50 0 2 32
b # 2 28 14 4
swarm 8 24
moss 18 25 4 1
moss 12 22 4 1
moss 18 19 4 1
moss 12 16 4 1
b o 4 14 4 1
kit 5 13 3
moss 18 13 4 1
b # 24 11 8 2
nest 27 10
owl b 40 2 34 46 340 11
b # 34 11 16 21
b g 35 10 3 1
b g 42 10 3 1
b # 44 5 6 1
exit 48 10
do call 30
go 19 24
go 13 21
go 19 18
go 13 15
go 19 12
go 27 10
go 36 10
go 48 10
`};

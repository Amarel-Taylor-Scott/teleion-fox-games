export default {
  id:'marsh-2', area:'marsh', name:'Leave a Light On', w:92, h:18, swim:true, rule:'realm', mech:['flies'], has:['strike', 'dash', 'glide', 'call'],
  line:'Light makes a floor. It also makes a wall.',
  map:`
start 3 12
b # 0 13 8 5
swarm 5 9
moss 11 12 3 1
moss 17 11 3 1
moss 23 10 3 1
b # 29 10 12 8
nest 31 9
moss 41 0 2 10
b # 41 10 10 8
b o 52 9 3 1
moss 58 8 3 1
moss 64 7 3 1
b # 70 8 9 10
nest 72 7
moss 79 0 2 8
b # 79 8 13 10
exit 88 7
do call 40
go 12 11
go 24 9
go 32 9
do call 8
go 48 9
do call 30
go 59 7
go 65 6
go 73 7
do call 8
go 84 7
go 88 7
`};
